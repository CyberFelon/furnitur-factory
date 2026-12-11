import { Router } from 'express';
import * as admin from '../controllers/adminController.js';
import { requireAdmin } from '../middleware/auth.js';
import { uploadProductImages, uploadProjectPhotos, uploadDetailPhoto } from '../middleware/upload.js';
import * as projects from '../controllers/projectsController.js';
import * as plans from '../controllers/floorPlansController.js';

// Everything under /api/admin requires a signed-in admin.
const router = Router();
router.use(requireAdmin);

router.get('/stats', admin.stats);

router.get('/exchange-rates', admin.getExchangeRates);
router.put('/exchange-rates', admin.updateExchangeRates);

for (const kind of ['rooms', 'types']) {
  const h = admin.categoryHandlers(kind);
  router.get(`/${kind}`, h.list);
  router.post(`/${kind}`, h.create);
  router.put(`/${kind}/:id`, h.update);
  router.delete(`/${kind}/:id`, h.remove);
}

router.get('/products', admin.listProducts);
router.post('/products', admin.createProduct);
router.get('/products/:id', admin.getProduct);
router.put('/products/:id', admin.updateProduct);
router.delete('/products/:id', admin.deleteProduct);

router.post('/products/:id/images', uploadProductImages, admin.uploadImages);
router.put('/products/:id/images/order', admin.reorderImages);
router.delete('/products/:id/images/:imageId', admin.deleteImage);

// Customer projects
router.get('/projects', projects.listProjects);
router.post('/projects', projects.createProject);
router.get('/projects/:id', projects.getProject);
router.put('/projects/:id', projects.updateProject);
router.delete('/projects/:id', projects.deleteProject);

router.post('/projects/:id/photos', uploadProjectPhotos, projects.uploadPhotos);
router.get('/projects/:id/photos/:photoId/file', projects.sendPhotoFile);
router.put('/projects/:id/photos/:photoId', projects.updatePhoto);
router.delete('/projects/:id/photos/:photoId', projects.deletePhoto);

router.post('/projects/:id/items', projects.addItem);
router.put('/projects/:id/items/:itemId', projects.updateItem);
router.delete('/projects/:id/items/:itemId', projects.deleteItem);

const detail = '/projects/:id/items/:itemId/details';
router.post(detail, projects.addDetail);
router.put(`${detail}/:detailId`, projects.updateDetail);
router.delete(`${detail}/:detailId`, projects.deleteDetail);
router.get(`${detail}/:detailId/photo`, projects.sendDetailPhoto);
router.post(`${detail}/:detailId/photo`, uploadDetailPhoto, projects.uploadDetailPhoto);
router.delete(`${detail}/:detailId/photo`, projects.deleteDetailPhoto);

router.post('/projects/:id/notes', projects.addNote);
router.put('/projects/:id/notes/:noteId', projects.updateNote);
router.delete('/projects/:id/notes/:noteId', projects.deleteNote);

// Floor plans
router.get('/projects/:id/plans', plans.listPlans);
router.post('/projects/:id/plans', plans.createPlan);
router.get('/projects/:id/plans/:planId', plans.getPlan);
router.put('/projects/:id/plans/:planId', plans.savePlan);
router.patch('/projects/:id/plans/:planId', plans.renamePlan);
router.delete('/projects/:id/plans/:planId', plans.deletePlan);

// Color / finish catalog
router.get('/colors', projects.listColors);
router.post('/colors', projects.createColor);
router.put('/colors/:id', projects.updateColor);
router.delete('/colors/:id', projects.deleteColor);

export default router;
