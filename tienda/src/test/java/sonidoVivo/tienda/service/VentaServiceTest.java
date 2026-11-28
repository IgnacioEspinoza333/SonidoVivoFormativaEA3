package sonidoVivo.tienda.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InOrder;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import sonidoVivo.tienda.dto.CompraRequest;
import sonidoVivo.tienda.dto.CompraResponse;
import sonidoVivo.tienda.entity.Cliente;
import sonidoVivo.tienda.entity.Producto;
import sonidoVivo.tienda.entity.Venta;
import sonidoVivo.tienda.exception.ReglaNegocioException;
import sonidoVivo.tienda.repository.ClienteRepository;
import sonidoVivo.tienda.repository.ProductoRepository;
import sonidoVivo.tienda.repository.VentaRepository;

@ExtendWith(MockitoExtension.class)
class VentaServiceTest {

    @Mock
    private VentaRepository ventaRepository;
    @Mock
    private ProductoRepository productoRepository;
    @Mock
    private ClienteRepository clienteRepository;

    @InjectMocks
    private VentaService ventaService;

    // ---------- Datos de prueba ----------

    private Producto producto(long id, String nombre, int precio, int stock) {
        Producto p = new Producto();
        p.setId(id);
        p.setNombre(nombre);
        p.setPrecio(precio);
        p.setStock(stock);
        return p;
    }

    private CompraRequest.Comprador comprador(String rut) {
        return new CompraRequest.Comprador("Ana", "Soto", rut, "ana@gmail.com", "+56912345678");
    }

    private CompraRequest compra(String rut, String tipoEntrega, String region, String direccion,
                                 CompraRequest.Item... items) {
        return new CompraRequest(comprador(rut), "debito", tipoEntrega, region, direccion, java.util.List.of(items));
    }

    // ---------- Pruebas ----------

    @Test
    @DisplayName("Compra con cliente nuevo: crea el cliente, descuenta el stock y calcula el total en el backend")
    void compraConClienteNuevo() {
        // Arrange
        Producto guitarra = producto(1L, "Guitarra", 100000, 5);
        when(clienteRepository.findByRut("12345678-9")).thenReturn(Optional.empty());
        when(clienteRepository.existsByEmailIgnoreCase("ana@gmail.com")).thenReturn(false);
        when(clienteRepository.save(any(Cliente.class))).thenAnswer(inv -> {
            Cliente c = inv.getArgument(0);
            c.setId(10L);
            return c;
        });
        when(productoRepository.buscarParaActualizar(1L)).thenReturn(Optional.of(guitarra));
        when(ventaRepository.save(any(Venta.class))).thenAnswer(inv -> inv.getArgument(0));

        // Act
        CompraResponse respuesta = ventaService.registrarCompra(
                compra("12345678-9", "retiro", null, null, new CompraRequest.Item(1L, 2)));

        // Assert
        assertEquals(2, respuesta.unidades());
        assertEquals(200000, respuesta.total());
        assertEquals(3, guitarra.getStock());
        assertEquals(1, respuesta.ventas().size());
        assertEquals(10L, respuesta.ventas().get(0).getClienteId());
        assertEquals("debito", respuesta.ventas().get(0).getFormaPago());
        verify(productoRepository).save(guitarra);
    }

    @Test
    @DisplayName("Cliente existente: se reutiliza por RUT (normalizado a mayúscula) y no se modifica")
    void clienteExistenteSeReutiliza() {
        // Arrange
        Cliente existente = new Cliente();
        existente.setId(7L);
        Producto bajo = producto(2L, "Bajo", 50000, 4);
        when(clienteRepository.findByRut("1234567-K")).thenReturn(Optional.of(existente));
        when(productoRepository.buscarParaActualizar(2L)).thenReturn(Optional.of(bajo));
        when(ventaRepository.save(any(Venta.class))).thenAnswer(inv -> inv.getArgument(0));

        // Act (el RUT llega con "k" minúscula)
        CompraResponse respuesta = ventaService.registrarCompra(
                compra("1234567-k", "retiro", null, null, new CompraRequest.Item(2L, 1)));

        // Assert
        assertEquals(7L, respuesta.ventas().get(0).getClienteId());
        verify(clienteRepository, never()).save(any(Cliente.class));
        verify(clienteRepository, never()).existsByEmailIgnoreCase(anyString());
    }

