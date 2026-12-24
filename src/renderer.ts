interface BitaDomMap {
  '#island': HTMLElement;
  '#monitorSelect': HTMLSelectElement;
  '#timeFormatSelect': HTMLSelectElement;
  '#skinSelect': HTMLSelectElement;
  '#orbitoEnabled': HTMLInputElement;
  '#compact': HTMLButtonElement;
  '#miniCover': HTMLImageElement;
  '#compactTrack': HTMLElement;
  '#clock': HTMLElement;
  '#shortDate': HTMLElement;
  '#vuMeter': HTMLElement;
  '#volumeNotice': HTMLElement;
  '#volumeLabel': HTMLElement;
  '#volumeLevel': HTMLProgressElement;
  '#volumePercent': HTMLElement;
  '#eventNotice': HTMLElement;
  '#eventNoticeCount': HTMLElement;
  '#dismissEventNotice': HTMLButtonElement;
  '#eventNoticeTitle': HTMLElement;
  '#eventNoticeTime': HTMLElement;
  '#openEventNotice': HTMLButtonElement;
  '#eventNoticeStatus': HTMLElement;
  '#songNotice': HTMLButtonElement;
  '#noticeArt': HTMLElement;
  '#noticeCover': HTMLImageElement;
  '#noticeTitle': HTMLElement;
  '#noticeArtist': HTMLElement;
  '#eventRecurrenceTemplate': HTMLTemplateElement;
  '#eventRecurrence': HTMLSelectElement;
  '#recurrenceHint': HTMLElement;
  '#capsulePreferencesTemplate': HTMLTemplateElement;
  '#compactMode': HTMLSelectElement;
  '#rotationSettings': HTMLElement;
  '#rotationSeconds': HTMLSelectElement;
  '#songNotices': HTMLInputElement;
  '#musicProgressTemplate': HTMLTemplateElement;
  '#musicProgress': HTMLElement;
  '#songProgress': HTMLInputElement;
  '#elapsedTime': HTMLElement;
  '#durationTime': HTMLElement;
  '#expanded': HTMLElement;
  '#close': HTMLButtonElement;
  '#journal': HTMLElement;
  '#journalDate': HTMLInputElement;
  '#journalToday': HTMLButtonElement;
  '#journalNoteCount': HTMLElement;
  '#journalNew': HTMLButtonElement;
  '#journalNoteList': HTMLElement;
  '#journalEmpty': HTMLElement;
  '#journalEditor': HTMLElement;
  '#journalTitle': HTMLInputElement;
  '#journalText': HTMLTextAreaElement;
  '#journalCount': HTMLElement;
  '#journalDelete': HTMLButtonElement;
  '#journalStatus': HTMLElement;
  '#journalRetry': HTMLButtonElement;
  '#journalUndo': HTMLButtonElement;
  '#journalHistory': HTMLSelectElement;
  '#focus': HTMLElement;
  '#focusRing': HTMLElement;
  '#focusTime': HTMLElement;
  '#focusLabel': HTMLElement;
  '#focusToggle': HTMLButtonElement;
  '#focusReset': HTMLButtonElement;
  '#focusHint': HTMLElement;
  '#calendar': HTMLElement;
  '#calendarMonth': HTMLElement;
  '#prev': HTMLButtonElement;
  '#next': HTMLButtonElement;
  '#days': HTMLElement;
  '#today': HTMLButtonElement;
  '#agenda': HTMLElement;
  '#holidayStatus': HTMLElement;
  '#holidayDetails': HTMLElement;
  '#holidaysRefresh': HTMLButtonElement;
  '#rangeLegend': HTMLElement;
  '#nextEvent': HTMLElement;
  '#agendaDate': HTMLElement;
  '#newEvent': HTMLButtonElement;
  '#eventList': HTMLElement;
  '#undoEvent': HTMLButtonElement;
  '#eventForm': HTMLFormElement;
  '#eventTitle': HTMLInputElement;
  '#eventDate': HTMLInputElement;
  '#eventAllDay': HTMLInputElement;
  '#eventEndDate': HTMLInputElement;
  '#eventEndField': HTMLElement;
  '#eventTimeField': HTMLElement;
  '#eventTime': HTMLInputElement;
  '#eventReminder': HTMLSelectElement;
  '#eventError': HTMLElement;
  '#saveEvent': HTMLButtonElement;
  '#cancelEvent': HTMLButtonElement;
  '#music': HTMLElement;
  '#artFallback': HTMLElement;
  '#cover': HTMLImageElement;
  '#trackArtist': HTMLElement;
  '#mediaStatus': HTMLElement;
  '#weather': HTMLElement;
  '#locate': HTMLButtonElement;
  '#cityForm': HTMLFormElement;
  '#city': HTMLInputElement;
  '#weatherResult': HTMLElement;
  '#weatherSource': HTMLElement;
  '#appearance': HTMLElement;
  '#appearanceBack': HTMLButtonElement;
  '#preferenceStatus': HTMLElement;
  '#resetPreferences': HTMLButtonElement;
  '#options': HTMLButtonElement;
  '#quit': HTMLButtonElement;
  '#compactSymbol': HTMLSpanElement;
  '#focusBadge': HTMLSpanElement;
  '#agendaError': HTMLParagraphElement;
}
function $<S extends string>(
  selector: S,
): S extends keyof BitaDomMap ? BitaDomMap[S] : HTMLElement {
  const element = document.querySelector(selector);
  if (!element) throw Error('Elemento no encontrado: ' + selector);
  return element as S extends keyof BitaDomMap ? BitaDomMap[S] : HTMLElement;
}
function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
let expanded = false,
  view = new Date(),
  weatherTimer: ReturnType<typeof setTimeout> | undefined;
document.title = 'Bita';
const vuHistory = [0, 0, 0, 0, 0];
function showAudioLevel(sample: AudioLevel) {
  if (!sample?.available) vuHistory.fill(0);
  const value = Number.isFinite(sample?.level) ? Math.max(0, Math.min(1, sample.level)) : 0;
  const normalized =
    value > 0.0001 ? Math.max(0, Math.min(1, (20 * Math.log10(value) + 48) / 48)) : 0;
  vuHistory.shift();
  vuHistory.push(normalized);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  $('#vuMeter').classList.toggle('hasAudio', normalized > 0.02);
  $('#vuMeter').title = sample?.available
    ? 'Nivel de audio de Windows'
    : 'Vúmetro · Esperando audio de Windows';
  $('#vuMeter')
    .querySelectorAll('i')
    .forEach((bar, index) => {
      const level = reduced ? normalized : vuHistory[index];
      bar.style.setProperty('--vu-level', String(Math.max(0.12, level)));
    });
}
window.bitaMeter?.subscribe(showAudioLevel);
$('label[for="eventReminder"]').before($('#eventRecurrenceTemplate').content.cloneNode(true));
function recurrenceHint() {
  if ($('#eventAllDay').checked) {
    $('label[for="eventDate"]').textContent = 'Desde';
    $('#recurrenceHint').textContent =
      'Un solo evento para todo el rango. Hasta incluye el último día; el aviso, si lo activás, se envía una sola vez al inicio.';
    return;
  }
  const rule = $('#eventRecurrence').value;
  $('label[for="eventDate"]').textContent = rule === 'none' ? 'Fecha' : 'Inicio de serie';
  $('#recurrenceHint').textContent =
    rule === 'none'
      ? ''
      : rule === 'monthly'
        ? 'Se repite sin fin. Los meses que no tengan ese día se omiten. Eliminar borra toda la serie.'
        : 'La fecha elegida inicia la serie, sin fecha de fin. Editar o eliminar afecta todas las repeticiones.';
}
$('#eventRecurrence').onchange = recurrenceHint;
function syncEventRange() {
  const allDay = $('#eventAllDay').checked;
  $('#eventTimeField').hidden = allDay;
  $('#eventTime').disabled = allDay;
  $('#eventTime').required = !allDay;
  $('#eventEndField').hidden = !allDay;
  $('#eventEndDate').disabled = !allDay;
  $('#eventEndDate').required = allDay;
  $('#eventEndDate').min = $('#eventDate').value;
  $('#eventRecurrence').disabled = allDay;
  if (allDay) $('#eventRecurrence').value = 'none';
  recurrenceHint();
}
$('#eventAllDay').onchange = () => {
  if ($('#eventAllDay').checked) {
    $('#eventReminder').value = '-1';
    if (!$('#eventEndDate').value || $('#eventEndDate').value < $('#eventDate').value)
      $('#eventEndDate').value = $('#eventDate').value;
  }
  syncEventRange();
};
$('#eventDate').onchange = () => {
  if ($('#eventEndDate').value < $('#eventDate').value)
    $('#eventEndDate').value = $('#eventDate').value;
  syncEventRange();
};
$('#preferenceStatus').before($('#capsulePreferencesTemplate').content.cloneNode(true));
const monitorControls = document.createElement('div');
monitorControls.className = 'monitorControls';
monitorControls.innerHTML =
  '<label for="monitorSelect" class="settingLabel">MONITOR</label><select id="monitorSelect"><option value="primary">Principal (automático)</option></select><p id="monitorHint">La posición derecha deja espacio para los botones de las ventanas.</p>';
