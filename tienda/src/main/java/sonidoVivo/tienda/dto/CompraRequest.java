package sonidoVivo.tienda.dto;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

// Datos que envía el checkout: quién compra, cómo paga, cómo recibe y qué productos lleva
public record CompraRequest(

        @NotNull(message = "Faltan los datos del comprador")
        @Valid
        Comprador comprador,

        @NotBlank(message = "Selecciona la forma de pago")
        @Pattern(regexp = "debito|credito", message = "La forma de pago debe ser debito o credito")
        String formaPago,

        @NotBlank(message = "Selecciona el tipo de entrega")
        @Pattern(regexp = "retiro|despacho", message = "El tipo de entrega debe ser retiro o despacho")
        String tipoEntrega,

        // Solo se exigen cuando el tipo de entrega es "despacho"
        String region,
        String direccion,

        @NotEmpty(message = "El carrito no puede estar vacío")
        @Valid
        List<Item> items) {

    // Datos de quien compra (no necesita tener cuenta). Se guardan en la tabla "cliente"
    public record Comprador(
            @NotBlank(message = "Ingresa tu nombre")
            String nombre,

            @NotBlank(message = "Ingresa tu apellido")
            String apellido,

            @NotBlank(message = "Ingresa tu RUT")
            @Pattern(regexp = "^\\d{7,8}-[0-9kK]$", message = "El RUT debe tener formato 12345678-9, sin puntos")
            String rut,

            @NotBlank(message = "Ingresa tu correo")
            @Email(message = "El correo no tiene un formato válido")
            String email,

            @NotBlank(message = "Ingresa tu teléfono")
            @Pattern(regexp = "^\\+56\\d{9}$", message = "El teléfono debe tener formato +56 seguido de 9 dígitos")
            String telefono) {
    }

    // Cada línea del carrito: qué producto y cuántas unidades
    public record Item(
            @NotNull(message = "El productoId es obligatorio")
            Long productoId,

            @NotNull(message = "La cantidad es obligatoria")
            @Min(value = 1, message = "La cantidad debe ser al menos 1")
            Integer cantidad) {
    }
}