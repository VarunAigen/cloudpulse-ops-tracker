import { Router } from 'express';
import {
  createDeployment,
  deleteDeployment,
  listDeployments,
  updateDeployment,
} from '../controllers/deploymentController.js';
import { requireAuth } from '../middleware/auth.js';
import { validateBody, validateObjectId } from '../middleware/validate.js';
import {
  createDeploymentSchema,
  updateDeploymentSchema,
} from '../validators/deploymentValidator.js';

const router = Router();

router.use(requireAuth);

router.get('/', listDeployments);
router.post('/', validateBody(createDeploymentSchema), createDeployment);
router.patch(
  '/:id',
  validateObjectId('id'),
  validateBody(updateDeploymentSchema),
  updateDeployment
);
router.delete('/:id', validateObjectId('id'), deleteDeployment);

export default router;
