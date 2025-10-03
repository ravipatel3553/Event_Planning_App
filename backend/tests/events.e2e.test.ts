import request from 'supertest';
import app from '../src/app';
import { setupInMemoryMongo, teardownInMemoryMongo, signTestJwt } from './utils';
import { User } from '../src/models/User';

describe('Events E2E', () => {
  let token: string;

  beforeAll(async () => {
    await setupInMemoryMongo();
    const user = await User.create({ name: 'Test', email: 'test@example.com', passwordHash: 'x' });
    token = signTestJwt(user.id);
  });

  afterAll(async () => {
    await teardownInMemoryMongo();
  });

  it('create -> list -> get -> update -> delete', async () => {
    const create = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'My Event', dateTime: new Date().toISOString(), location: { address: 'Addr' } });
    expect(create.status).toBe(201);
    const id = create.body.event._id;

    const list = await request(app).get('/api/events').set('Authorization', `Bearer ${token}`);
    expect(list.status).toBe(200);
    expect(Array.isArray(list.body.events)).toBe(true);

    const get = await request(app).get(`/api/events/${id}`).set('Authorization', `Bearer ${token}`);
    expect(get.status).toBe(200);
    expect(get.body.event.name).toBe('My Event');

    const upd = await request(app)
      .put(`/api/events/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Updated' });
    expect(upd.status).toBe(200);

    const del = await request(app).delete(`/api/events/${id}`).set('Authorization', `Bearer ${token}`);
    expect(del.status).toBe(200);
  });
});


