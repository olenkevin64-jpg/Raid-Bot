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

// The Discord bot now runs 24/7 on Railway (see Dockerfile at repo root).
// Keep it disabled here to avoid a second instance double-posting/double-replying
// with the same bot token. Re-enable by uncommenting if Railway is ever retired.
// startDiscordBot();
