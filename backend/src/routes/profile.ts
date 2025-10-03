import { Router, Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { requireAuth } from '../middleware/auth';
import { User } from '../models/User';

const router = Router();

router.use(requireAuth);

router.put(
  '/me',
  [body('name').optional().isString(), body('photoUrl').optional().isString()],
  async (req: Request, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const update: any = {};
    if ((req.body as any).name) update.name = (req.body as any).name;
    if ((req.body as any).photoUrl) update.photoUrl = (req.body as any).photoUrl;

    const user = await User.findByIdAndUpdate(req.user?.userId, update, { new: true }).select('name email photoUrl');
    if (!user) return res.status(404).json({ error: 'Not found' });
    res.json({ user });
  }
);

router.post('/test-push', async (req: Request, res: Response) => {
  const user = await User.findById(req.user?.userId).select('expoPushToken');
  const token = (user as any)?.expoPushToken;
  if (!token) return res.status(400).json({ error: 'No push token on file' });
  await fetch('https://exp.host/--/api/v2/push/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ to: token, sound: 'default', title: 'Test Push', body: 'Hello from EventEase!' }),
  });
  res.json({ ok: true });
});

export default router;
