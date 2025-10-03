import request from 'supertest';
import app from '../src/app';

describe('Auth basic validation', () => {
  it('POST /api/auth/login missing fields', async () => {
    const res = await request(app).post('/api/auth/login').send({});
    expect(res.status).toBeGreaterThanOrEqual(400);
  });
});


