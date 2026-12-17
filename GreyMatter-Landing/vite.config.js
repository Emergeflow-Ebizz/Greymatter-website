import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// Local development only: the waiting list in the Docker Postgres. Production must set its own.
const LOCAL_DATABASE = 'postgresql://medscribe:medscribe@127.0.0.1:5432/greymatter_waitlist';

// Serves api/waitlist.js from the dev server, as Vercel does in production.
const localApi = (mode) => ({
  name: 'local-api',
  apply: 'serve',
  configureServer(server) {
    process.env.WAITLIST_DATABASE_URL ||= loadEnv(mode, process.cwd(), 'WAITLIST_').WAITLIST_DATABASE_URL || LOCAL_DATABASE;
    server.middlewares.use('/api/waitlist', async (req, res, next) => {
      try {
        const { default: handler } = await import('./api/waitlist.js');
        await handler(req, res);
      } catch (err) {
        next(err);
      }
    });
  },
});

export default defineConfig(({ mode }) => ({
  plugins: [react(), localApi(mode)],
  server: { port: 3002, strictPort: true },
}));
