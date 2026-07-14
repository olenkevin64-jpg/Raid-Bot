import {
  Client,
  Events,
  GatewayIntentBits,
  type TextBasedChannel,
} from "discord.js";
import { logger } from "../lib/logger";
import { JOKES, GREETING_LINE } from "./jokes";
import { generateHypeReply } from "./ai";

const HOUR_MS = 60 * 60 * 1000;

// Accepts either a raw channel ID or a full Discord channel URL
// (e.g. https://discord.com/channels/<guildId>/<channelId>) and returns
// the numeric channel ID.
function extractChannelId(raw: string): string {
  const trimmed = raw.trim();
  const match = trimmed.match(/(\d{15,25})\/?$/);
  return match ? match[1]! : trimmed;
}

function randomJoke(): string {
  return JOKES[Math.floor(Math.random() * JOKES.length)] ?? "wsg chat 🔥";
}

async function fetchTextChannel(
  client: Client,
  channelId: string,
): Promise<TextBasedChannel | null> {
  try {
    const channel = await client.channels.fetch(channelId);
    if (channel && channel.isTextBased()) {
      return channel;
    }
    logger.warn({ channelId }, "Configured channel is not text-based");
    return null;
  } catch (err) {
    logger.error({ err, channelId }, "Failed to fetch Discord channel");
    return null;
  }
}

export function startDiscordBot(): void {
  const token = process.env["DISCORD_BOT_TOKEN"];
  const rawChannelId = process.env["DISCORD_CHANNEL_ID"];

  if (!token || !rawChannelId) {
    logger.warn(
      "DISCORD_BOT_TOKEN or DISCORD_CHANNEL_ID not set — skipping Discord bot startup",
    );
    return;
  }

  const channelId = extractChannelId(rawChannelId);

  const client = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMessages,
      GatewayIntentBits.MessageContent,
    ],
  });

  client.once(Events.ClientReady, async (readyClient) => {
    logger.info({ user: readyClient.user.tag }, "Discord bot logged in");

    const channel = await fetchTextChannel(readyClient, channelId);
    if (channel && "send" in channel) {
      await channel.send(GREETING_LINE).catch((err) => {
        logger.error({ err }, "Failed to send Discord greeting message");
      });
    }

    setInterval(() => {
      void (async () => {
        const hourlyChannel = await fetchTextChannel(readyClient, channelId);
        if (hourlyChannel && "send" in hourlyChannel) {
          await hourlyChannel.send(randomJoke()).catch((err) => {
            logger.error({ err }, "Failed to send hourly hype message");
          });
        }
      })();
    }, HOUR_MS);
  });

  client.on(Events.MessageCreate, async (message) => {
    if (message.author.bot) return;

    const content = message.content.trim();
    const lower = content.toLowerCase();

    if (lower === "!joke" || lower === "!hype") {
      await message.channel.send(randomJoke()).catch((err) => {
        logger.error({ err }, "Failed to send joke");
      });
      return;
    }

    if (lower === "!jokecount") {
      await message.channel
        .send(`i got ${JOKES.length} bangers loaded up chat 🔥`)
        .catch((err) => {
          logger.error({ err }, "Failed to send jokecount");
        });
      return;
    }

    const isAskCommand = lower.startsWith("!ask");
    const isMentioned = client.user
      ? message.mentions.has(client.user)
      : false;

    if (!isAskCommand && !isMentioned) return;

    const question = isAskCommand
      ? content.slice(4).trim()
      : content.replace(/<@!?\d+>/g, "").trim();

    if (!question) {
      await message.channel
        .send("chat you gotta actually ask something 💀")
        .catch(() => undefined);
      return;
    }

    try {
      if ("sendTyping" in message.channel) {
        await message.channel.sendTyping().catch(() => undefined);
      }
      const reply = await generateHypeReply(question);
      await message.channel.send(reply);
    } catch (err) {
      logger.error({ err }, "AI reply failed");
      await message.channel
        .send("chat the ai brain just lagged out, try again in a sec 💀")
        .catch(() => undefined);
    }
  });

  client.login(token).catch((err) => {
    logger.error({ err }, "Discord bot login failed");
  });
}
