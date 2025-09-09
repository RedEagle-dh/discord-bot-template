import { Event, EventHandler } from "@core/decorators";
import { Logger } from "@core/logger";
import type { Message } from "discord.js";

@Event()
export class MessageCreateEvent {
	private readonly logger = new Logger(MessageCreateEvent.name);
	private messageCount = 0;

	@EventHandler("messageCreate")
	async onMessage(message: Message): Promise<void> {
		// Ignore bot messages
		if (message.author.bot) return;

		this.messageCount++;

		// Log message (be careful with this in production)
		this.logger.debug(
			`Message from ${message.author.tag} in ${message.guild?.name || "DM"}: ${
				message.content.substring(0, 50)
			}${message.content.length > 50 ? "..." : ""}`,
		);

		// Example: Respond to mentions
		if (message.mentions.has(message.client.user)) {
			await message.reply("Hello! I'm a Discord bot built with the template. Use `/` commands to interact with me!");
		}

		// Example: Simple prefix commands (not recommended, use slash commands instead)
		const prefix = "!";
		if (message.content.startsWith(prefix)) {
			const args = message.content.slice(prefix.length).trim().split(/ +/);
			const command = args.shift()?.toLowerCase();

			if (command === "stats") {
				await message.reply(`Messages processed this session: ${this.messageCount}`);
			}
		}

		// Example: Auto-moderation
		if (this.containsBlockedContent(message.content)) {
			try {
				await message.delete();
				await message.channel.send(
					`${message.author}, your message was removed for containing blocked content.`,
				);
			} catch (error) {
				this.logger.error("Failed to delete message:", error);
			}
		}
	}

	private containsBlockedContent(content: string): boolean {
		// Example blocked words (customize as needed)
		const blockedWords = ["spam", "advertisement"];
		const lowerContent = content.toLowerCase();
		
		return blockedWords.some(word => lowerContent.includes(word));
	}
}