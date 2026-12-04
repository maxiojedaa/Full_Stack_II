import axios from 'axios';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  usuarioAuthService,
  type LoginRequestDTO,
  type LoginResponseDTO,
  type UsuarioRegistroDTO,
} from '../../services/usuario-auth-service';

describe('usuarioAuthService', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('login envía POST a http://localhost:8081/api/usuarios/login y retorna respuesta', async () => {
    const credentials: LoginRequestDTO = {
      email: 'brandon@pixeltoys.cl',
      password: 'password123',
    };
    const responseMock: LoginResponseDTO = {
      token: 'jwt-token',
      tipoToken: 'Bearer',
      expiraEnSegundos: 3600,
      usuario: {
        id: 1,
        nombre: 'Brandon',
        email: 'brandon@pixeltoys.cl',
        rol: 'CLIENTE',
      },
    };
    const postSpy = vi.spyOn(axios, 'post').mockResolvedValueOnce({ data: responseMock });

    const res = await usuarioAuthService.login(credentials);

    expect(postSpy).toHaveBeenCalledWith('http://localhost:8081/api/usuarios/login', credentials);
    expect(res).toEqual(responseMock);
  });

  it('login propaga el error si falla la petición', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(axios, 'post').mockRejectedValueOnce(new Error('Credenciales inválidas'));

    await expect(
      usuarioAuthService.login({ email: 'mal@correo.cl', password: '123' })
    ).rejects.toThrow('Credenciales inválidas');
    expect(errorSpy).toHaveBeenCalled();
  });

  it('registrar envía POST a http://localhost:8081/api/usuarios/registro y retorna respuesta', async () => {
    const userData: UsuarioRegistroDTO = {
      nombre: 'Brandon',
      email: 'brandon@pixeltoys.cl',
      password: 'password123',
      rol: 'CLIENTE',
    };
    const creadoMock = { id: 1, nombre: 'Brandon', email: 'brandon@pixeltoys.cl', rol: 'CLIENTE' };
    const postSpy = vi.spyOn(axios, 'post').mockResolvedValueOnce({ data: creadoMock });

    const res = await usuarioAuthService.registrar(userData);

    expect(postSpy).toHaveBeenCalledWith('http://localhost:8081/api/usuarios/registro', userData);
    expect(res).toEqual(creadoMock);
  });

  it('registrar propaga el error si falla la petición', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(axios, 'post').mockRejectedValueOnce(new Error('Correo ya registrado'));

    await expect(
      usuarioAuthService.registrar({
        nombre: 'Brandon',
        email: 'brandon@pixeltoys.cl',
        password: 'password123',
      })
    ).rejects.toThrow('Correo ya registrado');
    expect(errorSpy).toHaveBeenCalled();
  });
});