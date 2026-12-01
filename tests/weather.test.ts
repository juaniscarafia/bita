import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { weather } from '../src/weather';
const geo = {
  results: [{ name: 'Buenos Aires', country: 'Argentina', latitude: -34.61, longitude: -58.38 }],
};
test('detecta ubicación y consulta esas coordenadas sin buscar ciudad', async () => {
  const urls: string[] = [];
  const responses = [
    {
      success: true,
      city: 'Rafaela',
      region: 'Santa Fe',
      country: 'Argentina',
      latitude: -31.25,
      longitude: -61.49,
    },
    { current: { temperature_2m: 24, weather_code: 0 } },
  ];
  const r = await weather(null, async (url) => {
    urls.push(url);
    return { ok: true, json: async () => responses.shift() };
  });
  assert.ok(!('error' in r));
  assert.match(r.location, /Rafaela/);
  assert.match(urls[1], /latitude=-31.25&longitude=-61.49/);
  assert.equal(urls.length, 2);
});
test('permite recuperación manual si falla la geolocalización', async () => {
  const r = await weather(null, mock([{ success: false }]));
  assert.ok('error' in r);
  assert.match(r.error, /manualmente/);
});
function mock(responses: unknown[]) {
  return async () => {
    const next = responses.shift();
    if (next instanceof Error) throw next;
    return { ok: true, json: async () => next };
  };
}
test('usa el proveedor alternativo cuando el principal devuelve 503', async () => {
  const r = await weather(
    'Buenos Aires',
    mock([
      geo,
      Error('HTTP 503'),
      { current_condition: [{ temp_C: '23', lang_es: [{ value: 'Nublado' }] }] },
    ]),
  );
  assert.ok(!('error' in r));
  assert.equal(r.provider, 'wttr.in');
  assert.equal(r.temperature, 23);
  assert.equal(r.description, 'Nublado');
});
test('valida los datos del proveedor principal', async () => {
  const r = await weather(
    'Buenos Aires',
    mock([geo, { current: { temperature_2m: 24, weather_code: 0 } }]),
  );
  assert.ok(!('error' in r));
  assert.equal(r.provider, 'Open-Meteo');
  assert.equal(r.temperature, 24);
});
test('informa ciudad inexistente', async () => {
  const r = await weather('Ciudad inventada', mock([{}]));
  assert.ok('error' in r);
  assert.match(r.error, /No encontramos/);
});
test('informa caída de ambos servicios', async () => {
  const r = await weather('Buenos Aires', mock([geo, Error('503'), Error('503')]));
  assert.ok('error' in r);
  assert.match(r.error, /no están disponibles/);
});
test('interpreta iconos de ambos proveedores sin depender del texto traducido', async () => {
  for (const [code, expected] of [
    [0, 'sun'],
    [2, 'partly-cloudy'],
    [3, 'cloud'],
    [45, 'fog'],
    [61, 'rain'],
    [75, 'snow'],
    [95, 'storm'],
  ]) {
    const r = await weather(
      'Buenos Aires',
      mock([geo, { current: { temperature_2m: 24, weather_code: code } }]),
    );
    assert.ok(!('error' in r));
    assert.equal(r.condition, expected);
  }
  for (const [code, expected] of [
    [113, 'sun'],
    [116, 'partly-cloudy'],
    [122, 'cloud'],
    [248, 'fog'],
    [176, 'rain'],
    [338, 'snow'],
    [389, 'storm'],
    [999, 'unknown'],
  ]) {
    const r = await weather(
      'Buenos Aires',
      mock([
        geo,
        Error('503'),
        { current_condition: [{ temp_C: '23', weatherCode: String(code) }] },
      ]),
    );
    assert.ok(!('error' in r));
    assert.equal(r.condition, expected);
  }
});
