import { test } from 'node:test';
import assert from 'node:assert/strict';
import { keepWindowOnTop } from '../src/window-priority';

test('recupera la prioridad perdida y vuelve a elevar la ventana sin activarla', (t) => {
  t.mock.timers.enable({ apis: ['setInterval'] });
  let top = false,
    raises = 0;
  const priority = keepWindowOnTop({
    isDestroyed: () => false,
    isVisible: () => true,
    isMinimized: () => false,
    isFocused: () => false,
    isAlwaysOnTop: () => top,
    setAlwaysOnTop: (value, level) => {
      assert.equal(level, 'screen-saver');
      top = value;
    },
    moveTop: () => {
      raises++;
    },
  });
  t.mock.timers.tick(3000);
  assert.equal(top, true);
  top = false;
  t.mock.timers.tick(3000);
  assert.equal(top, true);
  assert.equal(raises, 2);
  priority.dispose();
  t.mock.timers.tick(6000);
  assert.equal(raises, 2);
});

test('respeta ocultar, minimizar y cerrar; recupera al volver a mostrar', () => {
  let hidden = true,
    minimized = false,
    destroyed = false,
    raises = 0;
  const priority = keepWindowOnTop({
    isDestroyed: () => destroyed,
    isVisible: () => !hidden,
    isMinimized: () => minimized,
    isFocused: () => false,
    isAlwaysOnTop: () => false,
    setAlwaysOnTop: () => {
      raises++;
    },
    moveTop: () => {},
  });
  try {
    priority.restore();
    assert.equal(raises, 0);
    hidden = false;
    minimized = true;
    priority.restore();
    assert.equal(raises, 0);
    minimized = false;
    priority.restore();
    assert.equal(raises, 1);
    destroyed = true;
    priority.restore();
    assert.equal(raises, 1);
  } finally {
    priority.dispose();
  }
});

test('no reordena una ventana sana ni interrumpe el uso de combos con foco', (t) => {
  t.mock.timers.enable({ apis: ['setInterval'] });
  let focused = true,
    top = false,
    raises = 0;
  const priority = keepWindowOnTop({
    isDestroyed: () => false,
    isVisible: () => true,
    isMinimized: () => false,
    isFocused: () => focused,
    isAlwaysOnTop: () => top,
    setAlwaysOnTop: () => {
      top = true;
      raises++;
    },
    moveTop: () => {},
  });
  try {
    t.mock.timers.tick(12000);
    priority.restore();
    assert.equal(raises, 0);
    focused = false;
    t.mock.timers.tick(3000);
    assert.equal(raises, 1);
    t.mock.timers.tick(15000);
    assert.equal(raises, 1);
    top = false;
    t.mock.timers.tick(3000);
    assert.equal(raises, 2);
  } finally {
    priority.dispose();
  }
});
