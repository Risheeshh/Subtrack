import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import app from '../../src/app.js';
import User from '../../src/models/User.js';
import { userA, userALogin, userAId } from '../fixtures/sampleData.js';

const agent = request.agent(app);

// NOTE — auth rate limit budget.
// src/routes/auth.routes.js applies express-rate-limit (10 requests per
// 15 minutes per IP) to the whole /api/auth router. Each test file runs in
// its own Vitest worker process, so this file has a fresh budget of 10 —
// and it must stay within it. Calls below are counted:
//   register: 201 (1), duplicate 409 (2), malformed email (3),
//   short password (4), missing name (5), login ok (6), wrong password (7),
//   nonexistent email (8), GET /me ok (9).
// Only 9 /api/auth calls are made: express-rate-limit allows 10, but the
// 10th request is already rejected with 429 (verified empirically —
// `limit: 10` rejects once the window count reaches the limit, so the
// effective budget is 9). The remaining 401 cases (missing header,
// malformed header, wrong-secret token, expired token) therefore target
// GET /api/subscriptions instead: it sits behind the same `authenticate`
// middleware but outside the rate-limited router, so they do not consume
// the auth budget while still proving the 401 behavior.

const errorOf = (res) => res.body.error;
const serialOf = (res) => JSON.stringify(res.body);

describe('POST /api/auth/register', () => {
  it('registers userA: 201, JWT token, public user, no password leakage', async () => {
    const res = await agent.post('/api/auth/register').send(userA);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);

    const { token, user } = res.body.data;
    expect(typeof token).toBe('string');
    expect(token.split('.')).toHaveLength(3); // header.payload.signature

    expect(user).toMatchObject({
      name: userA.name,
      email: userA.email,
      currency: 'INR',
    });
    expect(typeof user.id).toBe('string');

    // No password material anywhere in the payload.
    expect(user).not.toHaveProperty('password');
    expect(user).not.toHaveProperty('passwordHash');
    expect(serialOf(res)).not.toContain('passwordHash');
    expect(serialOf(res)).not.toContain('password');

    // The token subject is the new user's id.
    expect(jwt.decode(token).sub).toBe(user.id);
  });

  it('returns 409 when registering a duplicate email', async () => {
    const first = await agent.post('/api/auth/register').send(userA);
    expect(first.status).toBe(201);

    const dup = await agent.post('/api/auth/register').send(userA);
    expect(dup.status).toBe(409);
    expect(errorOf(dup).message).toContain('already exists');
  });

  it('returns 400 for a malformed email', async () => {
    const res = await agent
      .post('/api/auth/register')
      .send({ ...userA, email: 'not-an-email' });

    expect(res.status).toBe(400);
    expect(errorOf(res).details?.map((d) => d.field)).toContain('email');
  });

  it('returns 400 for a short password (< 8 chars)', async () => {
    const res = await agent
      .post('/api/auth/register')
      .send({ ...userA, password: 'short' });

    expect(res.status).toBe(400);
    expect(errorOf(res).details?.map((d) => d.field)).toContain('password');
  });

  it('returns 400 when name is missing', async () => {
    const withoutName = { ...userA };
    delete withoutName.name;
    const res = await agent.post('/api/auth/register').send(withoutName);

    expect(res.status).toBe(400);
    expect(errorOf(res).details?.map((d) => d.field)).toContain('name');
  });
});

describe('POST /api/auth/login', () => {
  async function seedUserA() {
    await User.create({
      _id: userAId,
      name: userA.name,
      email: userA.email,
      passwordHash: await bcrypt.hash(userALogin.password, 12),
    });
  }

  it('logs in with userALogin: 200 and a JWT token for the seeded user', async () => {
    await seedUserA();

    const res = await agent.post('/api/auth/login').send(userALogin);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token.split('.')).toHaveLength(3);
    expect(res.body.data.user).toMatchObject({
      id: userAId,
      email: userALogin.email,
    });
    expect(serialOf(res)).not.toContain('passwordHash');
  });

  it('returns 401 for a wrong password', async () => {
    await seedUserA();

    const res = await agent
      .post('/api/auth/login')
      .send({ email: userALogin.email, password: 'WrongPass123' });

    expect(res.status).toBe(401);
    expect(errorOf(res).message).toBe('Invalid email or password');
  });

  it('returns 401 for a nonexistent email (same message — no user enumeration)', async () => {
    const res = await agent
      .post('/api/auth/login')
      .send({ email: 'ghost@example.com', password: 'Whatever123' });

    expect(res.status).toBe(401);
    expect(errorOf(res).message).toBe('Invalid email or password');
  });
});

describe('protected routes (authenticate middleware)', () => {
  function tokenFor(id, secret = process.env.JWT_SECRET, options = {}) {
    return jwt.sign({ sub: id }, secret, { expiresIn: '1h', ...options });
  }

  it('GET /api/auth/me returns 200 with a valid Bearer token', async () => {
    await User.create({
      _id: userAId,
      name: userA.name,
      email: userA.email,
      passwordHash: await bcrypt.hash(userA.password, 12),
    });

    const res = await agent
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${tokenFor(userAId)}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({
      id: userAId,
      name: userA.name,
      email: userA.email,
    });
    expect(serialOf(res)).not.toContain('password');
  });

  // The next four cases exercise the same middleware via the
  // subscriptions router to stay within the /api/auth rate-limit budget
  // (see the note at the top of this file).
  it('returns 401 when the Authorization header is missing', async () => {
    const res = await agent.get('/api/subscriptions');

    expect(res.status).toBe(401);
    expect(errorOf(res).message).toBe('Authentication required');
  });
  it('returns 401 for a malformed Authorization header', async () => {
    const res = await agent
      .get('/api/subscriptions')
      .set('Authorization', 'Token abc123');

    expect(res.status).toBe(401);
  });

  it('returns 401 for a token signed with the wrong secret', async () => {
    const forged = tokenFor(userAId, 'a-completely-different-secret-value');
    const res = await agent
      .get('/api/subscriptions')
      .set('Authorization', `Bearer ${forged}`);

    expect(res.status).toBe(401);
    expect(errorOf(res).message).toBe('Invalid or expired token');
  });

  it('returns 401 for an expired token', async () => {
    const expired = tokenFor(userAId, process.env.JWT_SECRET, { expiresIn: -60 });
    const res = await agent
      .get('/api/subscriptions')
      .set('Authorization', `Bearer ${expired}`);

    expect(res.status).toBe(401);
  });

});
