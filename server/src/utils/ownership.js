import mongoose from 'mongoose';
import { Service } from '../models/Service.js';
import { AppError } from '../utils/AppError.js';

export async function assertOwnedService(serviceId, userId) {
  if (!mongoose.isValidObjectId(serviceId)) {
    throw new AppError('Invalid serviceId identifier', 400);
  }
  const service = await Service.findOne({ _id: serviceId, userId });
  if (!service) {
    throw new AppError('Referenced service was not found', 404);
  }
  return service;
}

export function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
