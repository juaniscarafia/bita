import type { SeekOptions } from '../src/types';
import { errorMessage } from '../src/validation';
import { createEvents } from '../src/calendar-events';
import { createTimer } from '../src/focus-timer';
import { createJournal } from '../src/journal';
import { createPreferences } from '../src/preferences';
import { app, BrowserWindow, ipcMain } from 'electron';
import * as path from 'node:path';
import * as trayModule from '../src/tray';
app.whenReady().then(async () => {
  const win = new BrowserWindow({
    show: false,
    frame: false,
    transparent: true,
    width: 440,
    height: 470,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      sandbox: true,
      partition: 'isla-smoke',
    },
  });
  const errors: string[] = [];
  win.webContents.on('console-message', (_e, level, message) => {
    if (level === 3) errors.push(message);
  });
  ipcMain.on('resize', (_, height) => win.setSize(440, Math.ceil(height)));
  ipcMain.handle('spotify-state', () => ({ available: false }));
  ipcMain.handle('files-destination', () => 'Carpeta de prueba');
  ipcMain.handle('files-open', () => '');
  ipcMain.handle('files-copy', () => [{ name: 'prueba.txt', savedAs: 'prueba.txt', ok: true }]);
  ipcMain.handle('files-pick', () => [{ name: 'elegido.txt', savedAs: 'elegido.txt', ok: true }]);
  ipcMain.handle('calendar-holidays', (_event, year) => ({
    year,
    holidays: [
      {
        date: year + '-01-01',
        name: 'Año Nuevo',
        kind: 'holiday',
        detail: 'Feriado nacional inamovible',
      },
      {
        date: year + '-03-23',
        name: 'Día turístico',
        kind: 'non-working',
        detail: 'Día no laborable con fines turísticos',
      },
    ],
    updatedAt: Date.now(),
    source: 'Argentina.gob.ar',
    provisional: false,
    loading: false,
    stale: false,
    error: year === 2028 ? 'Sin conexión · mostrando copia guardada.' : undefined,
  }));
  const preferences = createPreferences();
  ipcMain.handle('displays', () => [
    { id: 11, label: 'Principal de prueba', width: 1920, height: 1080, primary: true },
    { id: 22, label: 'Secundario de prueba', width: 1920, height: 1080, primary: false },
  ]);
  const journal = createJournal({
    onSaved: (result) => win.webContents.send('journal-saved', result),
  });
  ipcMain.handle('journal-get', (_, day) => journal.get(day));
  ipcMain.handle('journal-create', (_, day) => journal.create(day));
  ipcMain.handle('journal-remove', (_, day, id) => journal.remove(day, id));
  ipcMain.handle('journal-undo', () => journal.undo());
  ipcMain.on('journal-update', (_, day, id, data, revision) =>
    journal.update(day, id, data, revision),
  );
  ipcMain.handle('preferences', (_, patch) => ({
    preferences: patch === undefined ? preferences.get() : preferences.set(patch),
  }));
  let calendarNow = Date.now();
  const calendarEvents = createEvents({ now: () => calendarNow });
  ipcMain.handle('calendar-events', (_, action, data) => {
    try {
      return {
        events: calendarEvents.command(action, data),
        reminders: calendarEvents.reminders(),
      };
    } catch (error) {
      return { error: errorMessage(error) };
    }
  });
  const focusTimer = createTimer();
  ipcMain.handle('focus-timer', (_, action) => focusTimer.command(action));
  let sought: SeekOptions | undefined;
  let volumeChange = 0;
  ipcMain.handle('volume', (_, delta) => {
    volumeChange += delta;
    return 50 + volumeChange;
  });
  ipcMain.handle('spotify-seek', (_, options) => {
    sought = options;
    return true;
  });
  ipcMain.handle('weather', () => ({
    location: 'Buenos Aires, Argentina',
    temperature: 25,
    condition: 'rain',
    description: 'Lluvia',
    provider: 'wttr.in',
    updatedAt: Date.now(),
  }));
  try {
    const image = trayModule.icon();
    if (image.isEmpty()) throw Error('Icono de bandeja vacío');
    const trayControls = trayModule.createTray(win);
    if (trayControls.tray.isDestroyed()) throw Error('No se creó la bandeja');
    trayControls.tray.destroy();
    await win.loadFile('index.html');
    const result = await win.webContents.executeJavaScript(`(()=>{
      const check=(v,m)=>{if(!v)throw Error(m)};
      check(document.querySelector('#days').children.length>=28,'Calendario vacío');
      const meterBars=document.querySelectorAll('#vuMeter i');if(meterBars.length!==5)throw Error('Faltan barras del vúmetro');
      for(let i=0;i<5;i++)showAudioLevel({level:.6,available:true});
      if(!document.querySelector('#vuMeter').classList.contains('hasAudio')||Number(meterBars[4].style.getPropertyValue('--vu-level'))<.5)throw Error('No responde al nivel de audio');
      showAudioLevel({level:0,available:false});
      if([...meterBars].some(bar=>Number(bar.style.getPropertyValue('--vu-level'))!==.12))throw Error('No descansa sin audio');
      document.querySelector('#compact').click();
      check(!document.querySelector('#expanded').hidden,'No expande');
      const month=document.querySelector('#month').textContent;
      document.querySelector('#next').click();
      check(month!==document.querySelector('#month').textContent,'No cambia mes');
      document.querySelector('#today').click();
      check(!!document.querySelector('.today'),'Sin fecha actual');
      document.querySelector('[data-tab="music"]').click();
      check(!document.querySelector('#music').hidden,'No cambia pestaña');
      document.querySelector('[data-tab="calendar"]').click();
      showSpotify({available:true,title:'Tema de prueba',artist:'Artista',playing:true,cover:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIHWP4z8DwHwAFgAI/ScLbtAAAAABJRU5ErkJggg=='});
      check(document.querySelector('#trackTitle').textContent==='Tema de prueba','No muestra canción');
      check(!document.querySelector('#orbito').hidden&&document.querySelector('#miniCover').hidden,'Órbito no reemplaza la miniportada');
      showPreferences({orbito:false});check(!document.querySelector('#miniCover').hidden,'No recupera miniportada al ocultar Órbito');
      showPreferences({orbito:true});
      check(document.querySelector('[data-media="play"]').getAttribute('aria-label')==='Pausar','Estado incorrecto');
      check(!document.querySelector('.iconPause').hasAttribute('hidden')&&document.querySelector('.iconPlay').hasAttribute('hidden'),'Iconos de reproducción incorrectos');
      showSpotify({available:false});
      check(document.querySelector('[data-media="play"]').disabled,'Controles activos sin Spotify');
      check(document.querySelector('#miniCover').hidden,'Portada anterior visible');
      const now=Date.now();
      showSpotify({available:true,title:'Con progreso',artist:'Artista',playing:true,duration:180,position:60,sampledAt:now,rate:1});
      renderSongProgress(now+2000);
      check(document.querySelector('#elapsedTime').textContent==='1:02','No avanza el progreso');
      check(document.querySelector('#durationTime').textContent==='3:00','Duración incorrecta');
      showSpotify({available:true,title:'Con progreso',artist:'Artista',playing:false,duration:180,position:60,sampledAt:now});
      renderSongProgress(now+5000);check(document.querySelector('#elapsedTime').textContent==='1:00','Avanza estando en pausa');
      renderSongProgress(now+500000);check(document.querySelector('#songProgress').value<=180,'Excede duración');
      document.querySelector('[data-tab="music"]').click();
      check(document.querySelector('#mediaStatus').getBoundingClientRect().bottom<=document.querySelector('#music').getBoundingClientRect().bottom,'Música desborda');
      showSpotify({available:true,title:'Sin duración',playing:true});check(document.querySelector('#musicProgress').hidden,'Progreso sin duración');
      document.querySelector('[data-tab="calendar"]').click();
      window.isla.resize(Math.ceil(document.querySelector('#island').getBoundingClientRect().height)+14);
      return 'Calendario, expansión y pestañas OK';
    })()`);
    await new Promise((resolve) => setTimeout(resolve, 350));
    win.webContents.send('preferences-open');
    await win.webContents.executeJavaScript(`(async()=>{
      await new Promise(resolve=>setTimeout(resolve,50));if(document.querySelector('#appearance').hidden)throw Error('No abre Personalizar');
      await savePreferences({skin:'pixel'});
      if(document.documentElement.dataset.skin!=='pixel'||document.querySelector('#skinSelect').value!=='pixel')throw Error('No aplica Pixel');
      await document.fonts.load('12px "Bita Pixel"','Música Calendario ñ á é í ó ú ü ¿¡');
      if(!document.fonts.check('12px "Bita Pixel"')||![...document.fonts].some(font=>font.family==='Bita Pixel'&&font.status==='loaded'))throw Error('No carga la fuente Pixel local');
      for(const selector of ['#clock','[data-tab="calendar"]','#journalText','#monitorSelect'])if(!getComputedStyle(document.querySelector(selector)).fontFamily.includes('Bita Pixel'))throw Error('Fuente Pixel no aplicada: '+selector);
      document.querySelectorAll('[data-tab]').forEach(button=>{button.click();const panel=document.getElementById(button.dataset.tab);if(panel.hidden)throw Error('Pixel oculta una pestaña');});
      if(getComputedStyle(document.querySelector('#island')).borderRadius!=='0px')throw Error('Pixel no cambia el borde');
      await savePreferences({skin:'terminal'});
      if(document.documentElement.dataset.skin!=='terminal'||document.querySelector('#skinSelect').value!=='terminal')throw Error('No aplica Terminal');
      if(getComputedStyle(document.querySelector('#island')).borderRadius!=='0px')throw Error('Terminal no cambia el borde');
      if(getComputedStyle(document.documentElement).getPropertyValue('--album-rgb').trim()!==document.documentElement.style.getPropertyValue('--album-rgb').trim())throw Error('Terminal bloquea el acento');
      document.querySelectorAll('[data-tab]').forEach(button=>{button.click();if(document.getElementById(button.dataset.tab).hidden)throw Error('Terminal oculta pestaña');});
      await savePreferences({skin:'classic'});
      if(document.documentElement.dataset.skin!=='classic'||getComputedStyle(document.querySelector('#island')).borderBottomLeftRadius==='0px')throw Error('No recupera la piel original');
      if(getComputedStyle(document.querySelector('#clock')).fontFamily.includes('Bita Pixel'))throw Error('La fuente Pixel afecta a Clásica');
      document.querySelector('#options');openPreferences();
      await savePreferences({timeFormat:'24h'});
      if(formatClock(new Date(2026,0,1,16,4))!=='16:04')throw Error('Formato 24 h incorrecto');
      if(formatClock(new Date(2026,0,1,0,4))!=='00:04')throw Error('Medianoche incorrecta');
      if(document.querySelector('#timeFormatSelect').value!=='24h')throw Error('Selector de hora desincronizado');
      await savePreferences({timeFormat:'12h'});
      if(!formatClock(new Date(2026,0,1,16,4)).startsWith('04:04'))throw Error('Formato 12 h incorrecto');
      await savePreferences({accent:'blue',position:'right'});
      if(document.querySelector('#monitorSelect').options.length!==3)throw Error('No lista los dos monitores');
      await savePreferences({monitorId:22});if(document.querySelector('#monitorSelect').value!=='22')throw Error('No conserva el monitor');
      showDisplayChoices([{id:11,label:'Principal',width:1920,height:1080,primary:true}]);if(!document.querySelector('#monitorSelect').textContent.includes('desconectado'))throw Error('No informa monitor desconectado');
      await refreshDisplayChoices();
      if(document.documentElement.style.getPropertyValue('--album-rgb')!=='139,191,255')throw Error('No aplica color');
      tintAlbum(null);if(document.documentElement.style.getPropertyValue('--album-rgb')!=='139,191,255')throw Error('Álbum sobrescribe color fijo');
      if(document.querySelector('[data-position="right"]').getAttribute('aria-pressed')!=='true')throw Error('No refleja posición');
      document.querySelector('#appearance').scrollTop=document.querySelector('#appearance').scrollHeight;
      if(document.querySelector('#resetPreferences').getBoundingClientRect().bottom>document.querySelector('#appearance').getBoundingClientRect().bottom)throw Error('Preferencias desborda');
      document.querySelector('#appearance').scrollTop=0;
      latestWeather={temperature:24,location:'Rafaela, Argentina',condition:'rain',description:'Lluvia',updatedAt:Date.now()};
      await savePreferences({compact:'weather',songNotices:false});
      showSpotify({available:true,title:'Tema que no debe reemplazar el clima',artist:'Artista',playing:true});
      if(!document.querySelector('#compactTrack').textContent.includes('24° · Rafaela'))throw Error('Spotify pisa modo clima');
      if(document.querySelector('#compactSymbol').textContent!=='🌧️')throw Error('Falta icono compacto');
      hideSongNotice();showSongNotice({title:'Aviso desactivado'},null);if(!document.querySelector('#songNotice').hidden)throw Error('No desactiva avisos');
      compactEvents=[{title:'Próxima reunión',start:Date.now()+600000}];await savePreferences({compact:'event'});
      if(!document.querySelector('#compactTrack').textContent.includes('Próxima reunión'))throw Error('No muestra próximo evento');
      compactEvents=[];await savePreferences({compact:'date'});if(document.querySelector('#compactTrack').textContent.includes('Próxima reunión'))throw Error('No cambia a fecha');
      expand(false);document.querySelector('#compact').click();if(document.querySelector('#calendar').hidden)throw Error('No abre panel correspondiente');
      await savePreferences({compact:'auto',rotationSeconds:10});
      if(document.querySelector('#rotationSettings').hidden)throw Error('No muestra intervalo de rotación');
      Object.defineProperty(document,'hidden',{configurable:true,value:false});
      compactMedia={available:true,title:'Tema de rotación',artist:'Artista',playing:true};latestWeather={temperature:24,location:'Rafaela',condition:'rain',updatedAt:Date.now()};compactEvents=[];
      expand(false);capsuleHovered=false;hideSongNotice();document.querySelector('#volumeNotice').hidden=true;
      capsuleRotation.reset(10000);capsuleRotation.step(performance.now()-11000,availableCompactModes());renderCompact();
      if(displayedCompactMode!=='weather'||!document.querySelector('#compactTrack').textContent.includes('Rafaela'))throw Error('No rota contenido');
      document.querySelector('#compact').click();if(document.querySelector('#weather').hidden)throw Error('No abre el contenido rotativo visible');
      delete document.hidden;
      await savePreferences(null);document.querySelector('#appearanceBack').click();
      if(document.querySelector('#music').hidden)throw Error('No sale de Personalizar');
    })()`);
    await win.webContents.executeJavaScript(`(async()=>{
      const start=Date.now()+86400000;selectedDate=new Date(start);view=new Date(start);calendar();
      document.querySelector('#newEvent').click();if(document.querySelector('#eventForm').hidden)throw Error('No abre nuevo evento');
      document.querySelector('#eventTitle').value='Evento de prueba';
      const t=new Date(start);document.querySelector('#eventDate').value=dateKey(t);document.querySelector('#eventTime').value=String(t.getHours()).padStart(2,'0')+':'+String(t.getMinutes()).padStart(2,'0');
      document.querySelector('#eventForm').requestSubmit();await new Promise(resolve=>setTimeout(resolve,50));
      if(!document.querySelector('#eventForm').hidden)throw Error('No guarda evento');
      if(!document.querySelector('#eventList').textContent.includes('Evento de prueba'))throw Error('No lista el evento');
      if(!document.querySelector('.hasEvent'))throw Error('No marca el día');
      const id=calendarEvents[0].id;await calendarCommand('remove',id);await calendarCommand('undo');
      if(calendarEvents.length!==1)throw Error('No recupera evento');
      document.querySelector('#today').click();
    })()`);
    await win.webContents.executeJavaScript(`(async()=>{
      const now=new Date(),start=new Date(now.getFullYear(),now.getMonth()+1,1,8,30);while(start.getDay()===0||start.getDay()===6)start.setDate(start.getDate()+1);
      selectedDate=new Date(start);view=new Date(start);calendar();openEvent();document.querySelector('#eventTitle').value='Daily recurrente';document.querySelector('#eventDate').value=dateKey(start);document.querySelector('#eventTime').value='08:30';document.querySelector('#eventRecurrence').value='weekdays';recurrenceHint();
      if(document.querySelector('#saveEvent').getBoundingClientRect().bottom>document.querySelector('#calendar').getBoundingClientRect().bottom)throw Error('Formulario recurrente desborda');
      document.querySelector('#eventForm').requestSubmit();await new Promise(resolve=>setTimeout(resolve,50));
      const series=calendarEvents.find(event=>event.title==='Daily recurrente');if(!series||series.recurrence!=='weekdays')throw Error('No guarda repetición');
      const nextDay=new Date(start);nextDay.setDate(nextDay.getDate()+1);while(nextDay.getDay()===0||nextDay.getDay()===6)nextDay.setDate(nextDay.getDate()+1);selectedDate=nextDay;view=nextDay;calendar();
      if(!document.querySelector('#eventList').textContent.includes('Daily recurrente')||!document.querySelector('.deleteSeries svg')||!document.querySelector('.deleteSeries').getAttribute('aria-label').includes('toda la serie'))throw Error('No muestra la repetición y papelera de serie');
      document.querySelector('#eventList .eventText').click();if(document.querySelector('#eventDate').value!==dateKey(start)||document.querySelector('#eventFormTitle').textContent!=='Editar serie')throw Error('Edita una copia en vez de la serie');closeEvent();
      await calendarCommand('remove',series.id);if(calendarEvents.some(event=>event.id===series.id))throw Error('No elimina serie');await calendarCommand('undo');if(!calendarEvents.some(event=>event.id===series.id))throw Error('No recupera serie');await calendarCommand('remove',series.id);document.querySelector('#today').click();
    })()`);
    await win.webContents.executeJavaScript(`(async()=>{
      document.querySelector('[data-tab="focus"]').click();
      await focusCommand('short');if(document.querySelector('#focusTime').textContent!=='5:00')throw Error('Duración incorrecta');
      await focusCommand('toggle');if(document.querySelector('#focusToggle').textContent!=='Pausar')throw Error('No inicia enfoque');
      if(document.querySelector('#focusBadge').hidden)throw Error('Falta contador compacto');
      await focusCommand('toggle');if(document.querySelector('#focusToggle').textContent!=='Continuar'&&document.querySelector('#focusToggle').textContent!=='Comenzar')throw Error('No pausa');
      await focusCommand('reset');if(!document.querySelector('#focusBadge').hidden)throw Error('No oculta contador al reiniciar');
      if(document.querySelector('#focusHint').getBoundingClientRect().bottom>document.querySelector('#focus').getBoundingClientRect().bottom)throw Error('Enfoque desborda');
      document.querySelector('[data-tab="calendar"]').click();
    })()`);
    await win.webContents.executeJavaScript(`(async()=>{
      expand(false);document.querySelector('#compact').dispatchEvent(new WheelEvent('wheel',{deltaY:-120,cancelable:true}));
      await new Promise(resolve=>setTimeout(resolve,50));
      if(document.querySelector('#volumePercent').textContent!=='52%')throw Error('No muestra volumen');
      if(document.querySelector('#volumeNotice').hidden)throw Error('No abre indicador');
      if(!document.querySelector('#expanded').hidden)throw Error('Rueda expande la isla');
      expand(true);if(!document.querySelector('#volumeNotice').hidden)throw Error('Indicador permanece al expandir');
    })()`);
    if (volumeChange !== 2) throw Error('No envía el cambio de volumen');
    await win.webContents.executeJavaScript(`(async()=>{
      showSpotify({available:true,title:'Buscar',artist:'Artista',playing:false,duration:180,position:10,canSeek:true});
      const slider=document.querySelector('#songProgress');
      if(slider.disabled)throw Error('No habilita desplazamiento');
      slider.value=90;slider.dispatchEvent(new Event('input'));
      if(document.querySelector('#elapsedTime').textContent!=='1:30')throw Error('No previsualiza posición');
      slider.dispatchEvent(new Event('change'));await new Promise(resolve=>setTimeout(resolve,50));
    })()`);
    if (sought?.position !== 90 || sought?.title !== 'Buscar')
      throw Error('No envía la posición de la canción');
    await win.webContents.executeJavaScript(`(async()=>{
      const check=(v,m)=>{if(!v)throw Error(m)};expand(false);showSpotify({available:false});
      const a={available:true,title:'Tema A',artist:'Artista',playing:true};showSpotify(a);
      check(document.querySelector('#songNotice').hidden,'Aviso al iniciar');
      showSpotify({...a,title:'Tema B'});check(!document.querySelector('#songNotice').hidden,'No avisa cambio');
      hideSongNotice();showSpotify({...a,title:'Tema B',playing:false});check(document.querySelector('#songNotice').hidden,'Aviso al pausar');
      expand(true);showSpotify({...a,title:'Tema C'});check(document.querySelector('#songNotice').hidden,'Interrumpe isla abierta');
      const canvas=document.createElement('canvas');canvas.width=2;canvas.height=2;const ctx=canvas.getContext('2d');ctx.fillStyle='#d04020';ctx.fillRect(0,0,2,2);tintAlbum(canvas.toDataURL());
      await new Promise(resolve=>setTimeout(resolve,100));
      check(document.documentElement.style.getPropertyValue('--album-rgb')!=='188,164,255','No toma color de portada');
      tintAlbum(null);
    })()`);
    win.webContents.send('collapse');
    await win.webContents.executeJavaScript(
      `new Promise(resolve=>setTimeout(()=>{if(!document.querySelector('#expanded').hidden)throw Error('No contrae al perder foco');document.querySelector('#compact').click();resolve()},50))`,
    );
    await win.webContents.executeJavaScript(`expand(false)`);
    win.webContents.send('open-island');
    await win.webContents.executeJavaScript(
      `new Promise((resolve,reject)=>setTimeout(()=>{if(document.querySelector('#expanded').hidden)reject(Error('No abre desde la bandeja'));else resolve()},50))`,
    );
    await win.webContents.executeJavaScript(
      `(async()=>{await weather(null);if(!document.querySelector('#weatherSource').textContent.includes('aproximada'))throw Error('Falta indicador de ubicación');await weather('Buenos Aires');if(!document.querySelector('#weatherResult').textContent.includes('25 °C'))throw Error('Clima no visible');if(document.querySelector('.weatherIcon').textContent!=='🌧️')throw Error('Falta icono de lluvia');if(!document.querySelector('#weatherSource').textContent.includes('wttr.in'))throw Error('Falta proveedor');localStorage.removeItem('isla-city')})()`,
    );
    const fits = await win.webContents.executeJavaScript(
      `document.querySelector('#island').getBoundingClientRect().bottom+13<=innerHeight && document.documentElement.scrollHeight<=innerHeight`,
    );
    await win.webContents.executeJavaScript(`(async()=>{
      document.querySelector('[data-tab="journal"]').click();await openJournalDay('2026-12-01');
      await createJournalNote();const first=journalSelectedId;
      document.querySelector('#journalTitle').value='Ideas';document.querySelector('#journalTitle').dispatchEvent(new Event('input'));
      document.querySelector('#journalText').value='Nota del primer día';document.querySelector('#journalText').dispatchEvent(new Event('input'));
      await createJournalNote();document.querySelector('#journalTitle').value='Reunión';document.querySelector('#journalTitle').dispatchEvent(new Event('input'));document.querySelector('#journalText').value='Otro tema del mismo día';document.querySelector('#journalText').dispatchEvent(new Event('input'));
      selectJournalNote(first);if(document.querySelector('#journalText').value!=='Nota del primer día')throw Error('Mezcla temas del mismo día');
      await openJournalDay('2026-12-02');await createJournalNote();document.querySelector('#journalText').value='Nota del segundo día';document.querySelector('#journalText').dispatchEvent(new Event('input'));
      await new Promise(resolve=>setTimeout(resolve,650));
      if(document.querySelector('#journalStatus').textContent!=='Guardado en esta PC')throw Error('No confirma guardado');
      await openJournalDay('2026-12-01');selectJournalNote(first);if(document.querySelector('#journalText').value!=='Nota del primer día')throw Error('Mezcla notas');
      if(document.querySelector('#journalTitle').value!=='Ideas'||journalEntries.length!==2)throw Error('No conserva títulos y notas');
      document.querySelector('#journalDelete').click();await new Promise(resolve=>setTimeout(resolve,50));if(journalEntries.length!==1)throw Error('No elimina nota');document.querySelector('#journalUndo').click();await new Promise(resolve=>setTimeout(resolve,50));if(journalEntries.length!==2)throw Error('No recupera nota');
      if(document.querySelector('#journalHistory').options.length!==3)throw Error('No lista historial');
      if(document.querySelector('#journalHistory').getBoundingClientRect().bottom>document.querySelector('#journal').getBoundingClientRect().bottom)throw Error('Bitácora desborda');
    })()`);
    if (!fits) throw Error('La isla excede la ventana');
    calendarEvents.command('upsert', {
      title: 'Recordatorio persistente A',
      start: calendarNow + 1000,
      reminderMinutes: 0,
    });
    calendarEvents.command('upsert', {
      title: 'Recordatorio persistente B',
      start: calendarNow + 1000,
      reminderMinutes: 0,
    });
    calendarNow += 2000;
    calendarEvents.tick();
    win.webContents.send(
      'calendar-reminders',
      calendarEvents.command('list').filter((e) => e.reminderPending),
    );
    await win.webContents.executeJavaScript(`(async()=>{
      await new Promise(resolve=>setTimeout(resolve,50));expand(false);
      if(document.querySelector('#eventNotice').hidden||eventReminders.length!==2)throw Error('No muestra recordatorios');
      showSongNotice({title:'No debe tapar el evento'},null);if(!document.querySelector('#songNotice').hidden)throw Error('Música tapa recordatorio');
      expand(true);if(!document.querySelector('#eventNotice').hidden)throw Error('La tarjeta tapa el panel');
      expand(false);if(document.querySelector('#eventNotice').hidden)throw Error('Descartó aviso sin confirmación');
      await acknowledgeEventReminder(false);if(eventReminders.length!==1||document.querySelector('#eventNotice').hidden)throw Error('Pierde el segundo recordatorio');
      await acknowledgeEventReminder(true);if(eventReminders.length!==0||document.querySelector('#calendar').hidden||document.querySelector('#expanded').hidden)throw Error('No reconoce y abre evento');
    })()`);
    await win.webContents.executeJavaScript(`(async()=>{
      expand(false);
      const data = new DataTransfer(); data.items.add(new File(['prueba'], 'prueba.txt'));
      document.querySelector('#compact').dispatchEvent(new DragEvent('dragenter',{bubbles:true,dataTransfer:data}));
      if(document.querySelector('#expanded').hidden||document.querySelector('#files').hidden)throw Error('No abre Archivos al arrastrar');
      document.querySelector('#filesDrop').dispatchEvent(new DragEvent('drop',{bubbles:true,cancelable:true,dataTransfer:data}));
      await new Promise(resolve=>setTimeout(resolve,150));
      if(!document.querySelector('#filesResults').textContent.includes('prueba.txt'))throw Error('No procesa el drop');
      document.querySelector('#filesDrop').click();
      await new Promise(resolve=>setTimeout(resolve,150));
      if(!document.querySelector('#filesResults').textContent.includes('elegido.txt'))throw Error('No permite elegir archivos');
    })()`);
    await win.webContents.executeJavaScript(`(async()=>{
      await savePreferences({skin:'terminal',accent:'amber'});
      for(const selector of ['#today','#locate','#journalEmpty','#filesDrop strong','#filesDrop span','#rotationSettings>label','#appearanceBack','#monitorSelect','#timeFormatSelect','#journalHistory']) {
        const color=getComputedStyle(document.querySelector(selector)).color;
        if(!color.includes('color(srgb') && color!=='rgb(245, 196, 124)')throw Error('Color ajeno a Terminal en '+selector);
      }
      for(const selector of ['#monitorSelect','#timeFormatSelect','#journalHistory']) {
        if(!getComputedStyle(document.querySelector(selector)).backgroundColor.includes('color(srgb'))throw Error('Fondo no adaptado al acento en '+selector);
      }
    })()`);
    await win.webContents.executeJavaScript(`(async()=>{
      const colors={violet:'188,164,255',blue:'139,191,255',mint:'139,222,190',amber:'245,196,124'};
      for(const [accent,rgb] of Object.entries(colors)) {
        await savePreferences({accent});
        if(getComputedStyle(document.querySelector('#filesDrop strong')).color!=='rgb('+rgb.split(',').join(', ')+')')throw Error('Terminal no aplica '+accent);
        if(getComputedStyle(document.documentElement).getPropertyValue('--album-rgb').trim()!==rgb)throw Error('Acento bloqueado');
      }
      await savePreferences({accent:'album'});albumTint='139,191,255';applyAccent();
      if(getComputedStyle(document.querySelector('#filesDrop strong')).color!=='rgb(139, 191, 255)')throw Error('Terminal no usa el color del álbum');
      await savePreferences({accent:'amber'});
    })()`);
    await win.webContents.executeJavaScript(`(async()=>{
      await savePreferences({skin:'pixel'});
      const colors={violet:'188,164,255',blue:'139,191,255',mint:'139,222,190',amber:'245,196,124'};
      for(const [accent,rgb] of Object.entries(colors)) {
        await savePreferences({accent});
        for(const selector of ['#today','#locate','#filesDrop strong','#appearanceBack']) {
          if(getComputedStyle(document.querySelector(selector)).color!=='rgb('+rgb.split(',').join(', ')+')')throw Error('Pixel no aplica '+accent+' en '+selector);
        }
        if(getComputedStyle(document.querySelector('#island')).borderLeftColor!=='rgb('+rgb.split(',').join(', ')+')')throw Error('Borde de Pixel no sigue el acento');
      }
      await savePreferences({accent:'album'});albumTint='139,191,255';applyAccent();
      if(getComputedStyle(document.querySelector('#filesDrop strong')).color!=='rgb(139, 191, 255)')throw Error('Pixel no usa el color del álbum');
      document.querySelectorAll('[data-tab]').forEach(button=>{
        button.click();const panel=document.getElementById(button.dataset.tab);
        if(panel.hidden)throw Error('Pixel oculta pestaña');
      });
      for(const selector of ['#skinSelect','#monitorSelect','#timeFormatSelect','#journalHistory','#journalText','#eventTime','#filesDrop','#focusRing>div']) {
        if(getComputedStyle(document.querySelector(selector)).borderRadius!=='0px')throw Error('Control redondeado en Pixel: '+selector);
      }
      for(const selector of ['#monitorSelect','#timeFormatSelect','#journalHistory','#journalText']) {
        if(getComputedStyle(document.querySelector(selector)).backgroundColor!=='rgb(20, 22, 38)')throw Error('Pixel hereda un fondo original: '+selector);
      }
      if(!getComputedStyle(document.querySelector('#focusRing')).backgroundImage.includes('conic-gradient'))throw Error('Pixel pierde el progreso de enfoque');
      await savePreferences({accent:'amber'});
    })()`);
    await win.webContents.executeJavaScript(`(async()=>{
      await savePreferences({skin:'pocket'});
      if(document.querySelector('#skinSelect').value!=='pocket')throw Error('No selecciona Pocket');
      document.querySelectorAll('[data-tab]').forEach(button=>{button.click();if(document.getElementById(button.dataset.tab).hidden)throw Error('Pocket oculta pestaña');});
      const canvas=document.createElement('canvas');canvas.width=1;canvas.height=1;const context=canvas.getContext('2d');
      function luminance(color){context.clearRect(0,0,1,1);context.fillStyle=getComputedStyle(document.querySelector('#expanded')).backgroundColor;context.fillRect(0,0,1,1);context.fillStyle=color;context.fillRect(0,0,1,1);const rgb=Array.from(context.getImageData(0,0,1,1).data).slice(0,3).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;});return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;}
      let previous='';
      for(const accent of ['violet','blue','mint','amber','album']) {
        await savePreferences({accent});if(accent==='album'){albumTint='230,150,180';applyAccent();}
        const border=getComputedStyle(document.querySelector('#filesDrop')).borderLeftColor;
        if(border===previous)throw Error('Pocket bloquea el acento');previous=border;
        for(const selector of ['#focusToggle','#filesDrop','#monitorSelect','#timeFormatSelect']) {
          const style=getComputedStyle(document.querySelector(selector));const a=luminance(style.color),b=luminance(style.backgroundColor);const contrast=(Math.max(a,b)+.05)/(Math.min(a,b)+.05);
          if(contrast<4.5)throw Error('Contraste insuficiente en Pocket '+accent+' '+selector+': '+contrast);
        }
      }
      if(!getComputedStyle(document.querySelector('#focusRing')).backgroundImage.includes('conic-gradient'))throw Error('Pocket pierde el progreso de enfoque');
      await savePreferences({skin:'classic'});
      if(getComputedStyle(document.querySelector('#expanded')).borderTopStyle!=='none'||document.documentElement.dataset.skin!=='classic')throw Error('Pocket no restaura Clásica');
    })()`);
    await win.webContents.executeJavaScript(`(async()=>{
      await savePreferences({orbito:true});
      orbitoActivity.happyUntil=0;orbitoActivity.lastInteraction=Date.now();capsuleHovered=false;
      showSpotify({available:true,title:'Con Órbito',playing:true});
      if(document.querySelector('#orbito').dataset.mood!=='music')throw Error('Órbito no escucha Spotify');
      showFocus({mode:'focus',duration:1500,remaining:1000,running:true});
      if(document.querySelector('#orbito').dataset.mood!=='focus')throw Error('Órbito no entra en enfoque');
      updateEventReminders([{id:'orbito-check',title:'Prueba',start:Date.now(),reminderPending:true,reminderMinutes:0}]);
      if(document.querySelector('#orbito').dataset.mood!=='reminder')throw Error('Órbito no reconoce recordatorios');
      setOrbitoTransfer(true);
      if(document.querySelector('#orbito').dataset.mood!=='transfer')throw Error('Órbito no indica la copia');
      setOrbitoTransfer(false);
      if(document.querySelector('#orbito').dataset.mood!=='reminder')throw Error('Órbito pierde recordatorio al terminar copia');
      updateEventReminders([]);showFocus({mode:'focus',duration:1500,remaining:1500,running:false});showSpotify({available:false});
      setOrbitoTransfer(false,true);if(document.querySelector('#orbito').dataset.mood!=='happy')throw Error('Órbito no celebra');
      orbitoActivity.happyUntil=0;orbitoActivity.lastInteraction=Date.now()-121000;renderOrbito();
      if(document.querySelector('#orbito').dataset.mood!=='sleep')throw Error('Órbito no descansa');
      capsuleHovered=true;renderOrbito();if(document.querySelector('#orbito').dataset.mood!=='curious')throw Error('Órbito no despierta');
      capsuleHovered=false;orbitoActivity.lastInteraction=Date.now();renderOrbito();
      if(document.querySelector('#orbito').dataset.mood!=='calm')throw Error('Órbito no vuelve al reposo');
      for(const skin of ['classic','pixel','terminal','pocket','synthwave']) {
        await savePreferences({skin,accent:'mint'});expand(false);
        const body=document.querySelector('#orbito .orbito-art path[fill="var(--orbito-body)"]');
        const oldColor=getComputedStyle(body).fill+getComputedStyle(body).stroke;
        await savePreferences({accent:'blue'});if(getComputedStyle(body).fill+getComputedStyle(body).stroke===oldColor)throw Error('Órbito no sigue el acento en '+skin);
        for(const mood of Object.keys(BitaOrbito.labels)) {
          document.querySelector('#orbito').dataset.mood=mood;
          const face=document.querySelector('#orbito .face-'+(mood==='calm'||mood==='reminder'||mood==='transfer'?'calm':mood));
          if(getComputedStyle(face).display==='none')throw Error('Expresión oculta: '+skin+' '+mood);
        }
        renderOrbito();
        const box=document.querySelector('#orbito').getBoundingClientRect(),capsule=document.querySelector('#compact').getBoundingClientRect();
        if(box.width!==32||box.left<capsule.left||box.right>capsule.right)throw Error('Órbito desborda '+skin);
        if(Math.abs(box.left-capsule.left-12-parseFloat(getComputedStyle(document.querySelector('#compact')).borderLeftWidth))>1)throw Error('Órbito no queda a la izquierda en '+skin);
        for(const title of ['A','Un título mucho más largo de una canción']) {
          document.querySelector('#compactTrack').textContent=title;
          if(Math.abs(document.querySelector('#orbito').getBoundingClientRect().left-box.left)>1)throw Error('Órbito se desplaza con el contenido');
        }
      }
      await savePreferences({orbito:false});if(!document.querySelector('#orbito').hidden||document.querySelector('.brand').hidden)throw Error('No permite ocultar Órbito');
      await savePreferences({orbito:true});if(!document.querySelector('#orbitoEnabled').checked||document.querySelector('#orbito').hidden)throw Error('No permite mostrar Órbito');
    })()`);
    await win.webContents.executeJavaScript(`(async()=>{
      const previousView=new Date(view),previousSelection=new Date(selectedDate),previousEvents=calendarEvents;
      await requestHolidayYear(2028,true);
      if(!holidayYears.get(2028)?.holidays.length||!holidayYears.get(2028)?.error)throw Error('Descarta datos guardados cuando la fuente informa un error');
      view=new Date(2026,0,1);selectedDate=new Date(2026,0,1);await requestHolidayYear(2026,true);calendar();
      const holidayCell=[...document.querySelectorAll('#days button')].find(button=>button.textContent==='1');
      if(!holidayCell.classList.contains('isHoliday')||!holidayCell.title.includes('Año Nuevo')||!holidayCell.getAttribute('aria-label').includes('Año Nuevo'))throw Error('No marca ni describe el feriado');
      if(!document.querySelector('#holidayDetails').textContent.includes('Año Nuevo')||document.querySelector('#holidayDetails button'))throw Error('Detalle de feriado editable o inexistente');
      calendarEvents=[...previousEvents,{id:'holiday-user-event',title:'Evento propio en feriado',start:new Date(2026,0,1,10).getTime(),reminderMinutes:10}];calendar();
      if(!document.querySelector('#eventList').textContent.includes('Evento propio en feriado')||!document.querySelector('#holidayDetails').textContent.includes('Año Nuevo'))throw Error('Feriados y eventos no conviven');
      if(calendarEvents.some(event=>event.title==='Año Nuevo'))throw Error('Feriado agregado a eventos personales');
      for(const skin of ['classic','pixel','terminal','pocket','synthwave']) {
        await savePreferences({skin});calendar();
        const marker=getComputedStyle(document.querySelector('#days .isHoliday'),'::before');
        if(marker.content==='none'||marker.content==='normal')throw Error('Marcador de feriado invisible en '+skin);
      }
      view=new Date(2026,2,23);selectedDate=new Date(2026,2,23);calendar();
      if(!document.querySelector('#days .isNonWorking')||!document.querySelector('#holidayDetails').textContent.includes('no laborable'))throw Error('Confunde día turístico con feriado');
      view=new Date(2027,7,16);selectedDate=new Date(2027,7,16);
      acceptHolidayYear({year:2027,holidays:[{date:'2027-08-16',name:'San Martín',kind:'holiday',detail:'Feriado nacional'}],updatedAt:Date.now(),source:'Nager.Date',provisional:true,loading:false,stale:false});
      if(!document.querySelector('#holidayStatus').textContent.includes('referencia')||!document.querySelector('#holidayDetails').textContent.includes('San Martín'))throw Error('No informa calendario de referencia');
      acceptHolidayYear({year:2027,holidays:[{date:'2027-08-16',name:'San Martín actualizado',kind:'holiday',detail:'Feriado nacional trasladable'}],updatedAt:Date.now()+1,source:'Argentina.gob.ar',provisional:false,loading:false,stale:false});
      if(document.querySelector('#holidayStatus').textContent.includes('referencia')||!document.querySelector('#holidayDetails').textContent.includes('actualizado'))throw Error('No actualiza el calendario al publicarse');
      calendarEvents=previousEvents;view=previousView;selectedDate=previousSelection;calendar();
    })()`);
    await win.webContents.executeJavaScript(`(async()=>{
      const year=new Date().getFullYear()+1;expand(true);document.querySelector('[data-tab="calendar"]').click();
      selectedDate=new Date(year,0,18);view=new Date(selectedDate);calendar();openEvent();
      document.querySelector('#eventTitle').value='Vacaciones de prueba';
      document.querySelector('#eventAllDay').checked=true;document.querySelector('#eventAllDay').dispatchEvent(new Event('change'));
      document.querySelector('#eventDate').value=year+'-01-18';document.querySelector('#eventEndDate').value=year+'-01-22';syncEventRange();
      if(!document.querySelector('#eventTime').disabled||document.querySelector('#eventEndField').hidden||document.querySelector('#eventReminder').value!=='-1'||!document.querySelector('#eventRecurrence').disabled)throw Error('Formulario de rango incorrecto');
      document.querySelector('#eventForm').requestSubmit();await new Promise(resolve=>setTimeout(resolve,150));
      const vacation=calendarEvents.find(event=>event.title==='Vacaciones de prueba');
      if(!vacation||vacation.end!==new Date(year,0,23).getTime()||!vacation.allDay||calendarEvents.filter(event=>event.title==='Vacaciones de prueba').length!==1)throw Error('No guarda un único rango inclusivo');
      for(let day=17;day<=23;day++){
        selectedDate=new Date(year,0,day);calendar();
        const cell=[...document.querySelectorAll('#days button')].find(cell=>cell.textContent===String(day));
        const visible=document.querySelector('#eventList').textContent.includes('Vacaciones de prueba');
        if(visible!==(day>=18&&day<=22)||cell.classList.contains('hasEvent')!==(day>=18&&day<=22))throw Error('Rango mal proyectado el día '+day);
        if(cell.classList.contains('hasRange')!==(day>=18&&day<=22))throw Error('Falta franja el día '+day);
        if(day>=18&&day<=22&&cell.dataset.rangeId!==vacation.id)throw Error('Agrupa eventos distintos');
        if(day===18&&!cell.classList.contains('rangeStart'))throw Error('Falta extremo inicial');
        if(day===22&&!cell.classList.contains('rangeEnd'))throw Error('Falta extremo final');
      }
      selectedDate=new Date(year,0,20);calendar();document.querySelector('#eventList .eventText').click();
      if(document.querySelector('#eventEndDate').value!==year+'-01-22'||document.querySelector('#eventDate').value!==year+'-01-18')throw Error('Editar desde el medio pierde el rango');
      document.querySelector('#eventEndDate').value=year+'-01-24';document.querySelector('#eventForm').requestSubmit();await new Promise(resolve=>setTimeout(resolve,150));
      if(calendarEvents.find(event=>event.id===vacation.id).end!==new Date(year,0,25).getTime())throw Error('No edita el rango completo');
      for(const skin of ['classic','pixel','terminal','pocket','synthwave']) {
        await savePreferences({skin});closeEvent();calendar();
        const band=getComputedStyle(document.querySelector('#days .hasRange'));
        if(band.backgroundColor==='rgba(0, 0, 0, 0)'||band.borderTopStyle!=='solid')throw Error('Franja invisible en '+skin);
        openEvent(calendarEvents.find(event=>event.id===vacation.id));
        if(document.querySelector('#eventEndDate').getBoundingClientRect().width<=0||document.querySelector('#eventTimeField').hidden!==true)throw Error('Rango oculto en '+skin);
      }
      closeEvent();
      const savedEvents=calendarEvents;
      calendarEvents=[...savedEvents,{id:'cross-month-band',title:'Cruza de mes',start:new Date(year,0,30).getTime(),end:new Date(year,1,4).getTime(),allDay:true,reminderMinutes:-1}];
      view=new Date(year,0,30);selectedDate=new Date(year,0,30);calendar();
      let bandCells=[...document.querySelectorAll('#days [data-range-id="cross-month-band"]')];
      if(bandCells.length!==2||!bandCells[0].classList.contains('rangeStart')||!bandCells[1].classList.contains('rangeEnd'))throw Error('No recorta el rango al final del mes/semana');
      view=new Date(year,1,1);selectedDate=new Date(year,1,1);calendar();
      bandCells=[...document.querySelectorAll('#days [data-range-id="cross-month-band"]')];
      if(bandCells.length!==3||!bandCells[0].classList.contains('rangeStart')||!bandCells[2].classList.contains('rangeEnd'))throw Error('No continúa el rango en el mes siguiente');
      calendarEvents=[...savedEvents,{id:'adjacent-band',title:'Otro rango',start:new Date(year,0,25).getTime(),end:new Date(year,0,27).getTime(),allDay:true,reminderMinutes:-1},{id:'overlap-band',title:'Superpuesto',start:new Date(year,0,20).getTime(),end:new Date(year,0,22).getTime(),allDay:true,reminderMinutes:-1}];
      view=new Date(year,0,20);selectedDate=new Date(year,0,20);calendar();
      const cellByDay=day=>[...document.querySelectorAll('#days button')].find(cell=>cell.textContent===String(day));
      if(!cellByDay(24).classList.contains('rangeEnd')||!cellByDay(25).classList.contains('rangeStart')||cellByDay(24).dataset.rangeId===cellByDay(25).dataset.rangeId)throw Error('Une rangos de eventos diferentes');
      if(!cellByDay(20).title.includes('Superpuesto')||!cellByDay(20).classList.contains('hasExtraEvent'))throw Error('No informa eventos superpuestos');
      calendarEvents=savedEvents;view=new Date(year,0,21);
      closeEvent();selectedDate=new Date(year,0,21);calendar();
      document.querySelector('#eventList .eventRow>button:last-child').click();await new Promise(resolve=>setTimeout(resolve,150));
      if(calendarEvents.some(event=>event.id===vacation.id))throw Error('No elimina todo el rango');
      await calendarCommand('undo');if(!calendarEvents.some(event=>event.id===vacation.id&&event.end===new Date(year,0,25).getTime()))throw Error('No recupera el rango');
      await calendarCommand('remove',vacation.id);
      view=new Date();selectedDate=new Date();calendar();openEvent();
      if(document.querySelector('#eventAllDay').checked||document.querySelector('#eventTime').disabled||!document.querySelector('#eventEndField').hidden||document.querySelector('#eventRecurrence').disabled)throw Error('Nuevo evento normal conserva campos del rango');
      closeEvent();
    })()`);
    win.webContents.debugger.attach('1.3');
    try {
      await win.webContents.debugger.sendCommand('DOM.enable');
      await win.webContents.debugger.sendCommand('CSS.enable');
      await win.webContents.debugger.sendCommand('Emulation.setEmulatedMedia', {
        features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
      });
      await win.webContents.executeJavaScript(
        `(()=>{if(getComputedStyle(document.querySelector('#orbito .orbito-float')).animationName!=='none')throw Error('Órbito ignora reducir movimiento');})()`,
      );
      await win.webContents.debugger.sendCommand('Emulation.setEmulatedMedia', { features: [] });
      const { root } = await win.webContents.debugger.sendCommand('DOM.getDocument');
      for (const skin of ['terminal', 'pixel', 'synthwave']) {
        await win.webContents.executeJavaScript(`savePreferences({skin:'${skin}',accent:'amber'})`);
        for (const selector of ['#today', '#locate', '#filesDrop', '#appearanceBack']) {
          const { nodeId } = await win.webContents.debugger.sendCommand('DOM.querySelector', {
            nodeId: root.nodeId,
            selector,
          });
          await win.webContents.debugger.sendCommand('CSS.forcePseudoState', {
            nodeId,
            forcedPseudoClasses: ['hover', 'focus-visible'],
          });
          await win.webContents.executeJavaScript(
            `(()=>{const style=getComputedStyle(document.querySelector('${selector}'));if(style.color!=='rgb(245, 196, 124)'||style.outlineColor!=='rgb(245, 196, 124)')throw Error('Hover o foco sin tematizar: ${selector}');})()`,
          );
          await win.webContents.debugger.sendCommand('CSS.forcePseudoState', {
            nodeId,
            forcedPseudoClasses: [],
          });
        }
      }
      await win.webContents.executeJavaScript(
        `(async()=>{await savePreferences({skin:'synthwave'});document.querySelectorAll('[data-tab]').forEach(button=>{button.click();if(document.getElementById(button.dataset.tab).hidden)throw Error('Synthwave oculta pestaña');});if(!getComputedStyle(document.querySelector('#focusRing')).backgroundImage.includes('conic-gradient'))throw Error('Synthwave pierde progreso de Enfoque');})()`,
      );
      for (const skin of ['classic', 'pixel', 'terminal', 'pocket', 'synthwave']) {
        let previousHover = '';
        for (const accent of ['violet', 'blue', 'mint', 'amber', 'album']) {
          await win.webContents.executeJavaScript(
            `(async()=>{await savePreferences({skin:'${skin}',accent:'${accent}'});if('${accent}'==='album'){albumTint='230,150,180';applyAccent();}openPreferences();})()`,
          );
          for (const selector of [`[data-accent="${accent}"]`, '[data-position="left"]']) {
            const { nodeId } = await win.webContents.debugger.sendCommand('DOM.querySelector', {
              nodeId: root.nodeId,
              selector,
            });
            const before = await win.webContents.executeJavaScript(
              `getComputedStyle(document.querySelector('${selector}')).backgroundColor`,
            );
            await win.webContents.debugger.sendCommand('CSS.forcePseudoState', {
              nodeId,
              forcedPseudoClasses: ['hover', 'focus-visible'],
            });
            const hover = await win.webContents.executeJavaScript(
              `(()=>{const s=getComputedStyle(document.querySelector('${selector}'));if(!s.backgroundColor.includes('color(srgb')||s.outlineStyle!=='solid')throw Error('Estado sin tematizar: ${skin} ${accent}');return s.backgroundColor;})()`,
            );
            if (hover === before) throw Error(`Hover invisible en ${skin} ${accent}`);
            if (selector.startsWith('[data-accent')) {
              if (hover === previousHover) throw Error('Hover fijo entre paletas');
              previousHover = hover;
            }
            await win.webContents.debugger.sendCommand('CSS.forcePseudoState', {
              nodeId,
              forcedPseudoClasses: [],
            });
          }
        }
      }
    } finally {
      win.webContents.debugger.detach();
    }
    await win.webContents.executeJavaScript("savePreferences({skin:'classic'})");
    if (process.argv.includes('--preview-range') || process.argv.includes('--preview-range-band')) {
      await win.webContents.executeJavaScript(
        `(async()=>{await savePreferences({skin:'classic'});view=new Date(2027,0,18);selectedDate=new Date(view);expand(true);document.querySelector('[data-tab="calendar"]').click();calendar();openEvent();document.querySelector('#eventTitle').value='Vacaciones';document.querySelector('#eventAllDay').checked=true;document.querySelector('#eventAllDay').dispatchEvent(new Event('change'));document.querySelector('#eventDate').value='2027-01-18';document.querySelector('#eventEndDate').value='2027-01-22';syncEventRange();})()`,
      );
      if (process.argv.includes('--preview-range-band'))
        await win.webContents.executeJavaScript(
          `(()=>{calendarEvents=[{id:'preview-band',title:'Vacaciones',start:new Date(2027,0,18).getTime(),end:new Date(2027,0,23).getTime(),allDay:true,reminderMinutes:-1}];closeEvent();calendar();})()`,
        );
      win.showInactive();
      await new Promise((resolve) => setTimeout(resolve, 700));
      const fs = await import('node:fs/promises');
      await fs.writeFile(
        path.join(
          process.env.LOCALAPPDATA!,
          'Bita',
          process.argv.includes('--preview-range-band')
            ? 'range-band-preview.png'
            : 'range-preview.png',
        ),
        (await win.webContents.capturePage()).toPNG(),
      );
    }
    if (process.argv.includes('--preview-holidays')) {
      await win.webContents.executeJavaScript(
        `(async()=>{await savePreferences({skin:'classic'});view=new Date(2026,0,1);selectedDate=new Date(2026,0,1);await requestHolidayYear(2026,true);calendar();expand(true);document.querySelector('[data-tab="calendar"]').click();})()`,
      );
      win.showInactive();
      await new Promise((resolve) => setTimeout(resolve, 700));
      const fs = await import('node:fs/promises');
      await fs.writeFile(
        path.join(process.env.LOCALAPPDATA!, 'Bita', 'holidays-preview.png'),
        (await win.webContents.capturePage()).toPNG(),
      );
    }
    if (
      process.argv.includes('--preview-pixel') ||
      process.argv.includes('--preview-terminal') ||
      process.argv.includes('--preview-pocket') ||
      process.argv.includes('--preview-synthwave')
    ) {
      await win.webContents.executeJavaScript(
        `(async()=>{await savePreferences({skin:'${process.argv.includes('--preview-synthwave') ? 'synthwave' : process.argv.includes('--preview-pocket') ? 'pocket' : process.argv.includes('--preview-terminal') ? 'terminal' : 'pixel'}'});expand(true);document.querySelector('[data-tab="music"]').click();showSpotify({available:true,title:'Tu canción',artist:'Tu artista',playing:true});})()`,
      );
      win.showInactive();
      await new Promise((resolve) => setTimeout(resolve, 500));
      const fs = await import('node:fs/promises');
      await fs.writeFile(
        path.join(
          process.env.LOCALAPPDATA!,
          'Bita',
          process.argv.includes('--preview-synthwave')
            ? 'synthwave-preview.png'
            : process.argv.includes('--preview-pocket')
              ? 'pocket-preview.png'
              : process.argv.includes('--preview-terminal')
                ? 'terminal-preview.png'
                : 'pixel-preview.png',
        ),
        (await win.webContents.capturePage()).toPNG(),
      );
    }
    if (errors.length) throw Error(errors.join('\n'));
    console.log(result);
    app.exit(0);
  } catch (e) {
    console.error(e);
    if (errors.length) console.error(errors.join('\n'));
    app.exit(1);
  }
});
