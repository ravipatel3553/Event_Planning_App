import request from 'supertest';
import app from '../src/app';
import { setupInMemoryMongo, teardownInMemoryMongo } from './utils';
import { User } from '../src/models/User';
import { PasswordResetToken } from '../src/models/PasswordResetToken';

describe('Auth reset password', () => {
  beforeAll(async () => { await setupInMemoryMongo(); });
  afterAll(async () => { await teardownInMemoryMongo(); });

  it('request and confirm', async () => {
    await User.create({ name: 'A', email: 'a@b.com', passwordHash: 'x' });
    const reqRes = await request(app).post('/api/auth/reset-request').send({ email: 'a@b.com' });
    expect(reqRes.status).toBe(200);
    const rec = await PasswordResetToken.findOne({}).lean();
    expect(rec?.token).toBeTruthy();
    const conf = await request(app).post('/api/auth/reset-confirm').send({ token: rec!.token, newPassword: 'newpass1' });
    expect(conf.status).toBe(200);
  });

  it('invalid token fails', async () => {
    const conf = await request(app).post('/api/auth/reset-confirm').send({ token: 'bad', newPassword: 'xxyyzz' });
    expect(conf.status).toBeGreaterThanOrEqual(400);
  });
});


