import { createContext, useState, useEffect, useContext, useCallback } from 'react';
import {
  obtenerSesion,
  guardarSesion,
  guardarToken,
  borrarSesion,
  verificarCredenciales,
  registrarUsuario,
  renovarToken,
} from '../services/authService';
import { EVENTO_SESION_EXPIRADA } from '../services/api';

export const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  // La sesión se restaura desde localStorage al cargar la app (sobrevive a recargas)
  const [usuario, setUsuario] = useState(() => obtenerSesion());

  // Recibe el usuario que devolvió el backend (incluye el token) y abre la sesión
  const iniciarSesion = useCallback((usuarioValido) => {
    const { token, ...datosUsuario } = usuarioValido;
    guardarToken(token);
    guardarSesion(datosUsuario);
    setUsuario(datosUsuario);
  }, []);

  const cerrarSesion = useCallback(() => {
    borrarSesion();
    setUsuario(null);
  }, []);

  // Si el servidor rechaza el token (venció o es inválido), la sesión se cierra sola
  useEffect(() => {
    const alExpirar = () => setUsuario(null);
    window.addEventListener(EVENTO_SESION_EXPIRADA, alExpirar);
    return () => window.removeEventListener(EVENTO_SESION_EXPIRADA, alExpirar);
  }, []);

  // Renueva el token al abrir la app y cada 30 minutos mientras haya sesión.
  // Si el servidor responde 401 (token vencido o inválido), se cierra la sesión.
  // Si solo falla la conexión, la sesión se mantiene y se reintenta en el próximo ciclo.
  useEffect(() => {
    if (!usuario) return undefined;
    const renovar = () => {
      renovarToken().catch((error) => {
        if (error.response?.status === 401) cerrarSesion();
      });
    };
    renovar();
    const intervalo = setInterval(renovar, 30 * 60 * 1000);
    return () => clearInterval(intervalo);
  }, [usuario, cerrarSesion]);

  const value = {
    usuario,
    estaAutenticado: Boolean(usuario),
    esAdmin: usuario?.rol === 'admin',
    verificarCredenciales,
    registrarUsuario,
    iniciarSesion,
    cerrarSesion,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}