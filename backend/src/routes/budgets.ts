import { Router, Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { requireAuth } from '../middleware/auth';
import { Expense } from '../models/Expense';
import { Types } from 'mongoose';
import { Event } from '../models/Event';

const router = Router();

router.use(requireAuth);

router.get('/:eventId/expenses', async (req: Request, res: Response) => {
  const expenses = await Expense.find({ event: req.params.eventId }).sort({ createdAt: -1 });
  res.json({ expenses });
});

router.post(
  '/:eventId/expenses',
  [body('description').isString().notEmpty(), body('category').isString().notEmpty()],
  async (req: Request, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { description, category, estimatedAmount, actualAmount, paymentStatus } = req.body;
    const expense = await Expense.create({ event: req.params.eventId, description, category, estimatedAmount, actualAmount, paymentStatus });
    res.status(201).json({ expense });
  }
);

router.put('/expenses/:id', async (req: Request, res: Response) => {
  const expense = await Expense.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!expense) return res.status(404).json({ error: 'Not found' });
  res.json({ expense });
});

// Alias including eventId for convenience
router.put('/:eventId/expenses/:id', async (req: Request, res: Response) => {
  const expense = await Expense.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!expense) return res.status(404).json({ error: 'Not found' });
  res.json({ expense });
});

router.delete('/expenses/:id', async (req: Request, res: Response) => {
  const expense = await Expense.findByIdAndDelete(req.params.id);
  if (!expense) return res.status(404).json({ error: 'Not found' });
  res.json({ ok: true });
});

// Alias including eventId for convenience
router.delete('/:eventId/expenses/:id', async (req: Request, res: Response) => {
  const expense = await Expense.findByIdAndDelete(req.params.id);
  if (!expense) return res.status(404).json({ error: 'Not found' });
  res.json({ ok: true });
});

router.get('/:eventId/summary', async (req: Request, res: Response) => {
  const eventId = req.params.eventId;
  const byCategory = await Expense.aggregate([
    { $match: { event: new Types.ObjectId(eventId) } },
    { $group: { _id: '$category', total: { $sum: { $ifNull: ['$actualAmount', 0] } } } },
  ]);
  const totalSpent = byCategory.reduce((sum: number, row: any) => sum + (row.total || 0), 0);
  const event = await Event.findById(eventId).select('budgetTotal');
  const totalBudget = event?.budgetTotal ?? 0;
  res.json({ totalSpent, byCategory, totalBudget });
});

router.put(
  '/:eventId/budget',
  [body('budgetTotal').isNumeric()],
  async (req: Request, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });
    const event = await Event.findOneAndUpdate(
      { _id: req.params.eventId, owner: req.user?.userId },
      { budgetTotal: req.body.budgetTotal },
      { new: true }
    ).select('budgetTotal');
    if (!event) return res.status(404).json({ error: 'Not found' });
    res.json({ budgetTotal: event.budgetTotal });
  }
);

export default router;
