import 'dotenv/config';
import { createServer as createHttpServer } from 'node:http';
import express from 'express';
import path from 'node:path';
import { isDatabaseConfigured } from './src/db/index.ts';
import {
  getLeaderboard,
  submitVerifiedRun,
  updateNickname,
  upsertPlayerProfile,
  validateRunSubmission,
  VALID_LEADERBOARD_CATEGORIES,
  type LeaderboardCategory,
} from './src/db/leaderboards.ts';
import { requireAuth, type AuthenticatedRequest } from './src/middleware/auth.ts';
import {
  attachMultiplayerServer,
  getActiveRoomCount,
  getPublicRooms,
} from './src/server/multiplayer.ts';

async function startServer() {
  const app = express();
  const httpServer = createHttpServer(app);
  const port = Number(process.env['PORT'] || 3000);

  attachMultiplayerServer(httpServer);

  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      databaseConfigured: isDatabaseConfigured(),
      activeRooms: getActiveRoomCount(),
    });
  });

  app.get('/api/rooms', (_req, res) => {
    res.json({ rooms: getPublicRooms() });
  });

  app.get('/api/leaderboards', async (req, res) => {
    const rawCategory =
      typeof req.query.category === 'string' ? req.query.category : 'survival_time';
    if (!VALID_LEADERBOARD_CATEGORIES.includes(rawCategory as LeaderboardCategory)) {
      res.status(400).json({ error: 'Invalid leaderboard category.' });
      return;
    }

    if (!isDatabaseConfigured()) {
      res.json({
        category: rawCategory,
        entries: [],
        databaseConfigured: false,
      });
      return;
    }

    const rawLimit = typeof req.query.limit === 'string' ? Number(req.query.limit) : 25;
    const limit = Number.isFinite(rawLimit) ? rawLimit : 25;

    try {
      const entries = await getLeaderboard(rawCategory as LeaderboardCategory, limit);
      res.json({ category: rawCategory, entries, databaseConfigured: true });
    } catch {
      res.status(500).json({ error: 'Failed to load leaderboard.' });
    }
  });

  app.get('/api/profile', requireAuth, async (req: AuthenticatedRequest, res) => {
    if (!isDatabaseConfigured()) {
      res.status(503).json({ error: 'Leaderboard database is not configured on this server.' });
      return;
    }
    const user = req.user!;
    try {
      const profile = await upsertPlayerProfile(user.uid, user.email, user.name);
      res.json({ profile });
    } catch {
      res.status(500).json({ error: 'Failed to load profile.' });
    }
  });

  app.patch('/api/profile/nickname', requireAuth, async (req: AuthenticatedRequest, res) => {
    if (!isDatabaseConfigured()) {
      res.status(503).json({ error: 'Leaderboard database is not configured on this server.' });
      return;
    }
    const user = req.user!;
    try {
      const result = await updateNickname(
        user.uid,
        user.email,
        req.body?.nickname,
        user.name,
      );
      if (!result.ok) {
        res.status(400).json({ error: result.error });
        return;
      }
      res.json({ profile: result.profile });
    } catch {
      res.status(500).json({ error: 'Failed to update callsign.' });
    }
  });

  app.post('/api/runs', requireAuth, async (req: AuthenticatedRequest, res) => {
    if (!isDatabaseConfigured()) {
      res.status(503).json({ error: 'Leaderboard database is not configured on this server.' });
      return;
    }
    const user = req.user!;
    const validated = validateRunSubmission(req.body);
    if (!validated.ok) {
      res.status(400).json({ error: validated.error });
      return;
    }

    try {
      const result = await submitVerifiedRun(
        user.uid,
        user.email,
        user.name,
        validated.data,
      );
      res.status(201).json(result);
    } catch {
      res.status(500).json({ error: 'Failed to record run.' });
    }
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  if (process.env['NODE_ENV'] !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`STRIKEVECTOR server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Fatal server startup error:', err);
  process.exit(1);
});

