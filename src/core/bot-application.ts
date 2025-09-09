import "reflect-metadata";
import { Client, GatewayIntentBits, Partials } from "discord.js";
import type { Env } from "../env";
import { Container, type Token } from "./container/container";
import { ModuleLoader } from "./loaders/module-loader";
import { Logger } from "./logger";
import { MetadataScanner } from "./metadata/metadata-scanner";

export interface BotApplicationOptions {
	token: string;
	clientId: string;
	guildId?: string;
	intents?: GatewayIntentBits[];
	partials?: Partials[];
	domainsPath?: string;
	env?: Env;
}

export class BotApplication {
	private readonly logger = new Logger(BotApplication.name);
	private client: Client;
	private container: Container;
	private scanner: MetadataScanner;
	private moduleLoader: ModuleLoader;
	private isInitialized = false;

	constructor(private options: BotApplicationOptions) {
		this.client = new Client({
			intents: options.intents || [
				GatewayIntentBits.Guilds,
				GatewayIntentBits.GuildMessages,
				GatewayIntentBits.MessageContent,
				GatewayIntentBits.GuildMembers,
				GatewayIntentBits.GuildVoiceStates,
			],
			partials: options.partials || [
				Partials.Channel,
				Partials.Message,
				Partials.User,
				Partials.GuildMember,
			],
		});

		this.container = Container.getInstance();
		this.scanner = MetadataScanner.getInstance();
		this.moduleLoader = new ModuleLoader({
			client: this.client,
			container: this.container,
			scanner: this.scanner,
			domainsPath: options.domainsPath,
		});
	}

	async initialize(): Promise<void> {
		if (this.isInitialized) {
			throw new Error("Bot application is already initialized");
		}

		this.logger.info("Initializing bot application...");

		// Register core services as singletons
		this.container.register({
			provide: Container,
			useValue: this.container,
		});
		this.container.register({
			provide: MetadataScanner,
			useValue: this.scanner,
		});

		// Register PrismaService
		const { PrismaService } = await import(
			"../infrastructure/prisma/prisma.service"
		);
		this.container.register(PrismaService);
		const prismaInstance = this.container.resolve(PrismaService);
		await prismaInstance.onModuleInit();

		// Register API service if PORT is configured
		if (this.options.env?.PORT) {
			const { ApiService } = await import("../api/api.service");
			this.container.register({
				provide: ApiService as unknown as Token,
				useFactory: () => new ApiService(this.container, this.scanner),
			});
		}

		// Load all modules
		await this.moduleLoader.loadModules();

		// Deploy commands
		const commandLoader = this.moduleLoader.getCommandLoader();

		// Deploy to specific guild or globally
		if (this.options.guildId) {
			await commandLoader.deployCommands(
				this.options.token,
				this.options.clientId,
				this.options.guildId,
			);
		} else {
			await commandLoader.deployCommands(
				this.options.token,
				this.options.clientId,
			);
		}

		// Start API server if configured
		if (this.options.env?.PORT) {
			const { ApiService } = await import("../api/api.service");
			const apiService = this.container.resolve(
				ApiService as unknown as Token,
			) as InstanceType<typeof ApiService>;
			await apiService.startApiServer();
		}

		this.isInitialized = true;
		this.logger.info("Bot application initialized successfully");
	}

	async start(): Promise<void> {
		if (!this.isInitialized) {
			await this.initialize();
		}

		this.logger.info("Starting bot application...");
		await this.client.login(this.options.token);
	}

	async stop(): Promise<void> {
		this.logger.info("Stopping bot application...");

		// Stop API server if running
		if (this.options.env?.PORT) {
			try {
				const { ApiService } = await import("../api/api.service");
				const apiService = this.container.resolve(
					ApiService as unknown as Token,
				) as InstanceType<typeof ApiService>;
				await apiService.stopApiServer();
			} catch (error) {
				this.logger.error(
					"Error stopping API server:",
					error instanceof Error ? error : String(error),
				);
			}
		}

		// Remove all event listeners
		const eventLoader = this.moduleLoader.getEventLoader();
		eventLoader.removeAllListeners();

		// Destroy client
		await this.client.destroy();

		// Clear container
		this.container.clear();

		this.isInitialized = false;
		this.logger.info("Bot application stopped");
	}

	getClient(): Client {
		return this.client;
	}

	getContainer(): Container {
		return this.container;
	}

	getModuleLoader(): ModuleLoader {
		return this.moduleLoader;
	}
}
