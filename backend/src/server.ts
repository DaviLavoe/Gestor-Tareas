import http from 'http';
import { app } from './app';
import { env } from './config/env';
import { prisma } from './config/prisma';
import { createSocketServer } from './realtime/socket.server';

const httpServer = http.createServer(app);
createSocketServer(httpServer);

httpServer.listen(env.PORT, () => {
  console.log(`[Kinetik API] Listening on http://localhost:${env.PORT}`);
});

async function shutdown(signal: string) {
  console.log(`[Kinetik API] Received ${signal}, shutting down gracefully...`);
  httpServer.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
