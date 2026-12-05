import { loadEnv } from "vite";

// Dev-only: serves api/contact.mjs under `npm start` so the form works without `vercel dev`.
// Variables from .env / .env.local are exposed to the function (never to the browser).
export default function devApi() {
  return {
    name: "dev-api",
    apply: "serve",
    configureServer(server) {
      const env = loadEnv(server.config.mode, server.config.root, "");
      for (const key of ["RESEND_API_KEY", "CONTACT_TO_EMAIL", "CONTACT_FROM_EMAIL"]) {
        if (env[key] && !process.env[key]) process.env[key] = env[key];
      }

      server.middlewares.use("/api/contact", async (req, res) => {
        try {
          const chunks = [];
          for await (const chunk of req) chunks.push(chunk);
          const raw = Buffer.concat(chunks).toString();
          try {
            req.body = raw ? JSON.parse(raw) : undefined;
          } catch {
            req.body = undefined;
          }

          res.status = (code) => ((res.statusCode = code), res);
          res.json = (payload) => {
            res.setHeader("Content-Type", "application/json");
            res.end(JSON.stringify(payload));
          };

          const { default: handler } = await server.ssrLoadModule("/api/contact.mjs");
          await handler(req, res);
        } catch (error) {
          server.config.logger.error(String(error));
          res.statusCode = 500;
          res.end();
        }
      });
    },
  };
}
