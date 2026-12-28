import { Prisma, PrismaClient } from '@prisma/client';
import { env } from './env';

const TRANSIENT_PRISMA_CODES = new Set(['P1001', 'P1002', 'P1017', 'P2024']);
const TRANSIENT_MESSAGE_PATTERN =
  /server closed the connection|connection terminated unexpectedly|can't reach database server|econnreset|socket hang up/i;

function buildNeonSafeDatabaseUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl);
    if (!parsed.searchParams.has('connect_timeout')) {
      parsed.searchParams.set('connect_timeout', '15');
    }
    if (!parsed.searchParams.has('pool_timeout')) {
      parsed.searchParams.set('pool_timeout', '15');
    }
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

export function isTransientConnectionError(err: unknown): boolean {
  if (err instanceof Prisma.PrismaClientKnownRequestError && TRANSIENT_PRISMA_CODES.has(err.code)) {
    return true;
  }
  if (err instanceof Prisma.PrismaClientInitializationError) {
    return true;
  }
  if (err instanceof Error && TRANSIENT_MESSAGE_PATTERN.test(err.message)) {
    return true;
  }
  return false;
}

const RETRY_DELAYS_MS = [400, 1000];

export async function withDbRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let attempt = 0;
  while (true) {
    try {
      return await fn();
    } catch (err) {
      if (attempt >= maxRetries || !isTransientConnectionError(err)) {
        throw err;
      }
      const delay = RETRY_DELAYS_MS[attempt] ?? 1000;
      attempt += 1;
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}

function createPrismaClient() {
  const base = new PrismaClient({
    datasources: { db: { url: buildNeonSafeDatabaseUrl(env.DATABASE_URL) } },
    log: env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

  return base.$extends({
    query: {
      $allModels: {
        $allOperations({ args, query }) {
          return withDbRetry(() => query(args));
        },
      },
    },
  });
}

type ExtendedPrismaClient = ReturnType<typeof createPrismaClient>;

const globalForPrisma = globalThis as unknown as {
  prisma: ExtendedPrismaClient | undefined;
};

export const prisma: ExtendedPrismaClient = globalForPrisma.prisma ?? createPrismaClient();

if (env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}
