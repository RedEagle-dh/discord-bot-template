import "reflect-metadata";
import { INJECT_METADATA } from "../decorators";

export type Token<T = unknown> =
	| (new (
			...args: unknown[]
	  ) => T)
	| (abstract new (
			...args: unknown[]
	  ) => T)
	| string
	| symbol;

export type ClassConstructor<T = unknown> = new (...args: unknown[]) => T;

export interface Provider<T = unknown> {
	provide: Token<T>;
	useClass?: ClassConstructor<T>;
	useValue?: T;
	useFactory?: (...args: unknown[]) => T;
	deps?: Token[];
}

export class Container {
	private static instance: Container;
	private providers = new Map<Token, Provider>();
	private instances = new Map<Token, unknown>();

	constructor() {
		// Register the container itself
		this.instances.set(Container, this);
	}

	static getInstance(): Container {
		if (!Container.instance) {
			Container.instance = new Container();
		}
		return Container.instance;
	}

	register<T>(provider: Provider<T> | ClassConstructor<T>): void {
		if (typeof provider === "function") {
			this.providers.set(provider, {
				provide: provider,
				useClass: provider,
			});
		} else {
			this.providers.set(provider.provide, provider);
		}
	}

	resolve<T>(token: Token<T>): T {
		if (this.instances.has(token)) {
			return this.instances.get(token) as T;
		}

		const provider = this.providers.get(token) as Provider<T> | undefined;
		if (!provider) {
			const tokenName =
				typeof token === "function" ? token.name : String(token);
			throw new Error(`No provider found for ${tokenName}`);
		}

		let instance: T;

		if (provider.useValue !== undefined) {
			instance = provider.useValue;
		} else if (provider.useFactory) {
			const deps = this.resolveDependencies(provider.deps || []);
			instance = provider.useFactory(...deps);
		} else if (provider.useClass) {
			const Target = provider.useClass;
			const deps = this.resolveDependencies(
				this.getConstructorDependencies(Target),
			);
			instance = new Target(...deps);
		} else {
			throw new Error("Invalid provider configuration");
		}

		this.instances.set(token, instance);
		return instance;
	}

	private getConstructorDependencies(target: ClassConstructor): Token[] {
		const paramTypes: Token[] =
			Reflect.getMetadata("design:paramtypes", target) || [];
		const injectedTokens: Token[] =
			Reflect.getMetadata(INJECT_METADATA, target) || [];

		return paramTypes.map((type: Token, index: number) => {
			// Skip Object type (happens when TypeScript can't determine the type)
			if (type === Object) {
				throw new Error(
					`Cannot resolve dependency at index ${index} for ${target.name}. ` +
						`The type might be imported as 'type' only or is circular. ` +
						`Consider using @Inject() decorator.`,
				);
			}
			return injectedTokens[index] || type;
		});
	}

	private resolveDependencies(deps: Token[]): unknown[] {
		return deps.map((dep) => this.resolve(dep));
	}

	clear(): void {
		this.providers.clear();
		this.instances.clear();
	}
}
