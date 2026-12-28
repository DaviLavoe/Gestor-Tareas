import type { CorsOptions } from 'cors';
import { env } from './env';

function normalizeOrigin(origin: string): string {
  return origin.trim().replace(/\/+$/, '');
}

export function getAllowedOrigins(): string[] {
  const configured = env.CLIENT_URL.split(',')
    .map(normalizeOrigin)
    .filter(Boolean);
  return Array.from(
    new Set([...configured, 'http://localhost:5173', 'http://127.0.0.1:5173'])
  );
}

const allowedOrigins = new Set(getAllowedOrigins());

export const corsOptions: CorsOptions = {
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.has(normalizeOrigin(origin))) {
      callback(null, true);
      return;
    }
    callback(new Error('Origin not allowed by CORS'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};
