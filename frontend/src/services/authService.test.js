import {
  verificarCredenciales,
  registrarUsuario,
  guardarToken,
  guardarSesion,
  obtenerSesion,
  obtenerToken,
  borrarSesion,
  renovarToken,
} from './authService';
import api from './api';

// Se reemplaza solo el cliente Axios (api.post); el resto de api.js (claves, mensajeDeError) es el real
vi.mock('./api', async (importOriginal) => {
  const real = await importOriginal();
  return { ...real, default: { post: vi.fn() } };
});

describe('authService', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('PU-11: el login devuelve el usuario con su token y rol traducido, y rechaza una clave incorrecta', async () => {
    // Arrange
    api.post.mockResolvedValueOnce({
      data: { token: 'token-123', tipo: 'Bearer', rol: 'ADMIN', usuario: { usuario: 'admin', email: 'admin@duocuc.cl', rol: 'ADMIN' } },
    });
    api.post.mockRejectedValueOnce({ response: { status: 401 } });
    const correctas = { usuario: 'admin', email: 'admin@duocuc.cl', password: 'admin123' };
    const incorrectas = { usuario: 'admin', email: 'admin@duocuc.cl', password: 'equivocada' };

    // Act
    const usuario = await verificarCredenciales(correctas);
    const rechazado = await verificarCredenciales(incorrectas);

    // Assert
    expect(api.post).toHaveBeenCalledWith('/auth/login', correctas);
    expect(usuario.rol).toBe('admin');
    expect(usuario.token).toBe('token-123');
    expect(usuario).not.toHaveProperty('password');
    expect(rechazado).toBeNull();
  });

  it('PU-11b: si el servidor no responde, el login lanza el error en vez de decir "credenciales incorrectas"', async () => {
    // Arrange
    api.post.mockRejectedValueOnce(new Error('Network Error'));

    // Act + Assert
    await expect(
      verificarCredenciales({ usuario: 'admin', email: 'admin@duocuc.cl', password: 'admin123' })
    ).rejects.toThrow('Network Error');
  });

  it('PU-12: registra un usuario como "cliente" y muestra el mensaje del servidor si está duplicado', async () => {
    // Arrange
    const datos = {
      nombre: 'Juan', apellido: 'Pérez', rut: '12345678-9', usuario: 'jperez', email: 'jp@gmail.com',
      fechaNacimiento: '1990-05-10', instrumento: 'Bajo', nivel: 'Principiante', password: 'abc123',
    };
    api.post.mockResolvedValueOnce({ data: { usuario: 'jperez', instrumento: 'Bajo', rol: 'USER' } });
    api.post.mockRejectedValueOnce({
      response: { status: 409, data: { error: 'Ese nombre de usuario ya está en uso.' } },
    });

    // Act
    const primerRegistro = await registrarUsuario(datos);
    const duplicado = await registrarUsuario(datos);

    // Assert
    expect(primerRegistro.ok).toBe(true);
    expect(primerRegistro.usuario.rol).toBe('cliente');
    expect(duplicado.ok).toBe(false);
    expect(duplicado.error).toMatch(/ya está en uso/);
  });

  it('PU-12b: la sesión solo existe si hay token guardado, y se borra al cerrar sesión', () => {
    // Arrange
    guardarSesion({ usuario: 'admin', rol: 'admin' });

    // Act + Assert (hay usuario pero no token)
    expect(obtenerSesion()).toBeNull();

    // Act + Assert (con token la sesión se recupera)
    guardarToken('token-123');
    expect(obtenerSesion()).toEqual({ usuario: 'admin', rol: 'admin' });

    // Act + Assert (al cerrar sesión se borra todo)
    borrarSesion();
    expect(obtenerSesion()).toBeNull();
  });

  it('PU-13: renovar el token guarda el token nuevo, y si el servidor lo rechaza lanza el error', async () => {
    // Arrange
    guardarToken('token-viejo');
    api.post.mockResolvedValueOnce({ data: { token: 'token-nuevo' } });
    api.post.mockRejectedValueOnce({ response: { status: 401 } });

    // Act
    const nuevo = await renovarToken();

    // Assert (se llamó al endpoint y se reemplazó el token guardado)
    expect(api.post).toHaveBeenCalledWith('/auth/refresh');
    expect(nuevo).toBe('token-nuevo');
    expect(obtenerToken()).toBe('token-nuevo');

    // Act + Assert (token inválido: el error sube para que AuthContext cierre la sesión)
    await expect(renovarToken()).rejects.toMatchObject({ response: { status: 401 } });
  });
});