import request from 'supertest';
import app from '../src/app';
import { setupInMemoryMongo, teardownInMemoryMongo, signTestJwt } from './utils';
import { User } from '../src/models/User';

describe('Tasks E2E', () => {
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

  it('add/list/update/delete task', async () => {
    const add = await request(app)
      .post(`/api/tasks/${eventId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ description: 'Book venue' });
    expect(add.status).toBe(201);
    const tid = add.body.task._id;

    const list = await request(app).get(`/api/tasks/${eventId}`).set('Authorization', `Bearer ${token}`);
    expect(list.status).toBe(200);

    const upd = await request(app)
      .put(`/api/tasks/task/${tid}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ isComplete: true });
    expect(upd.status).toBe(200);

    const del = await request(app)
      .delete(`/api/tasks/task/${tid}`)
      .set('Authorization', `Bearer ${token}`);
    expect(del.status).toBe(200);
  });
});


