import app from './app.js';
import { env } from './config/env.js';
import { logger } from './utils/logger.js';

const server = app.listen(env.PORT, () => {
  logger.info({ port: env.PORT }, 'Book API server started');
});

function shutdown(signal: string) {
  logger.info({ signal }, 'Shutting down server');

  server.close((error) => {
    if (error) {
      logger.error({ err: error }, 'Server shutdown failed');
      process.exit(1);
    }

    logger.info('HTTP server closed');
    process.exit(0);
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
