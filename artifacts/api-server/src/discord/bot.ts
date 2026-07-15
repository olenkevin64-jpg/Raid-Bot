import {
  Client,
  Events,
  GatewayIntentBits,
  type TextBasedChannel,
} from "discord.js";
import { logger } from "../lib/logger";
import { JOKES, GREETING_LINE, INSULT_KEYWORDS, COMEBACK_LINES } from "./jokes";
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

function randomComeback(): string {
  return (
    COMEBACK_LINES[Math.floor(Math.random() * COMEBACK_LINES.length)] ??
    "chat said what now? 💀"
  );
}

function isInsult(lower: string): boolean {
  return INSULT_KEYWORDS.some((keyword) => lower.includes(keyword));
}

function isBoyfriendQuestion(lower: string): boolean {
  return lower.includes("boyfriend");
}

// Resolves a username to a real Discord ping within the message's guild,
// falling back to a plain "@username" if the member can't be found.
async function mentionUser(
  message: { guild: import("discord.js").Guild | null },
  username: string,
): Promise<string> {
  try {
    if (message.guild) {
      const results = await message.guild.members.fetch({
        query: username,
        limit: 1,
      });
      const member = results.first();
      if (member) {
        return `<@${member.id}>`;
      }
    }
  } catch (err) {
    logger.warn({ err, username }, "Failed to resolve member for mention");
  }
  return `@${username}`;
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

    // Boyfriend question fires on any message that asks about it, whether or
    // not the bot is directly mentioned (e.g. "does he have a boyfriend").
    if (isBoyfriendQuestion(lower)) {
      const boyfriends = await Promise.all(
        ["l1vexcz", "somerandomguy0961", "peach000466"].map((username) =>
          mentionUser(message, username),
        ),
      );
      await message.channel
        .send(`i got 3 boyfriends: ${boyfriends.join(" ")} 💕`)
        .catch((err) => {
          logger.error({ err }, "Failed to send boyfriend line");
        });
      return;
    }

    const isAskCommand = lower.startsWith("!ask");
    const isMentioned = client.user
      ? message.mentions.has(client.user)
      : false;

    let isReplyToBot = false;
    if (client.user && message.reference?.messageId) {
      try {
        const referenced = await message.fetchReference();
        isReplyToBot = referenced.author.id === client.user.id;
      } catch (err) {
        logger.warn({ err }, "Failed to fetch referenced message");
      }
    }

    // Someone insulting the bot directly (mention, reply, or !ask) gets a
    // savage swearing comeback instead of the normal AI reply.
    if ((isMentioned || isReplyToBot || isAskCommand) && isInsult(lower)) {
      await message.channel.send(randomComeback()).catch((err) => {
        logger.error({ err }, "Failed to send comeback line");
      });
      return;
    }

    if (!isAskCommand && !isMentioned && !isReplyToBot) return;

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
