import { Event, EventHandler } from "@core/decorators";
import { Logger } from "@core/logger";
import type { Guild, GuildMember, User } from "discord.js";
import { EmbedBuilder } from "discord.js";

@Event()
export class GuildEventsEvent {
	private readonly logger = new Logger(GuildEventsEvent.name);

	@EventHandler("guildCreate")
	async onGuildJoin(guild: Guild): Promise<void> {
		this.logger.info(`Joined new guild: ${guild.name} (${guild.id})`);
		this.logger.info(`Guild has ${guild.memberCount} members`);

		// Send welcome message to the first available text channel
		const defaultChannel = guild.systemChannel || 
			guild.channels.cache.find(
				channel => channel.isTextBased() && channel.permissionsFor(guild.members.me!)?.has("SendMessages")
			);

		if (defaultChannel && defaultChannel.isTextBased()) {
			const embed = new EmbedBuilder()
				.setTitle("Thanks for adding me!")
				.setDescription("I'm a Discord bot built with the template. Use `/help` to get started!")
				.setColor(0x00ff00)
				.setTimestamp();

			try {
				await defaultChannel.send({ embeds: [embed] });
			} catch (error) {
				this.logger.error("Failed to send welcome message:", error);
			}
		}
	}

	@EventHandler("guildDelete")
	onGuildLeave(guild: Guild): void {
		this.logger.info(`Left guild: ${guild.name} (${guild.id})`);
	}

	@EventHandler("guildMemberAdd")
	async onMemberJoin(member: GuildMember): Promise<void> {
		this.logger.debug(`Member joined: ${member.user.tag} in ${member.guild.name}`);

		// Example: Send welcome DM
		if (!member.user.bot) {
			try {
				await member.send(
					`Welcome to ${member.guild.name}! We're glad to have you here.`
				);
			} catch (error) {
				// User might have DMs disabled
				this.logger.debug(`Could not send welcome DM to ${member.user.tag}`);
			}
		}

		// Example: Auto-role
		const autoRole = member.guild.roles.cache.find(role => role.name === "Member");
		if (autoRole && !member.user.bot) {
			try {
				await member.roles.add(autoRole);
				this.logger.debug(`Added auto-role to ${member.user.tag}`);
			} catch (error) {
				this.logger.error(`Failed to add auto-role to ${member.user.tag}:`, error);
			}
		}
	}

	@EventHandler("guildMemberRemove")
	onMemberLeave(member: GuildMember): void {
		this.logger.debug(`Member left: ${member.user.tag} from ${member.guild.name}`);
	}

	@EventHandler("guildBanAdd")
	onMemberBan(ban: { guild: Guild; user: User }): void {
		this.logger.info(`User banned: ${ban.user.tag} from ${ban.guild.name}`);
	}

	@EventHandler("guildBanRemove")
	onMemberUnban(ban: { guild: Guild; user: User }): void {
		this.logger.info(`User unbanned: ${ban.user.tag} from ${ban.guild.name}`);
	}
}