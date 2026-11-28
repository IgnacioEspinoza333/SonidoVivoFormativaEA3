import axios from 'axios';

// Claves con las que se guardan el token JWT y los datos de la sesión en el navegador
export const CLAVE_TOKEN = 'tokenSonidoVivo';
export const CLAVE_SESION = 'usuarioActivo';

// Evento que se avisa a la app cuando el servidor rechaza el token (por ejemplo, venció)
export const EVENTO_SESION_EXPIRADA = 'sonidovivo:sesion-expirada';

// Cliente Axios central: todas las peticiones al backend pasan por aquí
// La URL viene del archivo .env (VITE_API_URL); si no existe, usa la de desarrollo
const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:8081/api',
    headers: { 'Content-Type': 'application/json' }
});

// Antes de enviar cada petición, si hay un token guardado, lo agrega al encabezado
api.interceptors.request.use((config) => {
    const token = localStorage.getItem(CLAVE_TOKEN);
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Si el servidor responde 401 a una petición que llevaba token, la sesión ya no sirve:
// se borra y se avisa a la app (AuthContext) para que cierre la sesión.
// Las rutas /auth/ se ignoran: ahí un 401 solo significa "credenciales incorrectas".
api.interceptors.response.use(
    (respuesta) => respuesta,
    (error) => {
        const { response, config } = error;
        const llevabaToken = Boolean(config?.headers?.Authorization);
        const esRutaDeAuth = config?.url?.startsWith('/auth/');
        if (response?.status === 401 && llevabaToken && !esRutaDeAuth) {
            localStorage.removeItem(CLAVE_TOKEN);
            localStorage.removeItem(CLAVE_SESION);
            window.dispatchEvent(new Event(EVENTO_SESION_EXPIRADA));
        }
        return Promise.reject(error);
    }
);

// Convierte un error de Axios en un mensaje en español para mostrar al usuario
export const mensajeDeError = (error) => {
    const respuesta = error.response;
    if (!respuesta) {
        return 'No se pudo conectar con el servidor. Intenta más tarde.';
    }
    const datos = respuesta.data || {};
    // Errores de validación: se muestra el primero
    if (datos.detalles) {
        return Object.values(datos.detalles)[0];
    }
    return datos.error || 'Ocurrió un error inesperado.';
};

export default api;