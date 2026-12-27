import { compare } from '/calculator.mjs';
const show = (id, data) => { document.getElementById(id).textContent = typeof data === 'string' ? data : JSON.stringify(data, null, 2); };
document.getElementById('runCompare').addEventListener('click', () => {
  try {
    const amount = Number(document.getElementById('amount').value);
    const currentPct = Number(document.getElementById('currentPct').value);
    const comparePct = Number(document.getElementById('comparePct').value);
    show('compareResult', { ...compare(amount, currentPct, comparePct), disclaimer: 'Illustrative comparison from your assumptions; not a VIRLUX price or binding quote.' });
  } catch (e) { show('compareResult', 'Comparison failed: ' + e.message); }
});
document.getElementById('loadLive').addEventListener('click', async () => {
  show('liveResult', 'Loading…');
  try {
    const [x402, pricing, status] = await Promise.all(['/api/x402', '/api/pricing', '/api/status'].map(async p => (await fetch(p)).json()));
    show('liveResult', { x402, pricing, status });
  } catch (e) { show('liveResult', 'Request failed: ' + e.message); }
});
