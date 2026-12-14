import { Router } from 'express';
import {
  addIncidentNote,
  createIncident,
  deleteIncident,
  getIncidentById,
  listIncidents,
  updateIncident,
} from '../controllers/incidentController.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody, validateObjectId } from '../middleware/validate.js';
import {
  addIncidentNoteSchema,
  createIncidentSchema,
  updateIncidentSchema,
} from '../validators/incidentValidator.js';

const router = Router();

router.use(requireAuth);

router.get('/', listIncidents);
router.post('/', validateBody(createIncidentSchema), createIncident);
router.get('/:id', validateObjectId('id'), getIncidentById);
router.patch(
  '/:id',
  validateObjectId('id'),
  validateBody(updateIncidentSchema),
  updateIncident
);
router.post(
  '/:id/notes',
  validateObjectId('id'),
  validateBody(addIncidentNoteSchema),
  addIncidentNote
);
router.delete('/:id', validateObjectId('id'), deleteIncident);

export default router;
