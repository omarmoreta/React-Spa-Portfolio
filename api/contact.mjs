// Vercel serverless function: POST /api/contact
// Required env vars: RESEND_API_KEY, CONTACT_TO_EMAIL
// Optional env vars: CONTACT_FROM_EMAIL (default: Resend's onboarding sender)

export const LIMITS = { name: 100, email: 254, subject: 150, message: 5000 };
export const RATE_LIMIT = { max: 5, windowMs: 10 * 60 * 1000 };

const EMAIL_RE = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const hits = new Map();

export const escapeHtml = (value) =>
  value.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]
  );

// Strip control characters (including CR/LF) so values can't inject mail headers.
const singleLine = (value) => value.replace(/[\u0000-\u001f\u007f]+/g, " ").trim();

// Best-effort limiter: state is per warm serverless instance, not global.
const isRateLimited = (key, now) => {
  const recent = (hits.get(key) ?? []).filter((t) => now - t < RATE_LIMIT.windowMs);
  recent.push(now);
  hits.set(key, recent);
  return recent.length > RATE_LIMIT.max;
};

export const resetRateLimit = () => hits.clear();

// Browsers always send Origin on cross-origin and same-origin POSTs; require it to match the host.
export function isSameOrigin(origin, host) {
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

export function validate(body) {
  const field = (key) => (typeof body[key] === "string" ? body[key] : "");
  const name = singleLine(field("name"));
  const email = singleLine(field("email"));
  const subject = singleLine(field("subject"));
  const message = field("message").replace(/\r\n/g, "\n").trim();

  const errors = [];
  if (!name || name.length > LIMITS.name) errors.push("name");
  if (!EMAIL_RE.test(email) || email.length > LIMITS.email) errors.push("email");
  if (subject.length > LIMITS.subject) errors.push("subject");
  if (!message || message.length > LIMITS.message) errors.push("message");

  return { errors, value: { name, email, subject, message } };
}

export async function handleContact(
  { method, body, ip = "unknown", origin, host },
  { env = process.env, fetchImpl = fetch, now = Date.now() } = {}
) {
  if (method !== "POST") {
    return { status: 405, headers: { Allow: "POST" }, body: { error: "Method not allowed" } };
  }
  if (!isSameOrigin(origin, host)) {
    return { status: 403, body: { error: "Forbidden" } };
  }
  if (typeof body !== "object" || body === null) {
    return { status: 400, body: { error: "Invalid request" } };
  }

  // Honeypot: real users never see this field. Pretend success so bots learn nothing.
  if (typeof body.website === "string" && body.website !== "") {
    return { status: 200, body: { ok: true } };
  }

  if (isRateLimited(ip, now)) {
    return { status: 429, body: { error: "Too many requests. Please try again later." } };
  }

  const { errors, value } = validate(body);
  if (errors.length > 0) {
    return { status: 400, body: { error: "Invalid fields", fields: errors } };
  }

  if (!env.RESEND_API_KEY || !env.CONTACT_TO_EMAIL) {
    return { status: 500, body: { error: "Email service is not configured" } };
  }

  const subject = value.subject || "New message from your portfolio";
  let response;
  try {
    response = await fetchImpl("https://api.resend.com/emails", {
      method: "POST",
      signal: AbortSignal.timeout(8000),
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: env.CONTACT_FROM_EMAIL || "Portfolio <onboarding@resend.dev>",
        to: [env.CONTACT_TO_EMAIL],
        reply_to: value.email,
        subject: `[Portfolio] ${subject}`,
        text: `From: ${value.name} <${value.email}>\n\n${value.message}`,
        html: `<p><strong>From:</strong> ${escapeHtml(value.name)} &lt;${escapeHtml(
          value.email
        )}&gt;</p><p>${escapeHtml(value.message).replace(/\n/g, "<br>")}</p>`,
      }),
    });
  } catch {
    return { status: 502, body: { error: "Could not reach the email service" } };
  }

  if (!response.ok) {
    return { status: 502, body: { error: "The email service rejected the message" } };
  }
  return { status: 200, body: { ok: true } };
}

// Vercel Node.js runtime entry point
export default async function handler(req, res) {
  const forwarded = req.headers["x-forwarded-for"];
  const ip = (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(",")[0].trim();
  const host = req.headers["x-forwarded-host"] ?? req.headers.host;
  const result = await handleContact({
    method: req.method,
    body: req.body,
    ip,
    origin: req.headers.origin,
    host,
  });
  for (const [key, value] of Object.entries(result.headers ?? {})) res.setHeader(key, value);
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.status(result.status).json(result.body);
}
