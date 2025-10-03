/// <reference types="jest" />
import request from 'supertest';
import app from '../src/app';
import { setupInMemoryMongo, teardownInMemoryMongo, signTestJwt } from './utils';
import { User } from '../src/models/User';

describe('Events validation', () => {
  let token: string;
  beforeAll(async () => {
    await setupInMemoryMongo();
    const u = await User.create({ name: 'A', email: 'a@b.com', passwordHash: 'x' });
    token = signTestJwt(u.id);
  });
  afterAll(async () => { await teardownInMemoryMongo(); });

  it('rejects missing name', async () => {
    const res = await request(app).post('/api/events').set('Authorization', `Bearer ${token}`).send({});
    expect(res.status).toBe(400);
  });
});