$('.positionChoices').previousElementSibling!.before(monitorControls);
let detectedDisplays: import('./types').DisplayOption[] = [];
function showDisplayChoices(displays: import('./types').DisplayOption[]) {
  detectedDisplays = displays;
  const select = $('#monitorSelect');
  select.replaceChildren(new Option('Principal (automático)', 'primary'));
  displays.forEach((display, index) =>
    select.add(
      new Option(
        index +
          1 +
          ' · ' +
          display.label +
          ' · ' +
          display.width +
          '×' +
          display.height +
          (display.primary ? ' · Principal' : ''),
        String(display.id),
      ),
    ),
  );
  const preferred = appearancePreferences.monitorId;
  const activeDisplay =
    displays.find((display) => display.id === preferred) ||
    displays.find((display) => display.primary) ||
    displays[0];
  document.documentElement.style.setProperty(
    '--display-height',
    String(activeDisplay?.height || 1080) + 'px',
  );
  if (preferred !== null && !displays.some((display) => display.id === preferred))
    select.add(new Option('Monitor guardado desconectado · usando principal', String(preferred)));
  select.value = preferred === null ? 'primary' : String(preferred);
}
async function refreshDisplayChoices() {
  try {
    showDisplayChoices(await window.bitaPreferences.displays());
  } catch {
    $('#monitorSelect').title =
      'No se pudo consultar la lista de monitores. Volvé a abrir Personalizar.';
  }
}
$('#monitorSelect').onchange = () =>
  savePreferences({
    monitorId: $('#monitorSelect').value === 'primary' ? null : Number($('#monitorSelect').value),
  });
const skinControls = document.createElement('div');
skinControls.className = 'monitorControls';
skinControls.innerHTML =
  '<label for="skinSelect" class="settingLabel">PIEL DE BITA</label><select id="skinSelect"><option value="classic">Clásica · original</option><option value="pixel">Pixel · retro violeta y cian</option><option value="terminal">Terminal · retro</option><option value="pocket">Pocket · consola portátil</option><option value="synthwave">Synthwave · neón retro</option></select>';
$('.accentChoices').previousElementSibling!.before(skinControls);
const orbitoPreference = document.createElement('label');
orbitoPreference.className = 'orbitoPreference';
orbitoPreference.innerHTML =
  '<input id="orbitoEnabled" type="checkbox">Mostrar a Órbito en la cápsula';
skinControls.after(orbitoPreference);
$('#orbitoEnabled').onchange = () => savePreferences({ orbito: $('#orbitoEnabled').checked });
$('#skinSelect').onchange = () =>
  savePreferences({ skin: $('#skinSelect').value as Preferences['skin'] });
const timeControls = document.createElement('div');
timeControls.className = 'monitorControls';
timeControls.innerHTML =
  '<label for="timeFormatSelect" class="settingLabel">HORA DE LA CÁPSULA</label><select id="timeFormatSelect"><option value="12h">12 horas · 04:04 p. m.</option><option value="24h">24 horas · 16:04</option></select>';
monitorControls.before(timeControls);
$('#timeFormatSelect').onchange = () =>
  savePreferences({ timeFormat: $('#timeFormatSelect').value as Preferences['timeFormat'] });
function formatClock(date: Date) {
  return date.toLocaleTimeString('es-AR', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: appearancePreferences.timeFormat === '24h' ? 'h23' : 'h12',
  });
}
window.bitaPreferences.onDisplays(showDisplayChoices);
refreshDisplayChoices();
let appearancePreferences: Preferences = {
    orbito: true,
    skin: 'classic',
    timeFormat: '12h',
    monitorId: null,
    accent: 'album',
    position: 'center',
    compact: 'music',
    songNotices: true,
    rotationSeconds: 10,
  },
  albumTint = '188,164,255';
let latestWeather: WeatherData | null = null,
  latestWeatherError = false,
  compactMedia: SpotifyState | null = null,
  compactEvents: CalendarEvent[] = [];
const orbitoActivity: import('./orbito').Activity = {
  transfer: false,
  reminders: false,
  focusing: false,
  playing: false,
  hovered: false,
  lastInteraction: Date.now(),
  happyUntil: 0,
};
const orbitoElement = document.createElement('span');
orbitoElement.id = 'orbito';
orbitoElement.setAttribute('role', 'img');
orbitoElement.innerHTML = BitaOrbito.art;
$('#compact').prepend(orbitoElement);
function renderOrbito() {
  orbitoElement.hidden = !appearancePreferences.orbito;
  orbitoElement.dataset.paused = String(document.hidden);
  if (!appearancePreferences.orbito) return;
  orbitoActivity.playing = compactMedia?.available === true && compactMedia.playing === true;
  orbitoActivity.hovered = capsuleHovered;
  const mood = BitaOrbito.mood(orbitoActivity, Date.now());
  if (orbitoElement.dataset.mood !== mood) {
    orbitoElement.dataset.mood = mood;
    orbitoElement.setAttribute('aria-label', 'Órbito · ' + BitaOrbito.labels[mood]);
  }
  $('.brand').hidden = true;
  $('#miniCover').hidden = true;
}
function setOrbitoTransfer(active: boolean, success = false) {
  orbitoActivity.transfer = active;
  if (success) orbitoActivity.happyUntil = Date.now() + 4000;
  renderOrbito();
}
for (const name of ['pointerdown', 'keydown'] as const)
  $('#island').addEventListener(name, () => {
    orbitoActivity.lastInteraction = Date.now();
    renderOrbito();
  });
const capsuleRotation = BitaRotation.createRotation();
let capsuleHovered = false,
  displayedCompactMode: CompactMode = 'music',
  previousCompactMode: CompactMode | null = null;
