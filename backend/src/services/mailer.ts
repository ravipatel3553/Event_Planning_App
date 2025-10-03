import sgMail from '@sendgrid/mail';
import { env } from '../config/env';

if (env.SENDGRID_API_KEY) {
  sgMail.setApiKey(env.SENDGRID_API_KEY);
}

export async function sendMail(to: string, subject: string, html: string): Promise<void> {
  if (!env.SENDGRID_API_KEY) {
    return; // noop in dev without key
  }
  await sgMail.send({ to, from: 'noreply@eventease.app', subject, html });
}
