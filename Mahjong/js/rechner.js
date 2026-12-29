// Läuft als Worker, damit die Seite beim Rechnen nicht hakt.
import { neueLage, probe } from './probe.js';
import { pruefeZug } from './partien.js';
onmessage = async ({ data: a }) => {
  if (a.art === 'lage') return postMessage({ lage: await neueLage(a.stufe) });
  if (a.art === 'zug') return postMessage(await pruefeZug(a.moment, a.regeln, (n, von) => postMessage({ n, von })));
  await probe(a.lage, a.kandidaten, { ...a, melde: (werte, n, fertig = false) => postMessage({ werte, n, fertig }) });
};
