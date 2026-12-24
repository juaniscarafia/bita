(() => {
  const drop = document.querySelector<HTMLButtonElement>('#filesDrop')!;
  const status = document.querySelector<HTMLElement>('#filesStatus')!;
  const progress = document.querySelector<HTMLProgressElement>('#filesProgress')!;
  const results = document.querySelector<HTMLElement>('#filesResults')!;
  const retry = document.querySelector<HTMLButtonElement>('#filesRetry')!;
  let busy = false;
  let failed: File[] = [];
  const errorText = (error: unknown) => (error instanceof Error ? error.message : String(error));
  window.bitaFiles
    .destination()
    .then((destination) => {
      document.querySelector<HTMLElement>('#filesDestination')!.textContent = destination;
    })
    .catch((error) => {
      status.textContent = errorText(error);
    });
  window.bitaFiles.onProgress((state) => {
    progress.hidden = false;
    progress.value = state.total ? Math.min(99, (state.bytes / state.total) * 100) : 0;
    status.textContent = `${state.index} de ${state.count} · ${state.name} · ${Math.round(progress.value)} %`;
  });
  async function send(files?: File[]) {
    if (busy) return;
    busy = true;
    setOrbitoTransfer(true);
    drop.disabled = true;
    retry.hidden = true;
    results.replaceChildren();
    status.textContent = 'Conectando con la Raspberry…';
    progress.hidden = false;
    progress.removeAttribute('value');
    try {
      const response = await (files ? window.bitaFiles.copy(files) : window.bitaFiles.pick());
      if ('error' in response) throw Error(response.error);
      const failures = response.filter((item) => !item.ok);
      failed = files?.filter((file) => failures.some((item) => item.name === file.name)) || [];
      for (const item of response) {
        const li = document.createElement('li');
        li.textContent = item.ok ? `✓ ${item.savedAs}` : `× ${item.name}: ${item.error}`;
        results.append(li);
      }
      const count = response.length - failures.length;
      if (count > 0) setOrbitoTransfer(true, true);
      status.textContent = response.length
        ? `${count} archivo(s) copiado(s)${failures.length ? ` · ${failures.length} fallido(s). Podés volver a elegirlos.` : '. Listo.'}`
        : 'Selección cancelada.';
    } catch (error) {
      failed = files || [];
      status.textContent = errorText(error);
    } finally {
      busy = false;
      setOrbitoTransfer(false);
      drop.disabled = false;
      progress.hidden = true;
      retry.hidden = !failed.length;
    }
  }
  drop.onclick = () => void send();
  retry.onclick = () => void send(failed);
  document.querySelector<HTMLButtonElement>('#filesOpen')!.onclick = async () => {
    try {
      const error = await window.bitaFiles.open();
      if (error) status.textContent = error;
    } catch (error) {
      status.textContent = errorText(error);
    }
  };
  function isFiles(event: DragEvent) {
    return event.dataTransfer?.types.includes('Files');
  }
  document.addEventListener('dragover', (event) => {
    if (!isFiles(event)) return;
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = busy ? 'none' : 'copy';
  });
  document.querySelector('#compact')!.addEventListener('dragenter', (event) => {
    if (!isFiles(event as DragEvent)) return;
    expand(true);
    document.querySelector<HTMLButtonElement>('[data-tab="files"]')!.click();
  });
  drop.addEventListener('dragenter', (event) => {
    if (isFiles(event)) drop.classList.add('dragging');
  });
  drop.addEventListener('dragleave', () => drop.classList.remove('dragging'));
  document.addEventListener('drop', (event) => {
    if (!isFiles(event)) return;
    event.preventDefault();
    drop.classList.remove('dragging');
    // Both the compact capsule and this tab are deliberate upload targets.
    if (!(event.target as HTMLElement).closest('#filesDrop,#compact')) return;
    const files = Array.from(event.dataTransfer?.files || []);
    if (files.length) {
      expand(true);
      document.querySelector<HTMLButtonElement>('[data-tab="files"]')!.click();
      void send(files);
    }
  });
})();
