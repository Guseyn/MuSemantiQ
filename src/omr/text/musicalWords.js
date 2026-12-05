'use strict'

/**
 * Words printed in scores, which tell placement what a word above or below a
 * stave is, and keep what OCR makes of music symbols out of the MSQ. Compared
 * in lower case, without a final full stop.
 *
 *   - `tempo`: words a tempo mark starts with, at the start of a piece or a
 *     section (Allegro, Andante con moto, Tempo I).
 *   - `expression`: words written by the notes: how to play them (dolce,
 *     cresc., rit.), and the words around them (poco, molto, sempre).
 */

const MUSICAL_WORDS = {
  tempo: new Set([
    'grave', 'largo', 'larghetto', 'lento', 'adagio', 'adagietto', 'andante', 'andantino', 'moderato',
    'allegretto', 'allegro', 'vivace', 'vivacissimo', 'vivo', 'presto', 'prestissimo', 'tempo', 'maestoso',
    'comodo', 'tranquillo', 'scherzando', 'animato', 'mosso', 'sostenuto', 'alla', 'tempo di', 'rubato',
    'lebhaft', 'langsam', 'schnell', 'mäßig', 'massig', 'ruhig', 'lent', 'modéré', 'modere', 'vif', 'animé', 'anime'
  ]),
  expression: new Set([
    'dolce', 'dolcissimo', 'cresc', 'crescendo', 'dim', 'diminuendo', 'decresc', 'decrescendo', 'espress',
    'espressivo', 'legato', 'staccato', 'leggiero', 'leggero', 'marcato', 'cantabile', 'cantando', 'sotto', 'voce',
    'rit', 'ritard', 'ritardando', 'riten', 'ritenuto', 'rall', 'rallentando', 'accel', 'accelerando', 'stringendo',
    'smorz', 'smorzando', 'morendo', 'perdendosi', 'calando', 'sempre', 'poco', 'molto', 'più', 'piu', 'meno',
    'assai', 'non', 'troppo', 'con', 'senza', 'moto', 'brio', 'fuoco', 'anima', 'simile', 'sim', 'tempo', 'a',
    'subito', 'sub', 'mezza', 'una', 'corda', 'tre', 'corde', 'ped', 'tenuto', 'ten', 'pesante', 'grazioso',
    'giocoso', 'tranquillo', 'agitato', 'appassionato', 'misterioso', 'semplice', 'fine', 'coda', 'segno',
    'arco', 'pizz', 'div', 'unis', 'solo', 'tutti', 'loco', 'stretto', 'largamente', 'allargando'
  ])
}

export default MUSICAL_WORDS
