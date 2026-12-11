import { Router } from 'express';
import { listCategories, listRooms, listTypes } from '../controllers/categoriesController.js';

const router = Router();

router.get('/', listCategories);
router.get('/rooms', listRooms);
router.get('/types', listTypes);

export default router;
