import React, { createContext, useState, useEffect, useCallback } from 'react';
import { Negocio, Usuario } from '../types';
import { authService, LoginPayload, RegisterPayload } from '../services/auth.service';

interface AuthContextValue {
  usuario: Usuario | null;
  negocio: Negocio | null;
  cargando: boolean;
  estaAutenticado: boolean;
  login: (payload: LoginPayload) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [negocio, setNegocio] = useState<Negocio | null>(null);
  const [cargando, setCargando] = useState<boolean>(true);

  const cargarPerfil = useCallback(async () => {
    const token = localStorage.getItem('lc_token');
    if (!token) {
      setCargando(false);
      return;
    }

    try {
      const data = await authService.me();
      setUsuario(data.usuario);
      setNegocio(data.negocio);
    } catch {
      localStorage.removeItem('lc_token');
      setUsuario(null);
      setNegocio(null);
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarPerfil();
  }, [cargarPerfil]);

  const login = async (payload: LoginPayload): Promise<void> => {
    const data = await authService.login(payload);
    localStorage.setItem('lc_token', data.token);
    setUsuario(data.usuario);
    setNegocio(data.negocio);
  };

  const register = async (payload: RegisterPayload): Promise<void> => {
    const data = await authService.register(payload);
    localStorage.setItem('lc_token', data.token);
    setUsuario(data.usuario);
    setNegocio(data.negocio);
  };

  const logout = (): void => {
    localStorage.removeItem('lc_token');
    setUsuario(null);
    setNegocio(null);
  };

  return (
    <AuthContext.Provider
      value={{
        usuario,
        negocio,
        cargando,
        estaAutenticado: Boolean(usuario && negocio),
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};