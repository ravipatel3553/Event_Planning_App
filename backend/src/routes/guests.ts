import { Router, Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import crypto from 'crypto';
import { requireAuth } from '../middleware/auth';
import { Guest } from '../models/Guest';

const router = Router();

// Public RSVP update by token (no auth)
router.post('/rsvp/:token', async (req: Request, res: Response) => {
  const status = req.body?.status as 'Invited' | 'Attending' | 'Declined' | 'Maybe';
  const guest = await Guest.findOneAndUpdate({ rsvpToken: req.params.token }, { rsvpStatus: status, respondedAt: new Date() }, { new: true });
  if (!guest) return res.status(404).json({ error: 'Not found' });
  res.json({ guest });
});

// Public RSVP via GET link: /api/guests/rsvp/:token/:status
router.get('/rsvp/:token/:status', async (req: Request, res: Response) => {
  const statusParam = String(req.params.status || '').toLowerCase();
  const map: Record<string, 'Attending' | 'Declined' | 'Maybe'> = {
    attending: 'Attending',
    yes: 'Attending',
    declined: 'Declined',
    no: 'Declined',
    maybe: 'Maybe',
  };
  const status = map[statusParam];
  if (!status) return res.status(400).send('<html><body><h3>Invalid RSVP selection.</h3></body></html>');
  const guest = await Guest.findOneAndUpdate({ rsvpToken: req.params.token }, { rsvpStatus: status, respondedAt: new Date() }, { new: true });
  if (!guest) return res.status(404).send('<html><body><h3>RSVP link invalid or expired.</h3></body></html>');
  res.setHeader('Content-Type', 'text/html');
  return res.send(`<html><body style="font-family:Arial;padding:20px"><h2>Thanks, ${guest.name}!</h2><p>We recorded your RSVP as <b>${status}</b>.</p></body></html>`);
});

// Auth required for the rest
router.use(requireAuth);

router.get('/:eventId', async (req: Request, res: Response) => {
  const guests = await Guest.find({ event: req.params.eventId });
  res.json({ guests });
});

router.post(
  '/:eventId',
  [body('name').isString().notEmpty()],
  async (req: Request, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    const { name, email, phone, group } = req.body as { name: string; email?: string; phone?: string; group?: string };
    const rsvpToken = crypto.randomBytes(16).toString('hex');
    const guest = await Guest.create({ event: req.params.eventId, name, email, phone, group, rsvpToken, invitedAt: new Date() });
    res.status(201).json({ guest });
  }
);

router.put('/guest/:id', async (req: Request, res: Response) => {
  const guest = await Guest.findByIdAndUpdate(req.params.id, req.body, { new: true });
  if (!guest) return res.status(404).json({ error: 'Not found' });
  res.json({ guest });
});

router.delete('/guest/:id', async (req: Request, res: Response) => {
  const guest = await Guest.findByIdAndDelete(req.params.id);
  if (!guest) return res.status(404).json({ error: 'Not found' });
  res.json({ ok: true });
});

router.post('/import/:eventId', async (req: Request, res: Response) => {
  const guests = (req.body?.guests as Array<any>) || [];
  const created = await Guest.insertMany(
    guests.map((g) => ({
      event: req.params.eventId,
      name: g.name,
      email: g.email,
      phone: g.phone,
      group: g.group,
      rsvpToken: require('crypto').randomBytes(16).toString('hex'),
      rsvpStatus: 'Invited',
    }))
  );
  res.status(201).json({ guests: created });
});

router.get('/summary/:eventId', async (req: Request, res: Response) => {
  const eventId = req.params.eventId;
  const pipeline = [
    { $match: { event: new (require('mongoose').Types.ObjectId)(eventId) } },
    { $group: { _id: '$rsvpStatus', count: { $sum: 1 } } },
  ];
  // @ts-ignore
  const result = await (Guest as any).aggregate(pipeline);
  const summary: Record<string, number> = { Invited: 0, Attending: 0, Declined: 0, Maybe: 0 };
  for (const row of result) summary[row._id] = row.count;
  res.json({ summary });
});

export default router;
