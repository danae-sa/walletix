package pe.edu.upc.walletix.entities;

import jakarta.persistence.*;

import java.time.LocalDateTime;

// US04: código de 6 dígitos para restablecer la contraseña (el usuario lo recibe por correo).
// Del código solo se guarda su hash BCrypt, igual que con las contraseñas: quien lea la base no puede usarlo.
@Entity
@Table(name = "RecuperacionContrasena")
public class RecuperacionContrasena {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private int idRecuperacion;

    @ManyToOne
    @JoinColumn(name = "idUsuario", nullable = false)
    private Usuario usuario;

    @Column(name = "codigoHash", length = 200, nullable = false)
    private String codigoHash;

    @Column(name = "creadoEn", nullable = false)
    private LocalDateTime creadoEn;

    // Vence 15 minutos después de crearse
    @Column(name = "expiraEn", nullable = false)
    private LocalDateTime expiraEn;

    // Intentos fallidos: al llegar a 5 el código deja de servir
    @Column(name = "intentos", nullable = false)
    private int intentos;

    // Un código sirve una sola vez; también se anula al pedir uno nuevo
    @Column(name = "usado", nullable = false)
    private boolean usado;

    public RecuperacionContrasena() {
    }

    public int getIdRecuperacion() {
        return idRecuperacion;
    }

    public void setIdRecuperacion(int idRecuperacion) {
        this.idRecuperacion = idRecuperacion;
    }

    public Usuario getUsuario() {
        return usuario;
    }

    public void setUsuario(Usuario usuario) {
        this.usuario = usuario;
    }

    public String getCodigoHash() {
        return codigoHash;
    }

    public void setCodigoHash(String codigoHash) {
        this.codigoHash = codigoHash;
    }

    public LocalDateTime getCreadoEn() {
        return creadoEn;
    }

    public void setCreadoEn(LocalDateTime creadoEn) {
        this.creadoEn = creadoEn;
    }

    public LocalDateTime getExpiraEn() {
        return expiraEn;
    }

    public void setExpiraEn(LocalDateTime expiraEn) {
        this.expiraEn = expiraEn;
    }

    public int getIntentos() {
        return intentos;
    }

    public void setIntentos(int intentos) {
        this.intentos = intentos;
    }

    public boolean isUsado() {
        return usado;
    }

    public void setUsado(boolean usado) {
        this.usado = usado;
    }
}
