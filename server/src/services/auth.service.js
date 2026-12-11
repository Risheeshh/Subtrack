import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import AppError from '../utils/AppError.js';
import User from '../models/User.js';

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
  const passwordMatches =
    user && (await bcrypt.compare(password, user.passwordHash));

  if (!passwordMatches) {
    throw new AppError('Invalid email or password', 401);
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