$('#island').addEventListener('pointerenter', () => {
  capsuleHovered = true;
  renderCompact();
});
$('#island').addEventListener('pointerleave', () => {
  capsuleHovered = false;
  renderCompact();
});
document.addEventListener('visibilitychange', () => renderCompact());
function availableCompactModes(): CompactMode[] {
  return [
    ...(compactMedia?.available ? ['music' as const] : []),
    ...(latestWeather ? ['weather' as const] : []),
    'date',
    ...(compactEvents.some(
      (e) => e.start >= Date.now() || (e.end !== undefined && e.end > Date.now()),
    )
      ? ['event' as const]
      : []),
  ];
}
const accentColors = {
  violet: '188,164,255',
  blue: '139,191,255',
  mint: '139,222,190',
  amber: '245,196,124',
};
function applyAccent() {
  document.documentElement.style.setProperty(
    '--album-rgb',
    appearancePreferences.accent === 'album'
      ? albumTint
      : accentColors[appearancePreferences.accent] || accentColors.violet,
  );
}
function showPreferences(preferences: Partial<Preferences>) {
  const next = { ...appearancePreferences, ...preferences };
  if (
    next.compact !== appearancePreferences.compact ||
    next.rotationSeconds !== appearancePreferences.rotationSeconds
  )
    capsuleRotation.reset(next.rotationSeconds * 1000);
  appearancePreferences = next;
  $('#orbitoEnabled').checked = next.orbito;
  document.documentElement.dataset.skin = next.skin;
  $('#skinSelect').value = next.skin;
  $('#timeFormatSelect').value = next.timeFormat;
  $('#clock').textContent = formatClock(new Date());
  showDisplayChoices(detectedDisplays);
  applyAccent();
  document
    .querySelectorAll<HTMLButtonElement>('[data-accent]')
    .forEach((b) =>
      b.setAttribute('aria-pressed', String(b.dataset.accent === preferences.accent)),
    );
  document
    .querySelectorAll<HTMLButtonElement>('[data-position]')
    .forEach((b) =>
      b.setAttribute('aria-pressed', String(b.dataset.position === preferences.position)),
    );
  $('#compactMode').value = appearancePreferences.compact;
  $('#rotationSettings').hidden = appearancePreferences.compact !== 'auto';
  $('#rotationSeconds').value = String(appearancePreferences.rotationSeconds);
  $('#songNotices').checked = appearancePreferences.songNotices;
  if (!appearancePreferences.songNotices) hideSongNotice();
  renderCompact();
}
$('#rotationSeconds').onchange = () =>
  savePreferences({
    rotationSeconds: Number($('#rotationSeconds').value) as Preferences['rotationSeconds'],
  });
$('#compactMode').onchange = () =>
  savePreferences({ compact: $('#compactMode').value as Preferences['compact'] });
$('#songNotices').onchange = () => savePreferences({ songNotices: $('#songNotices').checked });
function weatherIcon(condition: WeatherCondition) {
  return (
    {
      sun: '☀️',
      'partly-cloudy': '🌤️',
      cloud: '☁️',
      fog: '🌫️',
      rain: '🌧️',
      snow: '🌨️',
      storm: '⛈️',
      unknown: '🌡️',
    }[condition] || '🌡️'
  );
}
function renderCompact() {
  const paused =
    expanded ||
    capsuleHovered ||
    document.hidden ||
    !$('#songNotice').hidden ||
    !$('#volumeNotice').hidden ||
    !$('#eventNotice').hidden;
  const mode =
      appearancePreferences.compact === 'auto'
        ? capsuleRotation.step(performance.now(), availableCompactModes(), paused)
        : appearancePreferences.compact,
    media = compactMedia,
    available = media?.available === true;
  displayedCompactMode = mode;
  const title = $('#compactTrack');
  title.hidden = true;
  $('#shortDate').hidden = true;
  $('#miniCover').hidden = true;
  $('.brand').hidden = false;
  $('#compactSymbol').hidden = true;
  let tooltip = '';
  if (mode === 'music') {
    const cover =
      available &&
      typeof media.cover === 'string' &&
      /^data:image\/(jpeg|png|webp);base64,/.test(media.cover)
        ? media.cover
        : null;
    if (cover) {
      $('#miniCover').hidden = false;
      $('.brand').hidden = true;
    }
    title.hidden = !available;
    title.textContent = available ? media.title || 'Spotify' : '';
    $('#shortDate').hidden = available;
    tooltip = available
      ? [media.title, media.artist].filter(Boolean).join(' · ')
      : 'Tu bitácora del día';
  } else {
    title.hidden = false;
    if (mode === 'weather') {
      $('.brand').hidden = true;
      $('#compactSymbol').hidden = false;
      $('#compactSymbol').textContent = latestWeather ? weatherIcon(latestWeather.condition) : '🌡️';
      title.textContent = latestWeather
        ? Math.round(latestWeather.temperature) + '° · ' + latestWeather.location.split(',')[0]
        : latestWeatherError
          ? 'Clima no disponible'
          : 'Consultando clima…';
      tooltip = latestWeather
        ? latestWeather.location +
          ' · ' +
          latestWeather.description +
          ' · Consultado ' +
          new Date(latestWeather.updatedAt).toLocaleTimeString('es-AR', {
            hour: '2-digit',
            minute: '2-digit',
          })
        : 'Abrí Clima para consultar tu ubicación';
    } else if (mode === 'event') {
      const next = compactEvents.find(
        (e) => e.start >= Date.now() || (e.end !== undefined && e.end > Date.now()),
      );
      title.textContent = next
        ? (next.allDay
            ? next.start <= Date.now()
              ? 'En curso'
              : new Date(next.start).toLocaleDateString('es-AR', { day: 'numeric', month: 'short' })
            : new Date(next.start).toLocaleTimeString('es-AR', {
                hour: '2-digit',
                minute: '2-digit',
              })) +
          ' · ' +
          next.title
        : 'Sin próximos eventos';
      tooltip = next
        ? next.title + ' · ' + new Date(next.start).toLocaleString('es-AR')
        : 'Agregá un evento desde Calendario';
    } else {
      title.textContent = new Date().toLocaleDateString('es-AR', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
      });
      tooltip = new Date().toLocaleDateString('es-AR', { dateStyle: 'full' });
    }
  }
  renderOrbito();
  $('#compact').title = tooltip + ' · Clic para abrir · Rueda: volumen de Windows';
  if (
    previousCompactMode !== mode &&
    appearancePreferences.compact === 'auto' &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches
  )
    title.animate(
      [
        { opacity: 0.25, transform: 'translateY(3px)' },
        { opacity: 1, transform: 'translateY(0)' },
      ],
      { duration: 260, easing: 'ease-out' },
    );
  previousCompactMode = mode;
}
async function savePreferences(patch: Partial<Preferences> | null) {
  try {
    const result = await window.bitaPreferences.set(patch);
    if ('error' in result) throw Error(result.error);
    showPreferences(result.preferences);
    $('#preferenceStatus').textContent = 'Guardado. Así se verá Bita al volver a abrirla.';
  } catch {
    $('#preferenceStatus').textContent = 'No se pudieron guardar los cambios. Intentá otra vez.';
  }
}
function openPreferences() {
  refreshDisplayChoices();
  expand(true);
  document
    .querySelectorAll<HTMLElement>('.panel')
    .forEach((p) => (p.hidden = p.id !== 'appearance'));
  document
    .querySelectorAll<HTMLButtonElement>('[data-tab]')
    .forEach((b) => b.classList.remove('active'));
}
document
  .querySelectorAll<HTMLButtonElement>('[data-accent]')
  .forEach(
    (b) =>
      (b.onclick = () => savePreferences({ accent: b.dataset.accent as Preferences['accent'] })),
  );
