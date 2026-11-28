import { renderHook, act, waitFor } from '@testing-library/react';
import { ProductsProvider, useProducts } from './ProductsContext';
import productService from '../services/productService';
import { productsData } from '../data/products';

// Se simula el servicio de productos: este test no debe llamar al backend real
vi.mock('../services/productService', () => ({
  default: {
    listar: vi.fn(),
    crear: vi.fn(),
    actualizar: vi.fn(),
    eliminar: vi.fn(),
  },
}));

const wrapper = ({ children }) => <ProductsProvider>{children}</ProductsProvider>;

const datosProducto = {
  nombre: 'Teclado Nuevo', categoria: 'Teclados', marca: 'Yamaha',
  precio: '250000', stock: '2', descripcion: 'Teclado de 61 teclas sensibles.',
};

// Espera a que termine la carga inicial del catálogo (viene del backend simulado)
const renderCargado = async () => {
  const hook = renderHook(() => useProducts(), { wrapper });
  await waitFor(() => expect(hook.result.current.cargando).toBe(false));
  return hook;
};

describe('ProductsContext', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    productService.listar.mockResolvedValue(productsData.map((p) => ({ ...p })));
  });

  it('PU-22: agregarProducto envía el producto al servidor y lo suma al catálogo', async () => {
    // Arrange
    const { result } = await renderCargado();
    const cantidadInicial = result.current.productos.length;
    productService.crear.mockResolvedValue({ id: 500, ...datosProducto, imagen: '/img/musica.jfif' });

    // Act
    await act(async () => {
      await result.current.agregarProducto(datosProducto);
    });

    // Assert
    expect(productService.crear).toHaveBeenCalledWith(datosProducto);
    expect(result.current.productos).toHaveLength(cantidadInicial + 1);
    expect(result.current.productos.at(-1).nombre).toBe('Teclado Nuevo');
  });

  it('PU-23: eliminarProducto quita del catálogo solo el producto indicado', async () => {
    // Arrange
    const { result } = await renderCargado();
    const cantidadInicial = result.current.productos.length;
    const idAEliminar = result.current.productos[0].id;
    productService.eliminar.mockResolvedValue();

    // Act
    await act(async () => {
      await result.current.eliminarProducto(idAEliminar);
    });

    // Assert
    expect(productService.eliminar).toHaveBeenCalledWith(idAEliminar);
    expect(result.current.productos).toHaveLength(cantidadInicial - 1);
    expect(result.current.productos.some((p) => p.id === idAEliminar)).toBe(false);
  });

  it('PU-23b: si el servidor rechaza el borrado, el producto se mantiene en el catálogo', async () => {
    // Arrange
    const { result } = await renderCargado();
    const cantidadInicial = result.current.productos.length;
    productService.eliminar.mockRejectedValue({ response: { status: 403, data: { error: 'Acceso denegado' } } });

    // Act
    await act(async () => {
      await result.current.eliminarProducto(result.current.productos[0].id).catch(() => {});
    });

    // Assert
    expect(result.current.productos).toHaveLength(cantidadInicial);
  });

  it('PU-24: si el servidor no responde, expone un mensaje de error y deja de cargar', async () => {
    // Arrange
    productService.listar.mockRejectedValue(new Error('Network Error'));

    // Act
    const { result } = await renderCargado();

    // Assert
    expect(result.current.error).toMatch(/No se pudo conectar con el servidor/);
    expect(result.current.productos).toEqual([]);
  });
});