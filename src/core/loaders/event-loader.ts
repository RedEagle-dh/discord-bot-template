import type { ClientEvents } from "discord.js";
import { Client } from "discord.js";
import { Container } from "../container/container";
import { Logger } from "../logger";
import type { ComponentMetadata } from "../metadata/metadata-scanner";
import { MetadataScanner } from "../metadata/metadata-scanner";

interface RegisteredEvent {
	instance: unknown;
	methodName: string | symbol;
	once: boolean;
}

export class EventLoader {
	private readonly logger = new Logger(EventLoader.name);
	private container: Container;
	private registeredEvents: Map<string, RegisteredEvent[]> = new Map();

	constructor(
		private client: Client,
		container?: Container,
		scanner?: MetadataScanner,
	) {
		this.container = container || Container.getInstance();
		this.scanner = scanner || new MetadataScanner();
	}

	async loadEvents(components: ComponentMetadata[]): Promise<void> {
		const eventComponents = components.filter((c) => c.type === "event");

		for (const component of eventComponents) {
			const instance = this.container.resolve(component.target);
			const handlers = component.handlers || [];

			for (const handler of handlers) {
				const eventName = handler.eventName as keyof ClientEvents;
				const methodName = handler.methodName;
				const once = (handler.once || false) as boolean;

				type EventHandlerInstance = Record<
					string | symbol,
					(...args: unknown[]) => unknown
				>;
				const eventHandler = (...args: unknown[]) => {
					try {
						const method = (instance as EventHandlerInstance)[
							methodName
						];
						if (typeof method === "function") {
							return method.call(instance, ...args);
						}
					} catch (error) {
						this.logger.error(
							`Error in event handler ${eventName}.${String(methodName)}:`,
							error instanceof Error ? error : String(error),
						);
					}
					return undefined;
				};

				if (once) {
					this.client.once(eventName, eventHandler);
				} else {
					this.client.on(eventName, eventHandler);
				}

				if (!this.registeredEvents.has(eventName)) {
					this.registeredEvents.set(eventName, []);
				}
				this.registeredEvents.get(eventName)?.push({
					instance,
					methodName,
					once,
				});

				this.logger.debug(
					`Registered event handler: ${eventName}.${String(methodName)} (once: ${once})`,
				);
			}
		}
	}

	getRegisteredEvents(): Map<string, RegisteredEvent[]> {
		return this.registeredEvents;
	}

	removeAllListeners(): void {
		for (const [eventName, _handlers] of this.registeredEvents) {
			this.client.removeAllListeners(eventName as keyof ClientEvents);
		}
		this.registeredEvents.clear();
	}
}
