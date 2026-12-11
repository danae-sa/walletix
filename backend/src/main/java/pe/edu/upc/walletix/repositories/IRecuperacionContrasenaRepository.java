package pe.edu.upc.walletix.repositories;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import pe.edu.upc.walletix.entities.RecuperacionContrasena;

import java.util.Optional;

@Repository
public interface IRecuperacionContrasenaRepository extends JpaRepository<RecuperacionContrasena, Integer> {
    // El código más reciente del usuario (aunque ya esté usado): sirve para no reenviar antes de 60 segundos
    Optional<RecuperacionContrasena> findTopByUsuario_IdUsuarioOrderByIdRecuperacionDesc(int idUsuario);

    // El código vigente: el último que no se usó
    Optional<RecuperacionContrasena> findTopByUsuario_IdUsuarioAndUsadoFalseOrderByIdRecuperacionDesc(int idUsuario);

    // Al pedir un código nuevo, los anteriores dejan de servir
    @Modifying
    @Query("update RecuperacionContrasena r set r.usado = true where r.usuario.idUsuario = :id and r.usado = false")
    int anularPendientes(@Param("id") int idUsuario);
}
