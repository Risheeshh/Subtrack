import bcrypt from 'bcryptjs';
import { OAuth2Client } from 'google-auth-library';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import AppError from '../utils/AppError.js';
import User from '../models/User.js';

const googleClient = new OAuth2Client();

function serializeUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    currency: user.currency,
  };
}

function createSession(user) {
  const token = jwt.sign({ sub: user._id.toString() }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });

  return {
    token,
    user: serializeUser(user),
  };
}

/**
 * Creates a user with a bcrypt-hashed password and starts a JWT session.
 */
export async function register({ name, email, password }) {
  const existingUser = await User.findOne({ email });

  if (existingUser) {
    throw new AppError('An account with this email already exists', 409);
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({ name, email, passwordHash });

  return createSession(user);
}

/**
 * Verifies credentials and starts a JWT session without exposing password data.
 */
export async function login({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');
  const passwordMatches = Boolean(
    user?.passwordHash && (await bcrypt.compare(password, user.passwordHash)),
  );

  if (!passwordMatches) {
    throw new AppError('Invalid email or password', 401);
  }

  return createSession(user);
}

/**
 * Verifies a Google ID token, links a verified existing email, and starts a JWT session.
 */
export async function googleSignIn(credential) {
  if (!env.GOOGLE_CLIENT_ID) {
    throw new AppError('Google sign-in is not configured', 503);
  }

  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: env.GOOGLE_CLIENT_ID,
    });
    payload = ticket.getPayload();
  } catch (error) {
    if (error.code) {
      throw new AppError('Google sign-in is temporarily unavailable', 503);
    }
    throw new AppError('Invalid Google credential', 401);
  }

  if (!payload?.sub || !payload.email || payload.email_verified !== true) {
    throw new AppError('Google must provide a verified email address', 401);
  }

  const email = payload.email.toLowerCase();
  let user = await User.findOne({ googleId: payload.sub });

  if (!user) {
    user = await User.findOne({ email }).select('+googleId');

    if (user) {
      if (user.googleId && user.googleId !== payload.sub) {
        throw new AppError(
          'This email is already linked to another Google account',
          409,
        );
      }

      user.googleId = payload.sub;
      await user.save();
    } else {
      const name =
        payload.name?.trim().slice(0, 80) ||
        email.split('@')[0].slice(0, 80) ||
        'Google user';
      user = await User.create({ name, email, googleId: payload.sub });
    }
  }

  return createSession(user);
}

/**
 * Returns the public profile for an authenticated user.
 */
export async function getCurrentUser(userId) {
  const user = await User.findById(userId);

  if (!user) {
    throw new AppError('Authentication required', 401);
  }

  return serializeUser(user);
}
