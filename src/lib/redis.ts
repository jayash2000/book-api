import { createClient } from 'redis';
import { env } from '../config/env';
import { logger } from '../utils/logger';

export const redis = createClient({
  url: env.REDIS_URL,

  socket: {
    connectTimeout: 5000,
  },

  // do not silently queue commands while Redis is disconnected
  disableOfflineQueue: true,
});

redis.on('error', (err) => {
  logger.error({ err }, 'Redis client error');
});

redis.on('connect', () => {
  logger.info('Connecting to Redis...');
});

redis.on('ready', () => {
  logger.info('Redis connection ready');
});

redis.on('reconnecting', () => {
  logger.warn('Redis reconnecting...');
});

redis.on('end', () => {
  logger.info('Redis connection closed');
});

// preventing multiple simultaneous calls
let connectionPromise: Promise<void> | undefined;

export function connectRedis(): Promise<void> {
  if (redis.isReady) {
    return Promise.resolve();
  }

  if (!connectionPromise) {
    connectionPromise = redis
      .connect()
      .then(() => undefined)
      .finally(() => (connectionPromise = undefined));
  }

  return connectionPromise;
}

export async function disconnectRedis(): Promise<void> {
  if (redis.isOpen) {
    await redis.close();
  }
}
