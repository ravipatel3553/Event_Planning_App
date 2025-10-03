import { Router, Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/User';
import { env } from '../config/env';
import { requireAuth } from '../middleware/auth';
import crypto from 'crypto';
import { PasswordResetToken } from '../models/PasswordResetToken';
import { sendMail } from '../services/mailer';

const router = Router();

router.post(
  '/signup',
  [body('name').isString().notEmpty(), body('email').isEmail(), body('password').isLength({ min: 6 })],
  async (req: Request, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { name, email, password } = req.body as { name: string; email: string; password: string };
    const existing = await User.findOne({ email });
    if (existing) return res.status(409).json({ error: 'Email already in use' });

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, passwordHash });

    const token = jwt.sign({ userId: user.id }, env.JWT_SECRET, { expiresIn: '7d' });
    return res.status(201).json({ token, user: { id: user.id, name: user.name, email: user.email, photoUrl: user.photoUrl } });
  }
);

router.post(
  '/login',
  [body('email').isEmail(), body('password').isString().notEmpty()],
  async (req: Request, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { email, password } = req.body as { email: string; password: string };
    const user = await User.findOne({ email });
    if (!user || !user.passwordHash) return res.status(401).json({ error: 'Invalid credentials' });

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(401).json({ error: 'Invalid credentials' });

    const token = jwt.sign({ userId: user.id }, env.JWT_SECRET, { expiresIn: '7d' });
    return res.json({ token, user: { id: user.id, name: user.name, email: user.email, photoUrl: user.photoUrl } });
  }
);

router.get('/me', requireAuth, async (req: Request, res: Response) => {
  const user = await User.findById(req.user?.userId).select('name email photoUrl createdAt updatedAt');
  if (!user) return res.status(404).json({ error: 'Not found' });
  return res.json({ user });
});

router.post('/reset-request', [body('email').isEmail()], async (req: Request, res: Response) => {
  const { email } = req.body as { email: string };
  const user = await User.findOne({ email });
  if (user) {
    const token = crypto.randomBytes(24).toString('hex');
    const expiresAt = new Date(Date.now() + 1000 * 60 * 30); // 30m
    await PasswordResetToken.deleteMany({ user: user._id });
    await PasswordResetToken.create({ user: user._id, token, expiresAt });
    const link = `${env.CLIENT_BASE_URL}/reset-password/${token}`;
    await sendMail(email, 'Reset your password', `<p>Click to reset your password:</p><p><a href="${link}">${link}</a></p>`);
  }
  return res.json({ ok: true });
});

router.post(
  '/reset-confirm',
  [body('token').isString(), body('newPassword').isLength({ min: 6 })],
  async (req: Request, res: Response) => {
    const { token, newPassword } = req.body as { token: string; newPassword: string };
    const record = await PasswordResetToken.findOne({ token });
    if (!record) return res.status(400).json({ error: 'Invalid or expired token' });
    const user = await User.findById(record.user);
    if (!user) return res.status(404).json({ error: 'User not found' });
    user.passwordHash = await bcrypt.hash(newPassword, 10);
    await user.save();
    await PasswordResetToken.deleteMany({ user: user._id });
    return res.json({ ok: true });
  }
);

router.post(
  '/oauth',
  [body('provider').isString(), body('email').isEmail(), body('name').isString().notEmpty(), body('oauthId').isString().notEmpty()],
  async (req: Request, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { provider, email, name, oauthId, photoUrl, accessToken, expoPushToken } = req.body as { provider: 'google' | 'facebook'; email: string; name: string; oauthId: string; photoUrl?: string; accessToken?: string; expoPushToken?: string };

    // Verify token with provider if provided
    try {
      if (accessToken) {
        if (provider === 'google') {
          const resp = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', { headers: { Authorization: `Bearer ${accessToken}` } });
          if (!resp.ok) return res.status(401).json({ error: 'Token verification failed' });
          const data: any = await resp.json();
          if (!data || !data.id) return res.status(401).json({ error: 'Token invalid' });
        } else if (provider === 'facebook') {
          const resp = await fetch(`https://graph.facebook.com/me?fields=id&access_token=${encodeURIComponent(accessToken)}`);
          if (!resp.ok) return res.status(401).json({ error: 'Token verification failed' });
          const data: any = await resp.json();
          if (!data || !data.id) return res.status(401).json({ error: 'Token invalid' });
        }
      }
    } catch {
      return res.status(401).json({ error: 'Token verification failed' });
    }

    let user = await User.findOne({ email });
    if (!user) {
      user = await User.create({ name, email, oauthProvider: provider, oauthId, photoUrl, expoPushToken });
    } else {
      if (!user.oauthProvider) user.oauthProvider = provider;
      if (!user.oauthId) user.oauthId = oauthId;
      if (photoUrl && !user.photoUrl) user.photoUrl = photoUrl;
      if (expoPushToken) user.expoPushToken = expoPushToken;
      await user.save();
    }
    const token = jwt.sign({ userId: user.id }, env.JWT_SECRET, { expiresIn: '7d' });
    return res.json({ token, user: { id: user.id, name: user.name, email: user.email, photoUrl: user.photoUrl } });
  }
);

// Store/refresh Expo push token
router.post('/push-token', requireAuth, [body('expoPushToken').isString()], async (req: Request, res: Response) => {
  const user = await User.findByIdAndUpdate(req.user?.userId, { expoPushToken: (req.body as any).expoPushToken }, { new: true }).select('expoPushToken');
  res.json({ expoPushToken: user?.expoPushToken });
});

export default router;
