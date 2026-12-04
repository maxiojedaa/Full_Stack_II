import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../../services/apiClient';
import {
  carritoService,
  type CarritoResponseDTO,
  type ItemCarritoRequestDTO,
} from '../../services/carrito_services';

describe('carritoService', () => {
  const carritoMock: CarritoResponseDTO = {
    id: 10,
    usuarioId: 1,
    items: [
      {
        id: 100,
        productoId: 501,
        cantidad: 2,
        precioUnitario: 12990,
        subtotal: 25980,
      },
    ],
    total: 25980,
  };

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('obtenerCarritoPorUsuario consulta GET /api/carrito/{usuarioId} y retorna data', async () => {
    const getSpy = vi.spyOn(apiClient, 'get').mockResolvedValueOnce({ data: carritoMock });

    const resultado = await carritoService.obtenerCarritoPorUsuario(1);

    expect(getSpy).toHaveBeenCalledWith('/api/carrito/1');
    expect(resultado).toEqual(carritoMock);
  });

  it('agregarItem envía POST /api/carrito/{usuarioId}/items con el request y retorna data', async () => {
    const payload: ItemCarritoRequestDTO = {
      productoId: 502,
      cantidad: 1,
      precioUnitario: 8990,
    };
    const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValueOnce({ data: carritoMock });

    const resultado = await carritoService.agregarItem(1, payload);

    expect(postSpy).toHaveBeenCalledWith('/api/carrito/1/items', payload);
    expect(resultado).toEqual(carritoMock);
  });

  it('actualizarCantidadItem envía PUT /api/carrito/{usuarioId}/items/{itemId} y retorna data', async () => {
    const payload: ItemCarritoRequestDTO = {
      productoId: 501,
      cantidad: 3,
      precioUnitario: 12990,
    };
    const putSpy = vi.spyOn(apiClient, 'put').mockResolvedValueOnce({ data: carritoMock });

    const resultado = await carritoService.actualizarCantidadItem(1, 100, payload);

    expect(putSpy).toHaveBeenCalledWith('/api/carrito/1/items/100', payload);
    expect(resultado).toEqual(carritoMock);
  });

  it('eliminarItem envía DELETE /api/carrito/{usuarioId}/items/{itemId} y retorna data', async () => {
    const deleteSpy = vi.spyOn(apiClient, 'delete').mockResolvedValueOnce({ data: carritoMock });

    const resultado = await carritoService.eliminarItem(1, 100);

    expect(deleteSpy).toHaveBeenCalledWith('/api/carrito/1/items/100');
    expect(resultado).toEqual(carritoMock);
  });

  it('vaciarCarrito envía DELETE /api/carrito/{usuarioId}/vaciar y retorna data', async () => {
    const carritoVacio: CarritoResponseDTO = {
      id: 10,
      usuarioId: 1,
      items: [],
      total: 0,
    };
    const deleteSpy = vi.spyOn(apiClient, 'delete').mockResolvedValueOnce({ data: carritoVacio });

    const resultado = await carritoService.vaciarCarrito(1);

    expect(deleteSpy).toHaveBeenCalledWith('/api/carrito/1/vaciar');
    expect(resultado).toEqual(carritoVacio);
  });

  it('propaga el error cuando apiClient falla', async () => {
    const errorRed = new Error('Error de red en carrito');
    vi.spyOn(apiClient, 'get').mockRejectedValueOnce(errorRed);

    await expect(carritoService.obtenerCarritoPorUsuario(1)).rejects.toThrow('Error de red en carrito');
  });
});