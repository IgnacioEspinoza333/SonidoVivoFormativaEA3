// Servicio de productos: se comunica con el backend (Spring Boot) usando Axios.
// Convierte entre el formato del backend y el que usa la interfaz:
//   - backend: precio es un número entero (349990)
//   - interfaz: precio es un texto con puntos de miles ("349.990"), como en el diseño original
import api from './api';
import { formatearPrecio } from '../utils/productUtils';
import { IMAGEN_POR_DEFECTO } from '../data/opciones';

// Producto del backend -> producto que usa la interfaz
const aProductoFrontend = (producto) => ({
  id: producto.id,
  nombre: producto.nombre,
  categoria: producto.categoria ?? '',
  marca: producto.marca ?? '',
  precio: formatearPrecio(producto.precio),
  stock: producto.stock,
  descripcion: producto.descripcion ?? '',
  imagen: producto.imagen || IMAGEN_POR_DEFECTO,
});

// Datos del formulario del panel (todo texto) -> cuerpo que espera el backend
// La imagen no se edita en el formulario: se conserva la actual o se usa la genérica
const aCuerpoBackend = (datos, imagen) => ({
  nombre: datos.nombre.trim(),
  categoria: datos.categoria,
  marca: datos.marca.trim(),
  precio: Number(datos.precio),
  stock: Number(datos.stock),
  descripcion: datos.descripcion.trim(),
  imagen: imagen || IMAGEN_POR_DEFECTO,
});

const productService = {
  // GET /api/productos (público)
  listar: async () => {
    const { data } = await api.get('/productos');
    return data.map(aProductoFrontend);
  },

  // POST /api/productos (solo ADMIN)
  crear: async (datos) => {
    const { data } = await api.post('/productos', aCuerpoBackend(datos));
    return aProductoFrontend(data);
  },

  // PUT /api/productos/{id} (solo ADMIN). El backend reemplaza todos los campos,
  // por eso se vuelve a enviar la imagen que el producto ya tenía
  actualizar: async (id, datos, imagenActual) => {
    const { data } = await api.put(`/productos/${id}`, aCuerpoBackend(datos, imagenActual));
    return aProductoFrontend(data);
  },

  // DELETE /api/productos/{id} (solo ADMIN)
  eliminar: async (id) => {
    await api.delete(`/productos/${id}`);
  },
};

export default productService;