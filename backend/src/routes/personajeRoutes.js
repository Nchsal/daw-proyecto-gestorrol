// backend/src/routes/personajeRoutes.js
import { Router } from 'express';
import {
  obtenerPersonajesPorCampana,
  crearPersonaje,
} from '../controllers/personajeController.js';
import authGuard from '../middlewares/authGuard.js';

const router = Router();

router.get('/campana/:campanaId', authGuard, obtenerPersonajesPorCampana);
router.post('/campana/:campanaId', authGuard, crearPersonaje);

export default router;