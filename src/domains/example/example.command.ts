import { Command, CommandHandler } from "@core/decorators";
import type { CommandContext } from "@core/decorators/command.decorator";
import { Logger } from "@core/logger";
import { EmbedBuilder } from "discord.js";
import { ExampleService } from "./example.service";

@Command({
	name: "example",
	description: "Example command demonstrating subcommands and options",
	options: (builder) =>
		builder
			.addSubcommand((subcommand) =>
				subcommand
					.setName("create")
					.setDescription("Create a new example entry")
					.addStringOption((option) =>
						option
							.setName("name")
							.setDescription("Name of the entry")
							.setRequired(true),
					)
					.addIntegerOption((option) =>
						option
							.setName("value")
							.setDescription("Value of the entry")
							.setRequired(true)
							.setMinValue(1)
							.setMaxValue(1000),
					),
			)
			.addSubcommand((subcommand) =>
				subcommand
					.setName("get")
					.setDescription("Get an example entry by ID")
					.addStringOption((option) =>
						option
							.setName("id")
							.setDescription("ID of the entry")
							.setRequired(true),
					),
			)
			.addSubcommand((subcommand) =>
				subcommand
					.setName("list")
					.setDescription("List all example entries"),
			)
			.addSubcommand((subcommand) =>
				subcommand
					.setName("stats")
					.setDescription("Show statistics about all entries"),
			)
			.addSubcommand((subcommand) =>
				subcommand
					.setName("delete")
					.setDescription("Delete an example entry")
					.addStringOption((option) =>
						option
							.setName("id")
							.setDescription("ID of the entry to delete")
							.setRequired(true),
					),
			),
})
export class ExampleCommand {
	private readonly logger = new Logger(ExampleCommand.name);

	constructor(private readonly exampleService: ExampleService) {}

	@CommandHandler("example:create")
	async create(context: CommandContext): Promise<void> {
		const { interaction } = context;
		this.logger.debug(`Example create command executed by ${interaction.user.tag}`);

		const name = interaction.options.getString("name", true);
		const value = interaction.options.getInteger("value", true);

		await interaction.deferReply();

		try {
			const data = await this.exampleService.create(name, value);

			const embed = new EmbedBuilder()
				.setTitle("✅ Entry Created")
				.setColor(0x00ff00)
				.addFields(
					{ name: "ID", value: `\`${data.id}\``, inline: true },
					{ name: "Name", value: data.name, inline: true },
					{ name: "Value", value: data.value.toString(), inline: true },
				)
				.setTimestamp(data.createdAt)
				.setFooter({ text: "Example Service" });

			await interaction.editReply({ embeds: [embed] });
		} catch (error) {
			this.logger.error("Error creating entry:", error);
			await interaction.editReply("❌ Failed to create entry");
		}
	}

	@CommandHandler("example:get")
	async get(context: CommandContext): Promise<void> {
		const { interaction } = context;
		const id = interaction.options.getString("id", true);

		await interaction.deferReply();

		const data = await this.exampleService.getById(id);

		if (!data) {
			await interaction.editReply(`❌ No entry found with ID: \`${id}\``);
			return;
		}

		const embed = new EmbedBuilder()
			.setTitle("📋 Entry Details")
			.setColor(0x3498db)
			.addFields(
				{ name: "ID", value: `\`${data.id}\``, inline: true },
				{ name: "Name", value: data.name, inline: true },
				{ name: "Value", value: data.value.toString(), inline: true },
			)
			.setTimestamp(data.createdAt)
			.setFooter({ text: "Example Service" });

		await interaction.editReply({ embeds: [embed] });
	}

	@CommandHandler("example:list")
	async list(context: CommandContext): Promise<void> {
		const { interaction } = context;
		
		await interaction.deferReply();

		const allData = await this.exampleService.getAll();

		if (allData.length === 0) {
			await interaction.editReply("📭 No entries found");
			return;
		}

		const embed = new EmbedBuilder()
			.setTitle("📚 All Entries")
			.setColor(0x9b59b6)
			.setDescription(`Total entries: ${allData.length}`)
			.setFooter({ text: "Example Service" })
			.setTimestamp();

		// Add fields for each entry (limit to 25 for Discord)
		const entries = allData.slice(0, 25);
		for (const data of entries) {
			embed.addFields({
				name: `${data.name} (${data.id})`,
				value: `Value: ${data.value} | Created: <t:${Math.floor(data.createdAt.getTime() / 1000)}:R>`,
				inline: false,
			});
		}

		if (allData.length > 25) {
			embed.setDescription(`Showing 25 of ${allData.length} entries`);
		}

		await interaction.editReply({ embeds: [embed] });
	}

	@CommandHandler("example:stats")
	async stats(context: CommandContext): Promise<void> {
		const { interaction } = context;
		
		await interaction.deferReply();

		const stats = this.exampleService.getStatistics();

		const embed = new EmbedBuilder()
			.setTitle("📊 Statistics")
			.setColor(0xf39c12)
			.addFields(
				{ name: "Total Entries", value: stats.count.toString(), inline: true },
				{ name: "Total Value", value: stats.totalValue.toString(), inline: true },
				{ name: "Average Value", value: stats.averageValue.toFixed(2), inline: true },
				{ name: "Min Value", value: stats.minValue.toString(), inline: true },
				{ name: "Max Value", value: stats.maxValue.toString(), inline: true },
			)
			.setTimestamp()
			.setFooter({ text: "Example Service" });

		await interaction.editReply({ embeds: [embed] });
	}

	@CommandHandler("example:delete")
	async delete(context: CommandContext): Promise<void> {
		const { interaction } = context;
		const id = interaction.options.getString("id", true);

		await interaction.deferReply();

		const deleted = await this.exampleService.delete(id);

		if (deleted) {
			await interaction.editReply(`✅ Successfully deleted entry with ID: \`${id}\``);
		} else {
			await interaction.editReply(`❌ No entry found with ID: \`${id}\``);
		}
	}
}