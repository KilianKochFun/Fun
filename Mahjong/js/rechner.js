// Läuft als Worker, damit die Seite beim Rechnen nicht hakt.
import { neueLage, probe } from './probe.js';
onmessage = async ({ data: a }) => {
  if (a.art === 'lage') return postMessage({ lage: await neueLage(a.stufe) });
  await probe(a.lage, a.kandidaten, { ...a, melde: (werte, n, fertig = false) => postMessage({ werte, n, fertig }) });
};
