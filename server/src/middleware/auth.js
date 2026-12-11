import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import AppError from '../utils/AppError.js';

export default function authenticate(req, _res, next) {
  const authorization = req.get('authorization');

  if (!authorization?.startsWith('Bearer ')) {
    return next(new AppError('Authentication required', 401));
  }

  const token = authorization.slice('Bearer '.length);
  const payload = jwt.verify(token, env.JWT_SECRET);

  if (typeof payload === 'string' || typeof payload.sub !== 'string') {
    return next(new AppError('Invalid or expired token', 401));
  }

  req.user = { id: payload.sub };
  return next();
}
