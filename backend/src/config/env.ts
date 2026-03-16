import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.string().default('3001'),
  DATABASE_URL: z.string(),
  JWT_SECRET: z.string(),
  JWT_EXPIRES_IN: z.string().default('7d'),
  FRONTEND_URL: z.string().default('http://localhost:3000'),
  APP_NAME: z.string().default('FlowForge'),
  APP_URL: z.string().default('http://localhost:3001'),
});

const env = envSchema.safeParse(process.env);

if (!env.success) {
  console.error('Environment validation failed:', env.error.format());
  throw new Error('Invalid environment configuration');
}

export const config = {
  nodeEnv: env.data.NODE_ENV,
  port: parseInt(env.data.PORT, 10),
  databaseUrl: env.data.DATABASE_URL,
  jwt: {
    secret: env.data.JWT_SECRET,
    expiresIn: env.data.JWT_EXPIRES_IN,
  },
  frontendUrl: env.data.FRONTEND_URL,
  app: {
    name: env.data.APP_NAME,
    url: env.data.APP_URL,
  },
};

export default config;
