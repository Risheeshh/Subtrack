import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { ZodError } from 'zod';
import { env } from '../config/env.js';
import AppError from '../utils/AppError.js';

function validationDetails(issues) {
  return issues.map((issue) => ({
    field: issue.path.join('.'),
    message: issue.message,
  }));
}

export default function errorHandler(error, _req, res, _next) {
  if (res.headersSent) {
    return _next(error);
  }

  let statusCode = 500;
  let message = 'Internal server error';
  let details;

  if (error instanceof AppError) {
    statusCode = error.statusCode;
    message = error.message;
  } else if (error instanceof ZodError) {
    statusCode = 400;
    message = 'Invalid request data';
    details = validationDetails(error.issues);
  } else if (error instanceof mongoose.Error.CastError) {
    statusCode = 400;
    message = 'Invalid id';
  } else if (error instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    message = 'Validation failed';
    details = validationDetails(
      Object.values(error.errors).map(({ path, message: issueMessage }) => ({
        path: [path],
        message: issueMessage,
      })),
    );
  } else if (error.code === 11000) {
    statusCode = 409;
    message = 'A record with these values already exists';
  } else if (error instanceof jwt.JsonWebTokenError) {
    statusCode = 401;
    message = 'Invalid or expired token';
  } else if (error.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Invalid JSON body';
  } else if (error.type === 'entity.too.large') {
    statusCode = 413;
    message = 'Request body is too large';
  }

  if (statusCode === 500) {
    process.stderr.write(`${error.stack ?? error.message}\n`);
  }

  const errorResponse = { message };

  if (details?.length) {
    errorResponse.details = details;
  }
  if (env.NODE_ENV === 'development' && statusCode === 500 && error.stack) {
    errorResponse.stack = error.stack;
  }

  res.status(statusCode).json({
    success: false,
    error: errorResponse,
  });
}
