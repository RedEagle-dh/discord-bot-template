import { z } from "zod";

const envSchema = z.object({
	// Discord
	DISCORD_TOKEN: z.string().min(1),
	CLIENT_ID: z.string().min(1),
	GUILD_ID: z.string().optional(),
	
	// Database
	DATABASE_URL: z.string().url().optional(),
	
	// Redis
	REDIS_URL: z.string().url().optional(),
	
	// API
	PORT: z.coerce.number().optional(),
	
	// Environment
	NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
	LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
});

// Parse and validate environment variables
const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
	console.error("❌ Invalid environment variables:");
	console.error(parsed.error.flatten().fieldErrors);
	process.exit(1);
}

export const env = parsed.data;