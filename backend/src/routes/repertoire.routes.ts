import { Router } from 'express';
import {
  getRepertoires,
  createRepertoire,
  updateRepertoire,
  deleteRepertoire,
  exportRepertoireCSV
} from '../controllers/repertoire.controller';
import { authenticateToken, requireAdmin } from '../middleware/auth';

const router = Router();

router.use(authenticateToken);

router.get('/', getRepertoires);
router.get('/export-csv', exportRepertoireCSV);
router.post('/', createRepertoire);
router.put('/:id', updateRepertoire);
router.delete('/:id', requireAdmin, deleteRepertoire);

export default router;
