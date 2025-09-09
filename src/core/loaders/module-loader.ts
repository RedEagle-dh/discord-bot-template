import * as fs from "node:fs";
import * as path from "node:path";
import { Client } from "discord.js";
import { Container } from "../container/container";
import { Logger } from "../logger";
import type { Constructor } from "../metadata/metadata-scanner";
import { MetadataScanner } from "../metadata/metadata-scanner";
import { CommandLoader } from "./command-loader";
import { EventLoader } from "./event-loader";

export interface ModuleLoaderOptions {
	domainsPath?: string;
	client: Client;
	container?: Container;
	scanner?: MetadataScanner;
}

export class ModuleLoader {
	private readonly logger = new Logger(ModuleLoader.name);
	private container: Container;
	private scanner: MetadataScanner;
	private commandLoader: CommandLoader;
	private eventLoader: EventLoader;
	private loadedModules: Set<string> = new Set();

	constructor(private options: ModuleLoaderOptions) {
		this.container = options.container || Container.getInstance();
		this.scanner = options.scanner || new MetadataScanner();
		this.commandLoader = new CommandLoader(
			options.client,
			this.container,
			this.scanner,
		);
		this.eventLoader = new EventLoader(
			options.client,
			this.container,
			this.scanner,
		);
	}

	async loadModules(): Promise<void> {
		const domainsPath =
			this.options.domainsPath || path.join(process.cwd(), "src");

		// Scan both domains and events directories
		await this.scanDirectory(domainsPath);

		// Also scan events directory if it exists
		const eventsPath = path.join(path.dirname(domainsPath), "events");
		if (fs.existsSync(eventsPath)) {
			await this.scanDirectory(eventsPath);
		}

		// Also scan infrastructure directory for services
		const infrastructurePath = path.join(
			path.dirname(domainsPath),
			"infrastructure",
		);
		if (fs.existsSync(infrastructurePath)) {
			await this.scanDirectory(infrastructurePath);
		}

		const components = Array.from(this.scanner.getComponents().values());

		// Register all components in the container
		for (const component of components) {
			this.container.register(component.target);
		}

		// Load commands and events
		await this.commandLoader.loadCommands(components);
		await this.eventLoader.loadEvents(components);

		this.logger.info(`Loaded ${this.loadedModules.size} modules`);
		this.logger.info(`Registered ${components.length} components`);
		this.logger.info(
			`Commands loaded: ${this.commandLoader.getCommands().size}`,
		);
		this.logger.info(
			`Event handlers registered: ${this.eventLoader.getRegisteredEvents().size}`,
		);
	}

	private async scanDirectory(dirPath: string): Promise<void> {
		if (!fs.existsSync(dirPath)) {
			return;
		}

		const entries = fs.readdirSync(dirPath, { withFileTypes: true });

		for (const entry of entries) {
			const fullPath = path.join(dirPath, entry.name);

			if (entry.isDirectory()) {
				await this.scanDirectory(fullPath);
			} else if (entry.isFile() && this.isModuleFile(entry.name)) {
				await this.loadModule(fullPath);
			}
		}
	}

	private isModuleFile(fileName: string): boolean {
		const patterns = [
			".service.ts",
			".service.js",
			".controller.ts",
			".controller.js",
			".command.ts",
			".command.js",
			".event.ts",
			".event.js",
		];

		return patterns.some((pattern) => fileName.endsWith(pattern));
	}

	private async loadModule(modulePath: string): Promise<void> {
		try {
			const module = await import(modulePath);

			for (const exportedItem of Object.values(module)) {
				if (
					typeof exportedItem === "function" &&
					exportedItem.prototype
				) {
					const metadata = this.scanner.scanClass(
						exportedItem as Constructor,
					);
					if (metadata) {
						// Register the class with the container
						this.container.register(exportedItem as Constructor);
						this.loadedModules.add(modulePath);
						this.logger.debug(
							`Loaded ${metadata.type}: ${(exportedItem as Constructor).name} from ${path.basename(modulePath)}`,
						);
					}
				}
			}
		} catch (error) {
			this.logger.error(
				`Failed to load module ${modulePath}:`,
				error instanceof Error ? error.message : String(error),
			);
			// Continue loading other modules even if one fails
		}
	}

	getCommandLoader(): CommandLoader {
		return this.commandLoader;
	}

	getEventLoader(): EventLoader {
		return this.eventLoader;
	}

	getContainer(): Container {
		return this.container;
	}

	getScanner(): MetadataScanner {
		return this.scanner;
	}
}
