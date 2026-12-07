import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { RolUsuario } from '@prisma/client';
import { prisma } from '../../config/prisma';
import { env } from '../../config/env';
import { AppError } from '../../shared/errors/AppError';
import { RegisterInput, LoginInput } from './auth.schema';

interface AuthResponse {
  token: string;
  usuario: {
    id: string;
    nombre: string;
    email: string;
    rol: RolUsuario;
  };
  negocio: {
    id: string;
    nombreComercial: string;
    telefonoYape: string | null;
    titularYape: string | null;
    ttlMinutosDefault: number;
  };
}

export class AuthService {
  private generarToken(userId: string, negocioId: string, rol: RolUsuario): string {
    return jwt.sign({ userId, negocioId, rol }, env.JWT_SECRET, {
      expiresIn: '12h',
    });
  }

  async registrarNegocio(data: RegisterInput): Promise<AuthResponse> {
    const emailExiste = await prisma.usuario.findUnique({
      where: { email: data.email },
    });

    if (emailExiste) {
      throw new AppError('Este correo electrónico ya está registrado en otro negocio.', 409);
    }

    const passwordHash = await bcrypt.hash(data.password, 10);

    const resultado = await prisma.$transaction(async (tx) => {
      const negocio = await tx.negocio.create({
        data: {
          nombreComercial: data.nombreComercial,
          telefonoYape: data.telefonoYape ? data.telefonoYape : null,
          titularYape: data.titularYape ? data.titularYape : null,
          ttlMinutosDefault: data.ttlMinutosDefault ?? 60,
        },
      });

      const usuario = await tx.usuario.create({
        data: {
          negocioId: negocio.id,
          nombre: data.nombreUsuario,
          email: data.email,
          password: passwordHash,
          rol: RolUsuario.ADMIN,
        },
      });

      return { negocio, usuario };
    });

    const token = this.generarToken(
      resultado.usuario.id,
      resultado.negocio.id,
      resultado.usuario.rol
    );

    return {
      token,
      usuario: {
        id: resultado.usuario.id,
        nombre: resultado.usuario.nombre,
        email: resultado.usuario.email,
        rol: resultado.usuario.rol,
      },
      negocio: {
        id: resultado.negocio.id,
        nombreComercial: resultado.negocio.nombreComercial,
        telefonoYape: resultado.negocio.telefonoYape,
        titularYape: resultado.negocio.titularYape,
        ttlMinutosDefault: resultado.negocio.ttlMinutosDefault,
      },
    };
  }

  async login(data: LoginInput): Promise<AuthResponse> {
    const usuario = await prisma.usuario.findUnique({
      where: { email: data.email },
      include: { negocio: true },
    });

    if (!usuario) {
      throw new AppError('Correo o contraseña incorrectos.', 401);
    }

    if (!usuario.activo) {
      throw new AppError('Tu cuenta de operador está desactivada. Consulta con el administrador.', 403);
    }

    const passwordValido = await bcrypt.compare(data.password, usuario.password);
    if (!passwordValido) {
      throw new AppError('Correo o contraseña incorrectos.', 401);
    }

    const token = this.generarToken(usuario.id, usuario.negocioId, usuario.rol);

    return {
      token,
      usuario: {
        id: usuario.id,
        nombre: usuario.nombre,
        email: usuario.email,
        rol: usuario.rol,
      },
      negocio: {
        id: usuario.negocio.id,
        nombreComercial: usuario.negocio.nombreComercial,
        telefonoYape: usuario.negocio.telefonoYape,
        titularYape: usuario.negocio.titularYape,
        ttlMinutosDefault: usuario.negocio.ttlMinutosDefault,
      },
    };
  }

  async obtenerPerfil(userId: string) {
    const usuario = await prisma.usuario.findUnique({
      where: { id: userId },
      include: { negocio: true },
    });

    if (!usuario) {
      throw new AppError('Usuario no encontrado.', 404);
    }

    return {
      usuario: {
        id: usuario.id,
        nombre: usuario.nombre,
        email: usuario.email,
        rol: usuario.rol,
      },
      negocio: {
        id: usuario.negocio.id,
        nombreComercial: usuario.negocio.nombreComercial,
        telefonoYape: usuario.negocio.telefonoYape,
        titularYape: usuario.negocio.titularYape,
        ttlMinutosDefault: usuario.negocio.ttlMinutosDefault,
      },
    };
  }
}