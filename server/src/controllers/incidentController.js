import mongoose from 'mongoose';
import { Incident } from '../models/Incident.js';
import { AppError } from '../utils/AppError.js';
import { assertOwnedService, escapeRegex } from '../utils/ownership.js';

export async function listIncidents(req, res) {
  const { status, severity, serviceId, search, page = 1, limit = 20 } = req.query;
  const filter = { userId: req.user._id };

  if (status) {
    filter.status = status;
  }
  if (severity) {
    filter.severity = severity;
  }
  if (serviceId) {
    if (!mongoose.isValidObjectId(serviceId)) {
      throw new AppError('Invalid serviceId filter', 400);
    }
    filter.serviceId = serviceId;
  }
  if (search && search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ title: regex }, { description: regex }];
  }

  const parsedPage = Math.max(1, Number(page) || 1);
  const parsedLimit = Math.min(50, Math.max(1, Number(limit) || 20));
  const skip = (parsedPage - 1) * parsedLimit;

  const [incidents, total] = await Promise.all([
    Incident.find(filter)
      .populate('serviceId', 'name environment healthStatus')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parsedLimit),
    Incident.countDocuments(filter),
  ]);

  res.json({
    success: true,
    data: {
      incidents,
      pagination: {
        page: parsedPage,
        limit: parsedLimit,
        total,
        totalPages: Math.max(1, Math.ceil(total / parsedLimit)),
      },
    },
  });
}

export async function getIncidentById(req, res) {
  const incident = await Incident.findOne({
    _id: req.params.id,
    userId: req.user._id,
  }).populate('serviceId', 'name environment healthStatus ownerTeam');

  if (!incident) {
    throw new AppError('Incident not found', 404);
  }

  res.json({
    success: true,
    data: { incident },
  });
}

export async function createIncident(req, res) {
  const service = await assertOwnedService(req.body.serviceId, req.user._id);
  const resolvedAt = req.body.status === 'resolved' ? new Date() : null;

  const incident = await Incident.create({
    ...req.body,
    serviceId: service._id,
    userId: req.user._id,
    resolvedAt,
    timelineNotes: [
      {
        message: `Incident created with status "${req.body.status}" (${req.body.severity})`,
        authorName: req.user.name,
      },
    ],
  });

  await incident.populate('serviceId', 'name environment healthStatus');

  res.status(201).json({
    success: true,
    data: { incident },
  });
}

export async function updateIncident(req, res) {
  const existing = await Incident.findOne({
    _id: req.params.id,
    userId: req.user._id,
  });

  if (!existing) {
    throw new AppError('Incident not found', 404);
  }

  if (req.body.serviceId && req.body.serviceId !== existing.serviceId.toString()) {
    await assertOwnedService(req.body.serviceId, req.user._id);
  }

  const previousStatus = existing.status;
  Object.assign(existing, req.body);

  if (req.body.status && req.body.status !== previousStatus) {
    existing.timelineNotes.push({
      message: `Status changed from "${previousStatus}" to "${req.body.status}"`,
      authorName: req.user.name,
    });
    existing.resolvedAt = req.body.status === 'resolved' ? new Date() : null;
  }

  await existing.save();
  await existing.populate('serviceId', 'name environment healthStatus');

  res.json({
    success: true,
    data: { incident: existing },
  });
}

export async function addIncidentNote(req, res) {
  const incident = await Incident.findOne({
    _id: req.params.id,
    userId: req.user._id,
  });

  if (!incident) {
    throw new AppError('Incident not found', 404);
  }

  incident.timelineNotes.push({
    message: req.body.message,
    authorName: req.user.name,
  });

  await incident.save();
  await incident.populate('serviceId', 'name environment healthStatus');

  res.status(201).json({
    success: true,
    data: { incident },
  });
}

export async function deleteIncident(req, res) {
  const incident = await Incident.findOneAndDelete({
    _id: req.params.id,
    userId: req.user._id,
  });

  if (!incident) {
    throw new AppError('Incident not found', 404);
  }

  res.json({
    success: true,
    data: { deletedId: incident._id },
  });
}
