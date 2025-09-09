import "reflect-metadata";

export const ROUTE_METADATA = Symbol("route");
export const ROUTE_PREFIX_METADATA = Symbol("route:prefix");

export type HttpMethod =
	| "GET"
	| "POST"
	| "PUT"
	| "DELETE"
	| "PATCH"
	| "OPTIONS"
	| "HEAD";

export interface RouteMetadata {
	path: string;
	method: HttpMethod;
	methodName: string | symbol;
}

function createMethodDecorator(method: HttpMethod) {
	return (path = "/"): MethodDecorator => {
		return (
			target: object,
			propertyKey: string | symbol,
			descriptor: PropertyDescriptor,
		) => {
			const routes: RouteMetadata[] =
				Reflect.getMetadata(ROUTE_METADATA, target.constructor) || [];
			routes.push({
				path,
				method,
				methodName: propertyKey,
			});
			Reflect.defineMetadata(ROUTE_METADATA, routes, target.constructor);
			return descriptor;
		};
	};
}

export const Get = createMethodDecorator("GET");
export const Post = createMethodDecorator("POST");
export const Put = createMethodDecorator("PUT");
export const Delete = createMethodDecorator("DELETE");
export const Patch = createMethodDecorator("PATCH");
export const Options = createMethodDecorator("OPTIONS");
export const Head = createMethodDecorator("HEAD");

// Generic Route decorator for specifying method and path
export function Route(method: HttpMethod, path = "/"): MethodDecorator {
	return (
		target: object,
		propertyKey: string | symbol,
		descriptor: PropertyDescriptor,
	) => {
		const routes: RouteMetadata[] =
			Reflect.getMetadata(ROUTE_METADATA, target.constructor) || [];
		routes.push({
			path,
			method,
			methodName: propertyKey,
		});
		Reflect.defineMetadata(ROUTE_METADATA, routes, target.constructor);
		return descriptor;
	};
}
