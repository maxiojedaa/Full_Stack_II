package Ms.Stock.test;
import Ms.Stock.model.ProductoStock;
import Ms.Stock.repository.ProductoStockRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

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
public class PruebaProductoStock {
    @Mock
    private ProductoStockRepository productoStockRepository;

    @InjectMocks
    private ProductoStockService productoStockService;

    private ProductoStock productoBase;

    @BeforeEach
    void setUp() {
        productoBase = new ProductoStock();
        productoBase.setId(1L);
        productoBase.setNombre("Bloques de Construcción");
        productoBase.setStock(20);
        productoBase.setMinStock(5);
    }

    @Test
    void crearProducto_asignaCamposYGuarda() {
        when(productoStockRepository.save(any(ProductoStock.class))).thenAnswer(invocation -> {
            ProductoStock guardado = invocation.getArgument(0);
            guardado.setId(1L);
            return guardado;
        });

        ProductoStock resultado = productoStockService.crearProducto("Bloques de Construcción", 20, 5);

        assertNotNull(resultado);
        assertEquals(1L, resultado.getId());
        assertEquals("Bloques de Construcción", resultado.getNombre());
        assertEquals(20, resultado.getStock());
        assertEquals(5, resultado.getMinStock());
        verify(productoStockRepository, times(1)).save(any(ProductoStock.class));
    }

    @Test
    void actualizarStock_productoExistente_actualizaYGuarda() {
        when(productoStockRepository.findById(1L)).thenReturn(Optional.of(productoBase));
        when(productoStockRepository.save(any(ProductoStock.class))).thenAnswer(invocation -> invocation.getArgument(0));

        ProductoStock resultado = productoStockService.actualizarStock(1L, 35);

        assertEquals(35, resultado.getStock());
        verify(productoStockRepository, times(1)).findById(1L);
        verify(productoStockRepository, times(1)).save(productoBase);
    }

    @Test
    void actualizarStock_productoNoExistente_lanzaExcepcion() {
        when(productoStockRepository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(RuntimeException.class, () -> productoStockService.actualizarStock(99L, 10));
        verify(productoStockRepository, never()).save(any());
    }

    @Test
    void verificarStockBajo_retornaListaDesdeRepositorio() {
        productoBase.setStock(3);
        when(productoStockRepository.findStockBajo()).thenReturn(List.of(productoBase));

        List<ProductoStock> resultado = productoStockService.verificarStockBajo();

        assertEquals(1, resultado.size());
        assertEquals(3, resultado.get(0).getStock());
        verify(productoStockRepository, times(1)).findStockBajo();
    }
}
