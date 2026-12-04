import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LoginPage } from '../../client/page/LoginPage';
import * as authSession from '../../services/authSession';
import { usuarioAuthService } from '../../services/usuario-auth-service';

const navigateMock = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useNavigate: () => navigateMock,
  };
});

describe('LoginPage', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    navigateMock.mockReset();
  });

  it('inicia sesión exitosamente, guarda la sesión con recordarEmail y navega a /catalogo', async () => {
    const guardarSpy = vi.spyOn(authSession, 'guardarSesion').mockImplementation(() => {});
    const loginSpy = vi.spyOn(usuarioAuthService, 'login').mockResolvedValueOnce({
      token: 'jwt-valido',
      tipoToken: 'Bearer',
      expiraEnSegundos: 3600,
      usuario: {
        id: 1,
        nombre: 'Brandon',
        email: 'brandon@pixeltoys.cl',
        rol: 'CLIENTE',
      },
    });

    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByPlaceholderText('Ingrese su email'), {
      target: { value: 'brandon@pixeltoys.cl' },
    });
    fireEvent.change(screen.getByPlaceholderText('Ingrese su password'), {
      target: { value: 'clave123' },
    });
    fireEvent.click(screen.getByLabelText(/remember me/i));
    fireEvent.click(screen.getByRole('button', { name: 'Ingresar' }));

    await waitFor(() => {
      expect(loginSpy).toHaveBeenCalledWith({
        email: 'brandon@pixeltoys.cl',
        password: 'clave123',
      });
      expect(guardarSpy).toHaveBeenCalledWith('jwt-valido', {
        id: 1,
        nombre: 'Brandon',
        email: 'brandon@pixeltoys.cl',
        rol: 'CLIENTE',
      });
      expect(localStorage.getItem('recordarEmail')).toBe('brandon@pixeltoys.cl');
      expect(navigateMock).toHaveBeenCalledWith('/catalogo');
    });
  });

  it('muestra mensaje de error cuando falla el inicio de sesión', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(usuarioAuthService, 'login').mockRejectedValueOnce(new Error('401'));

    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );

    fireEvent.change(screen.getByPlaceholderText('Ingrese su email'), {
      target: { value: 'error@correo.cl' },
    });
    fireEvent.change(screen.getByPlaceholderText('Ingrese su password'), {
      target: { value: 'mala' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Ingresar' }));

    expect(
      await screen.findByText('Correo o contraseña incorrectos. Por favor, intente nuevamente.')
    ).toBeInTheDocument();
    expect(navigateMock).not.toHaveBeenCalled();
    errorSpy.mockRestore();
  });

  it('valida contraseñas distintas en registro y permite crear cuenta exitosamente', async () => {
    const registrarSpy = vi
      .spyOn(usuarioAuthService, 'registrar')
      .mockResolvedValueOnce({ id: 5, nombre: 'Kan' });

    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: 'Crear Cuenta' }));
    expect(screen.getByText('CREACION DE CUENTA')).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText('Enter name'), { target: { value: 'Kan' } });
    fireEvent.change(screen.getByPlaceholderText('Enter email'), {
      target: { value: 'kan@pixeltoys.cl' },
    });

    const passwordInputs = screen.getAllByPlaceholderText('Enter password');
    fireEvent.change(passwordInputs[0], { target: { value: '123456' } });
    fireEvent.change(passwordInputs[1], { target: { value: '654321' } });

    fireEvent.click(screen.getByRole('button', { name: 'Crear Cuenta' }));

    expect(await screen.findByText('Las contraseñas no coinciden.')).toBeInTheDocument();
    expect(registrarSpy).not.toHaveBeenCalled();

    fireEvent.change(passwordInputs[1], { target: { value: '123456' } });
    fireEvent.click(screen.getByRole('button', { name: 'Crear Cuenta' }));

    await waitFor(() => {
      expect(registrarSpy).toHaveBeenCalledWith({
        nombre: 'Kan',
        email: 'kan@pixeltoys.cl',
        password: '123456',
        rol: 'CLIENTE',
      });
    });
    expect(
      await screen.findByText('¡Cuenta creada con éxito! Redirigiendo al login...')
    ).toBeInTheDocument();
  });
});