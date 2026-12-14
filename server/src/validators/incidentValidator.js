import { z } from 'zod';
import {
  INCIDENT_SEVERITIES,
  INCIDENT_STATUSES,
} from '../models/Incident.js';

export const createIncidentSchema = z.object({
  serviceId: z.string().trim().min(1, 'Service is required'),
  title: z.string().trim().min(3, 'Title must be at least 3 characters').max(140),
  description: z
    .string()
    .trim()
    .min(5, 'Description must be at least 5 characters')
    .max(1500),
  severity: z.enum(INCIDENT_SEVERITIES).default('medium'),
  status: z.enum(INCIDENT_STATUSES).default('open'),
});

export const updateIncidentSchema = z
  .object({
    title: z.string().trim().min(3).max(140).optional(),
    description: z.string().trim().min(5).max(1500).optional(),
    severity: z.enum(INCIDENT_SEVERITIES).optional(),
    status: z.enum(INCIDENT_STATUSES).optional(),
    serviceId: z.string().trim().min(1).optional(),
  })
  .refine(
    (data) => Object.keys(data).length > 0,
    'At least one field must be provided for update'
  );

export const addIncidentNoteSchema = z.object({
  message: z.string().trim().min(2, 'Note cannot be empty').max(500),
});
