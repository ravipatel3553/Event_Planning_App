/// <reference types="jest" />
import request from 'supertest';
import app from '../src/app';
import { setupInMemoryMongo, teardownInMemoryMongo } from './utils';

describe('Auth signup', () => {
  beforeAll(async () => { await setupInMemoryMongo(); });
  afterAll(async () => { await teardownInMemoryMongo(); });

  it('signs up successfully', async () => {
    const res = await request(app).post('/api/auth/signup').send({ name: 'A', email: 'a@b.com', password: 'secret1' });
    expect(res.status).toBe(201);
    expect(res.body.token).toBeTruthy();
  });

  it('conflict on duplicate email', async () => {
    const res = await request(app).post('/api/auth/signup').send({ name: 'A', email: 'a@b.com', password: 'secret1' });
    expect(res.status).toBe(409);
  });
});


