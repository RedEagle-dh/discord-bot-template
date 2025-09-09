import { Client, GatewayIntentBits } from "discord.js";
import { Container } from "@core/container";
import { ModuleLoader } from "@core/loaders/module-loader";
import { CommandLoader } from "@core/loaders/command-loader";
import { EventLoader } from "@core/loaders/event-loader";
import { Logger } from "@core/logger";
import { ApiService } from "@infrastructure/api/api.service";
import { env } from "./env";

const logger = new Logger("Main");

async function bootstrap() {
	try {
		logger.info("Starting Discord bot...");

		// Create Discord client
		const client = new Client({
			intents: [
				GatewayIntentBits.Guilds,
				GatewayIntentBits.GuildMessages,
				GatewayIntentBits.MessageContent,
				GatewayIntentBits.GuildMembers,
				GatewayIntentBits.GuildVoiceStates,
			],
		});

		// Register client in container
		Container.set(Client, client);

		// Load all modules (services, commands, events, controllers)
		const moduleLoader = new ModuleLoader();
		await moduleLoader.load();

		// Load and register commands
		const commandLoader = new CommandLoader(client);
		await commandLoader.load();

		// Load and register events
		const eventLoader = new EventLoader(client);
		await eventLoader.load();

		// Start API server if PORT is configured
		if (env.PORT) {
			const apiService = Container.get(ApiService);
			if (apiService) {
				await apiService.start(env.PORT);
				logger.info(`API server started on port ${env.PORT}`);
			}
		}

		// Login to Discord
		await client.login(env.DISCORD_TOKEN);

		// Handle graceful shutdown
		process.on("SIGINT", async () => {
			logger.info("Received SIGINT, shutting down gracefully...");
			await shutdown(client);
		});

		process.on("SIGTERM", async () => {
			logger.info("Received SIGTERM, shutting down gracefully...");
			await shutdown(client);
		});

	} catch (error) {
		logger.error("Failed to start bot:", error);
		process.exit(1);
	}
}

async function shutdown(client: Client) {
	try {
		// Stop API server
		const apiService = Container.get(ApiService);
		if (apiService?.isRunning()) {
			await apiService.stop();
		}

		// Destroy Discord client
		client.destroy();

		logger.info("Shutdown complete");
		process.exit(0);
	} catch (error) {
		logger.error("Error during shutdown:", error);
		process.exit(1);
	}
}

// Start the bot
bootstrap();