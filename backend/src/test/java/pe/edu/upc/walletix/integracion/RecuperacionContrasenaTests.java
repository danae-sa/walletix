package pe.edu.upc.walletix.integracion;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import pe.edu.upc.walletix.entities.RecuperacionContrasena;
import pe.edu.upc.walletix.repositories.IRecuperacionContrasenaRepository;
import pe.edu.upc.walletix.servicesinterfaces.IEnvioCorreoService;
import pe.edu.upc.walletix.servicesinterfaces.IRolService;
import pe.edu.upc.walletix.servicesinterfaces.IUsuarioService;
import pe.edu.upc.walletix.soporte.ApiPruebas;

import java.time.LocalDateTime;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

// Pruebas de INTEGRACIÓN de "¿Olvidaste tu contraseña?" (US04).
// El envío de correos se reemplaza por un mock: así se lee el código que recibiría el usuario
// sin enviar correos reales.
@SpringBootTest
@AutoConfigureMockMvc
class RecuperacionContrasenaTests {

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private IUsuarioService usuarioService;
    @Autowired
    private IRolService rolService;
    @Autowired
    private IRecuperacionContrasenaRepository recuperacionRepository;
    @MockitoBean
    private IEnvioCorreoService envioCorreo;

    private ApiPruebas api;

    @BeforeEach
    void preparar() {
        api = new ApiPruebas(mockMvc, usuarioService, rolService);
        clearInvocations(envioCorreo);
    }

    private ResultActions solicitar(String correo) throws Exception {
        return mockMvc.perform(post("/recuperar-contrasena").contentType(MediaType.APPLICATION_JSON)
                .content("{\"correo\":\"" + correo + "\"}"));
    }

    private ResultActions confirmar(String correo, String codigo, String nueva) throws Exception {
        return mockMvc.perform(post("/recuperar-contrasena/confirmar").contentType(MediaType.APPLICATION_JSON)
                .content("{\"correo\":\"" + correo + "\",\"codigo\":\"" + codigo + "\",\"contrasenaNueva\":\"" + nueva + "\"}"));
    }

    private ResultActions verificar(String correo, String codigo) throws Exception {
        return mockMvc.perform(post("/recuperar-contrasena/verificar").contentType(MediaType.APPLICATION_JSON)
                .content("{\"correo\":\"" + correo + "\",\"codigo\":\"" + codigo + "\"}"));
    }

    // Código de 6 dígitos que llegó en el último correo enviado a esa dirección
    private String codigoEnviadoA(String correo) {
        ArgumentCaptor<String> html = ArgumentCaptor.forClass(String.class);
        verify(envioCorreo).enviar(eq(correo), anyString(), html.capture());
        Matcher m = Pattern.compile("(\\d{6})").matcher(html.getValue());
        assertThat(m.find()).isTrue();
        return m.group(1);
    }

    private String otroCodigo(String codigo) {
        return codigo.equals("000000") ? "111111" : "000000";
    }

    @Test
    @DisplayName("Flujo completo: llega el código, se restablece la contraseña y solo sirve la nueva")
    void flujoCompleto() throws Exception {
        String correo = api.registrarUsuario();
        solicitar(correo).andExpect(status().isOk()).andExpect(content().string(containsString("6")));
        String codigo = codigoEnviadoA(correo);

        confirmar(correo, codigo, "NuevaClave456").andExpect(status().isOk());

        api.intentarLogin(correo, "NuevaClave456").andExpect(status().isOk());
        api.intentarLogin(correo, ApiPruebas.CONTRASENA).andExpect(status().isUnauthorized());
        // El código sirve una sola vez
        confirmar(correo, codigo, "OtraClave789").andExpect(status().isBadRequest());
        api.intentarLogin(correo, "NuevaClave456").andExpect(status().isOk());
    }

    @Test
    @DisplayName("Un correo no registrado recibe la misma respuesta y no se envía nada")
    void correoNoRegistrado() throws Exception {
        String correo = api.registrarUsuario();
        String respuestaRegistrado = solicitar(correo).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        clearInvocations(envioCorreo);

        solicitar("nadie" + api.siguiente() + "@walletix.test").andExpect(status().isOk())
                .andExpect(content().string(respuestaRegistrado));
        verify(envioCorreo, never()).enviar(anyString(), anyString(), anyString());
    }

