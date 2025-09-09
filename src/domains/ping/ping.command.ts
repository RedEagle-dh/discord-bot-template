import { Command, CommandHandler } from "@core/decorators";
import type { CommandContext } from "@core/decorators/command.decorator";
import { Logger } from "@core/logger";
import { EmbedBuilder } from "discord.js";
import { PingService } from "./ping.service";

@Command({
	name: "ping",
	description: "Check if the bot is online and responsive",
})
export class PingCommand {
	private readonly logger = new Logger(PingCommand.name);

	constructor(private readonly pingService: PingService) {}

	@CommandHandler()
	async execute(context: CommandContext): Promise<void> {
		const { interaction } = context;
		this.logger.debug(`Ping command executed by ${interaction.user.tag}`);

		const startTime = Date.now();
		await interaction.deferReply();

		const latency = this.pingService.calculateLatency(startTime);
		const wsLatency = interaction.client.ws.ping;
		const uptime = this.pingService.getUptime();
		const formattedUptime = this.pingService.formatUptime(uptime);

		const embed = new EmbedBuilder()
			.setTitle("🏓 Pong!")
			.setColor(0x00ff00)
			.addFields(
				{
					name: "📡 Bot Latency",
					value: `\`${latency}ms\``,
					inline: true,
				},
				{
					name: "🌐 WebSocket Latency",
					value: `\`${wsLatency}ms\``,
					inline: true,
				},
				{
					name: "⏱️ Uptime",
					value: `\`${formattedUptime}\``,
					inline: true,
				},
			)
			.setTimestamp()
			.setFooter({
				text: `Requested by ${interaction.user.tag}`,
				iconURL: interaction.user.displayAvatarURL(),
			});

		await interaction.editReply({ embeds: [embed] });
		
		this.logger.info(`Ping command responded - Latency: ${latency}ms`);
	}
}