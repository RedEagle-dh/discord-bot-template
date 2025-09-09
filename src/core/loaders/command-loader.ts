import {
	ChatInputCommandInteraction,
	Client,
	Collection,
	REST,
	Routes,
	SlashCommandBuilder,
} from "discord.js";
import { Container } from "../container/container";
import { Logger } from "../logger";
import type { ComponentMetadata } from "../metadata/metadata-scanner";
import { MetadataScanner } from "../metadata/metadata-scanner";

interface CommandHandler {
	methodName: string | symbol;
	commandName: string;
	subcommandName?: string;
}

interface RegisteredCommand {
	data: SlashCommandBuilder;
	instance: unknown;
	handlers: CommandHandler[];
}

export class CommandLoader {
	private readonly logger = new Logger(CommandLoader.name);
	private commands = new Collection<string, RegisteredCommand>();
	private container: Container;

	constructor(
		private client: Client,
		container?: Container,
		scanner?: MetadataScanner,
	) {
		this.container = container || Container.getInstance();
		this.scanner = scanner || new MetadataScanner();
	}

	async loadCommands(components: ComponentMetadata[]): Promise<void> {
		const commandComponents = components.filter(
			(c) => c.type === "command",
		);

		for (const component of commandComponents) {
			const instance = this.container.resolve(component.target);
			const metadata = component.metadata;

			const commandName = metadata.name as string;
			const commandDescription = metadata.description as string;

			let command = new SlashCommandBuilder()
				.setName(commandName)
				.setDescription(commandDescription);

			if (metadata.dmPermission !== undefined) {
				command.setDMPermission(metadata.dmPermission as boolean);
			}

			if (metadata.defaultMemberPermissions !== undefined) {
				command.setDefaultMemberPermissions(
					metadata.defaultMemberPermissions as
						| string
						| number
						| bigint
						| null,
				);
			}

			if (metadata.nsfw !== undefined) {
				command.setNSFW(metadata.nsfw as boolean);
			}

			// Apply custom options builder if provided
			if (metadata.options && typeof metadata.options === "function") {
				command = metadata.options(command) as SlashCommandBuilder;
			}

			const commandHandlers: CommandHandler[] = (
				component.handlers || []
			).map((h) => ({
				methodName: h.methodName,
				commandName:
					(h as { commandName?: string }).commandName || "execute",
				subcommandName: (h as { subcommandName?: string })
					.subcommandName,
			}));

			this.commands.set(commandName, {
				data: command,
				instance,
				handlers: commandHandlers,
			});
		}

		this.registerClientHandler();
	}

	private registerClientHandler(): void {
		this.client.on("interactionCreate", async (interaction) => {
			if (!interaction.isChatInputCommand()) return;

			const command = this.commands.get(interaction.commandName);
			if (!command) return;

			try {
				// Check if command has subcommands
				let subcommandName: string | null = null;
				try {
					subcommandName = interaction.options.getSubcommand();
				} catch {
					// No subcommand, this is fine
				}

				// Find the appropriate handler
				let handler = null;

				if (subcommandName) {
					// First try to find a handler for the specific subcommand
					handler = command.handlers.find(
						(h) => h.subcommandName === subcommandName,
					);
				}

				// If no subcommand handler found, try the default handler
				if (!handler) {
					handler = command.handlers.find(
						(h) =>
							h.commandName === interaction.commandName ||
							h.commandName === "execute",
					);
				}

				type CommandInstance = Record<
					string | symbol,
					(args: {
						interaction: ChatInputCommandInteraction;
					}) => Promise<void>
				>;
				const commandInstance = command.instance as CommandInstance;

				if (handler && commandInstance[handler.methodName]) {
					const method = commandInstance[handler.methodName];
					if (typeof method === "function") {
						await method.call(commandInstance, { interaction });
					}
				} else if ("execute" in commandInstance) {
					await commandInstance.execute({ interaction });
				}
			} catch (error) {
				this.logger.error(
					`Error executing command ${interaction.commandName}:`,
					error instanceof Error ? error : String(error),
				);
				if (interaction.replied || interaction.deferred) {
					await interaction.followUp({
						content: "There was an error executing this command!",
						ephemeral: true,
					});
				} else {
					await interaction.reply({
						content: "There was an error executing this command!",
						ephemeral: true,
					});
				}
			}
		});
	}

	async deployCommands(
		token: string,
		clientId: string,
		guildId?: string,
	): Promise<void> {
		const rest = new REST({ version: "10" }).setToken(token);
		const commandData = Array.from(this.commands.values()).map((c) =>
			c.data.toJSON(),
		);

		try {
			if (guildId) {
				this.logger.info(
					`Started refreshing ${commandData.length} guild-specific (/) commands for guild ${guildId}.`,
				);
				await rest.put(
					Routes.applicationGuildCommands(clientId, guildId),
					{ body: commandData },
				);
				this.logger.info(
					`Successfully deployed ${commandData.length} guild-specific (/) commands.`,
				);
			} else {
				this.logger.info(
					`Started refreshing ${commandData.length} global (/) commands.`,
				);
				await rest.put(Routes.applicationCommands(clientId), {
					body: commandData,
				});
				this.logger.info(
					`Successfully deployed ${commandData.length} global (/) commands.`,
				);
				this.logger.info(
					"Note: Global commands may take up to 1 hour to propagate to all guilds.",
				);
			}
		} catch (error) {
			this.logger.error(
				"Error deploying commands:",
				error instanceof Error ? error : String(error),
			);
		}
	}

	getCommands(): Collection<string, RegisteredCommand> {
		return this.commands;
	}
}
