import bcrypt from 'bcryptjs';
import { OAuth2Client } from 'google-auth-library';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import app from '../../src/app.js';
import { env } from '../../src/config/env.js';
import User from '../../src/models/User.js';
import { userA, userAId } from '../fixtures/sampleData.js';

const agent = request.agent(app);
const profile = {
  sub: 'google-subject-123',
  email: 'google.user@example.com',
  email_verified: true,
  name: 'Google User',
};
const verifyIdToken = vi.spyOn(OAuth2Client.prototype, 'verifyIdToken');

beforeEach(() => {
  verifyIdToken.mockResolvedValue({
    getPayload: () => ({ ...profile }),
  });
});

afterEach(() => {
  verifyIdToken.mockReset();
});

describe('POST /api/auth/google', () => {
  it('creates a passwordless user and returns a public JWT session', async () => {
    const res = await agent.post('/api/auth/google').send({
      credential: 'verified-google-id-token',
    });

    expect(res.status).toBe(200);
    expect(res.body.data.user).toMatchObject({
      name: profile.name,
      email: profile.email,
      currency: 'INR',
    });
    expect(res.body.data.token.split('.')).toHaveLength(3);
    expect(res.body.data.user).not.toHaveProperty('googleId');
    expect(res.body.data.user).not.toHaveProperty('passwordHash');
    expect(verifyIdToken).toHaveBeenCalledWith({
      idToken: 'verified-google-id-token',
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const stored = await User.findById(res.body.data.user.id)
      .select('+googleId +passwordHash');
    expect(stored.googleId).toBe(profile.sub);
    expect(stored.passwordHash).toBeUndefined();

    const returningUser = await agent.post('/api/auth/google').send({
      credential: 'verified-google-id-token',
    });

    expect(returningUser.status).toBe(200);
    expect(returningUser.body.data.user.id).toBe(res.body.data.user.id);
    expect(await User.countDocuments()).toBe(1);
  });

  it('links a verified Google identity to an existing account', async () => {
    const passwordHash = await bcrypt.hash(userA.password, 12);
    const existing = await User.create({
      _id: userAId,
      name: userA.name,
      email: profile.email,
      passwordHash,
    });

    const res = await agent.post('/api/auth/google').send({
      credential: 'verified-google-id-token',
    });

    expect(res.status).toBe(200);
    expect(res.body.data.user.id).toBe(existing._id.toString());

    const linked = await User.findById(existing._id)
      .select('+googleId +passwordHash');
    expect(linked.googleId).toBe(profile.sub);
    expect(linked.passwordHash).toBe(passwordHash);
  });

  it('rejects linking an email already bound to another Google account', async () => {
    await User.create({
      name: userA.name,
      email: profile.email,
      googleId: 'different-google-subject',
    });

    const res = await agent.post('/api/auth/google').send({
      credential: 'verified-google-id-token',
    });

    expect(res.status).toBe(409);
    expect(res.body.error.message).toContain('already linked');
  });

  it('does not allow password login for a Google-only user', async () => {
    await agent.post('/api/auth/google').send({
      credential: 'verified-google-id-token',
    });

    const res = await agent.post('/api/auth/login').send({
      email: profile.email,
      password: 'some-password',
    });

    expect(res.status).toBe(401);
    expect(res.body.error.message).toBe('Invalid email or password');
  });

  it('rejects credentials without a verified email', async () => {
    verifyIdToken.mockResolvedValue({
      getPayload: () => ({ ...profile, email_verified: false }),
    });

    const res = await agent.post('/api/auth/google').send({
      credential: 'unverified-google-id-token',
    });

    expect(res.status).toBe(401);
    expect(await User.countDocuments()).toBe(0);
  });

  it('rejects invalid ID tokens', async () => {
    verifyIdToken.mockRejectedValue(new Error('Invalid signature'));

    const res = await agent.post('/api/auth/google').send({
      credential: 'invalid-google-id-token',
    });

    expect(res.status).toBe(401);
    expect(res.body.error.message).toBe('Invalid Google credential');
  });

  it('reports missing Google configuration without attempting verification', async () => {
    const configuredClientId = env.GOOGLE_CLIENT_ID;
    env.GOOGLE_CLIENT_ID = '';

    try {
      const res = await agent.post('/api/auth/google').send({
        credential: 'verified-google-id-token',
      });

      expect(res.status).toBe(503);
      expect(res.body.error.message).toBe('Google sign-in is not configured');
      expect(verifyIdToken).not.toHaveBeenCalled();
    } finally {
      env.GOOGLE_CLIENT_ID = configuredClientId;
    }
  });
});
