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

// Disabled on Replit: Railway is the intended 24/7 host for this bot.
// Running both at once with the same token causes duplicate replies.
// startDiscordBot();
