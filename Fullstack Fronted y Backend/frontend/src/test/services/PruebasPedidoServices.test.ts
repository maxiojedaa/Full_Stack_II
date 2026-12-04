import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../../services/apiClient';
import {
  PedidoService,
  type PedidoRequestDTO,
  type PedidoResponseDTO,
} from '../../services/pedido_services';

describe('PedidoService', () => {
  const pedidoMock: PedidoResponseDTO = {
    id: 77,
    usuarioId: 1,
    total: 15990,
    estado: 'PENDIENTE',
    fechaCreacion: '2026-12-03T20:00:00Z',
    items: [
      {
        productoId: 10,
        nombreProducto: 'Bloques Espaciales',
        precioUnitario: 15990,
        cantidad: 1,
      },
    ],
  };

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('registrarPedido envía POST /api/pedidos', async () => {
    const req: PedidoRequestDTO = {
      usuarioId: 1,
      items: pedidoMock.items,
    };
    const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValueOnce({ data: pedidoMock });

    const res = await PedidoService.registrarPedido(req);

    expect(postSpy).toHaveBeenCalledWith('/api/pedidos', req);
    expect(res).toEqual(pedidoMock);
  });

  it('obtenerPedidosPorUsuario consulta GET /api/pedidos/usuario/{usuarioId}', async () => {
    const getSpy = vi.spyOn(apiClient, 'get').mockResolvedValueOnce({ data: [pedidoMock] });

    const res = await PedidoService.obtenerPedidosPorUsuario(1);

    expect(getSpy).toHaveBeenCalledWith('/api/pedidos/usuario/1');
    expect(res).toEqual([pedidoMock]);
  });

  it('obtenerPedidosPendientes consulta GET /api/pedidos/pendientes', async () => {
    const getSpy = vi.spyOn(apiClient, 'get').mockResolvedValueOnce({ data: [pedidoMock] });

    const res = await PedidoService.obtenerPedidosPendientes();

    expect(getSpy).toHaveBeenCalledWith('/api/pedidos/pendientes');
    expect(res).toEqual([pedidoMock]);
  });

  it('obtenerTodosLosPedidos consulta GET /api/pedidos', async () => {
    const getSpy = vi.spyOn(apiClient, 'get').mockResolvedValueOnce({ data: [pedidoMock] });

    const res = await PedidoService.obtenerTodosLosPedidos();

    expect(getSpy).toHaveBeenCalledWith('/api/pedidos');
    expect(res).toEqual([pedidoMock]);
  });

  it('cambiarEstadoPedido envía PATCH /api/pedidos/{id}/estado con { estado }', async () => {
    const cancelado: PedidoResponseDTO = { ...pedidoMock, estado: 'CANCELADO' };
    const patchSpy = vi.spyOn(apiClient, 'patch').mockResolvedValueOnce({ data: cancelado });

    const res = await PedidoService.cambiarEstadoPedido(77, 'CANCELADO');

    expect(patchSpy).toHaveBeenCalledWith('/api/pedidos/77/estado', { estado: 'CANCELADO' });
    expect(res).toEqual(cancelado);
  });

  it('eliminarPedido envía DELETE /api/pedidos/{id}', async () => {
    const deleteSpy = vi.spyOn(apiClient, 'delete').mockResolvedValueOnce({ data: undefined });

    await PedidoService.eliminarPedido(77);

    expect(deleteSpy).toHaveBeenCalledWith('/api/pedidos/77');
  });
});