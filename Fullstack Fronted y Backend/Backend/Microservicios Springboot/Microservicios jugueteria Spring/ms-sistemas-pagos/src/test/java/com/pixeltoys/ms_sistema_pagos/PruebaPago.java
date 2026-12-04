package com.pixeltoys.ms_sistema_pagos;
import com.pixeltoys.ms_sistema_pagos.model.PagoModel;
import com.pixeltoys.ms_sistema_pagos.repository.PagoRepository;
import com.pixeltoys.ms_sistema_pagos.service.PagoService;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Collections;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
public class PruebaPago {
    @Mock
    private PagoRepository pagoRepository;

    @InjectMocks
    private PagoService pagoService;

    private PagoModel pagoValido;

    @BeforeEach
    void setUp() {
        pagoValido = new PagoModel();
        pagoValido.setId(99L);
        pagoValido.setPedidoId(10L);
        pagoValido.setUsuarioId(5L);
        pagoValido.setMonto(new BigDecimal("31980"));
        pagoValido.setMetodoPago("TARJETA");
        pagoValido.setEstado("PENDIENTE");
        pagoValido.setFechaCreacion(LocalDateTime.now());
    }

    @Test
    void crearPago_valido_asignaPendienteYGuarda() {
        PagoModel nuevoPago = new PagoModel();
        nuevoPago.setId(99L);
        nuevoPago.setPedidoId(10L);
        nuevoPago.setUsuarioId(5L);
        nuevoPago.setMonto(new BigDecimal("31980"));
        nuevoPago.setMetodoPago("TARJETA");
        nuevoPago.setEstado("APROBADO");

        when(pagoRepository.findByPedidoId(10L)).thenReturn(Collections.emptyList());
        when(pagoRepository.save(any(PagoModel.class))).thenAnswer(invocation -> {
            PagoModel guardado = invocation.getArgument(0);
            guardado.setId(1L);
            return guardado;
        });

        PagoModel resultado = pagoService.crearPago(nuevoPago);

        assertNotNull(resultado);
        assertEquals(1L, resultado.getId());
        assertEquals("PENDIENTE", resultado.getEstado());
        assertNotNull(resultado.getFechaCreacion());
        verify(pagoRepository, times(1)).save(nuevoPago);
    }

    @Test
    void crearPago_pedidoDuplicado_lanzaConflict() {
        when(pagoRepository.findByPedidoId(10L)).thenReturn(List.of(pagoValido));

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> pagoService.crearPago(pagoValido)
        );

        assertEquals(HttpStatus.CONFLICT, ex.getStatusCode());
        verify(pagoRepository, never()).save(any());
    }

    @Test
    void crearPago_montoCeroONegativo_lanzaBadRequest() {
        pagoValido.setMonto(BigDecimal.ZERO);

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> pagoService.crearPago(pagoValido)
        );

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
        verify(pagoRepository, never()).save(any());
    }

    @Test
    void crearPago_metodoPagoVacio_lanzaBadRequest() {
        pagoValido.setMetodoPago("   ");

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> pagoService.crearPago(pagoValido)
        );

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
        verify(pagoRepository, never()).save(any());
    }

    @Test
    void actualizarEstado_pagoPendienteAAprobado_actualizaYGuarda() {
        when(pagoRepository.findById(99L)).thenReturn(Optional.of(pagoValido));
        when(pagoRepository.save(any(PagoModel.class))).thenAnswer(invocation -> invocation.getArgument(0));

        PagoModel resultado = pagoService.actualizarEstado(99L, "aprobado");

        assertEquals("APROBADO", resultado.getEstado());
        verify(pagoRepository, times(1)).save(pagoValido);
    }

    @Test
    void actualizarEstado_pagoNoPendiente_lanzaConflict() {
        pagoValido.setEstado("APROBADO");
        when(pagoRepository.findById(99L)).thenReturn(Optional.of(pagoValido));

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> pagoService.actualizarEstado(99L, "RECHAZADO")
        );

        assertEquals(HttpStatus.CONFLICT, ex.getStatusCode());
        verify(pagoRepository, never()).save(any());
    }

    @Test
    void actualizarEstado_estadoInvalido_lanzaBadRequest() {
        when(pagoRepository.findById(99L)).thenReturn(Optional.of(pagoValido));

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> pagoService.actualizarEstado(99L, "ANULADO")
        );

        assertEquals(HttpStatus.BAD_REQUEST, ex.getStatusCode());
        verify(pagoRepository, never()).save(any());
    }

    @Test
    void obtenerPago_noExistente_lanzaNotFound() {
        when(pagoRepository.findById(404L)).thenReturn(Optional.empty());

        ResponseStatusException ex = assertThrows(
                ResponseStatusException.class,
                () -> pagoService.obtenerPago(404L)
        );

        assertEquals(HttpStatus.NOT_FOUND, ex.getStatusCode());
    }
}
