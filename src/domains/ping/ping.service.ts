import { Service } from "@core/decorators";
import { Logger } from "@core/logger";

@Service()
export class PingService {
	private readonly logger = new Logger(PingService.name);
	private startTime: Date;

	constructor() {
		this.startTime = new Date();
	}

	/**
	 * Get bot uptime in seconds
	 */
	getUptime(): number {
		return Math.floor((Date.now() - this.startTime.getTime()) / 1000);
	}

	/**
	 * Format uptime to human readable string
	 */
	formatUptime(seconds: number): string {
		const days = Math.floor(seconds / 86400);
		const hours = Math.floor((seconds % 86400) / 3600);
		const minutes = Math.floor((seconds % 3600) / 60);
		const secs = seconds % 60;

		const parts = [];
		if (days > 0) parts.push(`${days}d`);
		if (hours > 0) parts.push(`${hours}h`);
		if (minutes > 0) parts.push(`${minutes}m`);
		if (secs > 0 || parts.length === 0) parts.push(`${secs}s`);

		return parts.join(" ");
	}

	/**
	 * Calculate latency
	 */
	calculateLatency(startTime: number): number {
		return Date.now() - startTime;
	}
}