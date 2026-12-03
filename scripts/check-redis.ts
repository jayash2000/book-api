import { randomUUID } from 'node:crypto';
import { connectRedis, disconnectRedis, redis } from '../src/lib/redis';

(async () => {
  try {
    await connectRedis();

    const ping = await redis.ping();
    console.log(`Redis PING: ${ping}`);

    const key = `book-api:connection-check:${randomUUID()}`;

    await redis.set(key, 'Redis is working', {
      expiration: {
        type: 'EX',
        value: 30,
      },
    });

    const value = await redis.get(key);
    const ttl = await redis.ttl(key);

    console.log(`Stored value: ${value}`);
    console.log(`Remaining TTL: ${ttl}`);

    if (value !== 'Redis is working') {
      throw new Error('Redis read/write test failed');
    }

    if (ttl <= 0) {
      throw new Error('Redis TTL test failed');
    }

    await redis.del(key);

    console.log('Redis connection and read/write tests passed');
  } catch (error) {
    console.error(`Redis test failed: ${error}`);
    process.exitCode = 1;
  } finally {
    await disconnectRedis();
  }
})();
