import { z } from 'zod';
import { DEPLOYMENT_STATUSES } from '../models/Deployment.js';
import { SERVICE_ENVIRONMENTS } from '../models/Service.js';

export const createDeploymentSchema = z.object({
  serviceId: z.string().trim().min(1, 'Service is required'),
  version: z.string().trim().min(1, 'Version tag is required').max(40),
  commitSha: z
    .string()
    .trim()
    .max(40)
    .regex(/^[a-fA-F0-9]*$/, 'Commit SHA must be hexadecimal')
    .optional()
    .default(''),
  environment: z.enum(SERVICE_ENVIRONMENTS).default('production'),
  status: z.enum(DEPLOYMENT_STATUSES).default('success'),
  notes: z.string().trim().max(400).optional().default(''),
});

export const updateDeploymentSchema = z
  .object({
    status: z.enum(DEPLOYMENT_STATUSES).optional(),
    notes: z.string().trim().max(400).optional(),
  })
  .refine(
    (data) => Object.keys(data).length > 0,
    'At least one field must be provided for update'
  );
