import { Service } from "@core/decorators";
import { Logger } from "@core/logger";
import { Container } from "@core/container";
import type { Controller as ControllerType } from "@core/decorators/controller.decorator";

@Service()
export class ApiService {
	private readonly logger = new Logger(ApiService.name);
	private server: ReturnType<typeof Bun.serve> | null = null;
	private controllers: Map<string, ControllerType> = new Map();

	constructor() {}

	/**
	 * Start the API server
	 */
	async start(port: number = 3001): Promise<void> {
		if (this.server) {
			this.logger.warn("API server is already running");
			return;
		}

		this.registerControllers();

		this.server = Bun.serve({
			port,
			fetch: this.handleRequest.bind(this),
			error: this.handleError.bind(this),
		});

		this.logger.info(`API server started on port ${port}`);
	}

	/**
	 * Register all controllers from the container
	 */
	private registerControllers(): void {
		const controllerMetadata = Container.getControllers();
		
		for (const [path, metadata] of controllerMetadata) {
			const instance = Container.get(metadata.target);
			if (instance) {
				this.controllers.set(path, instance as ControllerType);
				this.logger.debug(`Registered controller: ${path}`);
			}
		}
	}

	/**
	 * Handle incoming HTTP requests
	 */
	private async handleRequest(req: Request): Promise<Response> {
		const url = new URL(req.url);
		const method = req.method.toUpperCase();
		const pathname = url.pathname;

		this.logger.debug(`${method} ${pathname}`);

		// Find matching route
		for (const [basePath, controller] of this.controllers) {
			if (pathname.startsWith(`/${basePath}`)) {
				const routes = Container.getRoutes(controller.constructor);
				
				for (const route of routes) {
					const routePath = `/${basePath}${route.path === "/" ? "" : route.path}`;
					
					if (this.matchRoute(pathname, routePath) && route.method === method) {
						try {
							// Call the route handler
							const handler = (controller as any)[route.propertyKey];
							const result = await handler.call(controller, req);
							
							// Return JSON response
							return new Response(JSON.stringify(result), {
								status: 200,
								headers: {
									"Content-Type": "application/json",
									"Access-Control-Allow-Origin": "*",
								},
							});
						} catch (error) {
							this.logger.error(`Error handling ${method} ${pathname}:`, error);
							return this.errorResponse(500, "Internal Server Error");
						}
					}
				}
			}
		}

		// Handle CORS preflight
		if (method === "OPTIONS") {
			return new Response(null, {
				status: 204,
				headers: {
					"Access-Control-Allow-Origin": "*",
					"Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
					"Access-Control-Allow-Headers": "Content-Type, Authorization",
				},
			});
		}

		// No route found
		return this.errorResponse(404, "Not Found");
	}

	/**
	 * Match a pathname against a route pattern
	 */
	private matchRoute(pathname: string, pattern: string): boolean {
		// Simple exact match for now
		// Could be extended to support path parameters
		return pathname === pattern;
	}

	/**
	 * Handle server errors
	 */
	private handleError(error: Error): Response {
		this.logger.error("Server error:", error);
		return this.errorResponse(500, "Internal Server Error");
	}

	/**
	 * Create an error response
	 */
	private errorResponse(status: number, message: string): Response {
		return new Response(
			JSON.stringify({ error: message, status }),
			{
				status,
				headers: {
					"Content-Type": "application/json",
					"Access-Control-Allow-Origin": "*",
				},
			}
		);
	}

	/**
	 * Stop the API server
	 */
	async stop(): Promise<void> {
		if (this.server) {
			this.server.stop();
			this.server = null;
			this.logger.info("API server stopped");
		}
	}

	/**
	 * Check if the server is running
	 */
	isRunning(): boolean {
		return this.server !== null;
	}
}