import "reflect-metadata";
import { Injectable } from "./injectable.decorator";

export const CONTROLLER_METADATA = Symbol("controller");

export interface ControllerOptions {
	prefix?: string;
}

type Constructor = new (...args: unknown[]) => unknown;

export function Controller(
	prefix?: string | ControllerOptions,
): ClassDecorator {
	return ((target: Constructor) => {
		Injectable()(target);
		const options = typeof prefix === "string" ? { prefix } : prefix || {};
		Reflect.defineMetadata(
			CONTROLLER_METADATA,
			{ ...options, type: "controller" },
			target,
		);
		return target;
	}) as ClassDecorator;
}
