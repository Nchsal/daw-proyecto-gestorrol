// backend/src/controllers/personajeController.js
import { obtenerCampanaBasicaService } from '../services/campanaService.js';
import {
  obtenerPersonajesPorCampanaService,
  crearPersonajeService,
} from '../services/personajeService.js';

const parsearEnteroPositivo = (valor, nombreCampo, req, res) => {
  const num = Number(valor);
  if (!Number.isInteger(num) || num <= 0) {
    res.status(400).json({
      type: 'https://api.cifpaviles.es/errors/v1/400',
      title: 'Solicitud incorrecta',
      status: 400,
      detail: `El identificador '${nombreCampo}' debe ser un número entero positivo.`,
      instance: req.originalUrl,
      timestamp: new Date().toISOString(),
    });
    return null;
  }
  return num;
};

const tienePermisoSobreCampana = (reqUser, usuarioIdCampana) => {
  return reqUser.rol === 'admin' || usuarioIdCampana === reqUser.id;
};

export const obtenerPersonajesPorCampana = async (req, res, next) => {
  try {
    const campanaId = parsearEnteroPositivo(req.params.campanaId, 'campanaId', req, res);
    if (!campanaId) return;

    const campana = await obtenerCampanaBasicaService(campanaId);
    if (!campana) {
      return res.status(404).json({
        type: 'https://api.cifpaviles.es/errors/not-found',
        title: 'Recurso No Encontrado',
        status: 404,
        detail: `La campaña con ID ${campanaId} no existe en el sistema.`,
        instance: req.originalUrl,
        timestamp: new Date().toISOString(),
      });
    }

    if (!tienePermisoSobreCampana(req.user, campana.usuarioId)) {
      return res.status(403).json({
        type: 'https://api.cifpaviles.es/errors/forbidden',
        title: 'Acceso Prohibido (Anti-BOLA)',
        status: 403,
        detail: 'No tienes permisos para consultar los personajes de esta campaña.',
        instance: req.originalUrl,
        timestamp: new Date().toISOString(),
      });
    }

    const personajes = await obtenerPersonajesPorCampanaService(campanaId);
    return res.status(200).json({
      message: 'Personajes obtenidos con éxito',
      data: personajes,
    });
  } catch (error) {
    next(error);
  }
};

export const crearPersonaje = async (req, res, next) => {
  try {
    const campanaId = parsearEnteroPositivo(req.params.campanaId, 'campanaId', req, res);
    if (!campanaId) return;

    const campana = await obtenerCampanaBasicaService(campanaId);
    if (!campana) {
      return res.status(404).json({
        type: 'https://api.cifpaviles.es/errors/not-found',
        title: 'Recurso No Encontrado',
        status: 404,
        detail: `La campaña con ID ${campanaId} no existe en el sistema.`,
        instance: req.originalUrl,
        timestamp: new Date().toISOString(),
      });
    }

    if (!tienePermisoSobreCampana(req.user, campana.usuarioId)) {
      return res.status(403).json({
        type: 'https://api.cifpaviles.es/errors/forbidden',
        title: 'Acceso Prohibido (Anti-BOLA)',
        status: 403,
        detail: 'No tienes permisos para crear personajes en esta campaña.',
        instance: req.originalUrl,
        timestamp: new Date().toISOString(),
      });
    }

    const { nombreJugador, nombrePj, clase, nivel } = req.body;
    const nivelNum = nivel === undefined ? 1 : Number(nivel);

    if (
      !nombreJugador || typeof nombreJugador !== 'string' || nombreJugador.trim() === '' ||
      !nombrePj || typeof nombrePj !== 'string' || nombrePj.trim() === '' ||
      !clase || typeof clase !== 'string' || clase.trim() === '' ||
      !Number.isInteger(nivelNum) || nivelNum <= 0
    ) {
      return res.status(422).json({
        type: 'https://api.cifpaviles.es/errors/validation-failed',
        title: 'Error de Validación',
        status: 422,
        detail: "Los campos 'nombreJugador', 'nombrePj' y 'clase' son obligatorios, y 'nivel' debe ser un entero positivo.",
        instance: req.originalUrl,
        timestamp: new Date().toISOString(),
      });
    }

    const nuevoPersonaje = await crearPersonajeService(campanaId, {
      nombreJugador: nombreJugador.trim(),
      nombrePj: nombrePj.trim(),
      clase: clase.trim(),
      nivel: nivelNum,
    });

    return res.status(201).json({
      message: 'Personaje creado con éxito',
      data: nuevoPersonaje,
    });
  } catch (error) {
    next(error);
  }
};