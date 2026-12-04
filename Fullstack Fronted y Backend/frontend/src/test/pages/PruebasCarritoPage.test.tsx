import '@testing-library/jest-dom/vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CarritoPage } from '../../client/page/CarritoPage';
import { carritoService, type CarritoResponseDTO } from '../../services/carrito_services';
import { pagoService } from '../../services/pago_services';
import { PedidoService } from '../../services/pedido_services';

const navigateMock = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useNavigate: () => navigateMock,
  };
});

describe('CarritoPage', () => {
  const carritoConItems: CarritoResponseDTO = {
    id: 10,
    usuarioId: 1,
    items: [
      {
        id: 201,
        productoId: 101,
        cantidad: 2,
        precioUnitario: 14990,
        subtotal: 29980,
      },
      {
        id: 202,
        productoId: 999,
        cantidad: 10,
        precioUnitario: 5000,
        subtotal: 50000,
      },
    ],
    total: 79980,
  };

  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    navigateMock.mockReset();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('muestra carrito vacío cuando no hay ítems y permite volver a la tienda', async () => {
    vi.spyOn(carritoService, 'obtenerCarritoPorUsuario').mockResolvedValueOnce({
      id: 1,
      usuarioId: 1,
      items: [],
      total: 0,
    });

    render(
      <MemoryRouter>
        <CarritoPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('Tu carrito está vacío.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Volver a la Tienda' }));
    expect(navigateMock).toHaveBeenCalledWith('/catalogo');
  });

  it('renderiza productos con su nombre comercial o fallback y permite incrementar, decrementar y eliminar', async () => {
    const getSpy = vi
      .spyOn(carritoService, 'obtenerCarritoPorUsuario')
      .mockResolvedValueOnce(carritoConItems);

    const agregarSpy = vi.spyOn(carritoService, 'agregarItem').mockResolvedValueOnce({
      ...carritoConItems,
      total: 94970,
    });

    const actualizarSpy = vi.spyOn(carritoService, 'actualizarCantidadItem').mockResolvedValueOnce({
      ...carritoConItems,
      total: 64990,
    });

    const eliminarSpy = vi.spyOn(carritoService, 'eliminarItem').mockResolvedValueOnce({
      id: 10,
      usuarioId: 1,
      items: [carritoConItems.items[1]],
      total: 50000,
    });

    render(
      <MemoryRouter>
        <CarritoPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('Robot de Madera')).toBeInTheDocument();
    expect(screen.getByText('Juguete #999')).toBeInTheDocument();
    expect(getSpy).toHaveBeenCalledWith(1);

    fireEvent.click(screen.getByRole('button', { name: 'Aumentar cantidad de Robot de Madera' }));
    await waitFor(() => {
      expect(agregarSpy).toHaveBeenCalledWith(1, {
        productoId: 101,
        cantidad: 1,
        precioUnitario: 14990,
      });
    });

    // El producto con cantidad 10 tiene botón "+" deshabilitado por el límite máximo
    expect(screen.getByRole('button', { name: 'Aumentar cantidad de Juguete #999' })).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'Disminuir cantidad de Robot de Madera' }));
    await waitFor(() => {
      expect(actualizarSpy).toHaveBeenCalledWith(1, 201, {
        productoId: 101,
        cantidad: 1,
        precioUnitario: 14990,
      });
    });

    const botonesEliminar = screen.getAllByTitle('Eliminar producto');
    fireEvent.click(botonesEliminar[0]);
    await waitFor(() => {
      expect(eliminarSpy).toHaveBeenCalledWith(1, 201);
    });
  });

  it('valida datos de transferencia en el modal de pago y completa la compra registrando pago, pedido y vaciando carrito', async () => {
    vi.spyOn(carritoService, 'obtenerCarritoPorUsuario').mockResolvedValueOnce({
      id: 10,
      usuarioId: 7,
      items: [
        {
          id: 301,
          productoId: 101,
          cantidad: 1,
          precioUnitario: 14990,
          subtotal: 14990,
        },
      ],
      total: 14990,
    });

    const pagoSpy = vi
      .spyOn(pagoService, 'procesarPago')
      .mockResolvedValueOnce({ id: 55, estado: 'APROBADO' });
    const pedidoSpy = vi.spyOn(PedidoService, 'registrarPedido').mockResolvedValueOnce({
      id: 888,
      usuarioId: 7,
      total: 14990,
      estado: 'PENDIENTE',
      fechaCreacion: '2026-12-03',
      items: [
        {
          productoId: 101,
          nombreProducto: 'Robot de Madera',
          precioUnitario: 14990,
          cantidad: 1,
        },
      ],
    });
    const vaciarSpy = vi.spyOn(carritoService, 'vaciarCarrito').mockResolvedValueOnce({
      id: 10,
      usuarioId: 7,
      items: [],
      total: 0,
    });

    localStorage.setItem('usuarioId', '7');

    render(
      <MemoryRouter>
        <CarritoPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('Robot de Madera')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /proceder al pago/i }));
    expect(screen.getByText('Pasarela de Pagos')).toBeInTheDocument();

    const selectMetodo = screen.getByRole('combobox');
    fireEvent.change(selectMetodo, { target: { value: 'TRANSFERENCIA' } });

    const inputs = screen.getAllByRole('textbox');
    fireEvent.change(inputs[0], { target: { value: '12345678-5' } });
    fireEvent.change(inputs[1], { target: { value: 'cliente@pixeltoys.cl' } });

    vi.useFakeTimers();
    fireEvent.click(screen.getByRole('button', { name: /pagar/i }));

    await act(async () => {
      vi.advanceTimersByTime(1000);
    });
    vi.useRealTimers();

    await waitFor(() => {
      expect(pagoSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          usuarioId: 7,
          monto: 14990,
          metodoPago: 'TRANSFERENCIA',
        })
      );
      expect(pedidoSpy).toHaveBeenCalledWith({
        usuarioId: 7,
        items: [
          {
            productoId: 101,
            nombreProducto: 'Robot de Madera',
            precioUnitario: 14990,
            cantidad: 1,
          },
        ],
      });
      expect(vaciarSpy).toHaveBeenCalledWith(7);
    });

    expect(await screen.findByText('¡Compra realizada!')).toBeInTheDocument();
    expect(screen.getByText('#888')).toBeInTheDocument();
  });
});