/**
 * Escapa los comodines de LIKE (% _ \) para que el texto del usuario
 * se busque de forma literal.
 */
function escapeLike(text) {
  return String(text).replace(/[\\%_]/g, (char) => `\\${char}`);
}

module.exports = escapeLike;
