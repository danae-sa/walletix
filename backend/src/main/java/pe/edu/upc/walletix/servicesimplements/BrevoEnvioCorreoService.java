package pe.edu.upc.walletix.servicesimplements;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import pe.edu.upc.walletix.servicesinterfaces.IEnvioCorreoService;

import java.util.List;
import java.util.Map;

// Envía los correos con la API HTTP de Brevo (https://developers.brevo.com).
// No usa SMTP porque el plan gratuito de Render bloquea los puertos de correo.
// La clave y el remitente vienen de variables de entorno (en Render: Environment), nunca del código.
@Service
public class BrevoEnvioCorreoService implements IEnvioCorreoService {
    private static final Logger log = LoggerFactory.getLogger(BrevoEnvioCorreoService.class);

    private final RestClient cliente = RestClient.create("https://api.brevo.com/v3");

    @Value("${BREVO_API_KEY:}")
    private String apiKey;

    // Correo verificado en Brevo como remitente
    @Value("${MAIL_FROM:}")
    private String remitente;

    @Override
    public void enviar(String para, String asunto, String html) {
        if (apiKey.isBlank() || remitente.isBlank()) {
            // Sin configuración (por ejemplo, en una PC local) no se puede enviar el correo
            log.warn("No se envió el correo a {}: faltan las variables BREVO_API_KEY y MAIL_FROM", para);
            return;
        }
        cliente.post()
                .uri("/smtp/email")
                .header("api-key", apiKey)
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of(
                        "sender", Map.of("name", "Walletix", "email", remitente),
                        "to", List.of(Map.of("email", para)),
                        "subject", asunto,
                        "htmlContent", html))
                .retrieve()
                .toBodilessEntity();
    }
}
