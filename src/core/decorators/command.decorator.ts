import "reflect-metadata";
import {
	ChatInputCommandInteraction,
	SlashCommandBuilder,
	SlashCommandSubcommandsOnlyBuilder,
} from "discord.js";
import { Injectable } from "./injectable.decorator";

export const COMMAND_METADATA = Symbol("command");
export const COMMAND_HANDLER_METADATA = Symbol("command:handler");

export type CommandOptionsBuilder = (
	builder: SlashCommandBuilder,
) => SlashCommandBuilder | SlashCommandSubcommandsOnlyBuilder;

export interface CommandOptions {
	name: string;
	description: string;
	dmPermission?: boolean;
	defaultMemberPermissions?: string | number | bigint | null;
	nsfw?: boolean;
	options?: CommandOptionsBuilder;
}

type Constructor = new (...args: unknown[]) => unknown;

export function Command(options: CommandOptions): ClassDecorator {
	return ((target: Constructor) => {
		Injectable()(target);
		Reflect.defineMetadata(
			COMMAND_METADATA,
			{ ...options, type: "command" },
			target,
		);
		return target;
	}) as ClassDecorator;
}

interface CommandHandlerMetadata {
	methodName: string | symbol;
	commandName: string;
	subcommandName?: string;
}

export function CommandHandler(commandName?: string): MethodDecorator {
	return (
		target: object,
		propertyKey: string | symbol,
		descriptor: PropertyDescriptor,
	) => {
		const handlers: CommandHandlerMetadata[] =
			Reflect.getMetadata(COMMAND_HANDLER_METADATA, target.constructor) ||
			[];

		// Parse command:subcommand syntax
		let parsedCommandName = commandName || propertyKey.toString();
		let subcommandName: string | undefined;

		if (commandName?.includes(":")) {
			const parts = commandName.split(":");
			parsedCommandName = parts[0] || propertyKey.toString();
			subcommandName = parts[1];
		}

		handlers.push({
			methodName: propertyKey,
			commandName: parsedCommandName,
			subcommandName,
		});
		Reflect.defineMetadata(
			COMMAND_HANDLER_METADATA,
			handlers,
			target.constructor,
		);
		return descriptor;
	};
}

export interface CommandContext {
	interaction: ChatInputCommandInteraction;
	args?: Record<string, unknown>;
}
