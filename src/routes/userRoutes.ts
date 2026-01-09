import { Router } from 'express';
import { UserController } from '../controllers/UserController';
import { validate } from '../middlewares/validation';
import { createUserSchema, updateUserSchema } from '../dto/user.dto';
import { asyncHandler } from '../middlewares/asyncHandler';

const router = Router();
const userController = new UserController();

router.post('/', validate(createUserSchema), asyncHandler(userController.createUser));
router.put('/:id', validate(updateUserSchema), asyncHandler(userController.updateUser));
router.delete('/:id', asyncHandler(userController.deleteUser));
router.get('/:id', asyncHandler(userController.getUser));
router.get('/', asyncHandler(userController.getAllUsers));
export default router;