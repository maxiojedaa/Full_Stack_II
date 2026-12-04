import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiClient } from '../../services/apiClient';
import { pagoService, type PagoRequest } from '../../services/pago_services';

describe('pagoService', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('procesarPago envía POST /api/pagos con los datos del pago y retorna respuesta', async () => {
    const payload: PagoRequest = {
      pedidoId: 42,
      monto: 25980,
      metodoPago: 'WEBPAY',
    };
    const respuestaMock = { id: 9, estado: 'APROBADO', monto: 25980 };
    const postSpy = vi.spyOn(apiClient, 'post').mockResolvedValueOnce({ data: respuestaMock });

    const resultado = await pagoService.procesarPago(payload);

    expect(postSpy).toHaveBeenCalledWith('/api/pagos', payload);
    expect(resultado).toEqual(respuestaMock);
  });

  it('propaga error si falla procesarPago', async () => {
    vi.spyOn(apiClient, 'post').mockRejectedValueOnce(new Error('Pago rechazado'));

    await expect(
      pagoService.procesarPago({ monto: 10000, metodoPago: 'TARJETA' })
    ).rejects.toThrow('Pago rechazado');
  });
});