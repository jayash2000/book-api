import { PrismaPg } from '@prisma/adapter-pg';
import { env } from '../config/env';
import { PrismaClient } from '../../generated/prisma/client';

const adapter = new PrismaPg({
  connectionString: env.DATABASE_URL,

  // maximum number of connections in this process
  max: Number(env.DB_POOL_MAX),

  // connection timeout in milliseconds
  connectionTimeoutMillis: Number(env.DB_CONNECTION_TIMEOUT_MS),

  // close connections that remain idle
  idleTimeoutMillis: Number(env.DB_IDLE_TIMEOUT), 
});

export const prisma = new PrismaClient({ adapter });
