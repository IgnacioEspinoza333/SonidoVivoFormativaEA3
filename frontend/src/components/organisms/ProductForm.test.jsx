import { screen, fireEvent, render, waitFor } from '@testing-library/react';
import ProductForm from './ProductForm';

describe('ProductForm', () => {
  it('PU-19: con datos válidos llama a onCrear y muestra el mensaje de éxito', async () => {
    // Arrange (onCrear ahora es asíncrono porque guarda en el backend)
    const onCrear = vi.fn(async (datos) => ({ nombre: datos.nombre }));
    render(<ProductForm onCrear={onCrear} />);
    fireEvent.change(screen.getByLabelText('Nombre del producto:'), { target: { value: 'Bajo Jazz' } });
    fireEvent.change(screen.getByLabelText('Categoría:'), { target: { value: 'Bajos' } });
    fireEvent.change(screen.getByLabelText('Marca:'), { target: { value: 'Fender' } });
    fireEvent.change(screen.getByLabelText('Precio (CLP):'), { target: { value: '450000' } });
    fireEvent.change(screen.getByLabelText('Stock (unidades):'), { target: { value: '3' } });
    fireEvent.change(screen.getByLabelText('Descripción:'), { target: { value: 'Bajo de cuatro cuerdas, excelente sonido.' } });

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Agregar Producto' }));

    // Assert
    await waitFor(() => expect(onCrear).toHaveBeenCalledTimes(1));
    expect(await screen.findByText(/fue agregado al catálogo/)).toBeInTheDocument();
    expect(screen.getByText(/Bajo Jazz/)).toBeInTheDocument();
  });

  it('PU-19b: si el servidor rechaza el producto muestra su mensaje y no confirma el alta', async () => {
    // Arrange
    const onCrear = vi.fn().mockRejectedValue({ response: { status: 403, data: { error: 'Acceso denegado' } } });
    render(<ProductForm onCrear={onCrear} />);
    fireEvent.change(screen.getByLabelText('Nombre del producto:'), { target: { value: 'Bajo Jazz' } });
    fireEvent.change(screen.getByLabelText('Categoría:'), { target: { value: 'Bajos' } });
    fireEvent.change(screen.getByLabelText('Marca:'), { target: { value: 'Fender' } });
    fireEvent.change(screen.getByLabelText('Precio (CLP):'), { target: { value: '450000' } });
    fireEvent.change(screen.getByLabelText('Stock (unidades):'), { target: { value: '3' } });
    fireEvent.change(screen.getByLabelText('Descripción:'), { target: { value: 'Bajo de cuatro cuerdas, excelente sonido.' } });

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Agregar Producto' }));

    // Assert
    expect(await screen.findByText(/Acceso denegado/)).toBeInTheDocument();
    expect(screen.queryByText(/fue agregado al catálogo/)).not.toBeInTheDocument();
  });
});