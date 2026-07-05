import { Router } from 'express';
import {
  getShippingRecords,
  createShippingRecord,
  updateShippingRecord,
  deleteShippingRecord,
  exportShippingRecordsCSV
} from '../controllers/shipping-records.controller';
import { authenticateToken, requireAdmin } from '../middleware/auth';

const router = Router();

router.use(authenticateToken);

router.get('/', getShippingRecords);
router.get('/export-csv', exportShippingRecordsCSV);
router.post('/', createShippingRecord);
router.put('/:id', updateShippingRecord);
router.delete('/:id', requireAdmin, deleteShippingRecord);

export default router;
