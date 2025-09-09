import "reflect-metadata";

export const INJECTABLE_METADATA = Symbol("injectable");
export const INJECT_METADATA = Symbol("inject");

export type Constructor<T = unknown> = new (...args: unknown[]) => T;
export type Token<T = unknown> = Constructor<T> | string | symbol;

export function Injectable(): ClassDecorator {
	return ((target: Constructor) => {
		Reflect.defineMetadata(INJECTABLE_METADATA, true, target);
		return target;
	}) as ClassDecorator;
}

export function Inject<T = unknown>(token?: Token<T>): ParameterDecorator {
	return (
		target: object,
		_propertyKey: string | symbol | undefined,
		parameterIndex: number,
	) => {
		const existingTokens: Token[] =
			Reflect.getMetadata(INJECT_METADATA, target) || [];
		const paramTypes: Constructor[] =
			Reflect.getMetadata("design:paramtypes", target) || [];
		const resolvedToken = token || paramTypes[parameterIndex];
		if (resolvedToken) {
			existingTokens[parameterIndex] = resolvedToken;
			Reflect.defineMetadata(INJECT_METADATA, existingTokens, target);
		}
	};
}
