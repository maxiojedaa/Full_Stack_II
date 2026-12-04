package com.ms_carrito.ms_carrito;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.ms_carrito.ms_carrito.dto.CarritoResponseDTO;
import com.ms_carrito.ms_carrito.dto.ItemCarritoRequestDTO;
import com.ms_carrito.ms_carrito.model.Carrito;
import com.ms_carrito.ms_carrito.model.ItemCarrito;
import com.ms_carrito.ms_carrito.repository.CarritoRepository;
import com.ms_carrito.ms_carrito.service.CarritoService;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.junit.jupiter.MockitoExtension;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.InjectMocks;
import org.mockito.Mock;

@ExtendWith(MockitoExtension.class)
public class PruebaCarrito {
    @Mock
    private CarritoRepository carritoRepository;

    @InjectMocks
    private CarritoService carritoService;

    private Carrito carritoBase;

    @BeforeEach
    void setUp() {
        carritoBase = new Carrito();
        carritoBase.setId(1L);
        carritoBase.setUsuarioId(10L);
    }

    @Test
    void agregarItem_nuevoProducto_asignaCarritoYCalculaTotal() {
        when(carritoRepository.findByUsuarioId(10L)).thenReturn(Optional.of(carritoBase));
        when(carritoRepository.save(any(Carrito.class))).thenAnswer(invocation -> invocation.getArgument(0));

        ItemCarritoRequestDTO req = new ItemCarritoRequestDTO();
        req.setProductoId(101L);
        req.setCantidad(2);
        req.setPrecioUnitario(15990.0);

        CarritoResponseDTO res = carritoService.agregarItem(10L, req);

        assertNotNull(res);
        assertEquals(10L, res.getUsuarioId());
        assertEquals(1, res.getItems().size());
        assertEquals(31980.0, res.getTotal());
        assertEquals(carritoBase, carritoBase.getItems().get(0).getCarrito());
        verify(carritoRepository, times(1)).save(carritoBase);
    }

    @Test
    void agregarItem_sumaCantidadAProductoExistente() {
        ItemCarrito existente = new ItemCarrito();
        existente.setId(50L);
        existente.setCarrito(carritoBase);
        existente.setIdProducto(101L);
        existente.setCantidad(2);
        existente.setPrecioUnitario(15990.0);
        carritoBase.getItems().add(existente);

        when(carritoRepository.findByUsuarioId(10L)).thenReturn(Optional.of(carritoBase));
        when(carritoRepository.save(any(Carrito.class))).thenAnswer(invocation -> invocation.getArgument(0));

        ItemCarritoRequestDTO req = new ItemCarritoRequestDTO();
        req.setProductoId(101L);
        req.setCantidad(3);
        req.setPrecioUnitario(15990.0);

        CarritoResponseDTO res = carritoService.agregarItem(10L, req);

        assertEquals(1, res.getItems().size());
        assertEquals(5, res.getItems().get(0).getCantidad());
        assertEquals(79950.0, res.getTotal());
    }

    @Test
    void agregarItem_superaMaximo10Unidades_lanzaExcepcion() {
        when(carritoRepository.findByUsuarioId(10L)).thenReturn(Optional.of(carritoBase));

        ItemCarritoRequestDTO req = new ItemCarritoRequestDTO();
        req.setProductoId(101L);
        req.setCantidad(11);
        req.setPrecioUnitario(15990.0);

        assertThrows(IllegalArgumentException.class, () -> carritoService.agregarItem(10L, req));
        verify(carritoRepository, never()).save(any());
    }

    @Test
    void vaciarCarrito_limpiaItemsYDesvinculaCarrito() {
        ItemCarrito item = new ItemCarrito();
        item.setId(77L);
        item.setCarrito(carritoBase);
        item.setIdProducto(101L);
        item.setCantidad(1);
        item.setPrecioUnitario(15990.0);
        carritoBase.getItems().add(item);

        when(carritoRepository.findByUsuarioId(10L)).thenReturn(Optional.of(carritoBase));
        when(carritoRepository.save(any(Carrito.class))).thenAnswer(invocation -> invocation.getArgument(0));

        CarritoResponseDTO res = carritoService.vaciarCarrito(10L);

        assertTrue(res.getItems().isEmpty());
        assertEquals(0.0, res.getTotal());
        assertNull(item.getCarrito());
        verify(carritoRepository, times(1)).save(carritoBase);
    }
}
