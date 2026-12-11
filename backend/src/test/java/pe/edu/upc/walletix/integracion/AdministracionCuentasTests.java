package pe.edu.upc.walletix.integracion;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import pe.edu.upc.walletix.entities.Rol;
import pe.edu.upc.walletix.servicesinterfaces.IRolService;
import pe.edu.upc.walletix.servicesinterfaces.IUsuarioService;
import pe.edu.upc.walletix.soporte.ApiPruebas;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// Pruebas de INTEGRACIÓN de la administración de cuentas (página "Administración" y "Eliminar mi cuenta"):
// - El sistema nunca se queda sin un ADMIN activo (no puede quitarse el rol ni eliminarse el último)
// - Con dos ADMIN, uno puede quitarle el rol al otro o eliminar su propia cuenta
// - Cambio de contraseña: valida la actual y la nueva; después solo sirve la nueva
// La base H2 la comparten todas las clases y otras pruebas crean sus ADMIN: para simular "el único ADMIN"
// se desactivan los demás roles ADMIN durante la prueba y se restauran al final.
@SpringBootTest
@AutoConfigureMockMvc
class AdministracionCuentasTests {

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private IUsuarioService usuarioService;
    @Autowired
    private IRolService rolService;

    private ApiPruebas api;

    @BeforeEach
    void preparar() {
        api = new ApiPruebas(mockMvc, usuarioService, rolService);
    }

    private String rolJson(int idUsuario, String rol) {
        return "{\"idUsuario\":" + idUsuario + ",\"rol\":\"" + rol + "\"}";
    }

    private List<String> rolesActivos(int idUsuario) {
        return rolService.listarActivosDeUsuario(idUsuario).stream().map(Rol::getRol).toList();
    }

    // Deja como ADMIN activo solo a "unico": desactiva los otros roles ADMIN y devuelve cuáles, para restaurarlos
    private List<Rol> dejarSoloA(int unico) {
        List<Rol> otros = rolService.list().stream()
                .filter(r -> "ADMIN".equals(r.getRol()) && r.getEstadoRol() == 1 && r.getUsuario().getIdUsuario() != unico)
                .toList();
        otros.forEach(r -> { r.setEstadoRol(0); rolService.update(r); });
        return otros;
    }

    private void restaurar(List<Rol> roles) {
        roles.forEach(r -> { r.setEstadoRol(1); rolService.update(r); });
    }

    @Test
    @DisplayName("El único ADMIN no puede quitarse el rol: 409 y sigue siendo ADMIN")
    void unicoAdminNoPierdeElRol() throws Exception {
        String correo = api.registrarAdmin();
        int id = api.idDe(correo);
        String token = api.login(correo);
        List<Rol> desactivados = dejarSoloA(id);
        try {
            assertThat(rolService.contarUsuariosActivosConRol("ADMIN")).isEqualTo(1);
            mockMvc.perform(put("/roles/actualiza").header("Authorization", "Bearer " + token)
                            .contentType(MediaType.APPLICATION_JSON).content(rolJson(id, "USUARIO")))
                    .andExpect(status().isConflict())
                    .andExpect(content().string(containsString("único administrador")));
            assertThat(rolesActivos(id)).contains("ADMIN");
        } finally {
            restaurar(desactivados);
        }
    }

    @Test
    @DisplayName("El único ADMIN no puede eliminar su cuenta: 409 y la cuenta sigue activa")
    void unicoAdminNoSeElimina() throws Exception {
        String correo = api.registrarAdmin();
        int id = api.idDe(correo);
        String token = api.login(correo);
        List<Rol> desactivados = dejarSoloA(id);
        try {
            mockMvc.perform(delete("/usuarios/" + id).header("Authorization", "Bearer " + token))
                    .andExpect(status().isConflict())
                    .andExpect(content().string(containsString("único administrador")));
            assertThat(usuarioService.listId(id).orElseThrow().getEstadoUsuario()).isEqualTo(1);
            api.intentarLogin(correo, ApiPruebas.CONTRASENA).andExpect(status().isOk());
        } finally {
            restaurar(desactivados);
        }
    }

    @Test
    @DisplayName("Con dos ADMIN, uno puede quitarle el rol al otro, que pierde los permisos de inmediato")
    void conDosAdminSePuedeQuitarElRol() throws Exception {
        String correoA = api.registrarAdmin();
        String correoB = api.registrarAdmin();
        int idB = api.idDe(correoB);
        String tokenA = api.login(correoA);
        String tokenB = api.login(correoB); // token emitido cuando B todavía era ADMIN
        mockMvc.perform(get("/usuarios").header("Authorization", "Bearer " + tokenB)).andExpect(status().isOk());

        mockMvc.perform(put("/roles/actualiza").header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON).content(rolJson(idB, "USUARIO")))
                .andExpect(status().isOk());

        assertThat(rolesActivos(idB)).containsExactly("USUARIO");
        // El backend lee el rol de la base en cada petición: el token viejo ya no sirve para lo de ADMIN
        mockMvc.perform(get("/usuarios").header("Authorization", "Bearer " + tokenB)).andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("Un ADMIN puede eliminar su propia cuenta si hay otro ADMIN; después no puede iniciar sesión")
    void adminSeEliminaSiHayOtro() throws Exception {
        api.registrarAdmin(); // el otro ADMIN
        String correo = api.registrarAdmin();
        int id = api.idDe(correo);
        String token = api.login(correo);

        mockMvc.perform(delete("/usuarios/" + id).header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());

        // listId solo devuelve cuentas activas: la cuenta ya no aparece (borrado lógico)
        assertThat(usuarioService.listId(id)).isEmpty();
        api.intentarLogin(correo, ApiPruebas.CONTRASENA).andExpect(status().isUnauthorized());
    }

    @Test
    @DisplayName("Cambiar contraseña: rechaza la actual incorrecta y la nueva corta; después solo sirve la nueva")
    void cambioDeContrasena() throws Exception {
        String correo = api.registrarUsuario();
        String token = api.login(correo);
        String cambio = "{\"contrasenaActual\":\"%s\",\"contrasenaNueva\":\"%s\"}";

        mockMvc.perform(put("/usuarios/contrasena").header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content(cambio.formatted("Incorrecta1", "Nueva12345")))
                .andExpect(status().isBadRequest());
        mockMvc.perform(put("/usuarios/contrasena").header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content(cambio.formatted(ApiPruebas.CONTRASENA, "123")))
                .andExpect(status().isBadRequest());
        mockMvc.perform(put("/usuarios/contrasena").header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON).content(cambio.formatted(ApiPruebas.CONTRASENA, "Nueva12345")))
                .andExpect(status().isOk());

        api.intentarLogin(correo, ApiPruebas.CONTRASENA).andExpect(status().isUnauthorized());
        api.intentarLogin(correo, "Nueva12345").andExpect(status().isOk());
    }
}
