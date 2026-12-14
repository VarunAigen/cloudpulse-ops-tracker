import { z } from 'zod';
import {
  SERVICE_ENVIRONMENTS,
  SERVICE_HEALTH_STATUSES,
} from '../models/Service.js';

const optionalUrlSchema = z
  .string()
  .trim()
  .refine(
    (val) => val === '' || /^https?:\/\/.+/.test(val),
    'Repository URL must start with http:// or https://'
  )
  .optional();

export const createServiceSchema = z.object({
  name: z.string().trim().min(2, 'Service name must be at least 2 characters').max(80),
  environment: z.enum(SERVICE_ENVIRONMENTS).default('production'),
  ownerTeam: z.string().trim().min(2, 'Owner team is required').max(60),
  repoUrl: optionalUrlSchema.default(''),
  healthStatus: z.enum(SERVICE_HEALTH_STATUSES).default('healthy'),
  uptimeTarget: z.coerce.number().min(50).max(100).default(99.9),
  description: z.string().trim().max(300).optional().default(''),
});

export const updateServiceSchema = createServiceSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  'At least one field must be provided for update'
);
