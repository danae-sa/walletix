package pe.edu.upc.walletix.servicesinterfaces;

// US04: recuperar la contraseña con un código enviado al correo
public interface IRecuperacionContrasenaService {

    // Resultado de restablecer la contraseña; el controller lo traduce a un mensaje y un código HTTP
    enum Resultado { CODIGO_VALIDO, RESTABLECIDA, CODIGO_INVALIDO, CODIGO_INCORRECTO, CONTRASENA_CORTA }

    // Genera un código y lo envía si el correo pertenece a una cuenta activa.
    // No avisa si el correo existe o no, para que nadie pueda averiguar qué correos están registrados.
    void solicitar(String correo);

    // Paso 2: comprueba el código sin gastarlo (los intentos fallidos sí cuentan)
    Resultado verificar(String correo, String codigo);

    // Paso 3: vuelve a comprobar el código y, si es correcto, cambia la contraseña y lo gasta
    Resultado restablecer(String correo, String codigo, String contrasenaNueva);
}
