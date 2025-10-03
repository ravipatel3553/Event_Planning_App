import { Router, Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { requireAuth } from '../middleware/auth';
import { Event } from '../models/Event';

const router = Router();

router.use(requireAuth);

router.get('/', async (req: Request, res: Response) => {
  const events = await Event.find({ owner: req.user?.userId }).sort({ createdAt: -1 });
  res.json({ events });
});

router.post(
  '/',
  [body('name').isString().notEmpty()],
  async (req: Request, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ message: 'Validation failed', errors: errors.array() });

    const { name, dateTime, endTime, location, description, coverImageUrl, budgetTotal, category, privacy, recurring, hostNames } = req.body as any;

    try {
      const event = await Event.create({
        owner: req.user?.userId,
        name,
        dateTime,
        endTime,
        location,
        description,
        coverImageUrl,
        budgetTotal,
        category,
        privacy,
        recurring,
        hostNames,
      });
      res.status(201).json({ event });
    } catch (e: any) {
      res.status(400).json({ message: e?.message || 'Failed to create event' });
    }
  }
);

router.get('/:id', async (req: Request, res: Response) => {
  const event = await Event.findOne({ _id: req.params.id, owner: req.user?.userId });
  if (!event) return res.status(404).json({ error: 'Not found' });
  res.json({ event });
});

router.put('/:id', async (req: Request, res: Response) => {
  try {
    const event = await Event.findOneAndUpdate({ _id: req.params.id, owner: req.user?.userId }, req.body, { new: true });
    if (!event) return res.status(404).json({ error: 'Not found' });
    res.json({ event });
  } catch (e: any) {
    res.status(400).json({ message: e?.message || 'Failed to update event' });
  }
});

router.delete('/:id', async (req: Request, res: Response) => {
  const event = await Event.findOneAndDelete({ _id: req.params.id, owner: req.user?.userId });
  if (!event) return res.status(404).json({ error: 'Not found' });
  res.json({ ok: true });
});

router.post('/:id/duplicate', async (req: Request, res: Response) => {
  const event = await Event.findOne({ _id: req.params.id, owner: req.user?.userId });
  if (!event) return res.status(404).json({ error: 'Not found' });
  const duplicate = await Event.create({
    owner: req.user?.userId as any,
    name: `${event.name} (Copy)`,
    dateTime: event.dateTime,
    endTime: event.endTime,
    location: event.location,
    description: event.description,
    coverImageUrl: event.coverImageUrl,
    budgetTotal: event.budgetTotal,
    category: event.category,
    privacy: event.privacy,
    recurring: event.recurring,
    hostNames: event.hostNames,
  });
  res.status(201).json({ event: duplicate });
});

export default router;
