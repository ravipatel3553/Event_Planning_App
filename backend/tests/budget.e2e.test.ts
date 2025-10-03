import request from 'supertest';
import app from '../src/app';
import { setupInMemoryMongo, teardownInMemoryMongo, signTestJwt } from './utils';
import { User } from '../src/models/User';

describe('Budget/Expenses E2E', () => {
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
  });

  afterAll(async () => {
    await teardownInMemoryMongo();
  });

  it('set budget and manage expense', async () => {
    const setBudget = await request(app)
      .put(`/api/budgets/${eventId}/budget`)
      .set('Authorization', `Bearer ${token}`)
      .send({ budgetTotal: 1000 });
    expect(setBudget.status).toBe(200);

    const add = await request(app)
      .post(`/api/budgets/${eventId}/expenses`)
      .set('Authorization', `Bearer ${token}`)
      .send({ description: 'Venue', category: 'Venue', estimatedAmount: 600 });
    expect(add.status).toBe(201);
    const expId = add.body.expense._id;

    const list = await request(app).get(`/api/budgets/${eventId}/expenses`).set('Authorization', `Bearer ${token}`);
    expect(list.status).toBe(200);

    const upd = await request(app)
      .put(`/api/budgets/${eventId}/expenses/${expId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ actualAmount: 650, paymentStatus: 'Partial' });
    expect(upd.status).toBe(200);

    const sum = await request(app).get(`/api/budgets/${eventId}/summary`).set('Authorization', `Bearer ${token}`);
    expect(sum.status).toBe(200);

    const del = await request(app)
      .delete(`/api/budgets/${eventId}/expenses/${expId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(del.status).toBe(200);
  });
});


