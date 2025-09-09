# Discord Bot Template

A modern, production-ready Discord bot template built with TypeScript, featuring a decorator-based architecture, dependency injection, and clean code principles.

## Features

- **Decorator-based Architecture**: Use decorators for commands, events, services, and controllers
- **Dependency Injection**: Built-in IoC container for clean dependency management
- **TypeScript**: Full type safety with strict mode enabled
- **Bun Runtime**: Fast, modern JavaScript runtime
- **Prisma ORM**: Type-safe database access
- **Redis Support**: Built-in Redis service for caching and pub/sub
- **HTTP API**: Optional REST API with decorator-based routing
- **Docker Ready**: Includes Docker and docker-compose configuration
- **CI/CD**: GitHub Actions workflow for testing and deployment
- **Clean Architecture**: Organized domain-driven structure

## Quick Start

### Prerequisites

- [Bun](https://bun.sh) (v1.0 or higher)
- [PostgreSQL](https://www.postgresql.org/) (or use Docker)
- [Redis](https://redis.io/) (optional, or use Docker)
- Discord Bot Token ([Create one here](https://discord.com/developers/applications))

### Installation

1. **Clone the template**
   ```bash
   git clone https://github.com/yourusername/discord-bot-template.git my-bot
   cd my-bot
   ```

2. **Install dependencies**
   ```bash
   bun install
   ```

3. **Set up environment variables**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

4. **Start services with Docker** (optional)
   ```bash
   docker-compose up -d postgres redis
   ```

5. **Set up the database**
   ```bash
   bun run prisma:generate
   bun run prisma:migrate
   ```

6. **Start the bot**
   ```bash
   bun run dev  # Development with hot reload
   # or
   bun run start  # Production
   ```

## Project Structure

```
src/
├── core/                  # Core framework code
│   ├── container/        # Dependency injection container
│   ├── decorators/       # Decorator definitions
│   ├── loaders/          # Module and command loaders
│   └── logger/           # Logging utilities
├── domains/              # Domain modules (features)
│   ├── example/          # Example domain with service, command, controller
│   └── ping/             # Ping command example
├── events/               # Discord event handlers
│   ├── client-ready.event.ts
│   ├── interaction-create.event.ts
│   └── message-create.event.ts
├── infrastructure/       # External services and integrations
│   ├── api/             # HTTP API service
│   ├── prisma/          # Database service
│   ├── redis/           # Redis service
│   └── health/          # Health check endpoints
├── env.ts               # Environment validation
└── main.ts              # Application entry point
```

## Creating New Features

### 1. Create a Service

Services contain your business logic:

```typescript
// src/domains/myfeature/myfeature.service.ts
import { Service } from '@core/decorators';
import { Logger } from '@core/logger';

@Service()
export class MyFeatureService {
  private readonly logger = new Logger(MyFeatureService.name);

  async doSomething(): Promise<string> {
    this.logger.info('Doing something...');
    return 'Done!';
  }
}
```

### 2. Create a Command

Commands are Discord slash commands:

```typescript
// src/domains/myfeature/myfeature.command.ts
import { Command, CommandHandler } from '@core/decorators';
import type { CommandContext } from '@core/decorators/command.decorator';
import { MyFeatureService } from './myfeature.service';

@Command({
  name: 'mycommand',
  description: 'My awesome command',
})
export class MyFeatureCommand {
  constructor(private readonly service: MyFeatureService) {}

  @CommandHandler()
  async execute(context: CommandContext): Promise<void> {
    const { interaction } = context;
    const result = await this.service.doSomething();
    await interaction.reply(result);
  }
}
```

### 3. Create an Event Handler

Event handlers respond to Discord events:

```typescript
// src/events/my-event.event.ts
import { Event, EventHandler } from '@core/decorators';
import { Logger } from '@core/logger';
import type { Message } from 'discord.js';

@Event()
export class MyEvent {
  private readonly logger = new Logger(MyEvent.name);

  @EventHandler('messageCreate')
  async onMessage(message: Message): Promise<void> {
    if (message.content === 'hello') {
      await message.reply('Hello there!');
    }
  }
}
```

### 4. Create an API Endpoint (Optional)

Controllers provide HTTP endpoints:

```typescript
// src/domains/myfeature/myfeature.controller.ts
import { Controller, Get, Post } from '@core/decorators';
import { MyFeatureService } from './myfeature.service';

@Controller('myfeature')
export class MyFeatureController {
  constructor(private readonly service: MyFeatureService) {}

  @Get('/status')
  async getStatus() {
    return {
      status: 'ok',
      result: await this.service.doSomething(),
    };
  }
}
```

## Decorators

### Class Decorators

- `@Service()` - Marks a class as an injectable service
- `@Command(options)` - Defines a Discord slash command
- `@Event()` - Marks a class as an event handler
- `@Controller(basePath)` - Defines an HTTP controller

### Method Decorators

- `@CommandHandler(subcommand?)` - Handles command execution
- `@EventHandler(event, options?)` - Handles Discord events
- `@Get(path)`, `@Post(path)`, etc. - HTTP route handlers

## Database

This template uses Prisma ORM. To work with the database:

```bash
# Generate Prisma client
bun run prisma:generate

# Create a migration
bun run prisma:migrate

# Open Prisma Studio
bun run prisma:studio
```

Edit `prisma/schema.prisma` to define your data models.

## Environment Variables

Required environment variables:

```env
# Discord
DISCORD_TOKEN=your_bot_token
CLIENT_ID=your_client_id
GUILD_ID=optional_dev_guild_id

# Database
DATABASE_URL=postgresql://user:password@localhost:5432/dbname

# Redis (optional)
REDIS_URL=redis://localhost:6379

# API (optional)
PORT=3001

# Environment
NODE_ENV=development
LOG_LEVEL=info
```

## Scripts

- `bun run dev` - Start with hot reload
- `bun run start` - Start in production
- `bun run typecheck` - Check TypeScript types
- `bun run lint` - Run linter
- `bun run format` - Format code
- `bun run prisma:generate` - Generate Prisma client
- `bun run prisma:migrate` - Run database migrations
- `bun run docker:up` - Start Docker services
- `bun run docker:down` - Stop Docker services

## Docker Deployment

Build and run with Docker:

```bash
# Build the image
docker build -t my-discord-bot .

# Run with docker-compose
docker-compose up -d
```

## Testing

Create test files with `.test.ts` extension:

```typescript
// src/domains/myfeature/myfeature.test.ts
import { test, expect } from 'bun:test';
import { MyFeatureService } from './myfeature.service';

test('MyFeatureService.doSomething', async () => {
  const service = new MyFeatureService();
  const result = await service.doSomething();
  expect(result).toBe('Done!');
});
```

Run tests:

```bash
bun test
```

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing`)
5. Open a Pull Request

## License

MIT

## Support

- [Discord.js Documentation](https://discord.js.org/)
- [Bun Documentation](https://bun.sh/docs)
- [Prisma Documentation](https://www.prisma.io/docs)
- [TypeScript Documentation](https://www.typescriptlang.org/docs)