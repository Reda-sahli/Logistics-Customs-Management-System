import { Router } from 'express';
import {
  getUsers,
  createUser,
  updateUser,
  patchUserRole,
  deleteUser
} from '../controllers/users.controller';
import { authenticateToken, requireAdmin } from '../middleware/auth';

const router = Router();

router.use(authenticateToken);
router.use(requireAdmin);

router.get('/', getUsers);
router.post('/', createUser);
router.put('/:id', updateUser);
router.patch('/:id/role', patchUserRole);
router.delete('/:id', deleteUser);

export default router;
