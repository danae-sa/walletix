package pe.edu.upc.walletix.controllers;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import pe.edu.upc.walletix.dtos.RestablecerContrasenaDTO;
import pe.edu.upc.walletix.dtos.SolicitudRecuperacionDTO;
import pe.edu.upc.walletix.dtos.VerificarCodigoDTO;
import pe.edu.upc.walletix.i18n.Mensajes;
import pe.edu.upc.walletix.servicesinterfaces.IRecuperacionContrasenaService;
import pe.edu.upc.walletix.servicesinterfaces.IRecuperacionContrasenaService.Resultado;

// US04: recuperar la contraseña sin iniciar sesión (rutas libres en WebSecurityConfig)
@Tag(name = "Recuperación de contraseña", description = "Código de 6 dígitos por correo para restablecer la contraseña (US04)")
@RestController
@RequestMapping("/recuperar-contrasena")
public class RecuperacionContrasenaController {
    @Autowired
    private IRecuperacionContrasenaService recuperacionService;
    @Autowired
    private Mensajes mensajes;

    @Operation(summary = "Enviar un código de recuperación al correo (responde lo mismo aunque el correo no esté registrado)")
    @PostMapping
    public ResponseEntity<String> solicitar(@RequestBody SolicitudRecuperacionDTO dto) {
        recuperacionService.solicitar(dto.getCorreo());
        return ResponseEntity.ok(mensajes.get("recuperacion.enviada"));
    }

    @Operation(summary = "Verificar el código recibido por correo (no lo gasta; los intentos fallidos sí cuentan)")
    @PostMapping("/verificar")
    public ResponseEntity<String> verificar(@RequestBody VerificarCodigoDTO dto) {
        return responder(recuperacionService.verificar(dto.getCorreo(), dto.getCodigo()));
    }

    @Operation(summary = "Restablecer la contraseña con el código recibido por correo")
    @PostMapping("/confirmar")
    public ResponseEntity<String> restablecer(@RequestBody RestablecerContrasenaDTO dto) {
        return responder(recuperacionService.restablecer(dto.getCorreo(), dto.getCodigo(), dto.getContrasenaNueva()));
    }

    private ResponseEntity<String> responder(Resultado resultado) {
        return switch (resultado) {
            case CODIGO_VALIDO -> ResponseEntity.ok(mensajes.get("codigo.recuperacion.valido"));
            case RESTABLECIDA -> ResponseEntity.ok(mensajes.get("contrasena.restablecida"));
            case CONTRASENA_CORTA -> ResponseEntity.badRequest().body(mensajes.get("nueva.contrasena.debe.tener.menos"));
            case CODIGO_INCORRECTO -> ResponseEntity.badRequest().body(mensajes.get("codigo.recuperacion.incorrecto"));
            case CODIGO_INVALIDO -> ResponseEntity.badRequest().body(mensajes.get("codigo.recuperacion.invalido"));
        };
    }
}
