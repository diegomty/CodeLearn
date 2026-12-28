(() => {
  'use strict';

  const KEY = 'codelearn.v1';
  const SHELLS = ['Bash', 'PowerShell', 'CMD', 'Python', 'SQL', 'Otro'];
  const CASE_INSENSITIVE = new Set(['PowerShell', 'CMD', 'SQL']);
  const VAR_RE = /\{\{\s*([\w-]+)\s*\}\}/g;

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // ---------- Utilidades ----------
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
  const uid = () => (crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36) + Math.random().toString(36).slice(2));
  const norm = (s) => String(s).trim().replace(/\s+/g, ' ');
  const tokenize = (s) => norm(s).match(/"[^"]*"|'[^']*'|\S+/g) || [];
  const hl = (cmd) => esc(cmd).replace(VAR_RE, '<span class="var">$&</span>');
  const varsOf = (cmd) => [...new Set([...cmd.matchAll(VAR_RE)].map((m) => m[1]))];
  const reEscape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  // Convierte una plantilla con {{variables}} en una expresión regular que acepta cualquier valor en ellas.
  function templateRegex(template, shell) {
    const body = template.split(/\{\{\s*[\w-]+\s*\}\}/).map(reEscape).join('(.+)');
    return new RegExp('^' + body + '$', CASE_INSENSITIVE.has(shell) ? 'i' : '');
  }

  let toastTimer;
  function toast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 1800);
  }

  async function copyText(text) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      if (!ok) { toast('No se pudo copiar'); return; }
    }
    toast('Copiado');
  }

  // ---------- Datos ----------
  function seed() {
    const now = Date.now();
    const mk = (o, i) => ({
      id: uid(), tags: [], parts: [], notes: '', favorite: false,
      createdAt: now - i, updatedAt: now - i, stats: { attempts: 0, correct: 0, last: 0 }, ...o,
    });
    return [
      {
        title: 'Escanear todos los puertos y detectar versiones',
        command: 'nmap -sV -p- {{ip}}', shell: 'Bash', category: 'Reconocimiento', tags: ['nmap', 'puertos'],
        description: 'Revisa los 65535 puertos TCP de un host e intenta identificar qué servicio y versión corre en cada puerto abierto.',
        parts: [
          { token: 'nmap', meaning: 'Herramienta de escaneo de red' },
          { token: '-sV', meaning: 'Detecta la versión de cada servicio' },
          { token: '-p-', meaning: 'Todos los puertos (1-65535), no solo los 1000 comunes' },
          { token: '{{ip}}', meaning: 'IP o dominio del objetivo' },
        ],
        notes: 'Solo sobre equipos propios o con autorización por escrito.',
      },
      {
        title: 'Ver qué puertos están en escucha',
        command: 'ss -tulpn', shell: 'Bash', category: 'Redes', tags: ['puertos', 'sockets'],
        description: 'Lista los sockets TCP y UDP que están esperando conexiones y qué proceso es dueño de cada uno.',
        parts: [
          { token: 'ss', meaning: 'Muestra estadísticas de sockets (reemplazo de netstat)' },
          { token: '-tulpn', meaning: 't=TCP, u=UDP, l=en escucha, p=proceso, n=números sin resolver nombres' },
        ],
        notes: 'Con sudo se ven también los procesos de otros usuarios.',
      },
      {
        title: 'Buscar un texto dentro de una carpeta',
        command: 'grep -rn "{{texto}}" {{ruta}}', shell: 'Bash', category: 'Archivos', tags: ['grep', 'búsqueda'],
        description: 'Busca un texto en todos los archivos de una carpeta y sus subcarpetas, mostrando archivo y número de línea.',
        parts: [
          { token: 'grep', meaning: 'Busca patrones de texto' },
          { token: '-rn', meaning: 'r=recursivo, n=muestra número de línea' },
          { token: '"{{texto}}"', meaning: 'Lo que quieres encontrar' },
          { token: '{{ruta}}', meaning: 'Carpeta donde buscar' },
        ],
      },
      {
        title: 'Dar permisos 750 a un archivo',
        command: 'chmod 750 {{archivo}}', shell: 'Bash', category: 'Permisos', tags: ['chmod'],
        description: 'El dueño puede leer, escribir y ejecutar; el grupo leer y ejecutar; el resto no tiene acceso.',
        parts: [
          { token: 'chmod', meaning: 'Cambia los permisos' },
          { token: '750', meaning: '7=rwx dueño, 5=r-x grupo, 0=--- otros' },
          { token: '{{archivo}}', meaning: 'Archivo o carpeta a modificar' },
        ],
      },
      {
        title: 'Puertos en escucha en Windows',
        command: 'Get-NetTCPConnection -State Listen', shell: 'PowerShell', category: 'Redes', tags: ['puertos', 'windows'],
        description: 'Muestra las conexiones TCP que están en estado de escucha en el equipo.',
        parts: [
          { token: 'Get-NetTCPConnection', meaning: 'Lista conexiones TCP' },
          { token: '-State', meaning: 'Filtra por estado de la conexión' },
          { token: 'Listen', meaning: 'Solo las que esperan conexiones entrantes' },
        ],
      },
      {
        title: 'Calcular el hash SHA256 de un archivo',
        command: 'Get-FileHash {{archivo}} -Algorithm SHA256', shell: 'PowerShell', category: 'Integridad', tags: ['hash', 'windows'],
        description: 'Calcula la huella SHA256 de un archivo para comprobar que no fue alterado o compararlo con el hash publicado.',
        parts: [
          { token: 'Get-FileHash', meaning: 'Calcula el hash de un archivo' },
          { token: '{{archivo}}', meaning: 'Ruta del archivo' },
          { token: '-Algorithm', meaning: 'Elige el algoritmo' },
          { token: 'SHA256', meaning: 'Algoritmo de hash a usar' },
        ],
      },
    ].map(mk);
  }

  function sanitize(o) {
    if (!o || typeof o !== 'object' || typeof o.command !== 'string' || !o.command.trim()) return null;
    const s = o.stats || {};
    return {
      id: typeof o.id === 'string' && o.id ? o.id : uid(),
      title: String(o.title || o.command).slice(0, 200),
      command: o.command,
      description: String(o.description || ''),
      category: String(o.category || ''),
      shell: SHELLS.includes(o.shell) ? o.shell : 'Otro',
      tags: Array.isArray(o.tags) ? o.tags.map(String).filter(Boolean) : [],
      parts: Array.isArray(o.parts)
        ? o.parts.filter((p) => p && p.token).map((p) => ({ token: String(p.token), meaning: String(p.meaning || '') }))
        : [],
      notes: String(o.notes || ''),
      favorite: !!o.favorite,
      createdAt: Number(o.createdAt) || Date.now(),
      updatedAt: Number(o.updatedAt) || Date.now(),
      stats: { attempts: Number(s.attempts) || 0, correct: Number(s.correct) || 0, last: Number(s.last) || 0 },
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const data = JSON.parse(raw);
        if (Array.isArray(data)) return data.map(sanitize).filter(Boolean);
      }
    } catch { /* datos ilegibles: se empieza con los ejemplos */ }
    return seed();
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(items));
    } catch {
      toast('No se pudo guardar en este navegador');
    }
  }

  let items = load();
  const filters = { q: '', cat: '', shell: '', fav: false };
  const byId = (id) => items.find((it) => it.id === id);
  const categories = () => [...new Set(items.map((it) => it.category).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));

  // ---------- Biblioteca ----------
  function filtered() {
    const q = filters.q.toLowerCase();
    return items
      .filter((it) => {
        if (filters.cat && it.category !== filters.cat) return false;
        if (filters.shell && it.shell !== filters.shell) return false;
        if (filters.fav && !it.favorite) return false;
        if (!q) return true;
        return [it.title, it.command, it.description, it.category, it.notes, it.tags.join(' ')]
          .join(' ').toLowerCase().includes(q);
      })
      .sort((a, b) => (b.favorite - a.favorite) || (b.updatedAt - a.updatedAt));
  }

  function statText(it) {
    const { attempts, correct } = it.stats;
    if (!attempts) return 'Sin practicar todavía';
    return `Practicado ${attempts} ${attempts === 1 ? 'vez' : 'veces'} · ${Math.round((correct / attempts) * 100)}% a la primera`;
  }

  function partsHTML(it) {
    return `<div class="parts-table">${it.parts.map((p) => `<code>${hl(p.token)}</code><span>${esc(p.meaning)}</span>`).join('')}</div>`;
  }

  function cardHTML(it) {
    const vars = varsOf(it.command);
    return `
    <article class="card" data-id="${esc(it.id)}">
      <div class="card-head">
        <h3>${esc(it.title)}</h3>
        <button class="icon star ${it.favorite ? 'on' : ''}" data-act="fav" aria-label="Favorito" aria-pressed="${it.favorite}">${it.favorite ? '★' : '☆'}</button>
      </div>
      <div class="meta">
        <span class="badge shell">${esc(it.shell)}</span>
        ${it.category ? `<span class="badge">${esc(it.category)}</span>` : ''}
        ${it.tags.map((t) => `<span class="badge tag">${esc(t)}</span>`).join('')}
      </div>
      <div class="cmd"><code>${hl(it.command)}</code><button class="copy" data-act="copy">Copiar</button></div>
      ${it.description ? `<p class="desc">${esc(it.description)}</p>` : ''}
      ${vars.length ? `
      <details class="fill">
        <summary>Rellenar variables y copiar</summary>
        <div class="fill-grid">
          ${vars.map((v) => `<label>${esc(v)}<input data-var="${esc(v)}" autocomplete="off" autocapitalize="off" spellcheck="false"></label>`).join('')}
        </div>
        <div class="cmd"><code class="fill-out">${hl(it.command)}</code><button class="copy" data-act="copy-filled">Copiar</button></div>
      </details>` : ''}
      ${it.parts.length ? `<details><summary>Desglose del comando</summary>${partsHTML(it)}</details>` : ''}
      ${it.notes ? `<div class="notes">${esc(it.notes)}</div>` : ''}
      <div class="card-foot">
        <span class="stat">${statText(it)}</span>
        <button class="btn ghost small" data-act="edit">Editar</button>
        <button class="btn ghost small danger" data-act="del">Eliminar</button>
      </div>
    </article>`;
  }

  function renderChips() {
    const cats = categories();
    if (filters.cat && !cats.includes(filters.cat)) filters.cat = '';
    $('#chips').innerHTML = [['', 'Todas'], ...cats.map((c) => [c, c])]
      .map(([v, label]) => `<button class="chip ${filters.cat === v ? 'active' : ''}" data-cat="${esc(v)}">${esc(label)}</button>`)
      .join('');
  }

  function renderList() {
    const rows = filtered();
    $('#list').innerHTML = rows.length
      ? rows.map(cardHTML).join('')
      : items.length
        ? '<div class="empty"><b>Nada coincide</b>Prueba con otra búsqueda o quita los filtros.</div>'
        : '<div class="empty"><b>Tu biblioteca está vacía</b>Guarda tu primer comando con «Nuevo comando».</div>';
  }

  function renderLibrary() { renderChips(); renderList(); }

  function filledCommand(card) {
    const it = byId(card.dataset.id);
    const values = Object.fromEntries($$('[data-var]', card).map((i) => [i.dataset.var, i.value]));
    return it.command.replace(VAR_RE, (m, name) => values[name] || m);
  }

  $('#list').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const card = btn.closest('.card');
    const it = byId(card.dataset.id);
    if (!it) return;
    switch (btn.dataset.act) {
      case 'copy': copyText(it.command); break;
      case 'copy-filled': copyText(filledCommand(card)); break;
      case 'fav': it.favorite = !it.favorite; save(); renderList(); break;
      case 'edit': openEditor(it); break;
      case 'del':
        if (confirm(`¿Eliminar «${it.title}»? No se puede deshacer.`)) {
          items = items.filter((x) => x.id !== it.id);
          save(); renderLibrary(); toast('Eliminado');
        }
        break;
    }
  });

  $('#list').addEventListener('input', (e) => {
    if (!e.target.matches('[data-var]')) return;
    const card = e.target.closest('.card');
    $('.fill-out', card).innerHTML = hl(filledCommand(card));
  });

  $('#chips').addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (!chip) return;
    filters.cat = chip.dataset.cat;
    renderLibrary();
  });

  $('#search').addEventListener('input', (e) => { filters.q = e.target.value.trim(); renderList(); });

  const fShell = $('#f-shell');
  fShell.innerHTML = '<option value="">Todas las terminales</option>' + SHELLS.map((s) => `<option>${s}</option>`).join('');
  fShell.addEventListener('change', () => { filters.shell = fShell.value; renderList(); });

  $('#f-fav').addEventListener('click', (e) => {
    filters.fav = !filters.fav;
    e.currentTarget.setAttribute('aria-pressed', filters.fav);
    renderList();
  });

  // ---------- Editor ----------
  const dlg = $('#editor');
  const form = $('#editor-form');
  const partsRows = $('#parts-rows');
  let editingId = null;

  form.elements.shell.innerHTML = SHELLS.map((s) => `<option>${s}</option>`).join('');

  function partRow(token = '', meaning = '') {
    const row = document.createElement('div');
    row.className = 'part-row';
    row.innerHTML = `
      <input class="p-token" placeholder="parte" autocapitalize="off" spellcheck="false" aria-label="Parte del comando">
      <input class="p-mean" placeholder="qué significa" aria-label="Significado">
      <button type="button" class="btn ghost small" data-act="rm-part" aria-label="Quitar fila">✕</button>`;
    $('.p-token', row).value = token;
    $('.p-mean', row).value = meaning;
    return row;
  }

  const readParts = () => $$('.part-row', partsRows)
    .map((r) => ({ token: $('.p-token', r).value.trim(), meaning: $('.p-mean', r).value.trim() }))
    .filter((p) => p.token);

  function openEditor(it) {
    editingId = it ? it.id : null;
    $('#editor-title').textContent = it ? 'Editar comando' : 'Nuevo comando';
    form.reset();
    const f = form.elements;
    f.title.value = it?.title || '';
    f.command.value = it?.command || '';
    f.description.value = it?.description || '';
    f.category.value = it?.category || (filters.cat || '');
    f.shell.value = it?.shell || filters.shell || 'Bash';
    f.tags.value = it?.tags.join(', ') || '';
    f.notes.value = it?.notes || '';
    partsRows.replaceChildren(...(it?.parts || []).map((p) => partRow(p.token, p.meaning)));
    $('#cat-list').innerHTML = categories().map((c) => `<option value="${esc(c)}">`).join('');
    dlg.showModal();
  }

  $('#parts-add').addEventListener('click', () => {
    const row = partRow();
    partsRows.append(row);
    $('.p-token', row).focus();
  });

  $('#parts-gen').addEventListener('click', () => {
    const known = new Map(readParts().map((p) => [p.token, p.meaning]));
    const tokens = tokenize(form.elements.command.value);
    if (!tokens.length) { toast('Escribe primero el comando'); return; }
    partsRows.replaceChildren(...tokens.map((t) => partRow(t, known.get(t) || '')));
  });

  partsRows.addEventListener('click', (e) => {
    if (e.target.closest('[data-act="rm-part"]')) e.target.closest('.part-row').remove();
  });

  $('#editor-cancel').addEventListener('click', () => dlg.close());

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const f = form.elements;
    const command = f.command.value.trim();
    const title = f.title.value.trim();
    if (!command || !title) return;
    const now = Date.now();
    const data = {
      title, command,
      description: f.description.value.trim(),
      category: f.category.value.trim(),
      shell: f.shell.value,
      tags: [...new Set(f.tags.value.split(',').map((t) => t.trim().replace(/^#/, '')).filter(Boolean))],
      parts: readParts(),
      notes: f.notes.value.trim(),
      updatedAt: now,
    };
    const existing = editingId && byId(editingId);
    if (existing) {
      Object.assign(existing, data);
    } else {
      items.push({ id: uid(), favorite: false, createdAt: now, stats: { attempts: 0, correct: 0, last: 0 }, ...data });
    }
    save();
    dlg.close();
    renderLibrary();
    toast('Guardado');
  });

  $('#btn-new').addEventListener('click', () => openEditor(null));
  $('#fab').addEventListener('click', () => openEditor(null));

  // ---------- Exportar / importar ----------
  const menu = $('.menu');
  document.addEventListener('click', (e) => { if (!menu.contains(e.target)) menu.open = false; });

  $('#btn-export').addEventListener('click', () => {
    menu.open = false;
    const blob = new Blob([JSON.stringify(items, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `codelearn-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  $('#btn-import').addEventListener('click', () => { menu.open = false; $('#file-import').click(); });

  $('#file-import').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      if (!Array.isArray(data)) throw new Error('formato');
      const incoming = data.map(sanitize).filter(Boolean);
      if (!incoming.length) throw new Error('vacío');
      let added = 0, updated = 0;
      for (const it of incoming) {
        const i = items.findIndex((x) => x.id === it.id);
        if (i >= 0) { items[i] = it; updated++; } else { items.push(it); added++; }
      }
      save(); renderLibrary();
      toast(`Importados: ${added} nuevos, ${updated} actualizados`);
    } catch {
      toast('Ese archivo no es una copia válida de CodeLearn');
    }
  });

  // ---------- Práctica ----------
  const pEl = $('#practice');
  let p = { phase: 'setup', cat: '', count: 5, fav: false };

  function practicePool() {
    return items.filter((it) => (!p.cat || it.category === p.cat) && (!p.fav || it.favorite));
  }

  // Primero lo nunca practicado, luego lo que peor sale, luego lo más antiguo.
  function priority(it) {
    const { attempts, correct, last } = it.stats;
    if (!attempts) return -1 + Math.random() * 0.1;
    const ageDays = (Date.now() - last) / 864e5;
    return correct / attempts - Math.min(ageDays, 30) / 60 + Math.random() * 0.1;
  }

  function startPractice() {
    const pool = practicePool().sort((a, b) => priority(a) - priority(b));
    const queue = (p.count ? pool.slice(0, p.count) : pool).map((it) => it.id);
    for (let i = queue.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [queue[i], queue[j]] = [queue[j], queue[i]];
    }
    Object.assign(p, { phase: 'run', queue, idx: 0, results: [] });
    resetQuestion();
    renderPractice();
  }

  function resetQuestion() { Object.assign(p, { hint: 0, failed: false, done: false }); }

  function renderSetup() {
    const cats = categories();
    if (p.cat && !cats.includes(p.cat)) p.cat = '';
    const n = practicePool().length;
    pEl.innerHTML = `
      <div class="p-box">
        <h2>Practicar</h2>
        <p class="p-sub">Te muestro para qué sirve un comando y tú lo escribes de memoria. Salen primero los que no has practicado o los que más te cuestan.</p>
        <div class="p-setup">
          <label>Categoría
            <select id="p-cat"><option value="">Todas</option>${cats.map((c) => `<option ${c === p.cat ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
          </label>
          <label>Cuántos comandos
            <select id="p-count">${[[5, '5'], [10, '10'], [0, 'Todos']].map(([v, l]) => `<option value="${v}" ${v === p.count ? 'selected' : ''}>${l}</option>`).join('')}</select>
          </label>
          <label class="check"><input type="checkbox" id="p-fav" ${p.fav ? 'checked' : ''}> Solo favoritos</label>
          <div class="row">
            <button class="btn primary" id="p-start" ${n ? '' : 'disabled'}>Empezar</button>
          </div>
          <span class="p-sub">${n ? `${n} ${n === 1 ? 'comando disponible' : 'comandos disponibles'}` : 'No hay comandos con esos filtros.'}</span>
        </div>
      </div>`;
  }

  function hintHTML(it) {
    const toks = tokenize(it.command);
    return toks.map((t, i) => (i < p.hint ? `<span class="tok">${hl(t)}</span>` : '<span class="tok hide">···</span>')).join(' ');
  }

  function diffHTML(it, value) {
    const exp = tokenize(it.command);
    const got = tokenize(value);
    const out = got.map((t, i) => {
      const ok = exp[i] !== undefined && templateRegex(exp[i], it.shell).test(t);
      return `<span class="tok ${ok ? 'ok' : 'bad'}">${esc(t)}</span>`;
    });
    let msg = '';
    if (got.length < exp.length) msg = ` Faltan ${exp.length - got.length} parte(s).`;
    else if (got.length > exp.length) msg = ` Sobran ${got.length - exp.length} parte(s).`;
    return { html: out.join(' '), msg };
  }

  function answerHTML(it) {
    return `
      <span class="mono">${hl(it.command)}</span>
      ${it.parts.length ? `<div style="margin-top:10px">${partsHTML(it)}</div>` : ''}
      ${it.notes ? `<div class="notes">${esc(it.notes)}</div>` : ''}`;
  }

  function renderRun() {
    const it = byId(p.queue[p.idx]);
    if (!it) { nextQuestion(); return; }
    const vars = varsOf(it.command);
    const total = p.queue.length;
    pEl.innerHTML = `
      <div class="p-progress"><span>Comando ${p.idx + 1} de ${total}</span><button class="btn ghost small" data-act="quit">Terminar</button></div>
      <div class="p-bar"><i style="width:${(p.idx / total) * 100}%"></i></div>
      <div class="p-box">
        <div class="meta">
          <span class="badge shell">${esc(it.shell)}</span>
          ${it.category ? `<span class="badge">${esc(it.category)}</span>` : ''}
        </div>
        <h2>${esc(it.title)}</h2>
        ${it.description ? `<p>${esc(it.description)}</p>` : ''}
        ${vars.length ? `<p class="p-sub">Usa el valor que quieras para: ${vars.map((v) => `<span class="var mono">${esc(v)}</span>`).join(', ')}</p>` : ''}
        <form id="p-form">
          <div class="prompt"><span>${it.shell === 'PowerShell' ? 'PS&gt;' : '$'}</span>
            <input id="p-input" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Escribe el comando" placeholder="escribe el comando…">
          </div>
          <div id="p-feedback"></div>
          <div class="row" id="p-actions">
            <button type="submit" class="btn primary">Comprobar</button>
            <button type="button" class="btn ghost" data-act="hint">Pista</button>
            <button type="button" class="btn ghost" data-act="reveal">Ver respuesta</button>
          </div>
        </form>
      </div>`;
    $('#p-input').focus();
  }

  function finishQuestion(solved) {
    const it = byId(p.queue[p.idx]);
    const clean = solved && !p.failed && p.hint === 0;
    p.done = true;
    it.stats.attempts++;
    if (clean) it.stats.correct++;
    it.stats.last = Date.now();
    save();
    p.results.push({ title: it.title, clean, solved });
    $('#p-input').disabled = true;
    const head = clean ? '¡Correcto a la primera!' : solved ? 'Correcto.' : 'Esta era la respuesta:';
    $('#p-feedback').innerHTML = `<div class="feedback ${solved ? 'ok' : 'hint'}"><b>${head}</b>${answerHTML(it)}</div>`;
    const last = p.idx === p.queue.length - 1;
    $('#p-actions').innerHTML = `<button type="button" class="btn primary" data-act="next">${last ? 'Ver resultados' : 'Siguiente'}</button>`;
    $('[data-act="next"]').focus();
  }

  function nextQuestion() {
    p.idx++;
    if (p.idx >= p.queue.length) { p.phase = 'done'; } else { resetQuestion(); }
    renderPractice();
  }

  function renderDone() {
    const clean = p.results.filter((r) => r.clean).length;
    pEl.innerHTML = `
      <div class="p-box">
        <h2>Sesión terminada</h2>
        ${p.results.length ? `
        <div class="p-score">${clean}/${p.results.length}</div>
        <p class="p-sub">a la primera, sin pistas</p>
        <ul class="p-results">
          ${p.results.map((r) => `<li><span>${r.clean ? '✅' : r.solved ? '🟡' : '❌'}</span><span>${esc(r.title)}</span></li>`).join('')}
        </ul>` : '<p class="p-sub">No respondiste ningún comando.</p>'}
        <div class="row">
          <button class="btn primary" data-act="again">Otra ronda</button>
          <button class="btn ghost" data-act="setup">Cambiar opciones</button>
        </div>
      </div>`;
  }

  function renderPractice() {
    if (p.phase === 'run') renderRun();
    else if (p.phase === 'done') renderDone();
    else renderSetup();
  }

  pEl.addEventListener('change', (e) => {
    if (p.phase !== 'setup') return;
    if (e.target.id === 'p-cat') p.cat = e.target.value;
    if (e.target.id === 'p-count') p.count = Number(e.target.value);
    if (e.target.id === 'p-fav') p.fav = e.target.checked;
    renderSetup();
  });

  pEl.addEventListener('submit', (e) => {
    e.preventDefault();
    if (p.phase !== 'run' || p.done) return;
    const it = byId(p.queue[p.idx]);
    const value = norm($('#p-input').value);
    if (!value) return;
    if (templateRegex(norm(it.command), it.shell).test(value)) {
      finishQuestion(true);
    } else {
      p.failed = true;
      const d = diffHTML(it, value);
      $('#p-feedback').innerHTML = `<div class="feedback bad"><b>Todavía no.</b>${d.msg} En verde lo que está en su sitio:<span class="mono">${d.html}</span></div>`;
      $('#p-input').focus();
    }
  });

  pEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-act], #p-start');
    if (!btn) return;
    if (btn.id === 'p-start') { startPractice(); return; }
    const it = p.queue ? byId(p.queue[p.idx]) : null;
    switch (btn.dataset.act) {
      case 'hint': {
        const max = Math.max(tokenize(it.command).length - 1, 1);
        p.hint = Math.min(p.hint + 1, max);
        $('#p-feedback').innerHTML = `<div class="feedback hint"><b>Pista ${p.hint}/${max}</b><span class="mono">${hintHTML(it)}</span></div>`;
        $('#p-input').focus();
        break;
      }
      case 'reveal': finishQuestion(false); break;
      case 'next': nextQuestion(); break;
      case 'quit': p.phase = 'done'; renderPractice(); break;
      case 'again': startPractice(); break;
      case 'setup': p.phase = 'setup'; renderPractice(); break;
    }
  });

  // ---------- Navegación ----------
  function show(view) {
    $$('.tab').forEach((t) => t.classList.toggle('active', t.dataset.view === view));
    $('#library').hidden = view !== 'library';
    pEl.hidden = view !== 'practice';
    document.body.classList.toggle('practicing', view === 'practice');
    if (view === 'library') renderLibrary(); else renderPractice();
  }

  $$('.tab').forEach((t) => t.addEventListener('click', () => show(t.dataset.view)));

  show('library');
})();
