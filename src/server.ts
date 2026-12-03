import app from './app.js';
import { env } from './config/env.js';
import { prisma } from './lib/prisma.js';
import { connectRedis, disconnectRedis } from './lib/redis.js';
import { logger } from './utils/logger.js';

(async () => {
  try {
    await connectRedis();

    await prisma.$connect();

    const server = app.listen(env.PORT, () => {
      logger.info({ port: env.PORT }, 'Book API server started');
    });

    let isShuttingDown = false;

    async function shutdown(signal: string) {
      if (isShuttingDown) return;

      isShuttingDown = true;

      logger.info({ signal }, 'Shutting down server');

      server.close(async (error) => {
        if (error) {
          logger.error({ err: error }, 'HTTP server shutdown failed');
          process.exit(1);
        }

        logger.info('HTTP server closed');

        try {
          await disconnectRedis();
          logger.info('Redis disconnected');

          await prisma.$disconnect();
          logger.info('Prisma disconnected');

          logger.info('Graceful shutdown completed');

          process.exit(0);
        } catch (error) {
          logger.error({ error }, 'Database shutdown failed');
          process.exit(1);
        }
      });
    }

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));
  } catch (error) {
    logger.error({ error }, 'Server startup failed');

    await disconnectRedis().catch((err) => {
      logger.error({ err }, 'Redis cleanup failed');
    });

    await prisma.$disconnect().catch((err) => {
      logger.error({ err }, 'Prisma cleanup failed');
    });

    process.exit(1);
  }
})();
