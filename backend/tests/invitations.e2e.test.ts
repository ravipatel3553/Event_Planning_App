import request from 'supertest';
import app from '../src/app';
import { setupInMemoryMongo, teardownInMemoryMongo, signTestJwt } from './utils';
import { User } from '../src/models/User';

describe('Invitations E2E', () => {
  let token: string;
  let eventId: string;

  beforeAll(async () => {
    await setupInMemoryMongo();
    const user = await User.create({ name: 'Test', email: 't@e.com', passwordHash: 'x' });
    token = signTestJwt(user.id);
    const ev = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'E', dateTime: new Date().toISOString() });
    eventId = ev.body.event._id;
    await request(app)
      .post(`/api/guests/${eventId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Alice', email: 'a@b.com', rsvpStatus: 'Invited' });
  });

  afterAll(async () => {
    await teardownInMemoryMongo();
  });

  it('send and resend invitations endpoints respond', async () => {
    const send = await request(app)
      .post(`/api/invitations/${eventId}/send`)
      .set('Authorization', `Bearer ${token}`)
      .send({ subject: 'Hi', body: 'Hello [Guest Name]', channels: ['email'] });
    expect([200, 201]).toContain(send.status);

    const resend = await request(app)
      .post(`/api/invitations/${eventId}/resend`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'Invited', channels: ['email'] });
    expect([200, 201]).toContain(resend.status);
  });
});


