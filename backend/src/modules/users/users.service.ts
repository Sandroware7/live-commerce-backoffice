import bcrypt from 'bcryptjs';
import { prisma } from '../../config/prisma';
import { AppError } from '../../shared/errors/AppError';
import { CrearOperadorInput, ActualizarNegocioInput } from './users.schema';

export class UsersService {
  async listarUsuarios(negocioId: string) {
    return prisma.usuario.findMany({
      where: { negocioId },
      select: {
        id: true,
        nombre: true,
        email: true,
        rol: true,
        activo: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async crearOperador(negocioId: string, data: CrearOperadorInput) {
    const existe = await prisma.usuario.findUnique({
      where: { email: data.email },
    });

    if (existe) {
      throw new AppError('Ese correo ya está en uso por otro usuario.', 409);
    }

    const passwordHash = await bcrypt.hash(data.password, 10);

    return prisma.usuario.create({
      data: {
        negocioId,
        nombre: data.nombre,
        email: data.email,
        password: passwordHash,
        rol: data.rol,
      },
      select: {
        id: true,
        nombre: true,
        email: true,
        rol: true,
        activo: true,
        createdAt: true,
      },
    });
  }

  async cambiarEstadoUsuario(negocioId: string, adminUserId: string, targetUserId: string, activo: boolean) {
    if (adminUserId === targetUserId && !activo) {
      throw new AppError('No puedes desactivar tu propia cuenta de administrador.', 400);
    }

    const usuario = await prisma.usuario.findFirst({
      where: { id: targetUserId, negocioId },
    });

    if (!usuario) {
      throw new AppError('El usuario no pertenece a tu negocio.', 404);
    }

    return prisma.usuario.update({
      where: { id: targetUserId },
      data: { activo },
      select: {
        id: true,
        nombre: true,
        email: true,
        rol: true,
        activo: true,
      },
    });
  }

  async actualizarConfiguracionNegocio(negocioId: string, data: ActualizarNegocioInput) {
    return prisma.negocio.update({
      where: { id: negocioId },
      data: {
        ...(data.nombreComercial !== undefined && { nombreComercial: data.nombreComercial }),
        ...(data.telefonoYape !== undefined && { telefonoYape: data.telefonoYape }),
        ...(data.titularYape !== undefined && { titularYape: data.titularYape }),
        ...(data.ttlMinutosDefault !== undefined && { ttlMinutosDefault: data.ttlMinutosDefault }),
      },
    });
  }
}