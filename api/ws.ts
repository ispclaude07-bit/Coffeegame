import { createHttpServer } from '../server.ts';

// Vercel routes /api/ws upgrades to this Node.js Function.
// Export the HTTP server directly so the ws package can handle the upgrade.
const server = await createHttpServer();

export default server;

export const config = {
  maxDuration: 300,
};
