import twilio from 'twilio';
import { env } from '../config/env';

const client = env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN ? twilio(env.TWILIO_ACCOUNT_SID, env.TWILIO_AUTH_TOKEN) : null;

export async function sendSms(to: string, body: string): Promise<void> {
  if (!client || !env.TWILIO_FROM_NUMBER) return;
  await client.messages.create({ to, from: env.TWILIO_FROM_NUMBER, body });
}
