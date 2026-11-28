import express from 'express';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  handleAnalyzeMeal,
  handleChatNutrition,
  handleMetabolicInsights,
  handleTranscribeAudio,
  handleHealth,
} from './server/aiHandlers.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
  const isProd = process.env.NODE_ENV === 'production';

  // Support large base64 camera images and audio clips (up to 25MB)
  app.use(express.json({ limit: '25mb' }));

  // AI & Health API routes (shared with Vercel /api/* serverless functions)
  app.post('/api/analyze-meal', handleAnalyzeMeal);
  app.post('/api/chat-nutrition', handleChatNutrition);
  app.post('/api/metabolic-insights', handleMetabolicInsights);
  app.post('/api/transcribe-audio', handleTranscribeAudio);
  app.get('/api/health', handleHealth);

  // Return JSON for any unmatched /api/* route instead of falling through to HTML
  app.all('/api/*', (req, res) => {
    res.status(404).json({
      success: false,
      error: `API endpoint ${req.method} ${req.originalUrl} was not found.`,
    });
  });

  // Return JSON on Express body-parser / middleware errors (e.g., PayloadTooLargeError or invalid JSON)
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (req.path.startsWith('/api/')) {
      const status = err?.status || err?.statusCode || 400;
      return res.status(status).json({
        success: false,
        error: err?.message || 'Invalid API request payload.',
      });
    }
    return next(err);
  });

  // Mount Vite or serve static
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`GlycoLens Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
