import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CatalogPage } from '../../client/page/CatalogoPage';
import { MENSAJE_AGREGADO_CARRITO } from '../../client/page/AlertaAñadidoP';
import { carritoService } from '../../services/carrito_services';
import { catalogoService } from '../../services/catalogo_services';

const navigateMock = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return {
    ...actual,
    useNavigate: () => navigateMock,
  };
});

describe('CatalogPage', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    navigateMock.mockReset();

    vi.spyOn(carritoService, 'obtenerCarritoPorUsuario').mockResolvedValue({
      id: 1,
      usuarioId: 1,
      items: [],
      total: 0,
    });

    vi.spyOn(catalogoService, 'obtenerProductos').mockResolvedValue([
      {
        id: 101,
        nombre: 'Robot de Madera',
        descripcion: 'Robot de madera diseñado para estimular la creatividad.',
        precio: 15990,
      },
      {
        id: 105,
        nombre: 'Tren de Madera Magnético',
        descripcion: 'Juego de vagones con conexión magnética segura.',
        precio: 21990,
      },
    ]);
  });

  it('sincroniza productos y contador del carrito, y permite filtrar por búsqueda', async () => {
    vi.spyOn(carritoService, 'obtenerCarritoPorUsuario').mockResolvedValueOnce({
      id: 1,
      usuarioId: 1,
      items: [{ id: 10, productoId: 101, cantidad: 2, precioUnitario: 15990, subtotal: 31980 }],
      total: 31980,
    });

    render(
      <MemoryRouter>
        <CatalogPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('Tren de Madera Magnético')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Robot de Madera', level: 3 })).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();

    const buscador = screen.getByPlaceholderText('Buscar');
    fireEvent.change(buscador, { target: { value: 'Tren' } });

    expect(screen.getByText('Tren de Madera Magnético')).toBeInTheDocument();
    expect(
      screen.queryByRole('heading', { name: 'Robot de Madera', level: 3 })
    ).not.toBeInTheDocument();
  });

  it('agrega un producto al carrito, actualiza el contador y muestra notificación de éxito', async () => {
    const agregarSpy = vi.spyOn(carritoService, 'agregarItem').mockResolvedValueOnce({
      id: 1,
      usuarioId: 1,
      items: [{ id: 11, productoId: 101, cantidad: 1, precioUnitario: 15990, subtotal: 15990 }],
      total: 15990,
    });

    vi.spyOn(carritoService, 'obtenerCarritoPorUsuario')
      .mockResolvedValueOnce({ id: 1, usuarioId: 1, items: [], total: 0 })
      .mockResolvedValueOnce({
        id: 1,
        usuarioId: 1,
        items: [{ id: 11, productoId: 101, cantidad: 1, precioUnitario: 15990, subtotal: 15990 }],
        total: 15990,
      });

    render(
      <MemoryRouter>
        <CatalogPage />
      </MemoryRouter>
    );

    expect(
      await screen.findByRole('heading', { name: 'Robot de Madera', level: 3 })
    ).toBeInTheDocument();

    const botonesAgregar = screen.getAllByRole('button', { name: /agregar al carrito/i });
    fireEvent.click(botonesAgregar[0]);

    await waitFor(() => {
      expect(agregarSpy).toHaveBeenCalledWith(1, {
        productoId: 101,
        cantidad: 1,
        precioUnitario: 15990,
      });
    });

    expect(await screen.findByRole('alert')).toHaveTextContent(MENSAJE_AGREGADO_CARRITO);
    expect(screen.getByText('1')).toBeInTheDocument();
  });

  it('guarda y quita favoritos en localStorage y navega al detalle del producto', async () => {
    render(
      <MemoryRouter>
        <CatalogPage />
      </MemoryRouter>
    );

    const tituloTarjeta = await screen.findByRole('heading', {
      name: 'Robot de Madera',
      level: 3,
    });
    expect(tituloTarjeta).toBeInTheDocument();

    const btnFavorito = screen.getAllByTitle('Agregar a favoritos')[0];
    fireEvent.click(btnFavorito);

    const guardados = JSON.parse(localStorage.getItem('pixelToysFavoritos') || '[]');
    expect(guardados).toHaveLength(1);
    expect(guardados[0].id).toBe(101);

    fireEvent.click(screen.getByTitle('Quitar de favoritos'));
    const trasQuitar = JSON.parse(localStorage.getItem('pixelToysFavoritos') || '[]');
    expect(trasQuitar).toHaveLength(0);

    fireEvent.click(tituloTarjeta);
    expect(navigateMock).toHaveBeenCalledWith('/producto/101', {
      state: {
        producto: expect.objectContaining({ id: 101, nombre: 'Robot de Madera' }),
        imagen: '/Img/Robot madera 1.jpe',
      },
    });
  });

  it('muestra Panel de Administración para rol ADMIN y permite cerrar sesión', async () => {
    localStorage.setItem('usuarioNombre', 'Brandon');
    localStorage.setItem('usuarioEmail', 'brandon@pixeltoys.cl');
    localStorage.setItem('usuarioRol', 'ADMIN');

    render(
      <MemoryRouter>
        <CatalogPage />
      </MemoryRouter>
    );

    expect(await screen.findByText('Brandon')).toBeInTheDocument();
    fireEvent.click(screen.getByText('Brandon'));

    expect(screen.getByText(/panel de administración/i)).toBeInTheDocument();
    fireEvent.click(screen.getByText(/cerrar sesión/i));

    expect(localStorage.getItem('usuarioRol')).toBeNull();
    expect(navigateMock).toHaveBeenCalledWith('/login');
  });
});