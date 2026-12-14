import { Deployment } from '../models/Deployment.js';
import { Incident } from '../models/Incident.js';
import { Service } from '../models/Service.js';
import { AppError } from '../utils/AppError.js';
import { escapeRegex } from '../utils/ownership.js';

export async function listServices(req, res) {
  const { environment, healthStatus, search } = req.query;
  const filter = { userId: req.user._id };

  if (environment) {
    filter.environment = environment;
  }
  if (healthStatus) {
    filter.healthStatus = healthStatus;
  }
  if (search && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ name: regex }, { ownerTeam: regex }];
  }

  const [services, openIncidentCounts] = await Promise.all([
    Service.find(filter).sort({ updatedAt: -1 }),
    Incident.aggregate([
      {
        $match: {
          userId: req.user._id,
          status: { $ne: 'resolved' },
        },
      },
      {
        $group: {
          _id: '$serviceId',
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  const countMap = new Map(
    openIncidentCounts.map((item) => [item._id.toString(), item.count])
  );

  const enriched = services.map((svc) => ({
    ...svc.toJSON(),
    openIncidentCount: countMap.get(svc._id.toString()) || 0,
  }));

  res.json({
    success: true,
    data: { services: enriched },
  });
}

export async function getServiceById(req, res) {
  const service = await Service.findOne({
    _id: req.params.id,
    userId: req.user._id,
  });

  if (!service) {
    throw new AppError('Service not found', 404);
  }

  const [incidents, deployments] = await Promise.all([
    Incident.find({ serviceId: service._id, userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(10),
    Deployment.find({ serviceId: service._id, userId: req.user._id })
      .sort({ deployedAt: -1 })
      .limit(10),
  ]);

  res.json({
    success: true,
    data: {
      service,
      incidents,
      deployments,
    },
  });
}

export async function createService(req, res) {
  const service = await Service.create({
    ...req.body,
    userId: req.user._id,
  });

  res.status(201).json({
    success: true,
    data: { service },
  });
}

export async function updateService(req, res) {
  const service = await Service.findOneAndUpdate(
    { _id: req.params.id, userId: req.user._id },
    { $set: req.body },
    { new: true, runValidators: true }
  );

  if (!service) {
    throw new AppError('Service not found', 404);
  }

  res.json({
    success: true,
    data: { service },
  });
}

export async function deleteService(req, res) {
  const service = await Service.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
  });

  if (!service) {
    throw new AppError('Service not found', 404);
  }

  await Promise.all([
    Incident.deleteMany({ serviceId: service._id, userId: req.user._id }),
    Deployment.deleteMany({ serviceId: service._id, userId: req.user._id }),
  ]);

  res.json({
    success: true,
    data: { deletedId: service._id },
  });
}
