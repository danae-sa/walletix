package pe.edu.upc.walletix.dtos;

import io.swagger.v3.oas.annotations.media.Schema;

// Paso 2 de "¿Olvidaste tu contraseña?": el código recibido por correo y la contraseña nueva
@Schema(description = "Código recibido por correo y contraseña nueva")
public class RestablecerContrasenaDTO {
    @Schema(description = "Correo de la cuenta", example = "demo@walletix.pe")
    private String correo;
    @Schema(description = "Código de 6 dígitos enviado al correo (vence en 15 minutos)", example = "482915")
    private String codigo;
    @Schema(description = "Contraseña nueva (mínimo 6 caracteres)", example = "NuevaClave456")
    private String contrasenaNueva;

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

    public String getContrasenaNueva() {
        return contrasenaNueva;
    }

    public void setContrasenaNueva(String contrasenaNueva) {
        this.contrasenaNueva = contrasenaNueva;
    }
}
