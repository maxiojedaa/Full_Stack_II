import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MENSAJE_AGREGADO_CARRITO, ToastAlerta } from '../../client/page/AlertaAñadidoP';

describe('ToastAlerta (AlertaAñadidoP)', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('no renderiza nada cuando mensaje es null o vacío', () => {
    const onClose = vi.fn();
    const { container, rerender } = render(<ToastAlerta mensaje={null} onClose={onClose} />);
    expect(container.firstChild).toBeNull();

    rerender(<ToastAlerta mensaje="" onClose={onClose} />);
    expect(container.firstChild).toBeNull();
  });

  it('muestra el mensaje y cierra automáticamente tras duracionMs', () => {
    const onClose = vi.fn();
    render(
      <ToastAlerta
        mensaje={MENSAJE_AGREGADO_CARRITO}
        tipo="exito"
        onClose={onClose}
        duracionMs={2000}
      />
    );

    expect(screen.getByRole('alert').textContent).toContain(MENSAJE_AGREGADO_CARRITO);
    expect(onClose).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(2000);
    });

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('cierra al hacer clic en el botón "Cerrar alerta" y soporta tipos error e info', () => {
    const onClose = vi.fn();
    const { rerender } = render(<ToastAlerta mensaje="Error de stock" tipo="error" onClose={onClose} />);

    expect(screen.getByRole('alert').textContent).toContain('Error de stock');
    fireEvent.click(screen.getByRole('button', { name: /cerrar alerta/i }));
    expect(onClose).toHaveBeenCalledTimes(1);

    rerender(<ToastAlerta mensaje="Información útil" tipo="info" onClose={onClose} />);
    expect(screen.getByRole('alert').textContent).toContain('Información útil');
  });
});