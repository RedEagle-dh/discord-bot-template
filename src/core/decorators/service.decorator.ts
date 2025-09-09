import "reflect-metadata";
import { Injectable } from "./injectable.decorator";

export const SERVICE_METADATA = Symbol("service");

export interface ServiceOptions {
	name?: string;
	scope?: "singleton" | "transient";
}

type Constructor = new (...args: unknown[]) => unknown;

export function Service(options?: ServiceOptions): ClassDecorator {
	return ((target: Constructor) => {
		Injectable()(target);
		Reflect.defineMetadata(
			SERVICE_METADATA,
			{ ...options, type: "service" },
			target,
		);
		return target;
	}) as ClassDecorator;
}
