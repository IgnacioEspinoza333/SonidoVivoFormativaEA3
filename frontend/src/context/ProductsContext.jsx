import { createContext, useState, useEffect, useContext, useCallback } from 'react';
import productService from '../services/productService';
import { mensajeDeError } from '../services/api';

export const ProductsContext = createContext();

export const useProducts = () => useContext(ProductsContext);

export function ProductsProvider({ children }) {
  // Los productos vienen del backend: mientras llegan, "cargando" es verdadero
  const [productos, setProductos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  // Carga inicial del catálogo al abrir la app
  useEffect(() => {
    let activo = true;
    productService.listar()
      .then((lista) => { if (activo) setProductos(lista); })
      .catch((e) => { if (activo) setError(mensajeDeError(e)); })
      .finally(() => { if (activo) setCargando(false); });
    return () => { activo = false; };
  }, []);

  // Vuelve a pedir el catálogo (botón "Reintentar" y después de una compra, porque cambia el stock)
  const recargarProductos = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      setProductos(await productService.listar());
    } catch (e) {
      setError(mensajeDeError(e));
    } finally {
      setCargando(false);
    }
  }, []);

  // CREATE: si el backend rechaza la petición, lanza el error para que lo muestre quien llamó
  const agregarProducto = async (datos) => {
    const nuevo = await productService.crear(datos);
    setProductos((prev) => [...prev, nuevo]);
    return nuevo;
  };

  // UPDATE: conserva la imagen que ya tenía el producto
  const actualizarProducto = async (id, datos) => {
    const original = productos.find((producto) => producto.id === id);
    const actualizado = await productService.actualizar(id, datos, original?.imagen);
    setProductos((prev) => prev.map((producto) => (producto.id === id ? actualizado : producto)));
  };

  // DELETE
  const eliminarProducto = async (id) => {
    await productService.eliminar(id);
    setProductos((prev) => prev.filter((producto) => producto.id !== id));
  };

  return (
    <ProductsContext.Provider
      value={{ productos, cargando, error, recargarProductos, agregarProducto, actualizarProducto, eliminarProducto }}
    >
      {children}
    </ProductsContext.Provider>
  );
}