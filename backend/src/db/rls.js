const pool = require('./pool');

                                                           // =======================================
                                                           // |  CONTEXTO RLS (Row Level Security)  |
                                                           // =======================================


                                             //  La tabla "consultas" tiene RLS: PostgreSQL solo deja ver/insertar.

                                             //  las consultas del médico actual, salvo a administrador y director.

                                            // ====================================================================

                                            //  Para eso necesita saber QUIÉN está consultando y esta funciona asi:

                                                    //  1.- Abre una transacción con una conexión dedicada.

                                                  //  2.- Busca el id de `medicos` del usuario (si es médico).

                                               //  3.- Define app.rol y app.medico_id SOLO para esa transacción.

                                             //  4.- Ejecuta tus queries y hace COMMIT (o ROLLBACK si algo falla).

                                            // ====================================================================


async function conRLS(usuario, fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    let medicoId = null;
    if (usuario.rol === 'medico') {
      const { rows } = await client.query(
        'SELECT id FROM medicos WHERE usuario_id = $1 AND activo = TRUE',
        [usuario.id]
      );
      medicoId = rows[0] ? rows[0].id : null;
    }

                                       //  Aqui el tercer parametro es 'true', ya que solo vive dentro de la transaccion.

    await client.query(
      `SELECT set_config('app.rol', $1, true),
              set_config('app.medico_id', $2, true)`,
      [usuario.rol, medicoId ? String(medicoId) : '']
    );

    const resultado = await fn(client, medicoId);
    await client.query('COMMIT');
    return resultado;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

module.exports = { conRLS };
