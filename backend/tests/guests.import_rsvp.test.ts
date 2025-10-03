import request from 'supertest';
import app from '../src/app';
import { setupInMemoryMongo, teardownInMemoryMongo, signTestJwt } from './utils';
import { User } from '../src/models/User';
import { Guest } from '../src/models/Guest';

describe('Guests import and RSVP', () => {
  let token: string;
  let eventId: string;

  beforeAll(async () => {
    await setupInMemoryMongo();
    const u = await User.create({ name: 'A', email: 'a@b.com', passwordHash: 'x' });
    token = signTestJwt(u.id);
    const ev = await request(app).post('/api/events').set('Authorization', `Bearer ${token}`).send({ name: 'E', dateTime: new Date().toISOString() });
    eventId = ev.body.event._id;
  });
  afterAll(async () => { await teardownInMemoryMongo(); });

  it('imports contacts and RSVP works', async () => {
    const imp = await request(app)
      .post(`/api/guests/import/${eventId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ guests: [{ name: 'G1', email: 'g1@x.com' }, { name: 'G2', phone: '123' }] });
    expect(imp.status).toBe(201);
    const one = await Guest.findOne({ email: 'g1@x.com' });
    expect(one?.rsvpToken).toBeTruthy();
    const rsvp = await request(app).post(`/api/guests/rsvp/${one!.rsvpToken}`).send({ status: 'Attending' });
    expect(rsvp.status).toBe(200);
  });

  it('GET RSVP link returns HTML', async () => {
    const g = await Guest.findOne({ email: 'g1@x.com' });
    const res = await request(app).get(`/api/guests/rsvp/${g!.rsvpToken}/attending`);
    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toContain('text/html');
  });
});


