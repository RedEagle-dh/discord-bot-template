import "reflect-metadata";
import type { ClientEvents } from "discord.js";
import { Injectable } from "./injectable.decorator";

export const EVENT_METADATA = Symbol("event");
export const EVENT_HANDLER_METADATA = Symbol("event:handler");

export interface EventOptions {
	name?: string;
}

type Constructor = new (...args: unknown[]) => unknown;

export function Event(options?: EventOptions): ClassDecorator {
	return ((target: Constructor) => {
		Injectable()(target);
		Reflect.defineMetadata(
			EVENT_METADATA,
			{ ...options, type: "event" },
			target,
		);
		return target;
	}) as ClassDecorator;
}

interface EventHandlerMetadata {
	methodName: string | symbol;
	eventName: keyof ClientEvents;
	once: boolean;
}

export function EventHandler<K extends keyof ClientEvents>(
	eventName: K,
	options?: { once?: boolean },
): MethodDecorator {
	return (
		target: object,
		propertyKey: string | symbol,
		descriptor: PropertyDescriptor,
	) => {
		const handlers: EventHandlerMetadata[] =
			Reflect.getMetadata(EVENT_HANDLER_METADATA, target.constructor) ||
			[];
		handlers.push({
			methodName: propertyKey,
			eventName,
			once: options?.once || false,
		});
		Reflect.defineMetadata(
			EVENT_HANDLER_METADATA,
			handlers,
			target.constructor,
		);
		return descriptor;
	};
}
