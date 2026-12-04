package com.catalogo.ms_catalogo;

import com.catalogo.ms_catalogo.dto.ProductoResponseDTO;
import com.catalogo.ms_catalogo.model.ProductoModel;
import com.catalogo.ms_catalogo.repository.ProductoRepository;
import com.catalogo.ms_catalogo.service.ProductoService;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class PruebaCatalogo {
   @Mock
    private ProductoRepository productoRepository;

    @InjectMocks
    private ProductoService productoService;

    private ProductoModel productoBase;

    @BeforeEach
    void setUp() {
        productoBase = new ProductoModel();
        productoBase.setId(101L);
        productoBase.setNombre("Robot de Madera");
        productoBase.setDescripcion("Robot de madera diseñado para estimular la creatividad.");
        productoBase.setPrecio(15990.0);
        productoBase.setStock(15);
        productoBase.setCategoria("Didácticos");
    }

    @Test
    void obtenerCatalogoCompleto_retornaListaMapeada() {
        when(productoRepository.findAll()).thenReturn(List.of(productoBase));

        List<ProductoResponseDTO> resultado = productoService.obtenerCatalogoCompleto();

        assertNotNull(resultado);
        assertEquals(1, resultado.size());
        assertEquals("Robot de Madera", resultado.get(0).getNombre());
        assertEquals(15, resultado.get(0).getStock());
        assertEquals("Didácticos", resultado.get(0).getCategoria());
        verify(productoRepository, times(1)).findAll();
    }

    @Test
    void guardarProducto_retornaDTOGuardado() {
        when(productoRepository.save(any(ProductoModel.class))).thenReturn(productoBase);

        ProductoResponseDTO resultado = productoService.guardarProducto(productoBase);

        assertNotNull(resultado);
        assertEquals(101L, resultado.getId());
        assertEquals(15990.0, resultado.getPrecio());
        verify(productoRepository, times(1)).save(productoBase);
    }

    @Test
    void actualizarProducto_existente_actualizaYRetornaDTO() {
        ProductoModel detalles = new ProductoModel();
        detalles.setNombre("Robot de Madera Pro");
        detalles.setPrecio(18990.0);
        detalles.setDescripcion("Versión mejorada.");

        ProductoModel actualizadoMock = new ProductoModel();
        actualizadoMock.setId(101L);
        actualizadoMock.setNombre("Robot de Madera Pro");
        actualizadoMock.setPrecio(18990.0);
        actualizadoMock.setDescripcion("Versión mejorada.");
        actualizadoMock.setStock(15);
        actualizadoMock.setCategoria("Didácticos");

        when(productoRepository.findById(101L)).thenReturn(Optional.of(productoBase));
        when(productoRepository.save(any(ProductoModel.class))).thenReturn(actualizadoMock);

        ProductoResponseDTO resultado = productoService.actualizarProducto(101L, detalles);

        assertNotNull(resultado);
        assertEquals("Robot de Madera Pro", resultado.getNombre());
        assertEquals(18990.0, resultado.getPrecio());
        verify(productoRepository, times(1)).findById(101L);
        verify(productoRepository, times(1)).save(productoBase);
    }

    @Test
    void actualizarProducto_noExistente_lanzaExcepcion() {
        ProductoModel detalles = new ProductoModel();
        when(productoRepository.findById(999L)).thenReturn(Optional.empty());

        assertThrows(RuntimeException.class, () -> productoService.actualizarProducto(999L, detalles));
        verify(productoRepository, never()).save(any());
    }

    @Test
    void eliminarProducto_invocaDeleteById() {
        doNothing().when(productoRepository).deleteById(101L);

        productoService.eliminarProducto(101L);

        verify(productoRepository, times(1)).deleteById(101L);
    }
}
