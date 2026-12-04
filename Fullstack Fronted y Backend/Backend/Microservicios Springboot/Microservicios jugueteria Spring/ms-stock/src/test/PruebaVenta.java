package Ms.Stock.test;
import Ms.Stock.model.ProductoStock;
import Ms.Stock.model.Venta;
import Ms.Stock.repository.ProductoStockRepository;
import Ms.Stock.repository.VentaRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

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
public class PruebaVenta {
    @Mock
    private VentaRepository ventaRepository;

    @Mock
    private ProductoStockRepository productoStockRepository;

    @InjectMocks
    private VentaService ventaService;

    private ProductoStock productoBase;

    @BeforeEach
    void setUp() {
        productoBase = new ProductoStock();
        productoBase.setId(1L);
        productoBase.setNombre("Auto a Control Remoto");
        productoBase.setStock(10);
        productoBase.setMinStock(2);
    }

    @Test
    void registrarVenta_stockSuficiente_descuentaStockYGuardaVenta() {
        when(productoStockRepository.findById(1L)).thenReturn(Optional.of(productoBase));
        when(productoStockRepository.save(any(ProductoStock.class))).thenAnswer(invocation -> invocation.getArgument(0));
        when(ventaRepository.save(any(Venta.class))).thenAnswer(invocation -> {
            Venta guardada = invocation.getArgument(0);
            guardada.setId(50L);
            return guardada;
        });

        Venta resultado = ventaService.registrarVenta(1L, 3);

        assertNotNull(resultado);
        assertEquals(50L, resultado.getId());
        assertEquals(1L, resultado.getProductoId());
        assertEquals(3, resultado.getCantidad());
        assertNotNull(resultado.getFecha());
        assertEquals(7, productoBase.getStock());
        verify(productoStockRepository, times(1)).save(productoBase);
        verify(ventaRepository, times(1)).save(any(Venta.class));
    }

    @Test
    void registrarVenta_stockInsuficiente_lanzaExcepcionYNoGuardaVenta() {
        when(productoStockRepository.findById(1L)).thenReturn(Optional.of(productoBase));

        assertThrows(RuntimeException.class, () -> ventaService.registrarVenta(1L, 15));
        assertEquals(10, productoBase.getStock());
        verify(productoStockRepository, never()).save(any());
        verify(ventaRepository, never()).save(any());
    }

    @Test
    void registrarVenta_productoNoExistente_lanzaExcepcion() {
        when(productoStockRepository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(RuntimeException.class, () -> ventaService.registrarVenta(99L, 1));
        verify(ventaRepository, never()).save(any());
    }
}
