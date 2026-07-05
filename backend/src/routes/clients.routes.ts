import { Router } from 'express';
import {
  getClients,
  createClient,
  updateClient,
  deleteClient,
  getClientActivity,
  exportClientCSV
} from '../controllers/clients.controller';
import { authenticateToken, requireAdmin } from '../middleware/auth';

const router = Router();

router.use(authenticateToken);

router.get('/', getClients);
router.post('/', createClient);
router.put('/:id', updateClient);
router.delete('/:id', requireAdmin, deleteClient);
router.get('/:id/activity', getClientActivity);
router.get('/:id/export-csv', exportClientCSV);

export default router;
