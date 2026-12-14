import { Router } from 'express';
import {
  createService,
  deleteService,
  getServiceById,
  listServices,
  updateService,
} from '../controllers/serviceController.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody, validateObjectId } from '../middleware/validate.js';
import {
  createServiceSchema,
  updateServiceSchema,
} from '../validators/serviceValidator.js';

const router = Router();

router.use(requireAuth);

router.get('/', listServices);
router.post('/', validateBody(createServiceSchema), createService);
router.get('/:id', validateObjectId('id'), getServiceById);
router.patch(
  '/:id',
  validateObjectId('id'),
  validateBody(updateServiceSchema),
  updateService
);
router.delete('/:id', validateObjectId('id'), deleteService);

export default router;
