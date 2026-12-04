package com.pedido.ms_pedido;

import com.pedido.ms_pedido.dto.ItemPedidoRequestDTO;
import com.pedido.ms_pedido.dto.PedidoRequestDTO;
import com.pedido.ms_pedido.dto.PedidoResponseDTO;
import com.pedido.ms_pedido.model.ItemPedidoModel;
import com.pedido.ms_pedido.model.PedidoModel;
import com.pedido.ms_pedido.repository.PedidoRepository;
import com.pedido.ms_pedido.service.PedidoService;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
public class PruebaPedido {

    @Mock
    private PedidoRepository pedidoRepository;

    @InjectMocks
    private PedidoService pedidoService;

    private PedidoModel pedidoBase;

    @BeforeEach
    void setUp() {
        pedidoBase = new PedidoModel();
        pedidoBase.setId(10L);
        pedidoBase.setUsuarioId(5L);
        pedidoBase.setEstado("PENDIENTE");
        pedidoBase.setFechaCreacion(LocalDateTime.now());
        pedidoBase.setTotal(31980.0);

        ItemPedidoModel item = new ItemPedidoModel();
        item.setId(100L);
        item.setProductoId(101L);
        item.setNombreProducto("Robot de Madera");
        item.setPrecioUnitario(15990.0);
        item.setCantidad(2);
        item.setPedido(pedidoBase);
        pedidoBase.setItems(List.of(item));
    }

    @Test
    void registrarPedido_calculaTotalAsignaItemsYGuardaComoPendiente() {
        ItemPedidoRequestDTO itemReq = new ItemPedidoRequestDTO();
        itemReq.setProductoId(101L);
        itemReq.setNombreProducto("Robot de Madera");
        itemReq.setPrecioUnitario(15990.0);
        itemReq.setCantidad(2);

        PedidoRequestDTO request = new PedidoRequestDTO();
        request.setUsuarioId(5L);
        request.setItems(List.of(itemReq));

        when(pedidoRepository.save(any(PedidoModel.class))).thenAnswer(invocation -> {
            PedidoModel guardado = invocation.getArgument(0);
            guardado.setId(10L);
            return guardado;
        });

        PedidoResponseDTO response = pedidoService.registrarPedido(request);

        assertNotNull(response);
        assertEquals(10L, response.getId());
        assertEquals(5L, response.getUsuarioId());
        assertEquals("PENDIENTE", response.getEstado());
        assertEquals(31980.0, response.getTotal());
        assertEquals(1, response.getItems().size());
        verify(pedidoRepository, times(1)).save(any(PedidoModel.class));
    }

    @Test
    void obtenerPedidosPorUsuario_retornaPedidosDelUsuario() {
        when(pedidoRepository.findByUsuarioId(5L)).thenReturn(List.of(pedidoBase));

        List<PedidoResponseDTO> resultado = pedidoService.obtenerPedidosPorUsuario(5L);

        assertEquals(1, resultado.size());
        assertEquals(5L, resultado.get(0).getUsuarioId());
        verify(pedidoRepository, times(1)).findByUsuarioId(5L);
    }

    @Test
    void cambiarEstado_estadoValidoCancelado_actualizaYRetornaDTO() {
        when(pedidoRepository.findById(10L)).thenReturn(Optional.of(pedidoBase));
        when(pedidoRepository.save(any(PedidoModel.class))).thenAnswer(invocation -> invocation.getArgument(0));

        PedidoResponseDTO resultado = pedidoService.cambiarEstado(10L, "cancelado");

        assertEquals("CANCELADO", resultado.getEstado());
        verify(pedidoRepository, times(1)).save(pedidoBase);
    }

    @Test
    void cambiarEstado_estadoInvalido_lanzaIllegalArgumentException() {
        when(pedidoRepository.findById(10L)).thenReturn(Optional.of(pedidoBase));

        assertThrows(IllegalArgumentException.class, () -> pedidoService.cambiarEstado(10L, "ENTREGADO"));
        verify(pedidoRepository, never()).save(any());
    }

    @Test
    void eliminarPedido_existente_eliminaPedido() {
        when(pedidoRepository.findById(10L)).thenReturn(Optional.of(pedidoBase));
        doNothing().when(pedidoRepository).delete(pedidoBase);

        pedidoService.eliminarPedido(10L);

        verify(pedidoRepository, times(1)).delete(pedidoBase);
    }
}