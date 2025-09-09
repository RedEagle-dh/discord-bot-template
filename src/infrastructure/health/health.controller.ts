import { Controller, Get } from "@core/decorators";
import { Logger } from "@core/logger";
import { PrismaService } from "../prisma/prisma.service";
import { RedisService } from "../redis/redis.service";

@Controller("health")
export class HealthController {
	private readonly logger = new Logger(HealthController.name);
	private readonly startTime = new Date();

	constructor(
		private readonly prisma: PrismaService,
		private readonly redis: RedisService,
	) {}

	@Get("/")
	async getHealth() {
		this.logger.debug("GET /health");
		
		const uptime = Math.floor((Date.now() - this.startTime.getTime()) / 1000);
		const memory = process.memoryUsage();
		
		return {
			status: "healthy",
			uptime,
			memory: {
				rss: `${Math.round(memory.rss / 1024 / 1024)}MB`,
				heapTotal: `${Math.round(memory.heapTotal / 1024 / 1024)}MB`,
				heapUsed: `${Math.round(memory.heapUsed / 1024 / 1024)}MB`,
			},
			timestamp: new Date().toISOString(),
		};
	}

	@Get("/ready")
	async getReadiness() {
		this.logger.debug("GET /health/ready");
		
		const checks = {
			api: true,
			database: false,
			redis: false,
		};

		// Check database connection
		try {
			checks.database = await this.prisma.healthCheck();
		} catch (error) {
			this.logger.error("Database health check failed:", error);
		}

		// Check Redis connection
		checks.redis = this.redis.isConnected();

		const isReady = Object.values(checks).every(check => check === true);
		
		return {
			ready: isReady,
			checks,
			timestamp: new Date().toISOString(),
		};
	}

	@Get("/live")
	getLiveness() {
		this.logger.debug("GET /health/live");
		
		return {
			alive: true,
			timestamp: new Date().toISOString(),
		};
	}

	@Get("/metrics")
	getMetrics() {
		this.logger.debug("GET /health/metrics");
		
		const uptime = Math.floor((Date.now() - this.startTime.getTime()) / 1000);
		const memory = process.memoryUsage();
		const cpuUsage = process.cpuUsage();
		
		return {
			uptime,
			memory: {
				rss: memory.rss,
				heapTotal: memory.heapTotal,
				heapUsed: memory.heapUsed,
				external: memory.external,
			},
			cpu: {
				user: cpuUsage.user,
				system: cpuUsage.system,
			},
			timestamp: new Date().toISOString(),
		};
	}
}