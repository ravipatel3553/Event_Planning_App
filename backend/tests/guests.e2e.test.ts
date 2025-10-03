import request from 'supertest';
import app from '../src/app';
import { setupInMemoryMongo, teardownInMemoryMongo, signTestJwt } from './utils';
import { User } from '../src/models/User';

describe('Guests E2E', () => {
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

  it('add/list/update/delete guest', async () => {
    const add = await request(app)
      .post(`/api/guests/${eventId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ name: 'Alice', email: 'a@b.com', rsvpStatus: 'Invited' });
    expect(add.status).toBe(201);
    const gid = add.body.guest._id;

    const list = await request(app).get(`/api/guests/${eventId}`).set('Authorization', `Bearer ${token}`);
    expect(list.status).toBe(200);

    const upd = await request(app)
      .put(`/api/guests/guest/${gid}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ rsvpStatus: 'Attending' });
    expect(upd.status).toBe(200);

    const del = await request(app)
      .delete(`/api/guests/guest/${gid}`)
      .set('Authorization', `Bearer ${token}`);
    expect(del.status).toBe(200);
  });
});


