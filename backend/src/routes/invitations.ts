import { Router, Request, Response } from 'express';
import { body, validationResult } from 'express-validator';
import { requireAuth } from '../middleware/auth';
import { Guest } from '../models/Guest';
import { env } from '../config/env';
import { sendMail } from '../services/mailer';
import { sendSms } from '../services/sms';
import crypto from 'crypto';

const router = Router();

router.use(requireAuth);

router.post(
  '/:eventId/send',
  [body('channels').isArray().optional(), body('subject').optional().isString(), body('body').optional().isString()],
  async (req: Request, res: Response) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ errors: errors.array() });

    let guests = await Guest.find({ event: req.params.eventId });

    // Ensure each guest has an RSVP token
    const updates: Promise<any>[] = [];
    for (const g of guests) {
      if (!g.rsvpToken) {
        g.rsvpToken = crypto.randomBytes(16).toString('hex');
        g.invitedAt = new Date();
        updates.push(g.save());
      }
    }
    if (updates.length) await Promise.all(updates);

    // Re-query to get updated tokens
    guests = await Guest.find({ event: req.params.eventId });

    const channels = (req.body?.channels as string[] | undefined) || ['email'];
    const subjTemplate = (req.body?.subject as string) || 'You are invited!';
    const bodyTemplate = (req.body?.body as string) || 'Please RSVP: [RSVP_LINK]';

    const results = [] as Array<{ guestId: string; channels: string[]; email?: string; phone?: string; sent: boolean; rsvpUrl: string }>;

    for (const g of guests) {
      const rsvpUrl = `${env.CLIENT_BASE_URL}/rsvp/${g.rsvpToken}`;
      const yesUrl = `${env.CLIENT_BASE_URL}/api/guests/rsvp/${g.rsvpToken}/attending`;
      const noUrl = `${env.CLIENT_BASE_URL}/api/guests/rsvp/${g.rsvpToken}/declined`;
      const maybeUrl = `${env.CLIENT_BASE_URL}/api/guests/rsvp/${g.rsvpToken}/maybe`;

      const replacements = (s: string) =>
        s
          .replace(/\[Guest Name\]/g, g.name || '')
          .replace(/\[RSVP_LINK\]/g, rsvpUrl)
          .replace(/\[RSVP_YES\]/g, yesUrl)
          .replace(/\[RSVP_NO\]/g, noUrl)
          .replace(/\[RSVP_MAYBE\]/g, maybeUrl);

      const subject = replacements(subjTemplate);
      const body = replacements(bodyTemplate);

      let sent = false;
      if (channels.includes('email') && g.email) {
        await sendMail(g.email, subject, `<p>${body.replace(/\n/g, '<br/>')}</p>`);
        sent = true;
      }
      if (channels.includes('sms') && g.phone) {
        await sendSms(g.phone, `${subject} - ${body}`.slice(0, 140));
        sent = true;
      }
      results.push({ guestId: g.id, channels, email: g.email || undefined, phone: g.phone || undefined, sent, rsvpUrl });
    }

    return res.json({ count: results.length, results });
  }
);

router.get('/rsvp-page/:token/:status', async (req: Request, res: Response) => {
  const status = String(req.params.status || '').toLowerCase();
  const pretty = status.charAt(0).toUpperCase() + status.slice(1);
  res.setHeader('Content-Type', 'text/html');
  res.send(`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"/><title>RSVP ${pretty}</title><style>body{font-family:Arial;padding:24px;background:#f7f7fb;color:#333} .card{max-width:520px;margin:40px auto;background:#fff;border-radius:12px;box-shadow:0 6px 20px rgba(0,0,0,.08);padding:24px} h1{font-size:22px;margin:0 0 12px;color:#111} p{line-height:1.6;margin:0 0 12px} .ok{color:#0a7} .no{color:#c33} .maybe{color:#c70}</style></head><body><div class="card"><h1>Thanks for your RSVP</h1><p class="${status==='attending'?'ok':status==='declined'?'no':'maybe'}">We recorded your response: <b>${pretty}</b>.</p><p>You can close this page now.</p></div></body></html>`);
});

router.post('/:eventId/resend', [body('status').isString()], async (req: Request, res: Response) => {
  const status = (req.body as any).status as string; // e.g., 'Invited' | 'Maybe' | 'Declined'
  const channels = ((req.body as any).channels as string[] | undefined) || ['email'];
  let guests = await Guest.find({ event: req.params.eventId, rsvpStatus: status });
  const updates: Promise<any>[] = [];
  for (const g of guests) {
    if (!g.rsvpToken) { g.rsvpToken = crypto.randomBytes(16).toString('hex'); updates.push(g.save()); }
  }
  if (updates.length) await Promise.all(updates);
  guests = await Guest.find({ event: req.params.eventId, rsvpStatus: status });

  const results: any[] = [];
  for (const g of guests) {
    const rsvpUrl = `${env.CLIENT_BASE_URL}/rsvp/${g.rsvpToken}`;
    if (channels.includes('email') && g.email) await sendMail(g.email, 'Reminder: Please RSVP', `<p>Please RSVP: <a href="${rsvpUrl}">${rsvpUrl}</a></p>`);
    if (channels.includes('sms') && g.phone) await sendSms(g.phone, `Reminder: RSVP here ${rsvpUrl}`);
    results.push({ guestId: g.id, email: g.email, phone: g.phone });
  }
  res.json({ count: results.length, results });
});

export default router;
