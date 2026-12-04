import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getAuthHeaders,
  guardarSesion,
  isTokenValid,
  limpiarSesion,
  obtenerSesion,
  parseJwtPayload,
  type UsuarioSesion,
} from '../../services/authSession';

function crearJwt(payloadObj: Record<string, unknown>, headerObj: Record<string, unknown> = { alg: 'HS256', typ: 'JWT' }): string {
  const encodeBase64Url = (obj: Record<string, unknown>) => {
    const json = JSON.stringify(obj);
    const bytes = new TextEncoder().encode(json);
    let binary = '';
    bytes.forEach((b) => {
      binary += String.fromCharCode(b);
    });
    return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  };

  return `${encodeBase64Url(headerObj)}.${encodeBase64Url(payloadObj)}.firma_falsa`;
}

describe('authSession', () => {
  const usuarioDemo: UsuarioSesion = {
    id: 1,
    nombre: 'Brandon',
    email: 'brandon@pixeltoys.cl',
    rol: 'USUARIO',
  };

  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  describe('parseJwtPayload', () => {
    it('decodifica un JWT válido con caracteres UTF-8', () => {
      const token = crearJwt({ sub: '1', nombre: 'Pequeño León', rol: 'USUARIO' });
      const payload = parseJwtPayload(token);

      expect(payload).not.toBeNull();
      expect(payload?.sub).toBe('1');
      expect(payload?.nombre).toBe('Pequeño León');
      expect(payload?.rol).toBe('USUARIO');
    });

    it('retorna null si el token no tiene 3 partes o está malformado', () => {
      expect(parseJwtPayload('token-invalido')).toBeNull();
      expect(parseJwtPayload('header.payload')).toBeNull();
      expect(parseJwtPayload('header.$$$invalido$$$.firma')).toBeNull();
    });
  });

  describe('isTokenValid', () => {
    it('retorna false para valores nulos, vacíos o cadenas literales inválidas', () => {
      expect(isTokenValid(null)).toBe(false);
      expect(isTokenValid('')).toBe(false);
      expect(isTokenValid('   ')).toBe(false);
      expect(isTokenValid('undefined')).toBe(false);
      expect(isTokenValid('null')).toBe(false);
    });

    it('retorna false si el claim exp ya expiró', () => {
      const ahoraSegundos = Math.floor(Date.now() / 1000);
      const tokenExpirado = crearJwt({ sub: '1', exp: ahoraSegundos - 10 });

      expect(isTokenValid(tokenExpirado)).toBe(false);
    });

    it('retorna true si el claim exp está en el futuro', () => {
      const ahoraSegundos = Math.floor(Date.now() / 1000);
      const tokenVigente = crearJwt({ sub: '1', exp: ahoraSegundos + 3600 });

      expect(isTokenValid(tokenVigente)).toBe(true);
    });
  });

  describe('guardarSesion, obtenerSesion, limpiarSesion y getAuthHeaders', () => {
    it('guarda y recupera la sesión activa cuando el token es válido', () => {
      const ahoraSegundos = Math.floor(Date.now() / 1000);
      const tokenValido = crearJwt({ sub: '1', exp: ahoraSegundos + 3600 });

      guardarSesion(tokenValido, usuarioDemo);
      const sesion = obtenerSesion();

      expect(sesion).toEqual({
        token: tokenValido,
        usuario: usuarioDemo,
      });
      expect(getAuthHeaders()).toEqual({
        Authorization: `Bearer ${tokenValido}`,
      });
    });

    it('retorna null en obtenerSesion y {} en getAuthHeaders si no hay sesión o el token expiró', () => {
      expect(obtenerSesion()).toBeNull();
      expect(getAuthHeaders()).toEqual({});

      const ahoraSegundos = Math.floor(Date.now() / 1000);
      const tokenExpirado = crearJwt({ sub: '1', exp: ahoraSegundos - 5 });
      guardarSesion(tokenExpirado, usuarioDemo);

      expect(obtenerSesion()).toBeNull();
      expect(getAuthHeaders()).toEqual({});
    });

    it('limpia toda la sesión de localStorage con limpiarSesion', () => {
      const ahoraSegundos = Math.floor(Date.now() / 1000);
      const tokenValido = crearJwt({ sub: '1', exp: ahoraSegundos + 3600 });

      guardarSesion(tokenValido, usuarioDemo);
      limpiarSesion();

      expect(obtenerSesion()).toBeNull();
      expect(localStorage.getItem('token')).toBeNull();
      expect(localStorage.getItem('usuarioId')).toBeNull();
    });
  });
});