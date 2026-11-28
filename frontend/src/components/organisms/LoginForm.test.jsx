import { screen, fireEvent } from '@testing-library/react';
import { renderConProviders } from '../../testUtils';
import LoginForm from './LoginForm';
import { verificarCredenciales } from '../../services/authService';

// Solo se simula la llamada al backend (verificarCredenciales); el resto del servicio es el real
vi.mock('../../services/authService', async (importOriginal) => ({
  ...(await importOriginal()),
  verificarCredenciales: vi.fn(),
}));

const llenarLogin = (usuario, email, password) => {
  fireEvent.change(screen.getByLabelText('Nombre de usuario:'), { target: { value: usuario } });
  fireEvent.change(screen.getByLabelText('Correo electrónico:'), { target: { value: email } });
  fireEvent.change(screen.getByLabelText('Contraseña:'), { target: { value: password } });
};

describe('LoginForm', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('PU-13: al enviar vacío muestra los mensajes de error de cada campo', () => {
    // Arrange
    renderConProviders(<LoginForm />);

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Ingresar' }));

    // Assert
    expect(screen.getByText(/El usuario debe tener al menos 4 caracteres/)).toBeInTheDocument();
    expect(screen.getByText(/Ingresa un correo válido/)).toBeInTheDocument();
    expect(screen.getByText(/al menos 6 caracteres/)).toBeInTheDocument();
    expect(verificarCredenciales).not.toHaveBeenCalled();
  });

  it('PU-14: si el backend rechaza las credenciales muestra un error general', async () => {
    // Arrange
    verificarCredenciales.mockResolvedValue(null);
    renderConProviders(<LoginForm />);
    llenarLogin('inexistente', 'nadie@gmail.com', 'clave123');

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Ingresar' }));

    // Assert
    expect(await screen.findByText(/Usuario, correo o contraseña incorrectos/)).toBeInTheDocument();
  });

  it('PU-15: si el backend acepta las credenciales muestra el mensaje de éxito', async () => {
    // Arrange
    verificarCredenciales.mockResolvedValue({ usuario: 'admin', rol: 'admin', token: 'token-123' });
    renderConProviders(<LoginForm />);
    llenarLogin('admin', 'admin@duocuc.cl', 'admin123');

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Ingresar' }));

    // Assert
    expect(await screen.findByText(/¡Inicio de sesión exitoso!/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Ingresar' })).not.toBeInTheDocument();
  });

  it('PU-15b: si el servidor está apagado muestra un error de conexión', async () => {
    // Arrange
    verificarCredenciales.mockRejectedValue(new Error('Network Error'));
    renderConProviders(<LoginForm />);
    llenarLogin('admin', 'admin@duocuc.cl', 'admin123');

    // Act
    fireEvent.click(screen.getByRole('button', { name: 'Ingresar' }));

    // Assert
    expect(await screen.findByText(/No se pudo conectar con el servidor/)).toBeInTheDocument();
  });
});