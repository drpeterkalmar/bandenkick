// Mess-Hilfe für die Ursachensuche: hängt Schalter aus der Umgebung BK_EXTRA an die Mess-Basis (BK_BASIS) jedes Tests an, auch in
// Kindprozessen. Tests, die ihre Basis selbst setzen (process.env.BK_BASIS oder globalThis.BK_BASIS), behalten sie; die Zusatz-Schalter
// kommen dahinter. Aufruf (ein Test, ein Strang):
//   BK_EXTRA="seitenwechsel=0" NODE_OPTIONS="--import file://$PWD/tests/node/basis_zusatz.mjs" node tests/node/n13.test.mjs
// So lässt sich an einem roten Test ablesen, welcher neue Schalter ihn kippt (02.12.: Seitenwechsel und Torwart im Torraum).
let eigen, gesetzt = false;
Object.defineProperty(globalThis, 'BK_BASIS', {
  configurable: true, enumerable: false,
  get() {
    const b = gesetzt ? eigen : (process.env.BK_BASIS ?? '');
    return [b, process.env.BK_EXTRA || ''].filter(Boolean).join('&');
  },
  set(v) { eigen = v; gesetzt = true; },
});
