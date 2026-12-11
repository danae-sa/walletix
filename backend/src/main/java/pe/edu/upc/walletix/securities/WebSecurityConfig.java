package pe.edu.upc.walletix.securities;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.config.Customizer;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;

// Clase S7: qué rutas son libres, cuáles piden token y cómo se cifran las contraseñas
@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class WebSecurityConfig {

    @Autowired
    private JwtAuthenticationEntryPoint jwtAuthenticationEntryPoint;

    @Autowired
    private JwtRequestFilter jwtRequestFilter;

    // Orígenes permitidos separados por comas (variable CORS_ALLOWED_ORIGINS en producción)
    @Value("${cors.allowed-origins:http://localhost:4200}")
    private String origenesPermitidos;

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration authenticationConfiguration) throws Exception {
        return authenticationConfiguration.getAuthenticationManager();
    }

    @Bean
    public static PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity httpSecurity) throws Exception {
        httpSecurity
                .csrf(AbstractHttpConfigurer::disable)
                // Activa CORS con la configuración de corsConfigurationSource (para el frontend Angular)
                .cors(Customizer.withDefaults())
                .authorizeHttpRequests(peticion -> peticion
                        // El navegador manda un OPTIONS (preflight) antes de cada petición con token
                        .requestMatchers(HttpMethod.OPTIONS, "/**").permitAll()
                        // /error libre para que un 403 o 404 no se convierta en 401
                        .requestMatchers("/error").permitAll()
                        // Libres: bienvenida y health check (no muestran datos de usuarios)
                        .requestMatchers(HttpMethod.GET, "/", "/health").permitAll()
                        // Libres: login, registro de usuarios y la documentación de Swagger
                        .requestMatchers("/login").permitAll()
                        .requestMatchers(HttpMethod.POST, "/usuarios/web").permitAll()
                        // Libre: "¿Olvidaste tu contraseña?" (todavía no hay sesión)
                        .requestMatchers(HttpMethod.POST, "/recuperar-contrasena", "/recuperar-contrasena/verificar", "/recuperar-contrasena/confirmar").permitAll()
                        .requestMatchers("/swagger-ui/**", "/swagger-ui.html", "/v3/api-docs/**").permitAll()
                        // Todo lo demás necesita token
                        .anyRequest().authenticated()
                )
                .formLogin(AbstractHttpConfigurer::disable)
                .httpBasic(AbstractHttpConfigurer::disable)
                .exceptionHandling(excepcion -> excepcion.authenticationEntryPoint(jwtAuthenticationEntryPoint))
                .sessionManagement(sesion -> sesion.sessionCreationPolicy(SessionCreationPolicy.STATELESS));
        httpSecurity.addFilterBefore(jwtRequestFilter, UsernamePasswordAuthenticationFilter.class);
        return httpSecurity.build();
    }

    // Orígenes (sitios web) que pueden llamar a la API desde el navegador
    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuracion = new CorsConfiguration();
        // Antes se aceptaba cualquier *.github.io o *.vercel.app, es decir, páginas de cualquier persona.
        // Ahora solo los orígenes de la propiedad cors.allowed-origins.
        configuracion.setAllowedOriginPatterns(Arrays.stream(origenesPermitidos.split(","))
                .map(String::trim)
                .filter(origen -> !origen.isEmpty())
                .toList());
        configuracion.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "OPTIONS"));
        configuracion.setAllowedHeaders(List.of("Authorization", "Content-Type", "Accept-Language"));
        UrlBasedCorsConfigurationSource fuente = new UrlBasedCorsConfigurationSource();
        fuente.registerCorsConfiguration("/**", configuracion);
        return fuente;
    }
}
