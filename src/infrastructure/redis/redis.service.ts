import { Service } from "@core/decorators";
import { Logger } from "@core/logger";
import Redis from "ioredis";

@Service()
export class RedisService {
	private readonly logger = new Logger(RedisService.name);
	private client: Redis | null = null;
	private subscriber: Redis | null = null;
	private publisher: Redis | null = null;

	constructor() {
		this.initializeClients();
	}

	private initializeClients(): void {
		const redisUrl = process.env.REDIS_URL || "redis://localhost:6379";
		
		try {
			// Main client for regular operations
			this.client = new Redis(redisUrl, {
				retryStrategy: (times) => {
					const delay = Math.min(times * 50, 2000);
					return delay;
				},
				maxRetriesPerRequest: 3,
			});

			// Separate clients for pub/sub
			this.subscriber = new Redis(redisUrl);
			this.publisher = new Redis(redisUrl);

			this.setupEventHandlers();
			this.logger.info("Redis clients initialized");
		} catch (error) {
			this.logger.error("Failed to initialize Redis clients:", error);
		}
	}

	private setupEventHandlers(): void {
		if (this.client) {
			this.client.on("connect", () => {
				this.logger.info("Redis connected");
			});

			this.client.on("error", (error) => {
				this.logger.error("Redis error:", error);
			});

			this.client.on("close", () => {
				this.logger.warn("Redis connection closed");
			});
		}
	}

	/**
	 * Check if Redis is connected
	 */
	isConnected(): boolean {
		return this.client?.status === "ready";
	}

	/**
	 * Get a value from Redis
	 */
	async get(key: string): Promise<string | null> {
		if (!this.client) return null;
		try {
			return await this.client.get(key);
		} catch (error) {
			this.logger.error(`Failed to get key ${key}:`, error);
			return null;
		}
	}

	/**
	 * Set a value in Redis with optional TTL
	 */
	async set(key: string, value: string, ttlSeconds?: number): Promise<boolean> {
		if (!this.client) return false;
		try {
			if (ttlSeconds) {
				await this.client.setex(key, ttlSeconds, value);
			} else {
				await this.client.set(key, value);
			}
			return true;
		} catch (error) {
			this.logger.error(`Failed to set key ${key}:`, error);
			return false;
		}
	}

	/**
	 * Delete a key from Redis
	 */
	async delete(key: string): Promise<boolean> {
		if (!this.client) return false;
		try {
			const result = await this.client.del(key);
			return result > 0;
		} catch (error) {
			this.logger.error(`Failed to delete key ${key}:`, error);
			return false;
		}
	}

	/**
	 * Check if a key exists
	 */
	async exists(key: string): Promise<boolean> {
		if (!this.client) return false;
		try {
			const result = await this.client.exists(key);
			return result === 1;
		} catch (error) {
			this.logger.error(`Failed to check existence of key ${key}:`, error);
			return false;
		}
	}

	/**
	 * Increment a counter
	 */
	async increment(key: string, by: number = 1): Promise<number | null> {
		if (!this.client) return null;
		try {
			return await this.client.incrby(key, by);
		} catch (error) {
			this.logger.error(`Failed to increment key ${key}:`, error);
			return null;
		}
	}

	/**
	 * Set multiple fields in a hash
	 */
	async hset(key: string, field: string, value: string): Promise<boolean> {
		if (!this.client) return false;
		try {
			await this.client.hset(key, field, value);
			return true;
		} catch (error) {
			this.logger.error(`Failed to hset ${key}.${field}:`, error);
			return false;
		}
	}

	/**
	 * Get a field from a hash
	 */
	async hget(key: string, field: string): Promise<string | null> {
		if (!this.client) return null;
		try {
			return await this.client.hget(key, field);
		} catch (error) {
			this.logger.error(`Failed to hget ${key}.${field}:`, error);
			return null;
		}
	}

	/**
	 * Get all fields from a hash
	 */
	async hgetall(key: string): Promise<Record<string, string> | null> {
		if (!this.client) return null;
		try {
			return await this.client.hgetall(key);
		} catch (error) {
			this.logger.error(`Failed to hgetall ${key}:`, error);
			return null;
		}
	}

	/**
	 * Add member to a set
	 */
	async sadd(key: string, ...members: string[]): Promise<number> {
		if (!this.client) return 0;
		try {
			return await this.client.sadd(key, ...members);
		} catch (error) {
			this.logger.error(`Failed to sadd to ${key}:`, error);
			return 0;
		}
	}

	/**
	 * Get all members of a set
	 */
	async smembers(key: string): Promise<string[]> {
		if (!this.client) return [];
		try {
			return await this.client.smembers(key);
		} catch (error) {
			this.logger.error(`Failed to get members of ${key}:`, error);
			return [];
		}
	}

	/**
	 * Publish a message to a channel
	 */
	async publish(channel: string, message: string): Promise<boolean> {
		if (!this.publisher) return false;
		try {
			await this.publisher.publish(channel, message);
			return true;
		} catch (error) {
			this.logger.error(`Failed to publish to ${channel}:`, error);
			return false;
		}
	}

	/**
	 * Subscribe to a channel
	 */
	async subscribe(channel: string, callback: (message: string) => void): Promise<void> {
		if (!this.subscriber) return;
		
		await this.subscriber.subscribe(channel);
		this.subscriber.on("message", (receivedChannel, message) => {
			if (receivedChannel === channel) {
				callback(message);
			}
		});
	}

	/**
	 * Clean up connections
	 */
	async disconnect(): Promise<void> {
		if (this.client) await this.client.quit();
		if (this.subscriber) await this.subscriber.quit();
		if (this.publisher) await this.publisher.quit();
		this.logger.info("Redis connections closed");
	}
}