    @Test
    @DisplayName("Stock insuficiente: lanza error, no descuenta stock y no registra ninguna venta")
    void stockInsuficiente() {
        // Arrange
        Cliente existente = new Cliente();
        existente.setId(7L);
        Producto bateria = producto(3L, "Batería", 300000, 1);
        when(clienteRepository.findByRut("12345678-9")).thenReturn(Optional.of(existente));
        when(productoRepository.buscarParaActualizar(3L)).thenReturn(Optional.of(bateria));

        // Act
        ReglaNegocioException error = assertThrows(ReglaNegocioException.class, () ->
                ventaService.registrarCompra(
                        compra("12345678-9", "retiro", null, null, new CompraRequest.Item(3L, 2))));

        // Assert
        assertTrue(error.getMessage().contains("No hay stock suficiente"));
        assertEquals(1, bateria.getStock());
        verify(productoRepository, never()).save(any(Producto.class));
        verify(ventaRepository, never()).save(any(Venta.class));
    }

    @Test
    @DisplayName("Producto inexistente: lanza error indicando el id")
    void productoInexistente() {
        // Arrange
        Cliente existente = new Cliente();
        existente.setId(7L);
        when(clienteRepository.findByRut("12345678-9")).thenReturn(Optional.of(existente));
        when(productoRepository.buscarParaActualizar(99L)).thenReturn(Optional.empty());

        // Act
        ReglaNegocioException error = assertThrows(ReglaNegocioException.class, () ->
                ventaService.registrarCompra(
                        compra("12345678-9", "retiro", null, null, new CompraRequest.Item(99L, 1))));

        // Assert
        assertEquals("El producto 99 no existe", error.getMessage());
        verify(ventaRepository, never()).save(any(Venta.class));
    }

    @Test
    @DisplayName("Despacho sin dirección: se rechaza antes de tocar la base de datos")
    void despachoSinDireccion() {
        // Act
        ReglaNegocioException error = assertThrows(ReglaNegocioException.class, () ->
                ventaService.registrarCompra(
                        compra("12345678-9", "despacho", "Metropolitana", "  ", new CompraRequest.Item(1L, 1))));

        // Assert
        assertEquals("Para el despacho debes indicar región y dirección", error.getMessage());
        verifyNoInteractions(clienteRepository, productoRepository, ventaRepository);
    }

    @Test
    @DisplayName("Correo ya registrado con otro RUT: se rechaza y no se crea el cliente")
    void correoDuplicadoConOtroRut() {
        // Arrange
        when(clienteRepository.findByRut("12345678-9")).thenReturn(Optional.empty());
        when(clienteRepository.existsByEmailIgnoreCase("ana@gmail.com")).thenReturn(true);

        // Act
        ReglaNegocioException error = assertThrows(ReglaNegocioException.class, () ->
                ventaService.registrarCompra(
                        compra("12345678-9", "retiro", null, null, new CompraRequest.Item(1L, 1))));

        // Assert
        assertEquals("Ese correo ya está registrado con otro RUT", error.getMessage());
        verify(clienteRepository, never()).save(any(Cliente.class));
    }

    @Test
    @DisplayName("Varios productos: se bloquean en orden de id aunque lleguen desordenados")
    void productosSeProcesanOrdenadosPorId() {
        // Arrange
        Cliente existente = new Cliente();
        existente.setId(7L);
        when(clienteRepository.findByRut("12345678-9")).thenReturn(Optional.of(existente));
        when(productoRepository.buscarParaActualizar(1L)).thenReturn(Optional.of(producto(1L, "A", 1000, 10)));
        when(productoRepository.buscarParaActualizar(2L)).thenReturn(Optional.of(producto(2L, "B", 2000, 10)));
        when(ventaRepository.save(any(Venta.class))).thenAnswer(inv -> inv.getArgument(0));

        // Act (el carrito llega con el producto 2 primero)
        CompraResponse respuesta = ventaService.registrarCompra(
                compra("12345678-9", "retiro", null, null,
                        new CompraRequest.Item(2L, 1), new CompraRequest.Item(1L, 3)));

        // Assert
        InOrder orden = inOrder(productoRepository);
        orden.verify(productoRepository).buscarParaActualizar(1L);
        orden.verify(productoRepository).buscarParaActualizar(2L);
        assertEquals(4, respuesta.unidades());
        assertEquals(5000, respuesta.total());   // 3 x 1000 + 1 x 2000
    }
}