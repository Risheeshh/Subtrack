import AppError from '../utils/AppError.js';

export default function notFound(_req, _res, next) {
  next(new AppError('Route not found', 404));
}
