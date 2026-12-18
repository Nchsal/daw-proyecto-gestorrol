// backend/src/services/campanaService.js
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Obtiene las campañas según el rol del usuario: todas si es admin o solo las propias
export const obtenerCampanasService = async (usuario) => {
  const where =
    usuario?.rol === 'admin'
      ? {}
      : { usuarioId: Number(usuario?.id) };

  return await prisma.campana.findMany({
    where,
    include: {
      usuario: {
        select: {
          id: true,
          email: true,
          rol: true,
        },
      },
    },
    orderBy: {
      id: 'desc',
    },
  });
};

export const crearCampanaService = async (data, userId) => {
  return await prisma.campana.create({
    data: {
      ...data,
      usuarioId: Number(userId), // Vinculación directa con el propietario (Anti-BOLA)
    },
    include: {
      usuario: {
        select: {
          id: true,
          email: true,
          rol: true,
        },
      },
    },
  });
};

export const obtenerCampanaPorIdService = async (id) => {
  return await prisma.campana.findUnique({
    where: { id: Number(id) },
    include: {
      usuario: {
        select: {
          id: true,
          email: true,
          rol: true,
        },
      },
    },
  });
};

export const obtenerCampanaBasicaService = async (id) => {
  return await prisma.campana.findUnique({
    where: { id: Number(id) },
    select: {
      id: true,
      usuarioId: true,
      nombre: true,
    },
  });
};

export const actualizarCampanaService = async (id, data) => {
  return await prisma.campana.update({
    where: { id: Number(id) },
    data,
    include: {
      usuario: {
        select: {
          id: true,
          email: true,
          rol: true,
        },
      },
    },
  });
};

export const eliminarCampanaService = async (id) => {
  return await prisma.campana.delete({
    where: { id: Number(id) },
  });
};