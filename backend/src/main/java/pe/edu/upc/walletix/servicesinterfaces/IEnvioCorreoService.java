package pe.edu.upc.walletix.servicesinterfaces;

// Envío de correos (por ahora solo el código para recuperar la contraseña).
// Es una interfaz para que las pruebas usen un reemplazo y no envíen correos reales.
public interface IEnvioCorreoService {
    void enviar(String para, String asunto, String html);
}