document
  .querySelectorAll<HTMLButtonElement>('[data-position]')
  .forEach(
    (b) =>
      (b.onclick = () =>
        savePreferences({ position: b.dataset.position as Preferences['position'] })),
  );
$('#resetPreferences').onclick = () => savePreferences(null);
$('#appearanceBack').onclick = () => $('[data-tab="music"]').click();
window.bitaPreferences?.onOpen(openPreferences);
window.bitaPreferences
  ?.get()
  .then((result) => {
    if ('preferences' in result) showPreferences(result.preferences);
  })
  .catch(() => {});
const bitaLogo = document.createElement('img');
bitaLogo.src = 'assets/bita.svg';
bitaLogo.alt = 'Bita';
bitaLogo.className = 'bitaLogo';
$('.brand').replaceChildren(bitaLogo);
const compactSymbol = document.createElement('span');
compactSymbol.id = 'compactSymbol';
compactSymbol.hidden = true;
compactSymbol.setAttribute('aria-hidden', 'true');
$('.brand').after(compactSymbol);
let volumeDelta = 0,
  volumeBusy = false,
  volumeTimer: ReturnType<typeof setTimeout> | undefined;
$('#compact').title = 'Clic para abrir · Rueda para ajustar el volumen de Windows';
function showVolume(level: number | null) {
  hideSongNotice();
  $('#volumeNotice').hidden = false;
  clearTimeout(volumeTimer);
  const ok = typeof level === 'number' && Number.isFinite(level);
  $('#volumeLabel').textContent = ok ? 'Volumen de Windows' : 'No se pudo ajustar el volumen';
  $('#volumeLevel').hidden = !ok;
  $('#volumePercent').textContent = ok ? level + '%' : '';
  if (ok) $('#volumeLevel').value = level;
  volumeTimer = setTimeout(() => {
    $('#volumeNotice').hidden = true;
  }, 1800);
}
async function adjustVolume(delta: number) {
  volumeDelta = Math.max(-20, Math.min(20, volumeDelta + delta));
  if (volumeBusy) return;
  volumeBusy = true;
  try {
    while (volumeDelta) {
      const change = volumeDelta;
      volumeDelta = 0;
      try {
        showVolume(await window.bitaAudio.adjust(change));
      } catch {
        showVolume(null);
      }
    }
  } finally {
    volumeBusy = false;
  }
}
$('#compact').addEventListener(
  'wheel',
  (e) => {
    if (!e.deltaY || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    adjustVolume(e.deltaY < 0 ? 2 : -2);
  },
  { passive: false },
);
$('#compact').addEventListener('keydown', (e) => {
  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
    e.preventDefault();
    adjustVolume(e.key === 'ArrowUp' ? 2 : -2);
  }
});
$('#music .controls').after($('#musicProgressTemplate').content.cloneNode(true));
const focusBadge = document.createElement('span');
focusBadge.id = 'focusBadge';
focusBadge.hidden = true;
focusBadge.title = 'Temporizador · Ver en Enfoque';
$('#clock').after(focusBadge);
function showFocus(state: FocusState) {
  if (orbitoActivity.focusing && state.remaining === 0)
    orbitoActivity.happyUntil = Date.now() + 4000;
  orbitoActivity.focusing = state.running && state.mode === 'focus';
  renderOrbito();
  const labels = { focus: 'Concentración', short: 'Descanso corto', long: 'Descanso largo' };
  $('#focusTime').textContent = formatTime(state.remaining);
  $('#focusLabel').textContent = labels[state.mode];
  $('#focusToggle').textContent = state.running
    ? 'Pausar'
    : state.remaining === 0
      ? 'Otra sesión'
      : state.remaining < state.duration
        ? 'Continuar'
        : 'Comenzar';
  $('#focusHint').textContent =
    state.remaining === 0
      ? 'Sesión completada. Elegí cómo seguir.'
      : state.running
        ? 'El tiempo sigue aunque contraigas Bita.'
        : state.remaining < state.duration
          ? 'En pausa. Seguí cuando quieras.'
          : 'Un momento para una sola cosa.';
  $('#focusRing').style.setProperty(
    '--focus-angle',
    360 * (1 - state.remaining / state.duration) + 'deg',
  );
  document
    .querySelectorAll<HTMLButtonElement>('[data-focus]')
    .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.focus === state.mode)));
  focusBadge.hidden = !state.running && state.remaining === state.duration;
  focusBadge.textContent =
    state.remaining === 0 ? '✓' : (state.running ? '◷ ' : 'Ⅱ ') + formatTime(state.remaining);
}
async function focusCommand(action: FocusAction) {
  try {
    showFocus(await window.bitaFocus.command(action));
  } catch {
    $('#focusHint').textContent = 'No se pudo actualizar el temporizador. Intentá nuevamente.';
  }
}
document
  .querySelectorAll<HTMLButtonElement>('[data-focus]')
  .forEach((b) => (b.onclick = () => focusCommand(b.dataset.focus as import('./types').FocusMode)));
$('#focusToggle').onclick = () => focusCommand('toggle');
$('#focusReset').onclick = () => focusCommand('reset');
focusBadge.onclick = (e) => {
  e.stopPropagation();
  expand(true);
  $('[data-tab="focus"]').click();
};
window.bitaFocus?.subscribe(showFocus);
window.bitaFocus?.onOpen(() => {
  $('[data-tab="focus"]').click();
});
focusCommand('get');
let songTimeline: {
    duration: number;
    position: number;
    playing: boolean;
    rate: number;
    sampledAt: number;
  } | null = null,
  seekPreview: number | null = null,
  seekBusy = false,
  currentMedia: SpotifyState | null = null;
