import { Router, Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { requireAuth } from '../middleware/auth';
import { Task } from '../models/Task';
import { User } from '../models/User';

const router = Router();

router.use(requireAuth);

router.get('/:eventId', async (req: Request, res: Response) => {
  const tasks = await Task.find({ event: req.params.eventId }).sort({ dueDate: 1, createdAt: -1 });
  res.json({ tasks });
});

router.post(
  '/:eventId',
  [body('description').isString().notEmpty()],
  async (req: Request, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { description, dueDate } = req.body as { description: string; dueDate?: string };
    const task = await Task.create({ event: req.params.eventId, description, dueDate });
    res.status(201).json({ task });
  }
);

router.put('/task/:id', async (req: Request, res: Response) => {
  const task = await Task.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!task) return res.status(404).json({ error: 'Not found' });
  res.json({ task });
});

router.delete('/task/:id', async (req: Request, res: Response) => {
  const task = await Task.findByIdAndDelete(req.params.id);
  if (!task) return res.status(404).json({ error: 'Not found' });
  res.json({ ok: true });
});

// Server-driven push: send notifications for tasks due in next hour, not complete, not notified
router.post('/notify/due', async (req: Request, res: Response) => {
  const now = new Date();
  const inOneHour = new Date(now.getTime() + 60 * 60 * 1000);
  const tasks = await Task.find({ dueDate: { $gte: now, $lte: inOneHour }, isComplete: false, notified: { $ne: true } }).limit(100);
  let sent = 0;
  for (const t of tasks) {
    // Find event owner push token
    const owner = await User.findById((t as any).event?.owner || req.user?.userId).select('expoPushToken');
    const token = (owner as any)?.expoPushToken;
    if (!token) continue;
    await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ to: token, sound: 'default', title: 'Task due soon', body: t.description }),
    });
    t.notified = true;
    await t.save();
    sent++;
  }
  res.json({ sent });
});

export default router;
