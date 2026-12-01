let journalDay = dateKey(new Date()),
  journalRevision = 0,
  journalLoadToken = 0,
  journalEntries: JournalEntry[] = [],
  journalSelectedId: string | null = null;
function journalHistory(dates: JournalState['dates']) {
  const select = $('#journalHistory');
  select.replaceChildren();
  const empty = document.createElement('option');
  empty.value = '';
  empty.textContent = 'Días con notas…';
  select.append(empty);
  for (const { day, count } of dates) {
    const option = document.createElement('option');
    option.value = day;
    option.textContent =
      new Date(day + 'T12:00:00').toLocaleDateString('es-AR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }) +
      ' · ' +
      count +
      (count === 1 ? ' nota' : ' notas');
    select.append(option);
  }
}
function journalCount() {
  $('#journalCount').textContent =
    $('#journalText').value.length.toLocaleString('es-AR') + ' / 10.000';
}
function renderJournalList() {
  $('#journalNoteCount').textContent =
    journalEntries.length + (journalEntries.length === 1 ? ' nota' : ' notas');
  const list = $('#journalNoteList');
  list.replaceChildren();
  for (const note of journalEntries) {
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-pressed', String(note.id === journalSelectedId));
    const time = document.createElement('span');
    time.textContent =
      note.createdAt === null
        ? 'Anterior'
        : new Date(note.createdAt).toLocaleTimeString('es-AR', {
            hour: '2-digit',
            minute: '2-digit',
          });
    const title = document.createElement('strong');
    title.textContent = note.title.trim() || 'Sin título';
    button.append(time, title);
    button.onclick = () => selectJournalNote(note.id);
    list.append(button);
  }
}
function selectJournalNote(id: string | null | undefined) {
  const note = journalEntries.find((note) => note.id === id);
  journalSelectedId = note?.id || null;
  journalRevision = note?.revision || 0;
  $('#journalEditor').hidden = !note;
  $('#journalEmpty').hidden = !!note;
  $('#journalTitle').value = note?.title || '';
  $('#journalText').value = note?.text || '';
  $('#journalTitle').disabled = !note;
  $('#journalText').disabled = !note;
  $('#journalRetry').hidden = true;
  $('#journalStatus').textContent = note
    ? note.pending
      ? 'Guardando…'
      : 'Guardado en esta PC'
    : 'Creá una nota para este día.';
  journalCount();
  renderJournalList();
}
function showJournalDay(result: JournalState, id?: string | null) {
  journalEntries = result.notes;
  journalHistory(result.dates);
  $('#journalUndo').hidden = !result.canUndo;
  selectJournalNote(id || journalEntries[0]?.id);
}
async function openJournalDay(day: string) {
  const token = ++journalLoadToken;
  journalDay = day;
  $('#journalDate').value = day;
  $('#journalTitle').disabled = true;
  $('#journalText').disabled = true;
  $('#journalNew').disabled = true;
  $('#journalStatus').textContent = 'Cargando…';
  $('#journalRetry').hidden = true;
  try {
    const result = await window.bitaJournal.get(day);
    if (token !== journalLoadToken) return;
    if ('error' in result) throw Error(result.error);
    showJournalDay(result);
    $('#journalNew').disabled = false;
  } catch (error) {
    if (token !== journalLoadToken) return;
    $('#journalStatus').textContent = errorMessage(error) || 'No pudimos cargar las notas.';
    $('#journalRetry').hidden = false;
  }
}
async function createJournalNote() {
  const day = journalDay,
    token = journalLoadToken;
  $('#journalNew').disabled = true;
  try {
    const result = await window.bitaJournal.create(day);
    if (token !== journalLoadToken) return;
    if ('error' in result) throw Error(result.error);
    showJournalDay(result, result.selectedId);
    $('#journalTitle').focus();
  } catch (error) {
    $('#journalStatus').textContent = errorMessage(error) || 'No se pudo crear la nota.';
  } finally {
    if (token === journalLoadToken) $('#journalNew').disabled = false;
  }
}
function saveJournalDraft() {
  const note = journalEntries.find((note) => note.id === journalSelectedId);
  if (!note) return;
  journalRevision++;
  note.revision = journalRevision;
  note.title = $('#journalTitle').value;
  note.text = $('#journalText').value;
  note.pending = true;
  $('#journalStatus').textContent = 'Guardando…';
  $('#journalRetry').hidden = true;
  journalCount();
  renderJournalList();
  window.bitaJournal.update(
    journalDay,
    note.id,
    { title: note.title, text: note.text },
    journalRevision,
  );
}
$('#journalNew').onclick = createJournalNote;
$('#journalTitle').addEventListener('input', saveJournalDraft);
$('#journalText').addEventListener('input', saveJournalDraft);
$('#journalDelete').onclick = async () => {
  if (!journalSelectedId) return;
  const token = journalLoadToken;
  try {
    const result = await window.bitaJournal.remove(journalDay, journalSelectedId);
    if (token !== journalLoadToken) return;
    if ('error' in result) throw Error(result.error);
    showJournalDay(result);
  } catch (error) {
    if (token === journalLoadToken) $('#journalStatus').textContent = errorMessage(error);
  }
};
$('#journalUndo').onclick = async () => {
  try {
    const result = await window.bitaJournal.undo();
    if ('error' in result) throw Error(result.error);
    journalLoadToken++;
    if (!result.day) throw Error('Fecha no disponible');
    journalDay = result.day;
    $('#journalDate').value = journalDay;
    showJournalDay(result, result.selectedId);
  } catch (error) {
    $('#journalStatus').textContent = errorMessage(error);
  }
};
$('#journalRetry').onclick = () => {
  if ($('#journalText').disabled) openJournalDay(journalDay);
  else saveJournalDraft();
};
$('#journalDate').onchange = () => {
  if ($('#journalDate').value) openJournalDay($('#journalDate').value);
};
$('#journalToday').onclick = () => openJournalDay(dateKey(new Date()));
$('#journalHistory').onchange = () => {
  if ($('#journalHistory').value) openJournalDay($('#journalHistory').value);
};
window.bitaJournal?.subscribe(async (result) => {
  const note = journalEntries.find((note) => note.id === result.id);
  if (result.day === journalDay && note && note.revision === result.revision)
    note.pending = !result.ok;
  if (result.day !== journalDay) return;
  if (
    result.id !== null &&
    (result.id !== journalSelectedId || result.revision !== journalRevision)
  )
    return;
  if (result.id === null && result.ok && journalEntries.some((note) => note.pending)) return;
  $('#journalStatus').textContent = result.ok
    ? 'Guardado en esta PC'
    : 'No se pudo guardar. Los cambios siguen en esta sesión.';
  $('#journalRetry').hidden = result.ok;
  if (result.ok) {
    const day = journalDay;
    try {
      const state = await window.bitaJournal.get(day);
      if (day === journalDay && !('error' in state)) journalHistory(state.dates);
    } catch {}
  }
});
openJournalDay(journalDay);
