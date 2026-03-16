import { Router } from 'express';
import { body } from 'express-validator';
import UserController from './user.controller';
import { authenticate, authorize } from '../../middlewares/auth.middleware';
import { validate } from '../../middlewares/validate.middleware';

const router = Router();

const updateValidation = [
  body('name').optional().notEmpty().withMessage('Name cannot be empty'),
  body('email').optional().isEmail().withMessage('Invalid email address'),
];

router.use(authenticate);
router.use(authorize('admin'));

router.get('/', UserController.findAll);
router.get('/:id', UserController.findById);
router.put('/:id', validate(updateValidation), UserController.update);
router.delete('/:id', UserController.delete);

export default router;