function formatTime(seconds: number) {
  const n = Math.max(0, Math.floor(seconds));
  return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
}
function renderSongProgress(now = Date.now()) {
  if (!songTimeline) {
    $('#musicProgress').hidden = true;
    return;
  }
  const t = songTimeline;
  const position =
    seekPreview ??
    Math.min(
      t.duration,
      Math.max(0, t.position + (t.playing ? (Math.max(0, now - t.sampledAt) / 1000) * t.rate : 0)),
    );
  $('#musicProgress').hidden = false;
  $('#songProgress').max = String(t.duration);
  $('#songProgress').value = String(position);
  $('#songProgress').disabled = seekBusy || currentMedia?.canSeek !== true;
  $('#songProgress').style.setProperty(
    '--progress',
    Math.min(100, (position / t.duration) * 100) + '%',
  );
  $('#songProgress').setAttribute(
    'aria-valuetext',
    formatTime(position) + ' de ' + formatTime(t.duration),
  );
  $('#elapsedTime').textContent = formatTime(position);
  $('#durationTime').textContent = formatTime(t.duration);
}
$('#songProgress').addEventListener('input', () => {
  seekPreview = Number($('#songProgress').value);
  renderSongProgress();
});
$('#songProgress').addEventListener('change', async () => {
  if (!songTimeline || seekBusy || !currentMedia?.canSeek) return;
  const position = Number($('#songProgress').value),
    title = currentMedia.title || '',
    artist = currentMedia.artist || '';
  seekPreview = position;
  seekBusy = true;
  renderSongProgress();
  try {
    const ok = await window.isla.seek({ position, title, artist });
    if (!ok) $('#mediaStatus').textContent = 'No se pudo cambiar la posición de esta canción.';
    else {
      const state = await window.isla.spotify();
      showSpotify(state);
    }
  } catch {
    $('#mediaStatus').textContent = 'No se pudo cambiar la posición.';
  } finally {
    seekBusy = false;
    seekPreview = null;
    renderSongProgress();
  }
});
setInterval(() => {
  if (expanded && !$('#music').hidden) renderSongProgress();
}, 250);
new ResizeObserver(() =>
  window.isla?.resize(Math.ceil($('#island').getBoundingClientRect().height) + 14),
).observe($('#island'));
function expand(value: boolean) {
  hideSongNotice();
  clearTimeout(volumeTimer);
  $('#volumeNotice').hidden = true;
  expanded = value;
  $('#expanded').hidden = !value;
  $('#compact').setAttribute('aria-expanded', String(value));
  window.isla?.expand(value);
  renderEventNotice();
  renderCompact();
}
window.isla?.onCollapse(() => expand(false));
window.isla?.onOpen(() => expand(true));
$('#options').onclick = () => window.isla?.options();
$('#island').addEventListener('contextmenu', (e) => {
  e.preventDefault();
  window.isla?.options();
});
document.addEventListener('pointerdown', (e) => {
  if (expanded && e.target instanceof Node && !$('#island').contains(e.target)) expand(false);
});
$('#compact').onclick = () => {
  const mode = displayedCompactMode,
    opening = !expanded;
  expand(opening);
  if (opening) {
    const tab = { music: 'music', weather: 'weather', date: 'calendar', event: 'calendar' }[mode];
    $('[data-tab="' + tab + '"]').click();
  }
};
$('#close').onclick = () => expand(false);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') expand(false);
});
$('#quit').onclick = () => window.isla?.quit();
function tick() {
  const now = new Date();
  $('#clock').textContent = formatClock(now);
  $('#shortDate').textContent = now.toLocaleDateString('es-AR', { day: 'numeric', month: 'short' });
  renderCompact();
}
tick();
setInterval(tick, 1000);
let calendarEvents: CalendarEvent[] = [],
  selectedDate = new Date(),
  editingEvent: string | null = null;
let eventReminders: CalendarEvent[] = [],
  activeReminderId: string | null = null,
  acknowledgingReminder = false;
