import '@testing-library/jest-dom/vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PagoModal } from '../../client/page/PagoPage';

describe('PagoModal (PagoPage)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('muestra el total formateado y llama a onClose al cerrar el modal', () => {
    const onClose = vi.fn();
    const onPagoExitoso = vi.fn();

    render(<PagoModal total={29980} onClose={onClose} onPagoExitoso={onPagoExitoso} />);

    expect(screen.getByText('Pasarela de Pagos')).toBeInTheDocument();
    expect(screen.getByText('$29.980')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: '✕' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onPagoExitoso).not.toHaveBeenCalled();
  });

  it('valida número de tarjeta, nombre del titular y CVV antes de procesar', () => {
    const onClose = vi.fn();
    const onPagoExitoso = vi.fn();

    render(<PagoModal total={15990} onClose={onClose} onPagoExitoso={onPagoExitoso} />);

    fireEvent.click(screen.getByRole('button', { name: /pagar \$15\.990/i }));
    expect(
      screen.getByText('El número de tarjeta debe contener entre 13 y 19 dígitos numéricos.')
    ).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText('4000 1234 5678 9010'), {
      target: { value: '4000 1234 5678 9010' },
    });
    fireEvent.click(screen.getByRole('button', { name: /pagar \$15\.990/i }));
    expect(
      screen.getByText('El nombre del titular solo debe contener letras y espacios.')
    ).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText('Nombre y Apellido'), {
      target: { value: 'Brandon Cantero' },
    });
    fireEvent.click(screen.getByRole('button', { name: /pagar \$15\.990/i }));
    expect(
      screen.getByText('El CVV debe contener 3 o 4 dígitos numéricos.')
    ).toBeInTheDocument();

    expect(onPagoExitoso).not.toHaveBeenCalled();
  });

  it('procesa pago con tarjeta o WebPay válido tras 1200ms y notifica el método', () => {
    vi.useFakeTimers();
    const onClose = vi.fn();
    const onPagoExitoso = vi.fn();

    render(<PagoModal total={21990} onClose={onClose} onPagoExitoso={onPagoExitoso} />);

    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'WEBPAY' } });
    fireEvent.change(screen.getByPlaceholderText('4000 1234 5678 9010'), {
      target: { value: '4111222233334444' },
    });
    fireEvent.change(screen.getByPlaceholderText('Nombre y Apellido'), {
      target: { value: 'Brandon Cantero' },
    });
    fireEvent.change(screen.getByPlaceholderText('123'), {
      target: { value: '123' },
    });

    fireEvent.click(screen.getByRole('button', { name: /pagar \$21\.990/i }));
    expect(screen.getByRole('button', { name: /procesando pago/i })).toBeDisabled();

    act(() => {
      vi.advanceTimersByTime(1200);
    });

    expect(onPagoExitoso).toHaveBeenCalledTimes(1);
    expect(onPagoExitoso).toHaveBeenCalledWith('WEBPAY');
  });

  it('valida RUT chileno y correo en transferencia bancaria y completa el pago', () => {
    vi.useFakeTimers();
    const onClose = vi.fn();
    const onPagoExitoso = vi.fn();

    render(<PagoModal total={12990} onClose={onClose} onPagoExitoso={onPagoExitoso} />);

    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'TRANSFERENCIA' } });

    fireEvent.change(screen.getByPlaceholderText('12.345.678-9'), {
      target: { value: '12345678-9' },
    });
    fireEvent.change(screen.getByPlaceholderText('correo@ejemplo.com'), {
      target: { value: 'cliente@pixeltoys.cl' },
    });
    fireEvent.click(screen.getByRole('button', { name: /pagar \$12\.990/i }));
    expect(
      screen.getByText('Ingresa un RUT válido (ej. 12.345.678-9).')
    ).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText('12.345.678-9'), {
      target: { value: '12345678-5' },
    });
    fireEvent.change(screen.getByPlaceholderText('correo@ejemplo.com'), {
      target: { value: 'correo-invalido' },
    });
    fireEvent.click(screen.getByRole('button', { name: /pagar \$12\.990/i }));
    expect(
      screen.getByText('Ingresa un correo electrónico válido para el comprobante.')
    ).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText('correo@ejemplo.com'), {
      target: { value: 'cliente@pixeltoys.cl' },
    });
    fireEvent.click(screen.getByRole('button', { name: /pagar \$12\.990/i }));

    act(() => {
      vi.advanceTimersByTime(1200);
    });

    expect(onPagoExitoso).toHaveBeenCalledTimes(1);
    expect(onPagoExitoso).toHaveBeenCalledWith('TRANSFERENCIA');
  });
});