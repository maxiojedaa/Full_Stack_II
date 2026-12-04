import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient, GATEWAY_URL } from '../../services/apiClient';
import * as authSession from '../../services/authSession';

describe('apiClient', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('configura GATEWAY_URL, baseURL y cabecera Content-Type por defecto', () => {
    expect(GATEWAY_URL).toBe('http://localhost:8088');
    expect(apiClient.defaults.baseURL).toBe('http://localhost:8088');
    expect(apiClient.defaults.headers['Content-Type']).toBe('application/json');
  });

  describe('interceptor de petición', () => {
    it('adjunta Authorization Bearer cuando existe sesión activa', async () => {
      vi.spyOn(authSession, 'getAuthHeaders').mockReturnValue({
        Authorization: 'Bearer token-de-prueba',
      });

      const requestHandler = (apiClient.interceptors.request as unknown as {
        handlers: Array<{ fulfilled: (config: Record<string, unknown>) => unknown }>;
      }).handlers[0].fulfilled;

      const config = await requestHandler({ url: '/api/productos', headers: {} });

      expect(config).toEqual({
        url: '/api/productos',
        headers: {
          Authorization: 'Bearer token-de-prueba',
        },
      });
    });

    it('no agrega Authorization cuando no hay sesión activa', async () => {
      vi.spyOn(authSession, 'getAuthHeaders').mockReturnValue({});

      const requestHandler = (apiClient.interceptors.request as unknown as {
        handlers: Array<{ fulfilled: (config: Record<string, unknown>) => unknown }>;
      }).handlers[0].fulfilled;

      const config = await requestHandler({ url: '/api/catalogo', headers: {} });

      expect(config).toEqual({
        url: '/api/catalogo',
        headers: {},
      });
    });
  });

  describe('interceptor de respuesta', () => {
    it('retorna la respuesta tal cual cuando es exitosa', async () => {
      const limpiarSpy = vi.spyOn(authSession, 'limpiarSesion').mockImplementation(() => {});
      const responseHandler = (apiClient.interceptors.response as unknown as {
        handlers: Array<{ fulfilled: (res: unknown) => unknown }>;
      }).handlers[0].fulfilled;

      const respuestaMock = { status: 200, data: { ok: true } };
      const resultado = await responseHandler(respuestaMock);

      expect(resultado).toEqual(respuestaMock);
      expect(limpiarSpy).not.toHaveBeenCalled();
    });

    it('limpia la sesión y rechaza el error cuando el estado es 401', async () => {
      const limpiarSpy = vi.spyOn(authSession, 'limpiarSesion').mockImplementation(() => {});
      const rejectedHandler = (apiClient.interceptors.response as unknown as {
        handlers: Array<{ rejected: (err: unknown) => Promise<never> }>;
      }).handlers[0].rejected;

      const error401 = { response: { status: 401 } };

      await expect(rejectedHandler(error401)).rejects.toBe(error401);
      expect(limpiarSpy).toHaveBeenCalledTimes(1);
    });

    it('no limpia la sesión cuando el error no es 401', async () => {
      const limpiarSpy = vi.spyOn(authSession, 'limpiarSesion').mockImplementation(() => {});
      const rejectedHandler = (apiClient.interceptors.response as unknown as {
        handlers: Array<{ rejected: (err: unknown) => Promise<never> }>;
      }).handlers[0].rejected;

      const error500 = { response: { status: 500 } };

      await expect(rejectedHandler(error500)).rejects.toBe(error500);
      expect(limpiarSpy).not.toHaveBeenCalled();
    });
  });
});