import "dotenv/config";
import { loadEnv } from "./config/env.js";
import { createApp } from "./app.js";

const config = loadEnv(process.env);
const app = createApp({ config });

const server = app.listen(config.port, () => {
  console.log(`[skillsync-ai-backend] listening on http://localhost:${config.port} (${config.nodeEnv})`);
});

function shutdown(signal) {
  console.log(`[skillsync-ai-backend] received ${signal}, shutting down gracefully...`);
  server.close(() => {
    process.exit(0);
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
