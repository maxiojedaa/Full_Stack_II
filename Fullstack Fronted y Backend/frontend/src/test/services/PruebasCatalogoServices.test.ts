import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../../services/apiClient';
import { catalogoService, type ProductoDTO } from '../../services/catalogo_services';

describe('catalogoService', () => {
  const productoDemo: ProductoDTO = {
    id: 1,
    nombre: 'Figura Acción Retro',
    descripcion: 'Edición coleccionista',
    precio: 19990,
    stock: 10,
    categoria: 'Figuras',
  };

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('obtenerProductos normaliza array directo, content, productos, data y fallback vacío', async () => {
    const getSpy = vi
      .spyOn(apiClient, 'get')
      .mockResolvedValueOnce({ data: [productoDemo] })
      .mockResolvedValueOnce({ data: { content: [productoDemo] } })
      .mockResolvedValueOnce({ data: { productos: [productoDemo] } })
      .mockResolvedValueOnce({ data: { data: [productoDemo] } })
      .mockResolvedValueOnce({ data: null });

    expect(await catalogoService.obtenerProductos()).toEqual([productoDemo]);
    expect(await catalogoService.obtenerProductos()).toEqual([productoDemo]);
    expect(await catalogoService.obtenerProductos()).toEqual([productoDemo]);
    expect(await catalogoService.obtenerProductos()).toEqual([productoDemo]);
    expect(await catalogoService.obtenerProductos()).toEqual([]);
    expect(getSpy).toHaveBeenCalledTimes(5);
    expect(getSpy).toHaveBeenCalledWith('/api/catalogo');
  });

  it('obtenerProductoPorId consulta GET /api/catalogo/{id}', async () => {
    const getSpy = vi.spyOn(apiClient, 'get').mockResolvedValueOnce({ data: productoDemo });

    const res = await catalogoService.obtenerProductoPorId(1);

    expect(getSpy).toHaveBeenCalledWith('/api/catalogo/1');
    expect(res).toEqual(productoDemo);
  });

  it('crearProducto envía POST /api/catalogo con el producto', async () => {
    const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValueOnce({ data: productoDemo });

    const res = await catalogoService.crearProducto(productoDemo);

    expect(postSpy).toHaveBeenCalledWith('/api/catalogo', productoDemo);
    expect(res).toEqual(productoDemo);
  });

  it('eliminarProducto envía DELETE /api/catalogo/{id}', async () => {
    const deleteSpy = vi.spyOn(apiClient, 'delete').mockResolvedValueOnce({ data: { eliminado: true } });

    const res = await catalogoService.eliminarProducto(1);

    expect(deleteSpy).toHaveBeenCalledWith('/api/catalogo/1');
    expect(res).toEqual({ eliminado: true });
  });

  it('propaga errores de apiClient', async () => {
    vi.spyOn(apiClient, 'get').mockRejectedValueOnce(new Error('Falla catálogo'));
    await expect(catalogoService.obtenerProductos()).rejects.toThrow('Falla catálogo');
  });
});