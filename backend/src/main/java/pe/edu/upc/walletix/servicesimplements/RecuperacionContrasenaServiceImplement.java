package pe.edu.upc.walletix.servicesimplements;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import pe.edu.upc.walletix.entities.RecuperacionContrasena;
import pe.edu.upc.walletix.entities.Usuario;
import pe.edu.upc.walletix.i18n.Mensajes;
import pe.edu.upc.walletix.repositories.IRecuperacionContrasenaRepository;
import pe.edu.upc.walletix.repositories.IUsuarioRepository;
import pe.edu.upc.walletix.servicesinterfaces.IEnvioCorreoService;
import pe.edu.upc.walletix.servicesinterfaces.IRecuperacionContrasenaService;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Optional;

// US04: "¿Olvidaste tu contraseña?"
// 1. El usuario escribe su correo y recibe un código de 6 dígitos (vence en 15 minutos).
// 2. Escribe el código y su contraseña nueva. El código sirve una sola vez y permite 5 intentos.
@Service
public class RecuperacionContrasenaServiceImplement implements IRecuperacionContrasenaService {
    private static final Logger log = LoggerFactory.getLogger(RecuperacionContrasenaServiceImplement.class);
    public static final int MINUTOS_VIGENCIA = 15;
    public static final int MAX_INTENTOS = 5;
    // No se reenvía un código antes de este tiempo (evita que alguien llene el correo de otra persona)
    public static final int SEGUNDOS_ENTRE_ENVIOS = 60;

    private final SecureRandom aleatorio = new SecureRandom();

    @Autowired
    private IUsuarioRepository usuarioRepository;
    @Autowired
    private IRecuperacionContrasenaRepository recuperacionRepository;
    @Autowired
    private IEnvioCorreoService envioCorreo;
    @Autowired
    private PasswordEncoder passwordEncoder;
    @Autowired
    private Mensajes mensajes;

    private Optional<Usuario> cuentaActiva(String correo) {
        if (correo == null || correo.isBlank()) return Optional.empty();
        return usuarioRepository.findByCorreoUsuarioIgnoreCaseAndEstadoUsuario(correo.trim(), 1);
    }

    @Override
    @Transactional
    public void solicitar(String correo) {
        Optional<Usuario> cuenta = cuentaActiva(correo);
        if (cuenta.isEmpty()) return; // misma respuesta que si existiera
        Usuario usuario = cuenta.get();
        LocalDateTime ahora = LocalDateTime.now();

        Optional<RecuperacionContrasena> ultimo =
                recuperacionRepository.findTopByUsuario_IdUsuarioOrderByIdRecuperacionDesc(usuario.getIdUsuario());
        if (ultimo.isPresent() && ultimo.get().getCreadoEn().plusSeconds(SEGUNDOS_ENTRE_ENVIOS).isAfter(ahora)) {
            return; // ya se envió uno hace menos de un minuto
        }

        recuperacionRepository.anularPendientes(usuario.getIdUsuario());
        String codigo = String.format("%06d", aleatorio.nextInt(1_000_000));
        RecuperacionContrasena recuperacion = new RecuperacionContrasena();
        recuperacion.setUsuario(usuario);
        recuperacion.setCodigoHash(passwordEncoder.encode(codigo));
        recuperacion.setCreadoEn(ahora);
        recuperacion.setExpiraEn(ahora.plusMinutes(MINUTOS_VIGENCIA));
        recuperacionRepository.save(recuperacion);

        try {
            envioCorreo.enviar(usuario.getCorreoUsuario(),
                    mensajes.get("correo.recuperacion.asunto"),
                    mensajes.get("correo.recuperacion.html", usuario.getNombreUsuario(), codigo, MINUTOS_VIGENCIA));
        } catch (RuntimeException e) {
            // La respuesta al usuario no cambia: así no se revela si el correo está registrado
            log.error("No se pudo enviar el código de recuperación a la cuenta {}: {}", usuario.getIdUsuario(), e.getMessage());
        }
    }

    // Busca el código vigente de la cuenta y lo compara; un intento fallido suma 1 (al 5.º el código deja de servir)
    private Resultado comprobar(Usuario usuario, String codigo) {
        Optional<RecuperacionContrasena> vigente =
                recuperacionRepository.findTopByUsuario_IdUsuarioAndUsadoFalseOrderByIdRecuperacionDesc(usuario.getIdUsuario());
        if (vigente.isEmpty() || vigente.get().getExpiraEn().isBefore(LocalDateTime.now())
                || vigente.get().getIntentos() >= MAX_INTENTOS) {
            return Resultado.CODIGO_INVALIDO;
        }
        RecuperacionContrasena recuperacion = vigente.get();
        if (!passwordEncoder.matches(codigo.trim(), recuperacion.getCodigoHash())) {
            recuperacion.setIntentos(recuperacion.getIntentos() + 1);
            if (recuperacion.getIntentos() >= MAX_INTENTOS) recuperacion.setUsado(true);
            recuperacionRepository.save(recuperacion);
            return Resultado.CODIGO_INCORRECTO;
        }
        return Resultado.CODIGO_VALIDO;
    }

    @Override
    @Transactional
    public Resultado verificar(String correo, String codigo) {
        Optional<Usuario> cuenta = cuentaActiva(correo);
        if (cuenta.isEmpty() || codigo == null) return Resultado.CODIGO_INVALIDO;
        return comprobar(cuenta.get(), codigo);
    }

    @Override
    @Transactional
    public Resultado restablecer(String correo, String codigo, String contrasenaNueva) {
        if (contrasenaNueva == null || contrasenaNueva.length() < 6) return Resultado.CONTRASENA_CORTA;
        Optional<Usuario> cuenta = cuentaActiva(correo);
        if (cuenta.isEmpty() || codigo == null) return Resultado.CODIGO_INVALIDO;
        Usuario usuario = cuenta.get();
        Resultado resultado = comprobar(usuario, codigo);
        if (resultado != Resultado.CODIGO_VALIDO) return resultado;

        RecuperacionContrasena recuperacion = recuperacionRepository
                .findTopByUsuario_IdUsuarioAndUsadoFalseOrderByIdRecuperacionDesc(usuario.getIdUsuario()).orElseThrow();
        recuperacion.setUsado(true);
        recuperacionRepository.save(recuperacion);
        usuario.setContrasenaUsuario(passwordEncoder.encode(contrasenaNueva));
        usuarioRepository.save(usuario);
        return Resultado.RESTABLECIDA;
    }
}
