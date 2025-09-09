import { Event, EventHandler } from "@core/decorators";
import { Logger } from "@core/logger";
import type { Client } from "discord.js";

@Event()
export class ClientReadyEvent {
	private readonly logger = new Logger(ClientReadyEvent.name);

	@EventHandler("clientReady", { once: true })
	onReady(client: Client<true>): void {
		this.logger.info(`Bot is ready! Logged in as ${client.user.tag}`);
		this.logger.info(`Serving ${client.guilds.cache.size} guilds`);
		
		// Set bot presence
		client.user.setPresence({
			activities: [{ name: "with the template", type: 0 }],
			status: "online",
		});

		// Log some stats
		const totalMembers = client.guilds.cache.reduce(
			(acc, guild) => acc + guild.memberCount,
			0,
		);
		this.logger.info(`Total members across all guilds: ${totalMembers}`);
		
		// Log shard info if sharded
		if (client.shard) {
			this.logger.info(`Shard ID: ${client.shard.ids.join(", ")}`);
		}
	}
}