function updateEventReminders(events: CalendarEvent[]) {
  eventReminders = events.filter((event) => event.reminderPending === true);
  if (!eventReminders.some((event) => event.id === activeReminderId))
    activeReminderId = eventReminders[0]?.id || null;
  renderEventNotice();
}
function renderEventNotice() {
  orbitoActivity.reminders = eventReminders.length > 0;
  renderOrbito();
  const event = eventReminders.find((event) => event.id === activeReminderId);
  $('#eventNotice').hidden = expanded || !event;
  if (!event) return;
  $('#eventNoticeCount').textContent =
    eventReminders.length === 1
      ? 'RECORDATORIO'
      : eventReminders.length + ' RECORDATORIOS PENDIENTES';
  $('#eventNoticeTitle').textContent = event.title;
  $('#eventNoticeTime').textContent = event.allDay
    ? 'Todo el día · ' + eventRangeLabel(event)
    : new Date(event.start).toLocaleString('es-AR', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      });
  if (!expanded) hideSongNotice();
}
async function acknowledgeEventReminder(open: boolean) {
  const event = eventReminders.find((event) => event.id === activeReminderId);
  if (!event || acknowledgingReminder) return;
  acknowledgingReminder = true;
  $('#dismissEventNotice').disabled = true;
  $('#openEventNotice').disabled = true;
  try {
    const result = await window.bitaCalendar.command('acknowledge', event.id);
    if ('error' in result) throw Error(result.error);
    calendarEvents = result.events;
    updateEventReminders(result.reminders || calendarEvents);
    calendar();
    $('#eventNoticeStatus').textContent = '';
    if (open) {
      selectedDate = new Date(event.start);
      view = new Date(event.start);
      closeEvent();
      calendar();
      expand(true);
      $('[data-tab="calendar"]').click();
    }
  } catch {
    $('#eventNoticeStatus').textContent = 'No se pudo guardar. Volvé a intentar.';
  } finally {
    acknowledgingReminder = false;
    $('#dismissEventNotice').disabled = false;
    $('#openEventNotice').disabled = false;
  }
}
$('#dismissEventNotice').onclick = () => acknowledgeEventReminder(false);
$('#openEventNotice').onclick = () => acknowledgeEventReminder(true);
window.bitaCalendar?.onReminders(updateEventReminders);
const agendaError = document.createElement('p');
agendaError.id = 'agendaError';
agendaError.setAttribute('role', 'alert');
$('#agenda').append(agendaError);
const holidayYears = new Map<number, import('./types').HolidayYear>();
function acceptHolidayYear(state: import('./types').HolidayYear) {
  const previous = holidayYears.get(state.year);
  if (previous?.updatedAt && (state.updatedAt || 0) < previous.updatedAt) return;
  holidayYears.set(state.year, state);
  if (view.getFullYear() === state.year) calendar();
}
async function requestHolidayYear(year: number, force = false) {
  if (!holidayYears.has(year))
    holidayYears.set(year, {
      year,
      holidays: [],
      updatedAt: null,
      source: 'Argentina.gob.ar',
      provisional: false,
      loading: true,
      stale: true,
    });
  try {
    const response = await window.bitaCalendar.holidays(year, force);
    // A valid calendar can contain a warning, or an undefined error property
    // preserved by IPC. Only a response without calendar data is a fatal error.
    if (!('holidays' in response)) throw Error(response.error);
    acceptHolidayYear(response);
  } catch {
    const state = holidayYears.get(year)!;
    acceptHolidayYear({
      ...state,
      loading: false,
      error: 'No se pudieron consultar los feriados. Volvé a intentar.',
    });
  }
}
function renderHolidayStatus() {
  const state = holidayYears.get(view.getFullYear());
  $('#holidaysRefresh').disabled = state?.loading === true;
  $('#holidayStatus').textContent = state?.loading
    ? 'Actualizando feriados…'
    : state?.error
      ? state.updatedAt
        ? 'Feriados guardados · sin actualizar'
        : 'Feriados no disponibles · reintentará'
      : state?.provisional
        ? 'Fechas de referencia · ' + state.year
        : state?.updatedAt
          ? 'Feriados AR · actualizado ' + new Date(state.updatedAt).toLocaleDateString('es-AR')
          : 'Feriados de Argentina';
  $('#holidayStatus').title =
    state?.error ||
    (state?.source || 'Argentina.gob.ar') +
      (state?.provisional
        ? ' · Calendario de referencia: los traslados y días turísticos pueden actualizarse.'
        : ' · Calendario nacional. Actualización automática cada 24 horas.');
}
$('#holidaysRefresh').onclick = () => {
  void requestHolidayYear(view.getFullYear(), true);
};
window.bitaCalendar.onHolidays(acceptHolidayYear);
setInterval(() => {
  void requestHolidayYear(view.getFullYear());
}, 300000);
function dateKey(date: Date) {
  return (
    date.getFullYear() +
    '-' +
    String(date.getMonth() + 1).padStart(2, '0') +
    '-' +
    String(date.getDate()).padStart(2, '0')
  );
}
function calendar() {
  const y = view.getFullYear(),
    m = view.getMonth(),
    now = new Date();
  $('#month').textContent = view.toLocaleDateString('es-AR', { month: 'long', year: 'numeric' });
  if (!holidayYears.has(y)) void requestHolidayYear(y);
  renderHolidayStatus();
  $('#days').replaceChildren();
  const monthFrom = new Date(y, m, 1).getTime(),
    monthTo = new Date(y, m + 1, 1).getTime() - 1;
  const monthEvents = calendarEvents.flatMap((event) =>
    BitaRecurrence.occurrencesBetween(event, monthFrom, monthTo),
  );
  const ranges = monthEvents
    .filter((event) => {
      if (!event.allDay || event.end === undefined) return false;
      const nextDay = new Date(event.start);
      nextDay.setDate(nextDay.getDate() + 1);
      return event.end > nextDay.getTime();
    })
    .sort((a, b) => a.start - b.start || a.id.localeCompare(b.id));
  const rangeIncludes = (event: CalendarEvent, date: Date) =>
    event.start < new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1).getTime() &&
    event.end !== undefined &&
    event.end > date.getTime();
  const selectedRange = ranges.find((event) =>
    rangeIncludes(
      event,
      new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate()),
    ),
  );
  const rangeForDate = (date: Date) =>
    selectedRange && rangeIncludes(selectedRange, date)
      ? selectedRange
      : ranges.find((event) => rangeIncludes(event, date));
  $('#rangeLegend').hidden = ranges.length === 0;
  const offset = (new Date(y, m, 1).getDay() + 6) % 7;
  for (let i = 0; i < offset; i++) $('#days').append(document.createElement('span'));
  for (let d = 1; d <= new Date(y, m + 1, 0).getDate(); d++) {
    const date = new Date(y, m, d),
      key = dateKey(date),
      cell = document.createElement('button');
    cell.type = 'button';
    cell.textContent = String(d);
    cell.setAttribute('aria-label', date.toLocaleDateString('es-AR', { dateStyle: 'full' }));
    cell.setAttribute('aria-pressed', String(key === dateKey(selectedDate)));
    const holidays = holidayYears.get(y)?.holidays.filter((holiday) => holiday.date === key) || [];
    if (holidays.length) {
      const national = holidays.some((holiday) => holiday.kind === 'holiday');
      cell.classList.add(national ? 'isHoliday' : 'isNonWorking');
      cell.title = holidays.map((holiday) => holiday.detail + ': ' + holiday.name).join(' · ');
      cell.setAttribute('aria-label', cell.getAttribute('aria-label') + ' · ' + cell.title);
    }
    if (key === dateKey(now)) cell.classList.add('today');
    if (
      monthEvents.some((e) =>
        e.allDay && e.end !== undefined
          ? e.start < new Date(y, m, d + 1).getTime() && e.end > date.getTime()
          : dateKey(new Date(e.start)) === key,
      )
    )
      cell.classList.add('hasEvent');
    const range = rangeForDate(date);
    if (range) {
      cell.classList.add('hasRange');
      cell.dataset.rangeId = range.id;
      const previous = new Date(y, m, d - 1),
        next = new Date(y, m, d + 1);
      if (d === 1 || date.getDay() === 1 || rangeForDate(previous)?.id !== range.id)
        cell.classList.add('rangeStart');
      if (
        d === new Date(y, m + 1, 0).getDate() ||
        date.getDay() === 0 ||
        rangeForDate(next)?.id !== range.id
      )
        cell.classList.add('rangeEnd');
      const details = ranges
        .filter((event) => rangeIncludes(event, date))
        .map((event) => event.title + ' · ' + eventRangeLabel(event))
        .join(' / ');
      cell.title = [cell.title, 'Evento de varios días: ' + details].filter(Boolean).join(' · ');
      cell.setAttribute(
        'aria-label',
        cell.getAttribute('aria-label') + ' · Evento de varios días: ' + details,
      );
      if (
        monthEvents.some(
          (event) =>
            event.id !== range.id &&
            (event.allDay ? rangeIncludes(event, date) : dateKey(new Date(event.start)) === key),
        )
      )
        cell.classList.add('hasExtraEvent');
    }
    cell.onclick = () => {
      selectedDate = date;
      calendar();
    };
    $('#days').append(cell);
  }
  renderAgenda();
}
function eventRangeLabel(event: CalendarEvent) {
  if (!event.allDay || event.end === undefined) return '';
  const last = new Date(event.end);
  last.setDate(last.getDate() - 1);
  const first = new Date(event.start);
  const options: Intl.DateTimeFormatOptions = {
    day: 'numeric',
    month: 'short',
    ...(first.getFullYear() !== last.getFullYear() ? { year: 'numeric' } : {}),
  };
  return dateKey(first) === dateKey(last)
    ? first.toLocaleDateString('es-AR', options)
    : first.toLocaleDateString('es-AR', options) +
        ' – ' +
        last.toLocaleDateString('es-AR', options);
}
function renderAgenda() {
  compactEvents = calendarEvents
    .map((event) => BitaRecurrence.nextOccurrence(event, Date.now()))
    .filter((event) => event !== null)
    .sort((a, b) => a.start - b.start);
  renderCompact();
  $('#agendaDate').textContent = selectedDate.toLocaleDateString('es-AR', {
    day: 'numeric',
    month: 'short',
  });
  const next = compactEvents[0];
  $('#nextEvent').textContent = next
    ? (next.allDay && next.start <= Date.now() ? 'En curso: ' : 'Próximo: ') +
      next.title +
      ' · ' +
      (next.allDay
        ? eventRangeLabel(next)
        : new Date(next.start).toLocaleString('es-AR', {
            day: 'numeric',
            month: 'short',
            hour: '2-digit',
            minute: '2-digit',
          }))
    : 'Sin próximos eventos.';
  const from = new Date(
      selectedDate.getFullYear(),
      selectedDate.getMonth(),
      selectedDate.getDate(),
    ).getTime(),
    to =
      new Date(
        selectedDate.getFullYear(),
        selectedDate.getMonth(),
        selectedDate.getDate() + 1,
      ).getTime() - 1;
  const holidayDetails = $('#holidayDetails');
  holidayDetails.replaceChildren();
  const holidayState = holidayYears.get(selectedDate.getFullYear());
  for (const holiday of holidayState?.holidays.filter(
    (holiday) => holiday.date === dateKey(selectedDate),
  ) || []) {
    const row = document.createElement('div');
    row.className = 'holidayRow';
    const title = document.createElement('strong');
    title.textContent = (holiday.kind === 'holiday' ? '◆ ' : '◇ ') + holiday.name;
    const detail = document.createElement('small');
    detail.textContent = holiday.detail + (holidayState?.provisional ? ' · Referencia' : '');
    row.append(title, detail);
    holidayDetails.append(row);
  }
  const list = $('#eventList');
  list.replaceChildren();
  const day = calendarEvents
    .flatMap((event) => BitaRecurrence.occurrencesBetween(event, from, to))
    .sort((a, b) => a.start - b.start);
  if (!day.length) {
    const empty = document.createElement('p');
    empty.textContent = 'Sin eventos para este día.';
    list.append(empty);
  }
  for (const event of day) {
    const recurring = event.recurrence && event.recurrence !== 'none';
    const row = document.createElement('div');
    row.className = 'eventRow';
    const text = document.createElement('button');
    text.className = 'eventText';
    text.title = recurring
      ? 'Editar toda la serie · ' + BitaRecurrence.labels[event.recurrence!]
      : 'Editar evento';
    const time = document.createElement('span');
    time.textContent = event.allDay
      ? 'Todo el día'
      : new Date(event.start).toLocaleTimeString('es-AR', {
          hour: '2-digit',
          minute: '2-digit',
        });
    const title = document.createElement('strong');
    title.textContent = event.title;
    text.append(time, title);
    if (event.allDay) {
      text.title = 'Editar todo el evento · ' + eventRangeLabel(event);
      const tag = document.createElement('small');
      tag.className = 'eventRangeTag';
      tag.textContent = eventRangeLabel(event);
      text.append(tag);
    }
    if (recurring) {
      const tag = document.createElement('small');
      tag.className = 'eventRepeatTag';
      tag.textContent =
        event.recurrence === 'weekdays'
          ? 'Lun–vie'
          : event.recurrence === 'monthly'
            ? 'Mensual'
            : event.recurrence === 'weekly'
              ? 'Semanal'
              : 'Diario';
      text.append(tag);
    }
    text.onclick = () => openEvent(event);
    const remove = document.createElement('button');
    remove.className = 'deleteEvent' + (recurring ? ' deleteSeries' : '');
    remove.type = 'button';
    remove.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5m4-5v5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    remove.title = recurring ? 'Eliminar toda la serie' : 'Eliminar evento';
    remove.setAttribute(
      'aria-label',
      (recurring ? 'Eliminar toda la serie: ' : 'Eliminar ') + event.title,
    );
    if (event.allDay) remove.title = 'Eliminar todo el rango · ' + eventRangeLabel(event);
    remove.onclick = async () => {
      if (await calendarCommand('remove', event.id)) $('#undoEvent').hidden = false;
    };
    row.append(text, remove);
    list.append(row);
  }
}
async function calendarCommand(action: CalendarAction, data?: CalendarInput | string) {
  $('#eventError').textContent = '';
  agendaError.textContent = '';
  try {
    const result = await window.bitaCalendar.command(action, data);
    if ('error' in result) throw Error(result.error);
    calendarEvents = result.events;
    updateEventReminders(result.reminders || calendarEvents);
    calendar();
    return true;
  } catch (error) {
    ($('#eventForm').hidden ? agendaError : $('#eventError')).textContent = errorMessage(error);
    return false;
  }
}
function openEvent(event: CalendarEvent | null = null) {
  const recurring = event?.recurrence && event.recurrence !== 'none';
  editingEvent = event?.seriesId || event?.id || null;
  $('#eventFormTitle').textContent = recurring
    ? 'Editar serie'
    : event
      ? 'Editar evento'
      : 'Nuevo evento';
  $('#saveEvent').textContent = recurring ? 'Guardar serie' : 'Guardar';
  $('#eventTitle').value = event?.title || '';
  const start = event
    ? new Date(event.seriesStart ?? event.start)
    : new Date(
        selectedDate.getFullYear(),
        selectedDate.getMonth(),
        selectedDate.getDate(),
        new Date().getHours() + 1,
        0,
      );
  $('#eventDate').value = dateKey(start);
  $('#eventAllDay').checked = event?.allDay === true;
  const lastDay = new Date(event?.end ?? start.getTime());
  if (event?.end !== undefined) lastDay.setDate(lastDay.getDate() - 1);
  $('#eventEndDate').value = dateKey(lastDay);
  $('#eventTime').value =
    String(start.getHours()).padStart(2, '0') + ':' + String(start.getMinutes()).padStart(2, '0');
  $('#eventReminder').value = String(event?.reminderMinutes ?? 10);
  $('#eventRecurrence').value = event?.recurrence || 'none';
  syncEventRange();
  $('#eventError').textContent = '';
  $('#eventForm').hidden = false;
  $('#calendarMonth').hidden = true;
  $('#agenda').hidden = true;
  $('#eventTitle').focus();
}
function closeEvent() {
  $('#eventForm').hidden = true;
  $('#calendarMonth').hidden = false;
  $('#agenda').hidden = false;
  editingEvent = null;
}
$('#newEvent').onclick = () => openEvent();
$('#cancelEvent').onclick = closeEvent;
$('#eventForm').onsubmit = async (e) => {
  e.preventDefault();
  const button = $('#saveEvent');
  button.disabled = true;
  try {
    const allDay = $('#eventAllDay').checked;
    const start = new Date(
      $('#eventDate').value + (allDay ? 'T00:00:00' : 'T' + $('#eventTime').value),
    ).getTime();
    const end = new Date($('#eventEndDate').value + 'T00:00:00');
    end.setDate(end.getDate() + 1);
    if (
      await calendarCommand('upsert', {
        id: editingEvent,
        title: $('#eventTitle').value,
        start,
        ...(allDay ? { allDay: true, end: end.getTime() } : {}),
        recurrence: $('#eventRecurrence').value as import('./types').RecurrenceRule,
        reminderMinutes: Number($('#eventReminder').value),
      })
    ) {
      selectedDate = new Date(start);
      view = new Date(start);
      closeEvent();
      calendar();
    }
  } finally {
    button.disabled = false;
  }
};
$('#undoEvent').onclick = async () => {
  if (await calendarCommand('undo')) $('#undoEvent').hidden = true;
};
window.bitaCalendar?.onOpen((start) => {
  selectedDate = new Date(start);
  view = new Date(start);
  closeEvent();
  calendar();
  $('[data-tab="calendar"]').click();
});
$('#prev').onclick = () => {
  view = new Date(view.getFullYear(), view.getMonth() - 1, 1);
  selectedDate = new Date(view);
  calendar();
};
$('#next').onclick = () => {
  view = new Date(view.getFullYear(), view.getMonth() + 1, 1);
  selectedDate = new Date(view);
  calendar();
};
$('#today').onclick = () => {
  view = new Date();
  selectedDate = new Date();
  calendar();
};
calendar();
calendarCommand('list');
setInterval(renderAgenda, 30000);
document.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach(
  (b) =>
    (b.onclick = () => {
      document
        .querySelectorAll<HTMLButtonElement>('[data-tab]')
        .forEach((x) => x.classList.toggle('active', x === b));
      document
        .querySelectorAll<HTMLElement>('.panel')
        .forEach((p) => (p.hidden = p.id !== b.dataset.tab));
    }),
);
let mediaBusy = false,
  previousSong: string | null = null,
  noticeTimer: ReturnType<typeof setTimeout> | undefined,
  albumCover: string | null = null,
  albumVersion = 0;
