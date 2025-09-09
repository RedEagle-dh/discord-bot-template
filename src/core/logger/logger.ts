import pino, { type Logger as PinoLogger } from "pino";

export interface LoggerOptions {
	context?: string;
	level?: string;
	isDevelopment?: boolean;
}

export class Logger {
	private static pinoInstance: PinoLogger;
	private static defaultOptions: LoggerOptions = {
		level: "info",
		isDevelopment: process.env.NODE_ENV === "development",
	};
	private context?: string;

	constructor(context?: string) {
		this.context = context;

		// Initialize pino instance if not already created
		if (!Logger.pinoInstance) {
			Logger.initializePino(Logger.defaultOptions);
		}
	}

	static configure(options: LoggerOptions): void {
		Logger.defaultOptions = { ...Logger.defaultOptions, ...options };
		Logger.initializePino(Logger.defaultOptions);
	}

	private static initializePino(options: LoggerOptions): void {
		Logger.pinoInstance = pino({
			level: options.level || "info",
			transport: options.isDevelopment
				? {
						target: "pino-pretty",
						options: {
							colorize: true,
							translateTime: "SYS:standard",
							ignore: "pid,hostname,context",
							messageFormat: "{msg}",
						},
					}
				: undefined,
			formatters: {
				bindings: () => ({}),
			},
			base: {
				env: options.isDevelopment ? "development" : "production",
			},
		});
	}

	private getLogger() {
		return this.context
			? Logger.pinoInstance.child({ context: this.context })
			: Logger.pinoInstance;
	}

	private formatMessage(message: string): string {
		return this.context ? `[${this.context}] ${message}` : message;
	}

	// biome-ignore lint/suspicious/noExplicitAny: Logger needs any
	log(message: string, ...args: any[]): void {
		this.info(message, ...args);
	}

	// biome-ignore lint/suspicious/noExplicitAny: Logger needs any
	info(message: string, ...args: any[]): void {
		const logger = this.getLogger();
		if (args.length > 0) {
			logger.info({ data: args }, this.formatMessage(message));
		} else {
			logger.info(this.formatMessage(message));
		}
	}

	// biome-ignore lint/suspicious/noExplicitAny: Logger needs any
	error(message: string, trace?: string | Error, ...args: any[]): void {
		const logger = this.getLogger();
		const errorObj = trace instanceof Error ? trace : { trace };

		if (args.length > 0) {
			logger.error(
				{ err: errorObj, data: args },
				this.formatMessage(message),
			);
		} else {
			logger.error({ err: errorObj }, this.formatMessage(message));
		}
	}

	// biome-ignore lint/suspicious/noExplicitAny: Logger needs any
	warn(message: string, ...args: any[]): void {
		const logger = this.getLogger();
		if (args.length > 0) {
			logger.warn({ data: args }, this.formatMessage(message));
		} else {
			logger.warn(this.formatMessage(message));
		}
	}

	// biome-ignore lint/suspicious/noExplicitAny: Logger needs any
	debug(message: string, ...args: any[]): void {
		const logger = this.getLogger();
		if (args.length > 0) {
			logger.debug({ data: args }, this.formatMessage(message));
		} else {
			logger.debug(this.formatMessage(message));
		}
	}

	// biome-ignore lint/suspicious/noExplicitAny: Logger needs any
	verbose(message: string, ...args: any[]): void {
		const logger = this.getLogger();
		if (args.length > 0) {
			logger.trace({ data: args }, this.formatMessage(message));
		} else {
			logger.trace(this.formatMessage(message));
		}
	}

	// biome-ignore lint/suspicious/noExplicitAny: Logger needs any
	fatal(message: string, trace?: string | Error, ...args: any[]): void {
		const logger = this.getLogger();
		const errorObj = trace instanceof Error ? trace : { trace };

		if (args.length > 0) {
			logger.fatal(
				{ err: errorObj, data: args },
				this.formatMessage(message),
			);
		} else {
			logger.fatal({ err: errorObj }, this.formatMessage(message));
		}
	}

	setContext(context: string): void {
		this.context = context;
	}

	static setLogLevel(level: string): void {
		if (Logger.pinoInstance) {
			Logger.pinoInstance.level = level;
		}
	}

	static flush(): void {
		if (Logger.pinoInstance) {
			Logger.pinoInstance.flush();
		}
	}
}
