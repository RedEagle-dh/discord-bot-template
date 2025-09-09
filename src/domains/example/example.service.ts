import { Service } from "@core/decorators";
import { Logger } from "@core/logger";
import { PrismaService } from "../../infrastructure/prisma/prisma.service";
import { RedisService } from "../../infrastructure/redis/redis.service";

interface ExampleData {
	id: string;
	name: string;
	value: number;
	createdAt: Date;
}

@Service()
export class ExampleService {
	private readonly logger = new Logger(ExampleService.name);
	private inMemoryStore: Map<string, ExampleData> = new Map();

	constructor(
		private readonly prisma: PrismaService,
		private readonly redis: RedisService,
	) {
		this.logger.info("ExampleService initialized");
	}

	/**
	 * Create a new example data entry
	 */
	async create(name: string, value: number): Promise<ExampleData> {
		const id = this.generateId();
		const data: ExampleData = {
			id,
			name,
			value,
			createdAt: new Date(),
		};

		// Store in memory
		this.inMemoryStore.set(id, data);

		// Cache in Redis for 1 hour
		if (this.redis.isConnected()) {
			await this.cacheData(id, data);
		}

		this.logger.info(`Created example data: ${id}`);
		return data;
	}

	/**
	 * Get example data by ID
	 */
	async getById(id: string): Promise<ExampleData | null> {
		// Check cache first
		if (this.redis.isConnected()) {
			const cached = await this.getCachedData(id);
			if (cached) {
				this.logger.debug(`Cache hit for ${id}`);
				return cached;
			}
		}

		// Check memory store
		const data = this.inMemoryStore.get(id);
		if (data) {
			// Re-cache if found
			if (this.redis.isConnected()) {
				await this.cacheData(id, data);
			}
			return data;
		}

		return null;
	}

	/**
	 * Get all example data
	 */
	async getAll(): Promise<ExampleData[]> {
		return Array.from(this.inMemoryStore.values());
	}

	/**
	 * Update example data
	 */
	async update(id: string, name?: string, value?: number): Promise<ExampleData | null> {
		const existing = this.inMemoryStore.get(id);
		if (!existing) {
			return null;
		}

		const updated: ExampleData = {
			...existing,
			name: name ?? existing.name,
			value: value ?? existing.value,
		};

		this.inMemoryStore.set(id, updated);

		// Update cache
		if (this.redis.isConnected()) {
			await this.cacheData(id, updated);
		}

		this.logger.info(`Updated example data: ${id}`);
		return updated;
	}

	/**
	 * Delete example data
	 */
	async delete(id: string): Promise<boolean> {
		const deleted = this.inMemoryStore.delete(id);

		// Remove from cache
		if (this.redis.isConnected() && deleted) {
			await this.removeCachedData(id);
		}

		if (deleted) {
			this.logger.info(`Deleted example data: ${id}`);
		}

		return deleted;
	}

	/**
	 * Get statistics
	 */
	getStatistics() {
		const allData = Array.from(this.inMemoryStore.values());
		
		if (allData.length === 0) {
			return {
				count: 0,
				totalValue: 0,
				averageValue: 0,
				minValue: 0,
				maxValue: 0,
			};
		}

		const values = allData.map(d => d.value);
		
		return {
			count: allData.length,
			totalValue: values.reduce((sum, v) => sum + v, 0),
			averageValue: values.reduce((sum, v) => sum + v, 0) / values.length,
			minValue: Math.min(...values),
			maxValue: Math.max(...values),
		};
	}

	/**
	 * Generate a unique ID
	 */
	private generateId(): string {
		return `ex_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
	}

	/**
	 * Cache data in Redis
	 */
	private async cacheData(id: string, data: ExampleData): Promise<void> {
		try {
			// Using a simple key-value approach
			// In a real app, you might want to use Redis client directly
			// This is just an example of how services can work together
			const key = `example:${id}`;
			const value = JSON.stringify(data);
			// Note: This would need a generic cache method in RedisService
			// For now, we'll just log it
			this.logger.debug(`Would cache ${key} in Redis`);
		} catch (error) {
			this.logger.error("Failed to cache data:", error);
		}
	}

	/**
	 * Get cached data from Redis
	 */
	private async getCachedData(id: string): Promise<ExampleData | null> {
		try {
			// This would retrieve from Redis
			// For template purposes, returning null
			return null;
		} catch (error) {
			this.logger.error("Failed to get cached data:", error);
			return null;
		}
	}

	/**
	 * Remove cached data from Redis
	 */
	private async removeCachedData(id: string): Promise<void> {
		try {
			const key = `example:${id}`;
			this.logger.debug(`Would remove ${key} from Redis`);
		} catch (error) {
			this.logger.error("Failed to remove cached data:", error);
		}
	}
}