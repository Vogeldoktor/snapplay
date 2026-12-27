import test from 'node:test';
import assert from 'node:assert/strict';
import { sprich } from '../public/js/sprich.js';
import { GET, POST } from '../api/stimme.js';

const get = (l, t, h) => GET(new Request(`http://x/api/stimme?l=${l}&t=${encodeURIComponent(t)}`, { headers: h }));

test('Zahlen und Zeichen werden gesprochen', () => {
  for (const [l, a, b] of [
    ['de', '7 · 8 = ?', 'Wie viel gibt sieben mal acht?'], ['de', '56 : 7 = 8', 'sechsundfünfzig geteilt durch sieben gleich acht'], ['de', 'Baue die 8er-Reihe', 'Baue die achter-Reihe'],
    ['de', '3/5', 'drei Fünftel'], ['de', '5x − 6 = −34', 'fünf x minus sechs gleich minus vierunddreissig'], ['de', '3,75', 'drei Komma sieben fünf'], ['de', 'seit 1979', 'seit neunzehnhundertneunundsiebzig'],
    ['de', 'das/dass', 'das oder dass'], ['de', 'am 3. Mai', 'am dritten Mai'], ['fr', '71 + 10 = ?', 'Combien font septante et un plus dix ?'], ['fr', '3/4', 'trois quarts'], ['fr', 'la 4e classe', 'la quatrième classe'], ['fr', '200', 'deux cents'], ['fr', '80 et 95', 'huitante et nonante-cinq'],
  ]) assert.equal(sprich(a, l), b);
});
test('Ohne Anmeldung nur Sätze aus der App', async () => {
  const r = await get('de', '7 + 8 = ?'); assert.equal(r.status, 200); assert.equal(r.headers.get('content-type'), 'audio/mpeg'); assert.ok((await r.arrayBuffer()).byteLength > 4000); assert.match(r.headers.get('cache-control'), /immutable/);
  assert.equal((await get('de', 'Kaufe jetzt Bitcoin')).status, 403); assert.equal((await get('de', '7 + 8 = ?', { 'sec-fetch-site': 'cross-site' })).status, 403); assert.equal((await get('xx', '7 + 8 = ?')).status, 400);
});
test('Eigene Sätze nur mit Anmeldung', async () => {
  assert.equal((await POST(new Request('http://x/api/stimme', { method: 'POST', body: '{"t":"Bonjour","l":"fr"}' }))).status, 401);
});
