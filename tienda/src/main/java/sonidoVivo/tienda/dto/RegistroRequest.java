package sonidoVivo.tienda.dto;

import java.time.LocalDate;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Past;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

// Datos que envía el formulario de registro, con las mismas reglas que el frontend
// @NotBlank evita que un campo ausente (null) pase la validación y rompa el registro
public record RegistroRequest(

        @NotBlank(message = "Ingresa tu nombre")
        @Pattern(regexp = "^[a-zA-ZáéíóúÁÉÍÓÚñÑ\\s]{3,}$",
                 message = "Ingresa un nombre válido (solo letras, mínimo 3)")
        String nombre,

        @NotBlank(message = "Ingresa tu apellido")
        @Pattern(regexp = "^[a-zA-ZáéíóúÁÉÍÓÚñÑ\\s]{3,}$",
                 message = "Ingresa un apellido válido (solo letras, mínimo 3)")
        String apellido,

        @NotBlank(message = "Ingresa tu RUT")
        @Pattern(regexp = "^[0-9]{7,8}-[0-9Kk]$",
                 message = "Formato incorrecto. Ej: 12345678-9")
        String rut,

        @NotBlank(message = "Ingresa un nombre de usuario")
        @Pattern(regexp = "^[a-zA-Z0-9_.-]{4,}$",
                 message = "El usuario debe tener al menos 4 caracteres (sin espacios)")
        String usuario,

        @NotBlank(message = "Ingresa tu correo")
        @Pattern(regexp = "^[\\w.+-]+@(gmail\\.com|outlook\\.com|duocuc\\.cl|hotmail\\.com)$",
                 flags = Pattern.Flag.CASE_INSENSITIVE,
                 message = "Ingresa un correo válido (gmail, outlook, duocuc, hotmail)")
        String email,

        @NotNull(message = "Ingresa tu fecha de nacimiento")
        @Past(message = "La fecha de nacimiento debe ser anterior a hoy")
        LocalDate fechaNacimiento,

        @NotBlank(message = "Selecciona tu instrumento principal")
        String instrumento,

        @NotBlank(message = "Selecciona tu nivel de experiencia")
        String nivel,

        @NotBlank(message = "Ingresa una contraseña")
        @Size(min = 6, message = "La contraseña debe tener al menos 6 caracteres")
        String password) {
}