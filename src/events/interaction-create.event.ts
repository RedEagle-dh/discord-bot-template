import { Event, EventHandler } from "@core/decorators";
import { Logger } from "@core/logger";
import type { Interaction, ButtonInteraction, StringSelectMenuInteraction } from "discord.js";

@Event()
export class InteractionCreateEvent {
	private readonly logger = new Logger(InteractionCreateEvent.name);

	@EventHandler("interactionCreate")
	async onInteraction(interaction: Interaction): Promise<void> {
		// Handle button interactions
		if (interaction.isButton()) {
			await this.handleButton(interaction);
			return;
		}

		// Handle select menu interactions
		if (interaction.isStringSelectMenu()) {
			await this.handleSelectMenu(interaction);
			return;
		}

		// Handle autocomplete
		if (interaction.isAutocomplete()) {
			const focusedOption = interaction.options.getFocused(true);
			this.logger.debug(`Autocomplete for ${focusedOption.name}: ${focusedOption.value}`);
			
			// Example autocomplete response
			const choices = ["Apple", "Banana", "Cherry", "Date", "Elderberry"]
				.filter(fruit => fruit.toLowerCase().includes(focusedOption.value.toLowerCase()))
				.slice(0, 25)
				.map(fruit => ({ name: fruit, value: fruit.toLowerCase() }));
			
			await interaction.respond(choices);
			return;
		}

		// Handle modal submissions
		if (interaction.isModalSubmit()) {
			this.logger.debug(`Modal submitted: ${interaction.customId}`);
			await interaction.reply({
				content: "Modal received!",
				ephemeral: true,
			});
			return;
		}
	}

	private async handleButton(interaction: ButtonInteraction): Promise<void> {
		this.logger.debug(`Button pressed: ${interaction.customId} by ${interaction.user.tag}`);
		
		// Example button handler
		if (interaction.customId.startsWith("example_")) {
			const action = interaction.customId.split("_")[1];
			
			await interaction.reply({
				content: `You clicked the ${action} button!`,
				ephemeral: true,
			});
		}
	}

	private async handleSelectMenu(interaction: StringSelectMenuInteraction): Promise<void> {
		this.logger.debug(`Select menu used: ${interaction.customId} by ${interaction.user.tag}`);
		const selected = interaction.values[0];
		
		// Example select menu handler
		if (interaction.customId === "example_select") {
			await interaction.reply({
				content: `You selected: ${selected}`,
				ephemeral: true,
			});
		}
	}
}