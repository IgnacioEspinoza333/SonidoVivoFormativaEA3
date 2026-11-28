package sonidoVivo.tienda;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.Map;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import com.fasterxml.jackson.databind.ObjectMapper;

// Pruebas de integración: levantan toda la aplicación y consultan la API real (con MySQL).
// Verifican login, JWT, renovación de token, permisos por rol y el CRUD completo de productos.
@SpringBootTest
@AutoConfigureMockMvc
class ApiIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    // Inicia sesión y devuelve el token JWT
    private String login(String usuario, String email, String password) throws Exception {
        String cuerpo = objectMapper.writeValueAsString(
                Map.of("usuario", usuario, "email", email, "password", password));
        MvcResult resultado = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON).content(cuerpo))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(resultado.getResponse().getContentAsString()).get("token").asText();
    }

    private String tokenAdmin() throws Exception {
        return login("admin", "admin@duocuc.cl", "admin123");
    }

    private String tokenUser() throws Exception {
        return login("cliente", "cliente@gmail.com", "cliente123");
    }

    private String productoJson(String nombre, int precio) throws Exception {
        return objectMapper.writeValueAsString(Map.of(
                "nombre", nombre, "categoria", "Pruebas", "marca", "Test",
                "precio", precio, "stock", 5, "descripcion", "Producto de prueba", "imagen", "/img/pedal.jfif"));
    }

    @Test
    void catalogoEsPublico() throws Exception {
        mockMvc.perform(get("/api/productos")).andExpect(status().isOk());
    }

    @Test
    void loginConCredencialesIncorrectasDevuelve401() throws Exception {
        String cuerpo = objectMapper.writeValueAsString(
                Map.of("usuario", "admin", "email", "admin@duocuc.cl", "password", "mala"));
        mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content(cuerpo))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void loginCorrectoDevuelveTokenYRol() throws Exception {
        String cuerpo = objectMapper.writeValueAsString(
                Map.of("usuario", "admin", "email", "admin@duocuc.cl", "password", "admin123"));
        mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content(cuerpo))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.rol").value("ADMIN"));
    }

    @Test
    void clientesSinTokenDevuelve401() throws Exception {
        mockMvc.perform(get("/api/clientes")).andExpect(status().isUnauthorized());
    }

    @Test
    void clientesConRolUserDevuelve403() throws Exception {
        mockMvc.perform(get("/api/clientes").header("Authorization", "Bearer " + tokenUser()))
                .andExpect(status().isForbidden());
    }

    @Test
    void clientesConRolAdminDevuelve200() throws Exception {
        mockMvc.perform(get("/api/clientes").header("Authorization", "Bearer " + tokenAdmin()))
                .andExpect(status().isOk());
    }

    @Test
    void userNoPuedeCrearProductos() throws Exception {
        mockMvc.perform(post("/api/productos")
                        .header("Authorization", "Bearer " + tokenUser())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(productoJson("No debería crearse", 1000)))
                .andExpect(status().isForbidden());
    }

    @Test
    void renovarTokenEntregaUnTokenValido() throws Exception {
        String token = tokenAdmin();
        MvcResult resultado = mockMvc.perform(post("/api/auth/refresh")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andReturn();
        String nuevo = objectMapper.readTree(resultado.getResponse().getContentAsString()).get("token").asText();

        // El token nuevo sirve para una ruta de ADMIN
        mockMvc.perform(get("/api/clientes").header("Authorization", "Bearer " + nuevo))
                .andExpect(status().isOk());
    }

    @Test
    void renovarTokenInvalidoDevuelve401() throws Exception {
        mockMvc.perform(post("/api/auth/refresh").header("Authorization", "Bearer token.falso.xyz"))
                .andExpect(status().isUnauthorized());
    }

    // CRUD completo como ADMIN: crear -> consultar -> actualizar -> eliminar -> comprobar que no existe
    @Test
    void adminPuedeHacerCrudCompletoDeProductos() throws Exception {
        String auth = "Bearer " + tokenAdmin();

        // CREATE (201)
        MvcResult creado = mockMvc.perform(post("/api/productos")
                        .header("Authorization", auth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(productoJson("Producto Integración", 10000)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andReturn();
        long id = objectMapper.readTree(creado.getResponse().getContentAsString()).get("id").asLong();

        // READ (200)
        mockMvc.perform(get("/api/productos/" + id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nombre").value("Producto Integración"));

        // UPDATE (200)
        mockMvc.perform(put("/api/productos/" + id)
                        .header("Authorization", auth)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(productoJson("Producto Actualizado", 20000)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.precio").value(20000));

        // DELETE (204) y luego ya no existe (404)
        mockMvc.perform(delete("/api/productos/" + id).header("Authorization", auth))
                .andExpect(status().isNoContent());
        mockMvc.perform(get("/api/productos/" + id)).andExpect(status().isNotFound());
    }

    @Test
    void productoInvalidoDevuelve400() throws Exception {
        mockMvc.perform(post("/api/productos")
                        .header("Authorization", "Bearer " + tokenAdmin())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(productoJson("Precio negativo", -5)))
                .andExpect(status().isBadRequest());
    }
}