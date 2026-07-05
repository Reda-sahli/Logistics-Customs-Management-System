import { Router } from 'express';
import {
  getInvoices,
  getInvoiceById,
  getNextInvoiceNumber,
  createInvoice,
  updateInvoice,
  patchInvoiceStatus,
  deleteInvoice
} from '../controllers/invoices.controller';
import { authenticateToken, requireAdmin } from '../middleware/auth';

const router = Router();

router.use(authenticateToken);

router.get('/', getInvoices);
router.get('/next-number', getNextInvoiceNumber);
router.get('/:id', getInvoiceById);
router.post('/', createInvoice);
router.put('/:id', updateInvoice);
router.patch('/:id/status', patchInvoiceStatus);
router.delete('/:id', requireAdmin, deleteInvoice);

export default router;
