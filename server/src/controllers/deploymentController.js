import mongoose from 'mongoose';
import { Deployment } from '../models/Deployment.js';
import { SERVICE_ENVIRONMENTS } from '../models/Service.js';
import { AppError } from '../utils/AppError.js';
import { assertOwnedService } from '../utils/ownership.js';

export async function listDeployments(req, res) {
  const { serviceId, status, environment } = req.query;
  const filter = { userId: req.user._id };

  if (serviceId) {
    if (!mongoose.isValidObjectId(serviceId)) {
      throw new AppError('Invalid serviceId filter', 400);
    }
    filter.serviceId = serviceId;
  }
  if (status) {
    filter.status = status;
  }
  if (environment) {
    if (!SERVICE_ENVIRONMENTS.includes(environment)) {
      throw new AppError('Invalid environment filter', 400);
    }
    filter.environment = environment;
  }

  const deployments = await Deployment.find(filter)
    .populate('serviceId', 'name environment healthStatus')
    .sort({ deployedAt: -1 })
    .limit(50);

  res.json({
    success: true,
    data: { deployments },
  });
}

export async function createDeployment(req, res) {
  const service = await assertOwnedService(req.body.serviceId, req.user._id);

  const deployment = await Deployment.create({
    ...req.body,
    serviceId: service._id,
    userId: req.user._id,
  });

  await deployment.populate('serviceId', 'name environment healthStatus');

  res.status(201).json({
    success: true,
    data: { deployment },
  });
}

export async function updateDeployment(req, res) {
  const deployment = await Deployment.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id },
    { $set: req.body },
    { new: true, runValidators: true }
  ).populate('serviceId', 'name environment healthStatus');

  if (!deployment) {
    throw new AppError('Deployment not found', 404);
  }

  res.json({
    success: true,
    data: { deployment },
  });
}

export async function deleteDeployment(req, res) {
  const deployment = await Deployment.findOneAndDelete(
    { _id: req.params.id, userId: req.user._id },
  );

  if (!deployment) {
    throw new AppError('Deployment not found', 404);
  }

  res.json({
    success: true,
    data: { deletedId: deployment._id },
  });
}
