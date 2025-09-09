import { Controller, Get } from "@core/decorators";
import { Logger } from "@core/logger";
import { PingService } from "./ping.service";

@Controller("ping")
export class PingController {
	private readonly logger = new Logger(PingController.name);

	constructor(private readonly pingService: PingService) {}

	@Get("/")
	getPing() {
		this.logger.debug("GET /ping");
		const uptime = this.pingService.getUptime();
		
		return {
			status: "ok",
			message: "pong",
			uptime: this.pingService.formatUptime(uptime),
			timestamp: new Date().toISOString(),
		};
	}

	@Get("/health")
	getHealth() {
		this.logger.debug("GET /ping/health");
		
		return {
			status: "healthy",
			uptime: this.pingService.getUptime(),
			memory: process.memoryUsage(),
			timestamp: new Date().toISOString(),
		};
	}
}