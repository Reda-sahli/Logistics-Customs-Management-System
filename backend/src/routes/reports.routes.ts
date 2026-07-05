import { Router } from 'express';
import {
  getSummary,
  getByStatus,
  getByMonth,
  getByCategory,
  getTopServices,
  getTopClients,
  exportCSV,
  getFullReportData
} from '../controllers/reports.controller';
import { authenticateToken } from '../middleware/auth';

const router = Router();

router.use(authenticateToken);

router.get('/summary', getSummary);
router.get('/by-status', getByStatus);
router.get('/by-month', getByMonth);
router.get('/by-category', getByCategory);
router.get('/top-services', getTopServices);
router.get('/top-clients', getTopClients);
router.get('/export-csv', exportCSV);
router.get('/full-data', getFullReportData);

export default router;