    @Test
    @DisplayName("Un código incorrecto no cambia la contraseña")
    void codigoIncorrecto() throws Exception {
        String correo = api.registrarUsuario();
        solicitar(correo).andExpect(status().isOk());
        String codigo = codigoEnviadoA(correo);

        confirmar(correo, otroCodigo(codigo), "NuevaClave456").andExpect(status().isBadRequest());
        api.intentarLogin(correo, ApiPruebas.CONTRASENA).andExpect(status().isOk());
    }

    @Test
    @DisplayName("Después de 5 intentos fallidos el código deja de servir, aunque luego se escriba bien")
    void cincoIntentos() throws Exception {
        String correo = api.registrarUsuario();
        solicitar(correo).andExpect(status().isOk());
        String codigo = codigoEnviadoA(correo);

        for (int i = 0; i < 5; i++) {
            confirmar(correo, otroCodigo(codigo), "NuevaClave456").andExpect(status().isBadRequest());
        }
        confirmar(correo, codigo, "NuevaClave456").andExpect(status().isBadRequest());
        api.intentarLogin(correo, ApiPruebas.CONTRASENA).andExpect(status().isOk());
    }

    @Test
    @DisplayName("Un código vencido (más de 15 minutos) no sirve")
    void codigoVencido() throws Exception {
        String correo = api.registrarUsuario();
        solicitar(correo).andExpect(status().isOk());
        String codigo = codigoEnviadoA(correo);

        RecuperacionContrasena r = recuperacionRepository
                .findTopByUsuario_IdUsuarioOrderByIdRecuperacionDesc(api.idDe(correo)).orElseThrow();
        r.setExpiraEn(LocalDateTime.now().minusMinutes(1));
        recuperacionRepository.save(r);

        confirmar(correo, codigo, "NuevaClave456").andExpect(status().isBadRequest());
        api.intentarLogin(correo, ApiPruebas.CONTRASENA).andExpect(status().isOk());
    }

    @Test
    @DisplayName("No se reenvía otro código antes de un minuto")
    void sinReenvioInmediato() throws Exception {
        String correo = api.registrarUsuario();
        solicitar(correo).andExpect(status().isOk());
        solicitar(correo).andExpect(status().isOk());
        verify(envioCorreo, times(1)).enviar(eq(correo), anyString(), anyString());
    }

    @Test
    @DisplayName("La contraseña nueva debe tener al menos 6 caracteres")
    void contrasenaCorta() throws Exception {
        String correo = api.registrarUsuario();
        solicitar(correo).andExpect(status().isOk());
        String codigo = codigoEnviadoA(correo);

        confirmar(correo, codigo, "123").andExpect(status().isBadRequest());
        // El código sigue sirviendo con una contraseña válida
        confirmar(correo, codigo, "NuevaClave456").andExpect(status().isOk());
    }

    @Test
    @DisplayName("Verificar el código no lo gasta: después sirve para cambiar la contraseña")
    void verificarNoGastaElCodigo() throws Exception {
        String correo = api.registrarUsuario();
        solicitar(correo).andExpect(status().isOk());
        String codigo = codigoEnviadoA(correo);

        verificar(correo, otroCodigo(codigo)).andExpect(status().isBadRequest());
        verificar(correo, codigo).andExpect(status().isOk());
        api.intentarLogin(correo, ApiPruebas.CONTRASENA).andExpect(status().isOk()); // verificar no cambia nada
        confirmar(correo, codigo, "NuevaClave456").andExpect(status().isOk());
        api.intentarLogin(correo, "NuevaClave456").andExpect(status().isOk());
    }

    @Test
    @DisplayName("Los intentos fallidos al verificar cuentan para el límite de 5")
    void verificarCuentaIntentos() throws Exception {
        String correo = api.registrarUsuario();
        solicitar(correo).andExpect(status().isOk());
        String codigo = codigoEnviadoA(correo);

        for (int i = 0; i < 5; i++) {
            verificar(correo, otroCodigo(codigo)).andExpect(status().isBadRequest());
        }
        verificar(correo, codigo).andExpect(status().isBadRequest());
        confirmar(correo, codigo, "NuevaClave456").andExpect(status().isBadRequest());
    }
}
