import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ProfilePage } from '../../client/page/ProfilePage';
import { PedidoService, type PedidoResponseDTO } from '../../services/pedido_services';

const navigateMock = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useNavigate: () => navigateMock,
  };
});

describe('ProfilePage', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    navigateMock.mockReset();

    vi.spyOn(PedidoService, 'obtenerPedidosPorUsuario').mockResolvedValue([]);
  });

  it('muestra los datos del usuario en sesión y renderiza compras ordenadas por ID descendente', async () => {
    localStorage.setItem('usuarioId', '3');
    localStorage.setItem('usuarioNombre', 'Brandon Cantero');
    localStorage.setItem('usuarioEmail', 'brandon@pixeltoys.cl');

    const pedidosMock: PedidoResponseDTO[] = [
      {
        id: 12,
        usuarioId: 3,
        total: 15990,
        estado: 'PENDIENTE',
        fechaCreacion: '2026-11-20T15:00:00Z',
        items: [{ productoId: 101, nombreProducto: 'Robot de Madera', precioUnitario: 15990, cantidad: 1 }],
      },
      {
        id: 25,
        usuarioId: 3,
        total: 43980,
        estado: 'CANCELADO',
        fechaCreacion: '2026-12-01T18:30:00Z',
        items: [
          { productoId: 105, nombreProducto: 'Tren de Madera Magnético', precioUnitario: 21990, cantidad: 2 },
        ],
      },
    ];

    const pedidosSpy = vi
      .spyOn(PedidoService, 'obtenerPedidosPorUsuario')
      .mockResolvedValueOnce(pedidosMock);

    render(
      <MemoryRouter>
        <ProfilePage />
      </MemoryRouter>
    );

    expect(screen.getByText('Brandon Cantero')).toBeInTheDocument();
    expect(screen.getByText('brandon@pixeltoys.cl')).toBeInTheDocument();

    await waitFor(() => {
      expect(pedidosSpy).toHaveBeenCalledWith(3);
    });

    expect(await screen.findByText('#25')).toBeInTheDocument();
    expect(screen.getByText('#12')).toBeInTheDocument();
    expect(screen.getByText('Tren de Madera Magnético (x2)')).toBeInTheDocument();
    expect(screen.getByText('Robot de Madera (x1)')).toBeInTheDocument();

    const filas = screen.getAllByRole('row');
    expect(filas[1]).toHaveTextContent('#25');
    expect(filas[2]).toHaveTextContent('#12');
  });

  it('valida campos obligatorios, guarda y borra la dirección de envío en localStorage', async () => {
    localStorage.setItem('usuarioId', '3');

    render(
      <MemoryRouter>
        <ProfilePage />
      </MemoryRouter>
    );

    await screen.findByText('Aún no tienes compras registradas.');

    fireEvent.click(screen.getByRole('button', { name: 'Guardar Dirección' }));
    expect(
      screen.getByText('Calle y número y Comuna son obligatorios para guardar la dirección.')
    ).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText("Ej. Av. O'Higgins 1234, Depto 4B"), {
      target: { value: 'San Martín 450' },
    });
    fireEvent.change(screen.getByPlaceholderText('Ej. Concepción'), {
      target: { value: 'Concepción' },
    });
    fireEvent.change(screen.getByPlaceholderText('Ej. Casa esquina, portón negro'), {
      target: { value: 'Portón azul' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Guardar Dirección' }));

    expect(screen.getByText('Dirección de envío guardada correctamente.')).toBeInTheDocument();
    expect(screen.getByText(/San Martín 450, Concepción/)).toBeInTheDocument();
    expect(localStorage.getItem('pixelToysDireccion_3')).toContain('San Martín 450');

    fireEvent.click(screen.getByRole('button', { name: 'Borrar Dirección' }));
    expect(screen.getByText('Dirección eliminada.')).toBeInTheDocument();
    expect(localStorage.getItem('pixelToysDireccion_3')).toBeNull();
  });

  it('muestra mensaje de error si falla la carga de pedidos y permite volver al catálogo', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    localStorage.setItem('usuarioId', '3');
    vi.spyOn(PedidoService, 'obtenerPedidosPorUsuario').mockRejectedValueOnce(new Error('500'));

    render(
      <MemoryRouter>
        <ProfilePage />
      </MemoryRouter>
    );

    expect(
      await screen.findByText('No se pudieron cargar tus compras realizadas en este momento.')
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /volver al catálogo/i }));
    expect(navigateMock).toHaveBeenCalledWith('/catalogo');

    errorSpy.mockRestore();
  });
});