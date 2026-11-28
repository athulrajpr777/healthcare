import { handleHealth } from '../server/aiHandlers.js';

export default function handler(req: any, res: any) {
  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }
  if (req.method !== 'GET') {
    return res.status(405).json({ success: false, error: 'Method not allowed. Use GET.' });
  }
  return handleHealth(req, res);
}
