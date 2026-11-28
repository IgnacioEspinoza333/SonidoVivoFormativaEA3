package sonidoVivo.tienda.security;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class JwtUtilTest {

    private static final String CLAVE = "UnaClaveDePruebaDeAlMenos32Caracteres-Sonido-Vivo";
    private static final String OTRA_CLAVE = "OtraClaveDistintaDeAlMenos32Caracteres-Sonido-Vivo";

    private final JwtUtil jwtUtil = new JwtUtil(CLAVE, 60_000);

    @Test
    @DisplayName("Un token generado es válido y guarda el usuario y el rol")
    void tokenValidoGuardaUsuarioYRol() {
        // Act
        String token = jwtUtil.generarToken("admin", "ADMIN");

        // Assert
        assertTrue(jwtUtil.validarToken(token));
        assertEquals("admin", jwtUtil.extraerUsername(token));
        assertEquals("ADMIN", jwtUtil.extraerRol(token));
    }

    @Test
    @DisplayName("Un token firmado con otra clave no es válido")
    void tokenConOtraClaveEsInvalido() {
        // Arrange
        String tokenAjeno = new JwtUtil(OTRA_CLAVE, 60_000).generarToken("admin", "ADMIN");

        // Act + Assert
        assertFalse(jwtUtil.validarToken(tokenAjeno));
    }

    @Test
    @DisplayName("Un token expirado no es válido")
    void tokenExpiradoEsInvalido() {
        // Arrange (expira 1 segundo antes de crearse)
        String expirado = new JwtUtil(CLAVE, -1_000).generarToken("cliente", "USER");

        // Act + Assert
        assertFalse(jwtUtil.validarToken(expirado));
    }

    @Test
    @DisplayName("Un token alterado o un texto cualquiera no son válidos")
    void tokenAlteradoOBasuraEsInvalido() {
        // Arrange
        String token = jwtUtil.generarToken("admin", "ADMIN");

        // Act + Assert
        assertFalse(jwtUtil.validarToken(token + "abc"));
        assertFalse(jwtUtil.validarToken("no-es-un-token"));
    }
}