import app from "./app";
import { logger } from "./lib/logger";
import { startDiscordBot } from "./discord/bot";

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

app.listen(port, (err) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }

  logger.info({ port }, "Server listening");
});

// Railway is the intended 24/7 host for this bot. Only start it when running
// there (Railway auto-injects RAILWAY_ENVIRONMENT_NAME) so the Replit dev
// instance doesn't also log in with the same token and cause duplicate replies.
if (process.env["RAILWAY_ENVIRONMENT_NAME"]) {
  startDiscordBot();
} else {
  logger.info(
    "Not running on Railway — skipping Discord bot startup to avoid duplicate replies",
  );
}
