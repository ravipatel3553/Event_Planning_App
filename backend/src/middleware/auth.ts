import jwt from 'jsonwebtoken';
import { env } from '../config/env';

export interface AuthTokenPayload {
  userId: string;
}

export function requireAuth(req: any, res: any, next: any) {
  const header = req.headers['authorization'] as string | undefined;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  const token = header.slice('Bearer '.length);
  try {
    const payload = jwt.verify(token, env.JWT_SECRET) as AuthTokenPayload;
    req.user = { userId: payload.userId };
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid token' });
  }
}

export function getAuthenticatedUserId(req: any): string | null {
  return req.user?.userId ?? null;
}

