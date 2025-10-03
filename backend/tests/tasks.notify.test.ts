/// <reference types="jest" />
import request from 'supertest';
import app from '../src/app';
import { setupInMemoryMongo, teardownInMemoryMongo, signTestJwt } from './utils';
import { User } from '../src/models/User';

describe('Tasks notify due', () => {
  let token: string; let eventId: string;
  beforeAll(async () => {
    await setupInMemoryMongo();
    const u = await User.create({ name: 'A', email: 'a@b.com', passwordHash: 'x', expoPushToken: 'ExponentPushToken[xyz]' });
    token = signTestJwt(u.id);
    const ev = await request(app).post('/api/events').set('Authorization', `Bearer ${token}`).send({ name: 'E', dateTime: new Date().toISOString() });
    eventId = ev.body.event._id;
    await request(app).post(`/api/tasks/${eventId}`).set('Authorization', `Bearer ${token}`).send({ description: 'Soon', dueDate: new Date(Date.now() + 30 * 60 * 1000).toISOString() });
  });
  afterAll(async () => { await teardownInMemoryMongo(); });

  it('responds with sent count', async () => {
    const res = await request(app).post('/api/tasks/notify/due').set('Authorization', `Bearer ${token}`).send();
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('sent');
  });
});


