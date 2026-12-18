// backend/src/services/personajeService.js
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export const obtenerPersonajesPorCampanaService = async (campanaId) => {
  return await prisma.personaje.findMany({
    where: { campanaId: Number(campanaId) },
    orderBy: { id: 'asc' },
  });
};

export const crearPersonajeService = async (campanaId, data) => {
  return await prisma.personaje.create({
    data: {
      ...data,
      campanaId: Number(campanaId),
    },
  });
};