package pe.edu.upc.walletix.dtos;

import io.swagger.v3.oas.annotations.media.Schema;

// Paso 1 de "¿Olvidaste tu contraseña?": el correo de la cuenta
@Schema(description = "Correo de la cuenta que quiere recuperar su contraseña")
public class SolicitudRecuperacionDTO {
    @Schema(description = "Correo registrado en Walletix", example = "demo@walletix.pe")
    private String correo;

    public String getCorreo() {
        return correo;
    }

    public void setCorreo(String correo) {
        this.correo = correo;
    }
}
