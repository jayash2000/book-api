import 'dotenv/config';
import z from 'zod';

const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),

  PORT: z.coerce.number().int().positive().default(8000),

  DATABASE_URL: z.url(),
  SHADOW_DATABASE_URL: z.url(),

  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z
    .string()
    .regex(/^[1-9]\d*[smhd]$/)
    .default('15m'),

  DB_POOL_MAX: z.coerce.number().int().min(1).max(50).default(10),
  DB_CONNECTION_TIMEOUT_MS: z.coerce.number().int().positive().default(5000),
  DB_IDLE_TIMEOUT: z.coerce.number().int().positive().default(30000),

  REDIS_URL: z.url().default('redis://127.0.0.1:6379'),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  console.error('Invalid environment configuration');
  console.error(z.flattenError(parsedEnv.error));
  process.exit(1);
}

export const env = parsedEnv.data;
