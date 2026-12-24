import { test } from 'node:test';
import * as assert from 'node:assert/strict';
import { createPreferences, positionX, selectDisplay } from '../src/preferences';
test('conserva color y posición y restaura los valores iniciales', () => {
  let saved: unknown;
  const store = createPreferences({ save: (value) => (saved = value) });
  store.set({ accent: 'mint' });
  store.set({ position: 'right', compact: 'auto', songNotices: false, rotationSeconds: 15 });
  const restored = createPreferences({ load: () => saved });
  assert.deepEqual(restored.get(), {
    orbito: true,
    skin: 'classic',
    timeFormat: '12h',
    monitorId: null,
    accent: 'mint',
    position: 'right',
    compact: 'auto',
    songNotices: false,
    rotationSeconds: 15,
  });
  assert.deepEqual(restored.set(null), {
    orbito: true,
    skin: 'classic',
    timeFormat: '12h',
    monitorId: null,
    accent: 'album',
    position: 'center',
    compact: 'music',
    songNotices: true,
    rotationSeconds: 10,
  });
});
test('migra preferencias anteriores sin perder color ni posición', () => {
  const store = createPreferences({ load: () => ({ accent: 'blue', position: 'left' }) });
  assert.deepEqual(store.get(), {
    orbito: true,
    skin: 'classic',
    timeFormat: '12h',
    monitorId: null,
    accent: 'blue',
    position: 'left',
    compact: 'music',
    songNotices: true,
    rotationSeconds: 10,
  });
  assert.throws(() => store.set({ compact: 'unknown' }));
  assert.throws(() => store.set({ songNotices: 'false' }));
  assert.throws(() => store.set({ rotationSeconds: 0 }));
});
test('rechaza ajustes inválidos sin alterar el estado', () => {
  const store = createPreferences({ load: () => ({ accent: 'unknown', position: 'left' }) });
  assert.equal(store.get().position, 'center');
  assert.throws(() => store.set({ position: 'bottom' }));
  assert.equal(store.get().position, 'center');
});
test('si falla el guardado no aplica cambios parciales', () => {
  const store = createPreferences({
    save: () => {
      throw Error('disco');
    },
  });
  assert.throws(() => store.set({ accent: 'blue' }));
  assert.equal(store.get().accent, 'album');
});
test('mantiene la misma coordenada y ancho al colocar la ventana', () => {
  const area = { x: -1920, width: 1920 };
  assert.equal(positionX(area, 440, 'left'), -1900);
  assert.equal(positionX(area, 440, 'center'), -1180);
  assert.equal(positionX(area, 440, 'right'), -620);
});
test('reserva el área de los controles de ventanas y limita el margen en pantallas angostas', () => {
  assert.equal(positionX({ x: 0, width: 1920 }, 440, 'right') + 440, 1740);
  assert.equal(positionX({ x: 0, width: 500 }, 440, 'right'), 0);
});
test('guarda el monitor y vuelve al principal si se desconecta, sin perder la selección', () => {
  let saved: unknown;
  const store = createPreferences({ save: (value) => (saved = value) });
  store.set({ monitorId: 22 });
  const restored = createPreferences({ load: () => saved });
  assert.equal(restored.get().monitorId, 22);
  const monitors = [
    { id: 11, x: 0 },
    { id: 22, x: -1920 },
  ];
  assert.equal(selectDisplay(monitors, 11, 22).id, 22);
  assert.equal(selectDisplay([monitors[0]], 11, 22).id, 11);
  assert.equal(restored.get().monitorId, 22);
  assert.throws(() => store.set({ monitorId: '22' }));
});

test('guarda formato horario y conserva preferencias anteriores', () => {
  let saved: unknown;
  const store = createPreferences({
    load: () => ({ accent: 'blue', position: 'right' }),
    save: (value) => {
      saved = value;
    },
  });
  assert.equal(store.get().timeFormat, '12h');
  store.set({ timeFormat: '24h' });
  const restored = createPreferences({ load: () => saved });
  assert.equal(restored.get().timeFormat, '24h');
  assert.equal(restored.get().accent, 'blue');
  assert.throws(() => restored.set({ timeFormat: 'invalid' }));
  assert.equal(restored.set(null).timeFormat, '12h');
});

test('la piel original es compatible con preferencias antiguas y Pixel se conserva al reiniciar', () => {
  let saved: unknown;
  const store = createPreferences({
    load: () => ({ accent: 'mint', position: 'right' }),
    save: (value) => {
      saved = value;
    },
  });
  assert.equal(store.get().skin, 'classic');
  store.set({ skin: 'pixel' });
  const restored = createPreferences({ load: () => saved });
  assert.equal(restored.get().skin, 'pixel');
  assert.equal(restored.get().accent, 'mint');
  assert.throws(() => restored.set({ skin: 'unknown' }));
  assert.equal(restored.set(null).skin, 'classic');
});

test('guarda Terminal sin perder los demás ajustes', () => {
  let saved: unknown;
  const store = createPreferences({
    save: (value) => {
      saved = value;
    },
  });
  store.set({ skin: 'terminal', timeFormat: '24h', position: 'right' });
  const restored = createPreferences({ load: () => saved });
  assert.equal(restored.get().skin, 'terminal');
  assert.equal(restored.get().timeFormat, '24h');
  restored.set({ skin: 'pixel' });
  assert.equal(restored.get().skin, 'pixel');
  assert.equal(restored.set(null).skin, 'classic');
});

test('Pocket se guarda sin modificar el acento ni las preferencias existentes', () => {
  let saved: unknown;
  const store = createPreferences({
    save: (value) => {
      saved = value;
    },
  });
  store.set({ skin: 'pocket', accent: 'mint', timeFormat: '24h' });
  const restored = createPreferences({ load: () => saved });
  assert.equal(restored.get().skin, 'pocket');
  assert.equal(restored.get().accent, 'mint');
  assert.equal(restored.get().timeFormat, '24h');
  assert.equal(restored.set(null).skin, 'classic');
});

test('Synthwave conserva su selección y el acento al reiniciar', () => {
  let saved: unknown;
  const store = createPreferences({
    save: (value) => {
      saved = value;
    },
  });
  store.set({ skin: 'synthwave', accent: 'blue', timeFormat: '24h' });
  const restored = createPreferences({ load: () => saved });
  assert.equal(restored.get().skin, 'synthwave');
  assert.equal(restored.get().accent, 'blue');
  assert.equal(restored.set(null).skin, 'classic');
});

test('Órbito se puede ocultar, se conserva al reiniciar y migra preferencias antiguas', () => {
  let saved: unknown;
  const store = createPreferences({
    load: () => ({ accent: 'mint', skin: 'pixel' }),
    save: (value) => {
      saved = value;
    },
  });
  assert.equal(store.get().orbito, true);
  store.set({ orbito: false });
  const restored = createPreferences({ load: () => saved });
  assert.equal(restored.get().orbito, false);
  assert.equal(restored.get().accent, 'mint');
  assert.throws(() => restored.set({ orbito: 'yes' }));
  assert.equal(restored.set(null).orbito, true);
});
