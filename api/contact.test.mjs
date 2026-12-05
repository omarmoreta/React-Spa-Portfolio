// @vitest-environment node
import { beforeEach, describe, expect, test, vi } from "vitest";
import handler, {
  RATE_LIMIT,
  escapeHtml,
  handleContact,
  resetRateLimit,
} from "./contact.mjs";

const env = {
  RESEND_API_KEY: "re_test",
  CONTACT_TO_EMAIL: "me@example.com",
};
const valid = {
  name: "Justin Case",
  email: "justin@mail.com",
  subject: "Networking",
  message: "Hello there",
};
const okFetch = () => vi.fn().mockResolvedValue({ ok: true });
const post = (body, extra = {}) => ({
  method: "POST",
  body,
  origin: "https://site.example",
  host: "site.example",
  ...extra,
});

beforeEach(() => resetRateLimit());

describe("handleContact", () => {
  test("rejects non-POST methods", async () => {
    const res = await handleContact({ method: "GET" }, { env });
    expect(res.status).toBe(405);
    expect(res.headers.Allow).toBe("POST");
  });

  test.each([
    ["no Origin header", { origin: undefined }],
    ["no Host header", { host: undefined }],
    ["a different origin", { origin: "https://evil.example" }],
    ["a malformed origin", { origin: "not a url" }],
  ])("rejects a request with %s", async (_, extra) => {
    const fetchImpl = okFetch();
    const res = await handleContact(post(valid, extra), { env, fetchImpl });
    expect(res.status).toBe(403);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  test.each([undefined, null, "text"])("rejects a non-object body (%s)", async (body) => {
    expect((await handleContact(post(body), { env })).status).toBe(400);
  });

  test("sends via Resend with the key kept server-side", async () => {
    const fetchImpl = okFetch();
    const res = await handleContact(post(valid), { env, fetchImpl });

    expect(res).toEqual({ status: 200, body: { ok: true } });
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe("https://api.resend.com/emails");
    expect(init.headers.Authorization).toBe("Bearer re_test");
    const sent = JSON.parse(init.body);
    expect(sent).toMatchObject({
      to: ["me@example.com"],
      reply_to: "justin@mail.com",
      subject: "[Portfolio] Networking",
    });
    expect(sent.from).toContain("onboarding@resend.dev");
    expect(sent.text).toContain("Hello there");
  });

  test("uses a custom sender and a default subject", async () => {
    const fetchImpl = okFetch();
    await handleContact(post({ ...valid, subject: "" }), {
      env: { ...env, CONTACT_FROM_EMAIL: "Me <hi@mydomain.com>" },
      fetchImpl,
    });
    const sent = JSON.parse(fetchImpl.mock.calls[0][1].body);
    expect(sent.from).toBe("Me <hi@mydomain.com>");
    expect(sent.subject).toBe("[Portfolio] New message from your portfolio");
  });

  test("honeypot submissions get a fake success and send nothing", async () => {
    const fetchImpl = okFetch();
    const res = await handleContact(post({ ...valid, website: "http://spam" }), {
      env,
      fetchImpl,
    });
    expect(res).toEqual({ status: 200, body: { ok: true } });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  test("an empty honeypot is accepted", async () => {
    const res = await handleContact(post({ ...valid, website: "" }), {
      env,
      fetchImpl: okFetch(),
    });
    expect(res.status).toBe(200);
  });

  test.each([
    ["name", { name: "" }],
    ["name", { name: "x".repeat(101) }],
    ["email", { email: "not-an-email" }],
    ["email", { email: 42 }],
    ["subject", { subject: "x".repeat(151) }],
    ["message", { message: "   " }],
    ["message", { message: "x".repeat(5001) }],
  ])("rejects an invalid %s", async (field, override) => {
    const fetchImpl = okFetch();
    const res = await handleContact(post({ ...valid, ...override }), { env, fetchImpl });
    expect(res.status).toBe(400);
    expect(res.body.fields).toContain(field);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  test("strips CR/LF from single-line fields to block header injection", async () => {
    const fetchImpl = okFetch();
    await handleContact(
      post({ ...valid, name: "Eve\r\nBcc: x@evil.com", subject: "Hi\nBcc: y@evil.com" }),
      { env, fetchImpl }
    );
    const sent = JSON.parse(fetchImpl.mock.calls[0][1].body);
    expect(sent.subject).not.toMatch(/[\r\n]/);
    expect(sent.text.split("\n")[0]).not.toMatch(/\r/);
    expect(sent.text.split("\n")[0]).toContain("Eve Bcc: x@evil.com");
  });

  test("escapes HTML in the html body", async () => {
    const fetchImpl = okFetch();
    await handleContact(
      post({ ...valid, name: "<b>Bob</b>", message: "<script>alert(1)</script>\r\nline2" }),
      { env, fetchImpl }
    );
    const { html } = JSON.parse(fetchImpl.mock.calls[0][1].body);
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;");
    expect(html).toContain("&lt;b&gt;Bob&lt;/b&gt;");
    expect(html).toContain("<br>line2");
  });

  test("rate limits repeated requests from one IP", async () => {
    const fetchImpl = okFetch();
    for (let i = 0; i < RATE_LIMIT.max; i++) {
      expect((await handleContact(post(valid, { ip: "1.1.1.1" }), { env, fetchImpl, now: 1000 })).status).toBe(200);
    }
    const blocked = await handleContact(post(valid, { ip: "1.1.1.1" }), { env, fetchImpl, now: 1000 });
    expect(blocked.status).toBe(429);

    const other = await handleContact(post(valid, { ip: "2.2.2.2" }), { env, fetchImpl, now: 1000 });
    expect(other.status).toBe(200);

    const later = await handleContact(post(valid, { ip: "1.1.1.1" }), {
      env,
      fetchImpl,
      now: 1000 + RATE_LIMIT.windowMs + 1,
    });
    expect(later.status).toBe(200);
  });

  test.each([
    [{ RESEND_API_KEY: "k" }],
    [{ CONTACT_TO_EMAIL: "me@example.com" }],
  ])("returns 500 when not configured", async (partialEnv) => {
    const res = await handleContact(post(valid), { env: partialEnv, fetchImpl: okFetch() });
    expect(res.status).toBe(500);
  });

  test("returns 502 when Resend rejects or is unreachable", async () => {
    const rejected = await handleContact(post(valid), {
      env,
      fetchImpl: vi.fn().mockResolvedValue({ ok: false }),
    });
    expect(rejected.status).toBe(502);

    const down = await handleContact(post(valid), {
      env,
      fetchImpl: vi.fn().mockRejectedValue(new Error("down")),
    });
    expect(down.status).toBe(502);
  });

  test("aborts a hung Resend request after 8s and returns 502", async () => {
    const controller = new AbortController();
    const timeoutSpy = vi.spyOn(AbortSignal, "timeout").mockReturnValue(controller.signal);
    const fetchImpl = vi.fn(
      (_url, { signal }) =>
        new Promise((_resolve, reject) => {
          signal.addEventListener("abort", () => reject(signal.reason));
        })
    );

    const pending = handleContact(post(valid), { env, fetchImpl });
    expect(timeoutSpy).toHaveBeenCalledWith(8000);
    expect(fetchImpl.mock.calls[0][1].signal).toBe(controller.signal);

    controller.abort(new DOMException("timed out", "TimeoutError"));
    const res = await pending;
    expect(res.status).toBe(502);
    expect(res.body).toEqual({ error: "Could not reach the email service" });

    timeoutSpy.mockRestore();
  });
});

describe("escapeHtml", () => {
  test("escapes all special characters", () => {
    expect(escapeHtml(`&<>"'`)).toBe("&amp;&lt;&gt;&quot;&#39;");
  });
});

describe("handler", () => {
  const makeRes = () => {
    const res = { headers: {} };
    res.setHeader = (k, v) => (res.headers[k] = v);
    res.status = (code) => ((res.code = code), res);
    res.json = (body) => ((res.payload = body), res);
    return res;
  };

  test("maps the result onto the Vercel response and reads the forwarded IP", async () => {
    const res = makeRes();
    await handler({ method: "GET", headers: { "x-forwarded-for": "9.9.9.9, 10.0.0.1" } }, res);
    expect(res.code).toBe(405);
    expect(res.headers.Allow).toBe("POST");
    expect(res.headers["Cache-Control"]).toBe("no-store");
    expect(res.payload).toEqual({ error: "Method not allowed" });
  });

  test("handles an array forwarded header and a missing one", async () => {
    for (const headers of [{ "x-forwarded-for": ["8.8.8.8"] }, {}]) {
      const res = makeRes();
      await handler(
        { method: "POST", headers: { ...headers, host: "site.example", origin: "https://site.example" }, body: null },
        res
      );
      expect(res.code).toBe(400);
    }
  });

  test("prefers x-forwarded-host over host when matching the origin", async () => {
    const res = makeRes();
    await handler(
      {
        method: "POST",
        headers: { host: "internal", "x-forwarded-host": "site.example", origin: "https://site.example" },
        body: null,
      },
      res
    );
    expect(res.code).toBe(400);
  });
});
