import { Service } from "@core/decorators";
import { Logger } from "@core/logger";
import { PrismaClient } from "@prisma/client";

@Service()
export class PrismaService extends PrismaClient {
	private readonly logger = new Logger(PrismaService.name);

	constructor() {
		super({
			log: [
				{ level: "query", emit: "event" },
				{ level: "error", emit: "event" },
				{ level: "warn", emit: "event" },
			],
		});

		this.setupLogging();
	}

	async onModuleInit(): Promise<void> {
		await this.$connect();
		this.logger.info("Prisma connected to database");
	}

	async onModuleDestroy(): Promise<void> {
		await this.$disconnect();
		this.logger.info("Prisma disconnected from database");
	}

	private setupLogging(): void {
		// @ts-ignore - Prisma event types
		this.$on("query", (e) => {
			this.logger.debug(`Query: ${e.query} - Duration: ${e.duration}ms`);
		});

		// @ts-ignore - Prisma event types
		this.$on("error", (e) => {
			this.logger.error(`Database error: ${e.message}`);
		});

		// @ts-ignore - Prisma event types
		this.$on("warn", (e) => {
			this.logger.warn(`Database warning: ${e.message}`);
		});
	}

	/**
	 * Health check for database connection
	 */
	async healthCheck(): Promise<boolean> {
		try {
			await this.$queryRaw`SELECT 1`;
			return true;
		} catch (error) {
			this.logger.error("Database health check failed:", error);
			return false;
		}
	}
}