// backend/src/services/sesionService.js
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export const obtenerSesionesPorCampanaService = async (campanaId) => {
  return await prisma.sesion.findMany({
    where: { campanaId: Number(campanaId) },
    orderBy: { id: 'asc' },
  });
};

export const obtenerSesionPorIdService = async (id) => {
  return await prisma.sesion.findUnique({
    where: { id: Number(id) },
    include: {
      campana: {
        select: {
          id: true,
          nombre: true,
          usuarioId: true,
        },
      },
    },
  });
};

export const crearSesionService = async (campanaId, data) => {
  return await prisma.sesion.create({
    data: {
      ...data,
      campanaId: Number(campanaId),
    },
  });
};

export const actualizarSesionService = async (id, data) => {
  return await prisma.sesion.update({
    where: { id: Number(id) },
    data,
    include: {
      campana: {
        select: {
          id: true,
          nombre: true,
          usuarioId: true,
        },
      },
    },
  });
};

export const eliminarSesionService = async (id) => {
  return await prisma.sesion.delete({
    where: { id: Number(id) },
  });
};

export const obtenerAsistenciaPorSesionService = async (sesionId, campanaId) => {
  const [personajes, registrosAsistencia] = await Promise.all([
    prisma.personaje.findMany({
      where: { campanaId: Number(campanaId) },
      orderBy: { id: 'asc' },
    }),
    prisma.asistenciaSesion.findMany({
      where: { sesionId: Number(sesionId) },
    }),
  ]);

  const mapaPresentes = new Map(
    registrosAsistencia.map((item) => [item.personajeId, item.presente])
  );

  return personajes.map((pj) => ({
    personajeId: pj.id,
    nombrePj: pj.nombrePj,
    nombreJugador: pj.nombreJugador,
    clase: pj.clase,
    nivel: pj.nivel,
    presente: mapaPresentes.has(pj.id) ? mapaPresentes.get(pj.id) : false,
  }));
};

export const guardarAsistenciaSesionService = async (sesionId, campanaId, asistencias) => {
  const sesionIdNum = Number(sesionId);

  await prisma.$transaction(
    asistencias.map((item) =>
      prisma.asistenciaSesion.upsert({
        where: {
          personajeId_sesionId: {
            personajeId: Number(item.personajeId),
            sesionId: sesionIdNum,
          },
        },
        update: {
          presente: Boolean(item.presente),
        },
        create: {
          personajeId: Number(item.personajeId),
          sesionId: sesionIdNum,
          presente: Boolean(item.presente),
        },
      })
    )
  );

  return await obtenerAsistenciaPorSesionService(sesionIdNum, campanaId);
};