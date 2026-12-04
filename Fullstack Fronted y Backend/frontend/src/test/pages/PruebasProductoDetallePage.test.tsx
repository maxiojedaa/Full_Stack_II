import '@testing-library/jest-dom/vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MENSAJE_AGREGADO_CARRITO } from '../../client/page/AlertaAñadidoP';
import { ProductoDetallePage } from '../../client/page/ProductoDetallePage';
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

function renderDetalle(
  initialEntry: string | { pathname: string; state?: unknown } = '/producto/101'
) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/producto/:id" element={<ProductoDetallePage />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('ProductoDetallePage', () => {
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

    vi.spyOn(catalogoService, 'obtenerProductos').mockResolvedValue([]);
  });

  it('muestra datos base por ID y sincroniza cambios desde catalogoService', async () => {
    vi.spyOn(catalogoService, 'obtenerProductos').mockResolvedValueOnce([
      {
        id: 101,
        nombre: 'Robot de Madera Pro',
        descripcion: 'Versión actualizada desde el microservicio de catálogo.',
        precio: 17990,
        imagen: 'robot-pro.png',
      },
    ]);

    renderDetalle('/producto/101');

    expect(screen.getByRole('heading', { name: 'Robot de Madera' })).toBeInTheDocument();

    expect(
      await screen.findByRole('heading', { name: 'Robot de Madera Pro' })
    ).toBeInTheDocument();
    expect(
      screen.getByText('Versión actualizada desde el microservicio de catálogo.')
    ).toBeInTheDocument();
    expect(screen.getByText('$17.990')).toBeInTheDocument();

    const img = screen.getByRole('img', { name: 'Robot de Madera Pro' });
    expect(img).toHaveAttribute('src', '/Img/robot-pro.png');
  });

  it('prioriza producto e imagen enviados por location.state', () => {
    renderDetalle({
      pathname: '/producto/999',
      state: {
        producto: {
          id: 999,
          nombre: 'Drone Espacial',
          descripcion: 'Juguete aéreo interactivo.',
          precio: 34990,
        },
        imagen: '/Img/drone.png',
      },
    });

    expect(screen.getByRole('heading', { name: 'Drone Espacial' })).toBeInTheDocument();
    expect(screen.getByText('Juguete aéreo interactivo.')).toBeInTheDocument();
    expect(screen.getByText('$34.990')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Drone Espacial' })).toHaveAttribute(
      'src',
      '/Img/drone.png'
    );
  });

  it('agrega el producto al carrito, actualiza el contador y muestra alerta de éxito', async () => {
    localStorage.setItem('usuarioId', '4');

    const agregarSpy = vi.spyOn(carritoService, 'agregarItem').mockResolvedValueOnce({
      id: 2,
      usuarioId: 4,
      items: [{ id: 50, productoId: 104, cantidad: 1, precioUnitario: 18990, subtotal: 18990 }],
      total: 18990,
    });

    vi.spyOn(carritoService, 'obtenerCarritoPorUsuario')
      .mockResolvedValueOnce({ id: 2, usuarioId: 4, items: [], total: 0 })
      .mockResolvedValueOnce({
        id: 2,
        usuarioId: 4,
        items: [{ id: 50, productoId: 104, cantidad: 1, precioUnitario: 18990, subtotal: 18990 }],
        total: 18990,
      });

    renderDetalle('/producto/104');

    expect(
      await screen.findByRole('heading', { name: 'kit de Dinosaurios para Armar' })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /agregar al carrito/i }));

    await waitFor(() => {
      expect(agregarSpy).toHaveBeenCalledWith(4, {
        productoId: 104,
        cantidad: 1,
        precioUnitario: 18990,
      });
    });

    expect(await screen.findByRole('alert')).toHaveTextContent(MENSAJE_AGREGADO_CARRITO);
    expect(screen.getByText('1')).toBeInTheDocument();
  });

  it('permite navegar desde buscador/carrito y cerrar sesión desde el menú de usuario', async () => {
    localStorage.setItem('usuarioNombre', 'Brandon');
    localStorage.setItem('usuarioEmail', 'brandon@pixeltoys.cl');

    renderDetalle('/producto/101');

    expect(
      await screen.findByRole('heading', { name: 'Robot de Madera', level: 1 })
    ).toBeInTheDocument();

    const buscador = screen.getByPlaceholderText('Buscar');
    fireEvent.change(buscador, { target: { value: 'tren' } });
    fireEvent.keyDown(buscador, { key: 'Enter', code: 'Enter' });
    expect(navigateMock).toHaveBeenCalledWith('/catalogo');

    fireEvent.click(screen.getByRole('button', { name: /🛒\s*0/i }));
    expect(navigateMock).toHaveBeenCalledWith('/carrito');

    fireEvent.click(screen.getByText('Brandon'));
    fireEvent.click(screen.getByText(/cerrar sesión/i));

    expect(localStorage.getItem('usuarioEmail')).toBeNull();
    expect(navigateMock).toHaveBeenCalledWith('/login');
  });
});