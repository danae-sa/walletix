package pe.edu.upc.walletix.dtos;

import io.swagger.v3.oas.annotations.media.Schema;

// Paso 2 de "¿Olvidaste tu contraseña?": comprobar el código antes de pedir la contraseña nueva
@Schema(description = "Correo de la cuenta y código recibido por correo")
public class VerificarCodigoDTO {
    @Schema(description = "Correo de la cuenta", example = "demo@walletix.pe")
    private String correo;
    @Schema(description = "Código de 6 dígitos enviado al correo", example = "482915")
    private String codigo;

    public String getCorreo() {
        return correo;
    }

    public void setCorreo(String correo) {
        this.correo = correo;
    }

    public String getCodigo() {
        return codigo;
    }

    public void setCodigo(String codigo) {
        this.codigo = codigo;
    }
}
