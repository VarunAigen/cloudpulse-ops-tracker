import mongoose from 'mongoose';
import { AppError } from '../utils/AppError.js';

export function validateBody(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const issues = result.error.issues || result.error.errors || [];
      const formatted = issues.map((issue) => ({
        field: issue.path.join('.') || 'body',
        message: issue.message,
      }));
      return next(new AppError('Validation failed', 400, formatted));
    }
    req.body = result.data;
    return next();
  };
}

export function validateObjectId(paramName = 'id') {
  return (req, _res, next) => {
    const value = req.params[paramName];
    if (!mongoose.isValidObjectId(value)) {
      return next(new AppError(`Invalid ${paramName} identifier`, 400));
    }
    return next();
  };
}