function hideSongNotice() {
  clearTimeout(noticeTimer);
  $('#songNotice').hidden = true;
}
function showSongNotice(state: { title?: string; artist?: string }, cover: string | null) {
  if (!$('#eventNotice').hidden) return;
  if (!appearancePreferences.songNotices) return;
  if (!$('#volumeNotice').hidden) return;
  $('#noticeTitle').textContent = state.title || 'Spotify';
  $('#noticeArtist').textContent = state.artist || '';
  $('#noticeCover').hidden = !cover;
  $('#noticeArt').hidden = !!cover;
  if (cover) $('#noticeCover').src = cover;
  else $('#noticeCover').removeAttribute('src');
  $('#songNotice').hidden = false;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(hideSongNotice, 4500);
}
$('#songNotice').onclick = () => {
  expand(true);
  $('[data-tab="music"]').click();
};
function tintAlbum(cover: string | null) {
  if (cover === albumCover) return;
  albumCover = cover;
  const version = ++albumVersion;
  albumTint = '188,164,255';
  applyAccent();
  if (!cover) return;
  const image = new Image();
  image.onload = () => {
    if (version !== albumVersion) return;
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 24;
      canvas.height = 24;
      const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
      ctx.drawImage(image, 0, 0, 24, 24);
      const pixels = ctx.getImageData(0, 0, 24, 24).data,
        buckets = new Map<string, { r: number; g: number; b: number; n: number; score: number }>();
      for (let i = 0; i < pixels.length; i += 4) {
        const r = pixels[i],
          g = pixels[i + 1],
          b = pixels[i + 2],
          max = Math.max(r, g, b),
          min = Math.min(r, g, b);
        if (pixels[i + 3] < 128 || max < 45 || min > 225) continue;
        const key = [r >> 5, g >> 5, b >> 5].join(',');
        const bucket = buckets.get(key) || { r: 0, g: 0, b: 0, n: 0, score: 0 };
        bucket.r += r;
        bucket.g += g;
        bucket.b += b;
        bucket.n++;
        bucket.score += 1 + (max - min) / 100;
        buckets.set(key, bucket);
      }
      const best = [...buckets.values()].sort((a, b) => b.score - a.score)[0];
      if (!best) return;
      const color = [best.r, best.g, best.b].map((c) => Math.round((c / best.n) * 0.7 + 255 * 0.3));
      albumTint = color.join(',');
      applyAccent();
    } catch {}
  };
  image.src = cover;
}
function showSpotify(state: SpotifyState) {
  const available = state?.available === true;
  compactMedia = state;
  if (!available || currentMedia?.title !== state.title || currentMedia?.artist !== state.artist)
    seekPreview = null;
  currentMedia = state;
  songTimeline =
    available &&
    typeof state.duration === 'number' &&
    Number.isFinite(state.duration) &&
    state.duration > 0 &&
    typeof state.position === 'number' &&
    Number.isFinite(state.position)
      ? {
          duration: state.duration,
          position: state.position,
          playing: state.playing === true,
          rate: typeof state.rate === 'number' && Number.isFinite(state.rate) ? state.rate : 1,
          sampledAt:
            typeof state.sampledAt === 'number' && Number.isFinite(state.sampledAt)
              ? state.sampledAt
              : Date.now(),
        }
      : null;
  renderSongProgress();
  $('#trackTitle').textContent = available
    ? state.title || 'Spotify'
    : state?.error
      ? 'No pudimos conectar'
      : 'Abrí Spotify';
  $('#trackArtist').textContent = available
    ? state.artist || 'Artista desconocido'
    : 'Reproducí una canción en la app de Windows';
  $('#mediaStatus').textContent = available
    ? state.playing
      ? 'Spotify · Reproduciendo'
      : 'Spotify · En pausa'
    : state?.error
      ? 'Reintentando la conexión…'
      : 'Esperando a Spotify';
  const play = $('[data-media="play"]');
  play.querySelector('.iconPlay')!.toggleAttribute('hidden', !!state.playing);
  play.querySelector('.iconPause')!.toggleAttribute('hidden', !state.playing);
  play.setAttribute('aria-label', state?.playing ? 'Pausar' : 'Reproducir');
  play.title = state?.playing ? 'Pausar' : 'Reproducir';
  document
    .querySelectorAll<HTMLButtonElement>('[data-media]')
    .forEach((b) => (b.disabled = !available || mediaBusy));
  const cover =
    available &&
    typeof state.cover === 'string' &&
    /^data:image\/(jpeg|png|webp);base64,/.test(state.cover)
      ? state.cover
      : null;
  if (available) {
    const song = JSON.stringify([state.title, state.artist]);
    if (previousSong !== null && previousSong !== song && state.playing && !expanded)
      showSongNotice(state, cover);
    previousSong = song;
    tintAlbum(cover);
  } else if (!state?.error) {
    previousSong = null;
    hideSongNotice();
    tintAlbum(null);
  }
  for (const id of ['#cover', '#miniCover'] as const) {
    const img = $(id);
    img.hidden = !cover;
    if (cover) {
      if (img.getAttribute('src') !== cover) img.src = cover;
    } else img.removeAttribute('src');
  }
  $('#artFallback').hidden = !!cover;
  $('.brand').hidden = !!cover;
  $('#compactTrack').hidden = !available;
  $('#compactTrack').textContent = available ? state.title || 'Spotify' : '';
  $('#shortDate').hidden = available;
  renderCompact();
}
async function pollSpotify() {
  try {
    if (window.isla?.spotify) showSpotify(await window.isla.spotify());
  } catch {
    showSpotify({ available: false, error: true });
  } finally {
    setTimeout(pollSpotify, 2500);
  }
}
pollSpotify();
document.querySelectorAll<HTMLButtonElement>('[data-media]').forEach(
  (b) =>
    (b.onclick = async () => {
      mediaBusy = true;
      document
        .querySelectorAll<HTMLButtonElement>('[data-media]')
        .forEach((x) => (x.disabled = true));
      try {
        const ok = await window.isla?.media(b.dataset.media as import('./types').MediaAction);
        if (!ok) $('#mediaStatus').textContent = 'Spotify no pudo ejecutar el control.';
        else if (window.isla?.spotify) showSpotify(await window.isla.spotify());
      } finally {
        mediaBusy = false;
        document
          .querySelectorAll<HTMLButtonElement>('[data-media]')
          .forEach((x) => (x.disabled = false));
      }
    }),
);
let weatherRequest = 0;
async function weather(city: string | null) {
  const request = ++weatherRequest;
  clearTimeout(weatherTimer);
  const box = $('#weatherResult');
  box.textContent = 'Buscando clima…';
  $('#weatherSource').textContent = 'Consultando servicios meteorológicos';
  try {
    const data = await window.isla.weather(city);
    if (request !== weatherRequest) return;
    if ('error' in data) {
      box.textContent = data.error;
      latestWeatherError = true;
      renderCompact();
      weatherTimer = setTimeout(() => weather(city), 5 * 60 * 1000);
      return;
    }
    box.replaceChildren();
    const title = document.createElement('h3');
    title.textContent = data.location;
    const temp = document.createElement('h2');
    temp.className = 'weatherTemperature';
    const icon = document.createElement('span');
    icon.className = 'weatherIcon';
    icon.setAttribute('aria-hidden', 'true');
    icon.textContent = weatherIcon(data.condition);
    const degrees = document.createElement('span');
    degrees.textContent = Math.round(data.temperature) + ' °C';
    temp.append(icon, degrees);
    const desc = document.createElement('p');
    desc.textContent = data.description;
    box.append(title, temp, desc);
    latestWeather = data;
    latestWeatherError = false;
    renderCompact();
    $('#weatherSource').textContent =
      (city === null ? 'Ubicación aproximada · ' : '') +
      data.provider +
      ' · ' +
      new Date(data.updatedAt).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });
    if (city !== null) localStorage.setItem('isla-city', city);
    weatherTimer = setTimeout(() => weather(city), 30 * 60 * 1000);
  } catch {
    if (request !== weatherRequest) return;
    box.textContent = 'No pudimos consultar el clima. Reintentaremos en unos minutos.';
    latestWeatherError = true;
    renderCompact();
    weatherTimer = setTimeout(() => weather(city), 5 * 60 * 1000);
  }
}
function setLocationMode(automatic: boolean) {
  localStorage.setItem('isla-location-mode', automatic ? 'auto' : 'manual');
  $('#locate').setAttribute('aria-pressed', String(automatic));
  $('#locate').textContent = automatic ? '◎ Ubicación automática activa' : '◎ Usar mi ubicación';
}
$('#cityForm').onsubmit = (e) => {
  e.preventDefault();
  const city = $('#city').value.trim();
  if (city) {
    setLocationMode(false);
    weather(city);
  }
};
$('#locate').onclick = () => {
  setLocationMode(true);
  weather(null);
};
const saved = localStorage.getItem('isla-city');
const manual = localStorage.getItem('isla-location-mode') === 'manual' && saved;
if (saved) $('#city').value = saved;
setLocationMode(!manual);
weather(manual ? saved : null);
