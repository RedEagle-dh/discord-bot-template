import "reflect-metadata";
import {
	COMMAND_HANDLER_METADATA,
	COMMAND_METADATA,
	CONTROLLER_METADATA,
	EVENT_HANDLER_METADATA,
	EVENT_METADATA,
	INJECTABLE_METADATA,
	SERVICE_METADATA,
} from "../decorators";

export type Constructor<T = unknown> = new (...args: unknown[]) => T;

export interface BaseMetadata {
	type: string;
	[key: string]: unknown;
}

export interface Handler {
	methodName: string | symbol;
	[key: string]: unknown;
}

export interface ComponentMetadata {
	type: "service" | "controller" | "command" | "event";
	target: Constructor;
	metadata: BaseMetadata;
	handlers?: Handler[];
}

export class MetadataScanner {
	private static instance: MetadataScanner;
	private components: Map<Constructor, ComponentMetadata> = new Map();

	static getInstance(): MetadataScanner {
		if (!MetadataScanner.instance) {
			MetadataScanner.instance = new MetadataScanner();
		}
		return MetadataScanner.instance;
	}

	scanClass(target: Constructor): ComponentMetadata | null {
		if (!Reflect.hasMetadata(INJECTABLE_METADATA, target)) {
			return null;
		}

		let metadata: ComponentMetadata | null = null;

		if (Reflect.hasMetadata(SERVICE_METADATA, target)) {
			metadata = {
				type: "service",
				target,
				metadata: Reflect.getMetadata(SERVICE_METADATA, target),
			};
		} else if (Reflect.hasMetadata(CONTROLLER_METADATA, target)) {
			metadata = {
				type: "controller",
				target,
				metadata: Reflect.getMetadata(CONTROLLER_METADATA, target),
			};
		} else if (Reflect.hasMetadata(COMMAND_METADATA, target)) {
			metadata = {
				type: "command",
				target,
				metadata: Reflect.getMetadata(COMMAND_METADATA, target),
				handlers:
					Reflect.getMetadata(COMMAND_HANDLER_METADATA, target) || [],
			};
		} else if (Reflect.hasMetadata(EVENT_METADATA, target)) {
			metadata = {
				type: "event",
				target,
				metadata: Reflect.getMetadata(EVENT_METADATA, target),
				handlers:
					Reflect.getMetadata(EVENT_HANDLER_METADATA, target) || [],
			};
		}

		if (metadata) {
			this.components.set(target, metadata);
		}

		return metadata;
	}

	getComponents(): Map<Constructor, ComponentMetadata> {
		return this.components;
	}

	getComponentsByType(type: ComponentMetadata["type"]): ComponentMetadata[] {
		return Array.from(this.components.values()).filter(
			(c) => c.type === type,
		);
	}
}
