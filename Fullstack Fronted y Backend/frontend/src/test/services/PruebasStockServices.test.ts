import axios from 'axios';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { stockService } from '../../services/stock-services';

describe('stockService', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('crearProducto envía POST /api/productos con body null y query params', async () => {
    const mockStock = { productoId: 12, nombre: 'Auto Control Remoto', stock: 20, minStock: 5 };
    const postSpy = vi.spyOn(axios, 'post').mockResolvedValueOnce({ data: mockStock });

    const res = await stockService.crearProducto('Auto Control Remoto', 20, 5);

    expect(postSpy).toHaveBeenCalledWith('/api/productos', null, {
      params: { nombre: 'Auto Control Remoto', stock: 20, minStock: 5 },
    });
    expect(res).toEqual(mockStock);
  });

  it('actualizarStock envía PUT /api/productos/{id}/stock con body null y param stock', async () => {
    const mockStock = { productoId: 12, nombre: 'Auto Control Remoto', stock: 35, minStock: 5 };
    const putSpy = vi.spyOn(axios, 'put').mockResolvedValueOnce({ data: mockStock });

    const res = await stockService.actualizarStock(12, 35);

    expect(putSpy).toHaveBeenCalledWith('/api/productos/12/stock', null, {
      params: { stock: 35 },
    });
    expect(res).toEqual(mockStock);
  });

  it('verificarStockBajo consulta GET /api/productos/stock-bajo', async () => {
    const listaBaja = [{ productoId: 3, nombre: 'Peluche Dragón', stock: 2, minStock: 5 }];
    const getSpy = vi.spyOn(axios, 'get').mockResolvedValueOnce({ data: listaBaja });

    const res = await stockService.verificarStockBajo();

    expect(getSpy).toHaveBeenCalledWith('/api/productos/stock-bajo');
    expect(res).toEqual(listaBaja);
  });

  it('registrarVenta envía POST a http://localhost:8086/api/ventas con params', async () => {
    const ventaMock = { ventaId: 50, productoId: 12, cantidad: 2, fecha: '2026-12-03' };
    const postSpy = vi.spyOn(axios, 'post').mockResolvedValueOnce({ data: ventaMock });

    const res = await stockService.registrarVenta(12, 2);

    expect(postSpy).toHaveBeenCalledWith('http://localhost:8086/api/ventas', null, {
      params: { productoId: 12, cantidad: 2 },
    });
    expect(res).toEqual(ventaMock);
  });
});