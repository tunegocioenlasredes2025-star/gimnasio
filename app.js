/* ============================================================
   GYM Verano · App (router + vistas)
   Pilares: entrenamiento (gym + correr) · comidas · sueño
   ============================================================ */
(function () {
  'use strict';

  const $ = (sel, ctx) => (ctx || document).querySelector(sel);
  const $$ = (sel, ctx) => Array.from((ctx || document).querySelectorAll(sel));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const num = (v) => { const n = parseFloat(v); return isNaN(n) ? 0 : n; };
  const fmt = (n) => Math.round(n).toLocaleString('es-AR');
  const dec = (n) => (Math.round(n * 10) / 10).toLocaleString('es-AR');
  const maxOf = (arr, f) => arr.reduce((m, x) => Math.max(m, f(x)), 0);
  const cap = (s) => s ? s.charAt(0).toUpperCase() + s.slice(1) : '';

  const ICONS = {
    trophy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 21h8M12 17v4M7 4h10v4a5 5 0 0 1-10 0V4Z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/></svg>',
    up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M5 12l7-7 7 7"/></svg>',
    info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h8"/></svg>',
    quote: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7.2 6C5 7.3 3.7 9.6 3.7 12.4c0 .6.1 1.1.3 1.6.5 1.3 1.7 2.2 3 2.2 1.7 0 3-1.3 3-3s-1.3-3-3-3c-.2 0-.5 0-.7.1.3-1 1-1.9 2-2.5L7.2 6Zm9 0c-2.2 1.3-3.5 3.6-3.5 6.4 0 .6.1 1.1.3 1.6.5 1.3 1.7 2.2 3 2.2 1.7 0 3-1.3 3-3s-1.3-3-3-3c-.2 0-.5 0-.7.1.3-1 1-1.9 2-2.5L16.2 6Z"/></svg>',
    edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>',
    arrowU: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V6M6 12l6-6 6 6"/></svg>',
    arrowD: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v13M6 12l6 6 6-6"/></svg>',
    run: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="14" cy="4.5" r="2"/><path d="M7 21l3-6 3 2v4M6 12l3-4 4 1 3 4 3 1M10 15l-2-1"/></svg>',
    food: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3v8a2 2 0 0 0 4 0V3M9 11v10M17 21V3c-2 0-3.5 2.5-3.5 6s1.5 4 3.5 4"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/></svg>',
    dumbbell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6.5 6.5v11M3.5 9v6M17.5 6.5v11M20.5 9v6M6.5 12h11"/></svg>',
    drop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11Z"/></svg>',
    swap: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4 3 8l4 4M3 8h14M17 20l4-4-4-4M21 16H7"/></svg>',
    dup: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M4 16V6a2 2 0 0 1 2-2h10"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4.5" y="10" width="15" height="10.5" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>',
    camera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8.5A2.5 2.5 0 0 1 5.5 6h1.2l1.1-1.8A1 1 0 0 1 8.7 4h6.6a1 1 0 0 1 .9.5L17.3 6h1.2A2.5 2.5 0 0 1 21 8.5v9A2.5 2.5 0 0 1 18.5 20h-13A2.5 2.5 0 0 1 3 17.5Z"/><circle cx="12" cy="13" r="3.5"/></svg>',
    flame: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3s5 4.2 5 8.6A5 5 0 0 1 7 12c0-2 1-3.4 1-3.4S9 11 11 11c1.4 0 1.6-1.4 1-3-.5-1.3-.5-3.3 0-5Z"/><path d="M12 21a6 6 0 0 0 6-6"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7.5V12l3 2"/></svg>',
  };

  const CAMPO = {
    peso:      { lbl: 'Peso',   ph: 'kg',   im: 'decimal' },
    reps:      { lbl: 'Reps',   ph: 'reps', im: 'numeric' },
    rir:       { lbl: 'RIR',    ph: 'RIR',  im: 'numeric' },
    altura:    { lbl: 'Altura', ph: 'cm',   im: 'numeric' },
    distancia: { lbl: 'Dist.',  ph: 'm',    im: 'numeric' },
    tiempo:    { lbl: 'Tiempo', ph: 'seg',  im: 'decimal' },
    vueltas:   { lbl: 'Vueltas', ph: 'vueltas', im: 'numeric' },
    minutos:   { lbl: 'Minutos', ph: 'min',  im: 'decimal' },
  };

  const state = {
    usuarioId: null,
    tab: 'inicio',
    borrador: null,
    editandoId: null,
    rutinaEditId: null, // rutina abierta en el editor
    periodo: 30,
    fechaComidas: null,  // día que se mira en Comidas
    filtroAl: 'todos',   // filtro del buscador de alimentos
    fotoPose: 'frente',  // pose que se mira en Fotos
    comparar: [],        // ids de fotos elegidas para comparar
  };
  const SUBTABS_MAS = ['mas', 'rutinas', 'correr', 'analisis', 'historial', 'objetivos', 'fotos'];

  const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  function fechaLinda(iso) { if (!iso) return ''; const d = new Date(iso + 'T00:00:00'); return `${DIAS[d.getDay()]} ${d.getDate()} ${MESES[d.getMonth()]}`; }
  function fechaCorta(iso) { if (!iso) return ''; const d = new Date(iso + 'T00:00:00'); return `${d.getDate()} ${MESES[d.getMonth()]}`; }
  function mesLindo(ym) { if (!ym) return ''; const [a, m] = ym.split('-'); return `${cap(MESES[+m - 1])} ${a}`; }

  /* ---------- Reloj propio (los de Android/iPhone se bugueaban) ---------- */
  function horaValida(v, porDefecto) {
    const m = /^(\d{1,2}):(\d{2})$/.exec(String(v || ''));
    if (!m) return porDefecto;
    const h = Math.min(23, Math.max(0, +m[1])), mi = Math.min(59, Math.max(0, +m[2]));
    return String(h).padStart(2, '0') + ':' + String(mi).padStart(2, '0');
  }
  function relojHtml(id, valor, porDefecto) {
    const v = horaValida(valor, porDefecto);
    const [hh, mm] = v.split(':');
    const minutos = Array.from(new Set([0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, +mm])).sort((a, b) => a - b);
    const horas = Array.from({ length: 24 }, (_, i) => i);
    return `<div class="reloj" id="${id}" data-v="${esc(v)}">
      <select class="rj-h" aria-label="Hora">${horas.map(h => `<option value="${String(h).padStart(2, '0')}" ${String(h).padStart(2, '0') === hh ? 'selected' : ''}>${String(h).padStart(2, '0')}</option>`).join('')}</select>
      <span class="rj-sep">:</span>
      <select class="rj-m" aria-label="Minutos">${minutos.map(m => `<option value="${String(m).padStart(2, '0')}" ${String(m).padStart(2, '0') === mm ? 'selected' : ''}>${String(m).padStart(2, '0')}</option>`).join('')}</select>
    </div>`;
  }
  function leerReloj(id) {
    const c = $('#' + id); if (!c) return '00:00';
    const h = $('.rj-h', c), m = $('.rj-m', c);
    return (h ? h.value : '00') + ':' + (m ? m.value : '00');
  }
  function onReloj(id, fn) {
    const c = $('#' + id); if (!c) return;
    $$('select', c).forEach(s => s.addEventListener('change', fn));
  }

  /* ---------- Avatares ---------- */
  function avatarHtml(u, cls) {
    const c = 'ava ' + (cls || '');
    if (u && u.avatar) return `<span class="${c}"><img src="${esc(u.avatar)}" alt=""/></span>`;
    return `<span class="${c} txt">${esc(((u && u.nombre) || '?').slice(0, 1).toUpperCase())}</span>`;
  }

  /* ---------- Fotos: comprimir y subir ---------- */
  async function aBitmap(file) {
    try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) {}
    return await new Promise((res, rej) => {
      const fr = new FileReader();
      fr.onerror = () => rej(new Error('No se pudo leer la foto'));
      fr.onload = () => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('No se pudo abrir la foto')); i.src = fr.result; };
      fr.readAsDataURL(file);
    });
  }
  async function comprimir(file, maxLado, calidad) {
    const bmp = await aBitmap(file);
    const W = bmp.width || bmp.naturalWidth, H = bmp.height || bmp.naturalHeight;
    const f = Math.min(1, maxLado / Math.max(W, H));
    const w = Math.max(1, Math.round(W * f)), h = Math.max(1, Math.round(H * f));
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d'); ctx.fillStyle = '#0b1120'; ctx.fillRect(0, 0, w, h);
    ctx.drawImage(bmp, 0, 0, w, h);
    if (bmp.close) { try { bmp.close(); } catch (e) {} }
    return { dataUrl: c.toDataURL('image/jpeg', calidad), w, h };
  }
  function elegirArchivo(conCamara) {
    return new Promise(res => {
      const i = document.createElement('input');
      i.type = 'file'; i.accept = 'image/*';
      if (conCamara) i.setAttribute('capture', 'environment');
      i.style.position = 'fixed'; i.style.left = '-9999px';
      document.body.appendChild(i);
      i.addEventListener('change', () => { const f = i.files && i.files[0]; i.remove(); res(f || null); });
      i.click();
    });
  }
  async function subirFotoNube(id, dataUrl) {
    const blob = await (await fetch(dataUrl)).blob();
    const r = await fetch('/api/foto?id=' + encodeURIComponent(id), { method: 'PUT', headers: { 'Content-Type': 'image/jpeg' }, body: blob });
    if (!r.ok) throw new Error('No se pudo subir (' + r.status + ')');
  }

  // Si no hay señal, la foto grande queda en el celular y se sube después
  const PEND_FOTOS = 'gym_fotos_pend';
  function fotosPendientes() { try { return JSON.parse(localStorage.getItem(PEND_FOTOS) || '[]'); } catch (e) { return []; } }
  function guardarPendientes(arr) { try { localStorage.setItem(PEND_FOTOS, JSON.stringify(arr.slice(-3))); } catch (e) {} }
  function encolarFoto(usuarioId, id, dataUrl) {
    const arr = fotosPendientes().filter(x => x.id !== id);
    arr.push({ usuarioId, id, dataUrl });
    guardarPendientes(arr);
  }
  async function subirPendientes() {
    const arr = fotosPendientes();
    if (!arr.length || !navigator.onLine) return;
    const quedan = [];
    for (const x of arr) {
      try {
        await subirFotoNube(x.id, x.dataUrl);
        const f = DB.fotoDe(x.id);
        if (f) DB.guardarFoto(x.usuarioId, Object.assign({}, f, { enNube: true }));
      } catch (e) { quedan.push(x); }
    }
    guardarPendientes(quedan);
    if (quedan.length !== arr.length && state.tab === 'fotos' && puedeRefrescar()) render();
  }
  function urlFoto(f) { return f && f.enNube ? '/api/foto?id=' + encodeURIComponent(f.id) : (f && f.thumb) || ''; }

  /* ============================================================ ARRANQUE ============================================================ */
  async function start() {
    await DB.init();
    DB.onRemoteChange = () => { if (state.usuarioId && puedeRefrescar()) render(); };
    DB.onSyncState = actualizarBadgeNube;
    const last = localStorage.getItem('atletas_last_user');
    if (last && DB.getUsuario(last)) { state.usuarioId = last; render(); }
    else renderSelectorUsuario();
    actualizarBadgeNube();
    subirPendientes();
    window.addEventListener('online', subirPendientes);
  }
  function actualizarBadgeNube() {
    const b = $('#cloud-badge'); if (!b) return;
    const e = DB.syncEstado;
    const map = { nube: ['Guardado', 'on'], guardando: ['Guardando…', 'saving'], offline: ['Sin conexión', 'off'], local: ['Local', 'off'] };
    const [txt, cls] = map[e] || map.local;
    b.textContent = txt; b.className = 'cloud-badge ' + cls;
  }
  // No re-dibujar si el usuario está cargando algo (formulario o modal abierto)
  function puedeRefrescar() {
    if (state.borrador) return false;
    if (!$('#modal').classList.contains('hidden')) return false;
    const a = document.activeElement; if (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) return false;
    return true;
  }

  /* ============================================================ SELECTOR DE USUARIO ============================================================ */
  function renderSelectorUsuario() {
    state.usuarioId = null;
    const usuarios = DB.getUsuarios();
    $('#app').classList.add('hidden');
    const cont = $('#selector');
    cont.classList.remove('hidden');
    cont.innerHTML = `
      <div class="selector-inner">
        <div class="brand">
          <div class="brand-logo">G</div>
          <h1>GYM VERANO</h1>
          <p>Entrenamiento · Comidas · Sueño</p>
        </div>
        <div class="user-grid">
          ${usuarios.map(u => `
            <button class="user-card" data-id="${u.id}">
              ${avatarHtml(u, 'user-avatar')}
              <span class="user-name">${esc(u.nombre)}</span>
              ${u.pin ? '<span class="user-lock">' + ICONS.lock + ' con PIN</span>' : ''}
            </button>`).join('')}
          <button class="user-card add" id="add-user">
            <span class="ava user-avatar txt">＋</span>
            <span class="user-name">Nuevo</span>
          </button>
        </div>
      </div>`;
    $$('.user-card[data-id]', cont).forEach(b => b.addEventListener('click', () => entrar(b.dataset.id)));
    $('#add-user', cont).addEventListener('click', formNuevoUsuario);
  }

  function generoOptions(sel) {
    return DB.GENEROS.map(g => `<option value="${g}" ${sel === g ? 'selected' : ''}>${cap(g)}</option>`).join('');
  }

  function formNuevoUsuario() {
    abrirModal(`
      <div class="modal-head"><h3>Nuevo atleta</h3><button class="modal-x" data-close>×</button></div>
      <div class="form-grid">
        <label class="field block"><span>Nombre</span><input id="nu-nombre" autocomplete="off" placeholder="Ej: Mateo"/></label>
        <div class="meta-row">
          <label class="field"><span>Peso corporal (kg)</span><input id="nu-peso" type="number" inputmode="decimal" placeholder="78"/></label>
          <label class="field"><span>Altura (cm)</span><input id="nu-altura" type="number" inputmode="numeric" placeholder="178"/></label>
        </div>
        <div class="meta-row">
          <label class="field"><span>Edad</span><input id="nu-edad" type="number" inputmode="numeric" placeholder="18"/></label>
          <label class="field"><span>Género</span><select id="nu-genero"><option value="">—</option>${generoOptions('')}</select></label>
        </div>
      </div>
      <button class="btn-primary btn-block" id="nu-crear">Crear atleta</button>
    `);
    $('#nu-crear').addEventListener('click', () => {
      const nombre = $('#nu-nombre').value.trim();
      if (!nombre) { toast('Poné un nombre'); return; }
      const u = DB.crearUsuario({
        nombre,
        pesoCorporal: $('#nu-peso').value, alturaCm: $('#nu-altura').value,
        edad: $('#nu-edad').value, genero: $('#nu-genero').value,
      });
      cerrarModal();
      if (u) entrar(u.id);
    });
    setTimeout(() => { const n = $('#nu-nombre'); if (n) n.focus(); }, 50);
  }

  const DIAS_RECORDAR = 60;
  function pinRecordado(id) {
    const t = +(lsGet('gym_pin_' + id, 0) || 0);
    return t && (Date.now() - t) < DIAS_RECORDAR * 86400000;
  }
  function recordarPin(id, si) {
    try { si ? localStorage.setItem('gym_pin_' + id, String(Date.now())) : localStorage.removeItem('gym_pin_' + id); } catch (e) {}
  }

  function entrar(usuarioId, yaVerificado) {
    const u = DB.getUsuario(usuarioId);
    if (u && u.pin && !yaVerificado && !pinRecordado(usuarioId)) { pedirPin(u); return; }
    state.usuarioId = usuarioId; state.tab = 'inicio'; state.rutinaEditId = null;
    localStorage.setItem('atletas_last_user', usuarioId);
    render();
  }

  /* ---------- Teclado de PIN ---------- */
  function pedirPin(u) {
    let val = '';
    abrirModal(`
      <div class="pin-box">
        ${avatarHtml(u, 'xl')}
        <h3>Hola, ${esc(u.nombre)}</h3>
        <p class="muted">Tu PIN de 4 números</p>
        <div class="pin-dots" id="pin-dots">${'<span></span>'.repeat(4)}</div>
        <div class="pin-pad" id="pin-pad">
          ${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-k="${n}">${n}</button>`).join('')}
          <button data-k="x" class="alt">←</button>
          <button data-k="0">0</button>
          <button data-k="ok" class="go">✓</button>
        </div>
        <label class="pin-rec"><input type="checkbox" id="pin-rec" checked/> <span>No volver a pedirlo en este celular</span></label>
        <button class="btn-ghost btn-block" data-close>Cancelar</button>
      </div>`);
    const pintar = () => {
      $$('#pin-dots span').forEach((s, i) => s.classList.toggle('on', i < val.length));
      $('#pin-dots').classList.remove('mal');
    };
    const probar = async () => {
      const ok = await DB.pinCorrecto(u.id, val);
      if (!ok) {
        const d = $('#pin-dots'); if (d) { d.classList.add('mal'); }
        val = ''; setTimeout(() => { if ($('#pin-dots')) pintar(); }, 450);
        toast('PIN incorrecto');
        return;
      }
      const rec = $('#pin-rec');
      recordarPin(u.id, !rec || rec.checked);
      cerrarModal();
      entrar(u.id, true);
    };
    $$('#pin-pad button').forEach(b => b.addEventListener('click', () => {
      const k = b.dataset.k;
      if (k === 'x') val = val.slice(0, -1);
      else if (k === 'ok') { if (val.length >= 4) probar(); return; }
      else if (val.length < 4) val += k;
      pintar();
      if (val.length === 4) setTimeout(probar, 120);
    }));
    pintar();
  }

  /* ---------- Configurar PIN ---------- */
  function formPin() {
    const u = DB.getUsuario(state.usuarioId); if (!u) return;
    abrirModal(`
      <div class="modal-head"><h3>Cuenta privada</h3><button class="modal-x" data-close>×</button></div>
      <p class="muted" style="margin-bottom:14px">Con un PIN, nadie entra a tu cuenta desde la app sin saberlo. Se pide una vez por celular.</p>
      <div class="form-grid">
        <label class="field block"><span>PIN nuevo (4 números)</span><input id="pn-1" type="password" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="••••"/></label>
        <label class="field block"><span>Repetilo</span><input id="pn-2" type="password" inputmode="numeric" maxlength="4" autocomplete="off" placeholder="••••"/></label>
      </div>
      <button class="btn-primary btn-block" id="pn-ok">${u.pin ? 'Cambiar PIN' : 'Activar PIN'}</button>
      ${u.pin ? '<button class="btn-ghost btn-block" id="pn-off">Sacar el PIN</button>' : ''}
      <p class="muted" style="margin-top:12px;font-size:12px">Ojo: el PIN tapa la cuenta en la app, no encripta los datos guardados en la nube.</p>
    `);
    $('#pn-ok').addEventListener('click', async () => {
      const a = $('#pn-1').value.trim(), b = $('#pn-2').value.trim();
      if (!/^\d{4}$/.test(a)) { toast('Tienen que ser 4 números'); return; }
      if (a !== b) { toast('Los dos PIN no son iguales'); return; }
      await DB.ponerPin(u.id, a);
      recordarPin(u.id, true);
      cerrarModal(); toast('PIN activado ✓'); render();
    });
    const off = $('#pn-off');
    if (off) off.addEventListener('click', async () => {
      await DB.ponerPin(u.id, null); recordarPin(u.id, false);
      cerrarModal(); toast('PIN sacado'); render();
    });
  }

  /* ---------- Foto de perfil ---------- */
  async function cambiarAvatar() {
    const f = await elegirArchivo(false);
    if (!f) return;
    try {
      toast('Preparando la foto…');
      const { dataUrl } = await comprimir(f, 200, 0.72);
      DB.guardarAvatar(state.usuarioId, dataUrl);
      toast('Foto de perfil lista ✓'); cerrarModal(); render();
    } catch (e) { toast('No se pudo usar esa foto'); }
  }

  /* ============================================================ PERFIL FÍSICO ============================================================ */
  function formPerfilFisico() {
    const u = DB.getUsuario(state.usuarioId); if (!u) return;
    const hist = (u.pesoHistorial || []).slice().reverse();
    abrirModal(`
      <div class="modal-head"><h3>Perfil</h3><button class="modal-x" data-close>×</button></div>
      <div class="pf-foto">
        ${avatarHtml(u, 'xl')}
        <div>
          <strong>${esc(u.nombre)}</strong>
          <button class="btn-sm" id="pf-foto">${u.avatar ? 'Cambiar foto' : 'Poner foto'}</button>
          ${u.avatar ? '<button class="btn-sm ghost" id="pf-foto-off">Sacar</button>' : ''}
        </div>
      </div>
      <p class="muted" style="margin-bottom:14px">Con el peso y la altura se calculan tus metas y tu fuerza relativa. Pesate 1 vez por semana, en ayunas.</p>
      <div class="form-grid">
        <div class="meta-row">
          <label class="field"><span>Peso corporal (kg)</span><input id="pf-peso" type="number" inputmode="decimal" value="${u.pesoCorporal != null ? u.pesoCorporal : ''}" placeholder="78"/></label>
          <label class="field"><span>Altura (cm)</span><input id="pf-altura" type="number" inputmode="numeric" value="${u.alturaCm != null ? u.alturaCm : ''}" placeholder="178"/></label>
        </div>
        <div class="meta-row">
          <label class="field"><span>Edad</span><input id="pf-edad" type="number" inputmode="numeric" value="${u.edad != null ? u.edad : ''}" placeholder="18"/></label>
          <label class="field"><span>Género</span><select id="pf-genero"><option value="">—</option>${generoOptions(u.genero)}</select></label>
        </div>
      </div>
      <button class="btn-primary btn-block" id="pf-guardar">Guardar</button>
      <button class="btn-ghost btn-block" id="pf-metas">Metas diarias (comida, agua, sueño)</button>
      ${hist.length ? `<div class="hist-peso">
        <div class="card-head" style="margin:6px 0 8px"><h3>Historial de peso</h3></div>
        ${hist.map(p => `<div class="hp-row"><span class="muted">${fechaCorta(p.fecha)}</span><b>${dec(p.peso)} kg</b></div>`).join('')}
      </div>` : ''}
    `);
    $('#pf-metas').addEventListener('click', formMetas);
    $('#pf-foto').addEventListener('click', cambiarAvatar);
    const fo = $('#pf-foto-off');
    if (fo) fo.addEventListener('click', () => { DB.guardarAvatar(state.usuarioId, null); cerrarModal(); render(); });
    $('#pf-guardar').addEventListener('click', () => {
      DB.actualizarPerfilFisico(state.usuarioId, {
        pesoCorporal: $('#pf-peso').value, alturaCm: $('#pf-altura').value,
        edad: $('#pf-edad').value, genero: $('#pf-genero').value,
      });
      cerrarModal(); toast('Perfil actualizado'); render();
    });
  }

  /* ============================================================ SHELL + ROUTER ============================================================ */
  function render() {
    $('#selector').classList.add('hidden');
    $('#app').classList.remove('hidden');
    const u = DB.getUsuario(state.usuarioId);
    if (!u) { renderSelectorUsuario(); return; }
    $('#header-user').textContent = u.nombre;
    $('#header-avatar').innerHTML = u.avatar ? `<img src="${esc(u.avatar)}" alt=""/>` : esc(u.nombre.slice(0, 1).toUpperCase());
    $('#header-avatar').classList.toggle('con-foto', !!u.avatar);
    const navTab = SUBTABS_MAS.includes(state.tab) ? 'mas' : state.tab;
    $$('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === navTab));

    const view = $('#view');
    if (state.tab === 'inicio') view.innerHTML = vistaInicio(u);
    else if (state.tab === 'entrenar') view.innerHTML = vistaEntrenar();
    else if (state.tab === 'rutinas') view.innerHTML = state.rutinaEditId ? vistaRutinaEditor() : vistaRutinas();
    else if (state.tab === 'analisis') view.innerHTML = vistaAnalisis();
    else if (state.tab === 'historial') view.innerHTML = vistaHistorial();
    else if (state.tab === 'objetivos') view.innerHTML = vistaObjetivos();
    else if (state.tab === 'comidas') view.innerHTML = vistaComidas(u);
    else if (state.tab === 'sueno') view.innerHTML = vistaSueno(u);
    else if (state.tab === 'correr') view.innerHTML = vistaCorrer(u);
    else if (state.tab === 'fotos') view.innerHTML = vistaFotos(u);
    else if (state.tab === 'mas') view.innerHTML = vistaMas(u);
    view.scrollTop = 0; window.scrollTo(0, 0);
    bindVista();
  }
  function irA(tab) {
    state.tab = tab;
    if (tab !== 'entrenar') { state.borrador = null; state.editandoId = null; }
    if (tab !== 'rutinas') state.rutinaEditId = null;
    if (tab !== 'comidas') state.fechaComidas = null;
    render();
  }

  /* ============================================================ VISTA · INICIO ============================================================ */
  function recordValor(r) {
    if (r.pesoMax > 0) return `<b>${fmt(r.pesoMax)} kg</b> × ${r.repsEnMax} <span class="muted">· 1RM ~${fmt(r.e1rm)}</span>`;
    if (r.repsMax > 0) return `<b>${r.repsMax} reps</b>`;
    return '<span class="muted">—</span>';
  }
  function barraMeta(actual, meta, cls) {
    const pct = meta ? Math.max(0, Math.min(100, actual / meta * 100)) : 0;
    return `<div class="prog ${cls || ''}"><div class="prog-fill ${pct >= 100 ? 'full' : ''}" style="width:${Math.round(pct)}%"></div></div>`;
  }
  function ayerISO(f) { const d = new Date((f || DB.todayISO()) + 'T12:00:00'); d.setDate(d.getDate() - 1); return d.toISOString().slice(0, 10); }
  function sumarDias(f, n) { const d = new Date(f + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); }

  function diasEntre(a, b) { return Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 86400000); }

  // La línea de correr: siempre se ve cuándo es la próxima salida
  function lineaCorrer(u, hoy, tipoHoy) {
    const p = DB.PLAN_CORRER.find(x => x.fecha >= hoy);
    if (!p) return '';
    const hecha = DB.getCarreras(u.id).some(c => c.fecha === p.fecha);
    const d = diasEntre(hoy, p.fecha);
    if (tipoHoy === 'correr' && d === 0) return '';
    const cuando = d === 0 ? 'Hoy' : d === 1 ? 'Mañana' : `${DIAS[new Date(p.fecha + 'T12:00:00').getDay()]} ${fechaCorta(p.fecha)}`;
    return `<div class="hoy-extra ${hecha ? 'ok' : ''}">
      <span class="he-ico">${ICONS.run}</span>
      <span class="he-txt"><b>${cuando}</b> · correr ${esc(p.txt)} <span class="muted">· 7:30</span></span>
      ${hecha ? '<span class="he-ok">✔</span>' : ''}
    </div>`;
  }

  function cardHoyToca(u, compacta) {
    const hoy = DB.todayISO();
    const h = DB.hoyToca(u.id, hoy);
    const hechoGym = DB.getSesiones(u.id).some(s => s.fecha === hoy);
    const hechoRun = DB.getCarreras(u.id).some(c => c.fecha === hoy);
    let ico = ICONS.dumbbell, cuerpo = esc(h.texto), btn = '', tono = 'gym';
    if (h.tipo === 'gym') {
      cuerpo = `<strong>${esc(h.rutina ? h.rutina.nombre : 'Gym')}</strong><span class="hoy-sub">${esc(h.rutina ? h.rutina.sub || '' : '')}${h.descarga ? ' · descarga: mitad de series' : ''}</span>${h.prueba ? `<span class="hoy-prueba">${esc(h.prueba)}</span>` : ''}<span class="hoy-hora">${ICONS.clock} 8:00 · Inguz Box</span>`;
      btn = hechoGym ? `<span class="hecho">✔ Hecho</span>` : (h.rutina ? `<button class="btn-primary" id="hoy-empezar" data-rutina="${h.rutina.id}">Empezar</button>` : '');
    } else if (h.tipo === 'correr') {
      ico = ICONS.run; tono = 'run';
      cuerpo = `<strong>Correr${h.plan ? ' · ' + h.plan.min + "' corriendo" : ''}</strong><span class="hoy-sub">${esc(h.texto)}</span><span class="hoy-hora">${ICONS.clock} 7:30, antes de que pegue el sol</span>`;
      btn = hechoRun ? `<span class="hecho">✔ Hecho</span>` : `<button class="btn-primary" id="hoy-correr">Cargar</button>`;
    } else if (h.tipo === 'pruebas') {
      tono = 'test';
      cuerpo = `<strong>Día de pruebas</strong><span class="hoy-sub">${esc(h.texto)}</span>`;
      btn = hechoGym ? `<span class="hecho">✔ Hecho</span>` : `<button class="btn-primary" id="hoy-libre">Cargar</button>`;
    } else {
      ico = ICONS.moon; tono = 'rest';
      cuerpo = `<strong>Descanso</strong><span class="hoy-sub">${esc(h.texto)}</span>`;
    }
    const extra = compacta ? '' : (h.extra ? `<div class="hoy-extra"><span class="he-ico">${ICONS.run}</span><span class="he-txt">${esc(h.extra)}</span></div>` : '') + lineaCorrer(u, hoy, h.tipo);
    return `<div class="card hoy-card ${tono}">
      <div class="hoy-main">
        <span class="hoy-ico">${ico}</span>
        <div class="hoy-body"><span class="hoy-lbl">Hoy toca · ${fechaLinda(hoy)}</span>${cuerpo}</div>
        ${btn}
      </div>
      ${extra}
    </div>`;
  }

  function cardPilares(u) {
    const hoy = DB.todayISO();
    const m = DB.metasDe(u);
    const t = DB.totalesDia(u.id, hoy);
    const su = DB.suenoDe(u.id, hoy);
    const prom = DB.promedioSueno(u.id, 7);
    const sem = DB.resumenSemana(u.id);
    const carreras = DB.getCarreras(u.id).filter(c => c.fecha >= sumarDias(hoy, -((new Date().getDay() + 6) % 7)));
    return `<div class="pilares">
      <button class="pilar" data-goto="entrenar">
        <span class="pilar-ico gym">${ICONS.dumbbell}</span>
        <span class="pilar-lbl">Entreno</span>
        <span class="pilar-val">${sem.entrenamientos}<small>/5</small></span>
        <span class="pilar-sub">gym esta semana${carreras.length ? ' · corrió ✔' : ''}</span>
        ${barraMeta(sem.entrenamientos, 5)}
      </button>
      <button class="pilar" data-goto="comidas">
        <span class="pilar-ico food">${ICONS.food}</span>
        <span class="pilar-lbl">Comidas</span>
        <span class="pilar-val">${fmt(t.p)}<small>/${m.p} g prot</small></span>
        <span class="pilar-sub">${fmt(t.kcal)} / ${fmt(m.kcal)} kcal hoy</span>
        ${barraMeta(t.p, m.p, 'food')}
      </button>
      <button class="pilar" data-goto="sueno">
        <span class="pilar-ico moon">${ICONS.moon}</span>
        <span class="pilar-lbl">Sueño</span>
        <span class="pilar-val">${su ? dec(su.horas) : '—'}<small> h anoche</small></span>
        <span class="pilar-sub">${prom.n ? 'promedio 7 días: ' + dec(prom.prom) + ' h' : 'cargá cómo dormiste'}</span>
        ${barraMeta(su ? su.horas : 0, m.sueno, 'moon')}
      </button>
    </div>`;
  }

  function vistaInicio(u) {
    DB.evaluarObjetivos(u.id);
    const m = DB.metricas(u.id);
    const sem = DB.resumenSemana(u.id);
    const recs = DB.recordsRecientes(u.id, 5);
    const ultima = DB.getSesiones(u.id)[0];
    const frase = DB.fraseDelDia();
    const faltaPerfil = !u.pesoCorporal;

    return `
    <section class="view-section">
      <div class="section-head"><h2>Hola, ${esc(u.nombre)}</h2><p class="muted">${esc(frase)}</p></div>

      ${faltaPerfil ? `<button class="aviso-perfil" id="aviso-perfil">Completá tu peso y altura para calcular tus metas →</button>` : ''}

      ${cardHoyToca(u)}
      ${cardPilares(u)}

      <div class="card semana-card">
        <div class="card-head"><h3>Esta semana en el gym</h3><span class="muted">lunes → hoy</span></div>
        <div class="semana-grid">
          <div class="wk"><span class="wk-num">${sem.entrenamientos}</span><span class="wk-lbl">Entrenos</span></div>
          <div class="wk"><span class="wk-num">${sem.series}</span><span class="wk-lbl">Series</span></div>
          <div class="wk"><span class="wk-num">${fmt(sem.volumen)}</span><span class="wk-lbl">Kg movidos</span></div>
          <div class="wk ${sem.prs ? 'pr' : ''}"><span class="wk-num">${sem.prs}</span><span class="wk-lbl">Récords</span></div>
        </div>
      </div>

      ${widgetObjetivos(u)}

      ${ultima ? `
      <div class="card">
        <div class="card-head"><h3>Último entrenamiento</h3><span class="muted">${fechaCorta(ultima.fecha)}</span></div>
        <div class="last-session"><strong>${esc(ultima.tipoSesion)}</strong>
          <span class="muted">${DB.ejerciciosSesion(ultima)} ejercicios · ${DB.seriesSesion(ultima)} series${DB.volumenSesion(ultima) ? ' · ' + fmt(DB.volumenSesion(ultima)) + ' kg' : ''}</span></div>
      </div>` : ''}

      <div class="card">
        <div class="card-head"><h3><span class="h-ico trophy">${ICONS.trophy}</span>Récords</h3><span class="muted">marcas personales</span></div>
        ${recs.length ? `<div class="record-list">${recs.map(r => `
          <div class="record-row">
            <div class="record-name">${esc(r.nombre)}${r.principal ? '<span class="dot-principal"></span>' : ''}</div>
            <div class="record-vals">${recordValor(r)}</div>
          </div>`).join('')}</div>` : `<p class="empty">Todavía no hay récords. ¡Registrá tu primer entrenamiento!</p>`}
      </div>
      <p class="muted m-total">${m.totalSesiones} entrenamientos registrados en total</p>
    </section>`;
  }

  /* ============================================================ VISTA · ENTRENAR ============================================================ */
  function vistaEntrenar() {
    if (!state.borrador) return vistaElegirSesion();
    return vistaFormularioSesion();
  }
  function vistaElegirSesion() {
    const rutinas = DB.getRutinas(state.usuarioId);
    const hoy = DB.todayISO();
    const h = DB.hoyToca(state.usuarioId, hoy);
    const idHoy = h.rutina ? h.rutina.id : null;
    const hecho = DB.getSesiones(state.usuarioId).some(s => s.fecha === hoy);
    const cards = rutinas.map((r, i) => `
      <button class="session-pick ${r.id === idHoy ? 'es-hoy' : ''}" data-rutina="${r.id}">
        <div class="sp-badge">${i + 1}</div>
        <div class="sp-body"><strong>${esc(r.nombre)}${r.id === idHoy ? ` <span class="tag-hoy">${hecho ? 'HOY ✔' : 'HOY'}</span>` : ''}</strong><span class="muted">${esc(r.sub || '')}${r.sub ? ' · ' : ''}${(r.ejercicios || []).length} ejercicios</span></div>
        <span class="sp-arrow">›</span>
      </button>`).join('');
    return `
    <section class="view-section">
      <div class="section-head"><h2>Entrenar</h2><p class="muted">${idHoy ? 'Tu rutina de hoy está marcada' : 'Elegí la rutina o cargá una salida a correr'}</p></div>
      ${rutinas.length ? `<div class="session-list">${cards}</div>` : `<p class="empty">No tenés rutinas. Creá una en Más → Rutinas.</p>`}
      <button class="session-pick ghost" id="pick-correr">
        <div class="sp-badge run">${ICONS.run}</div>
        <div class="sp-body"><strong>Salida a correr</strong><span class="muted">Minutos, km y cómo te sentiste</span></div>
        <span class="sp-arrow">›</span>
      </button>
      <button class="session-pick ghost" data-rutina="libre">
        <div class="sp-badge alt">＋</div>
        <div class="sp-body"><strong>Entrenamiento libre</strong><span class="muted">Armá una sesión suelta</span></div>
        <span class="sp-arrow">›</span>
      </button>
      <button class="btn-ghost btn-block" id="ir-rutinas" style="margin-top:6px">Editar mis rutinas</button>
    </section>`;
  }

  function vistaFormularioSesion() {
    const b = state.borrador;
    const ejHtml = b.ejercicios.map((ej, i) => ejercicioCard(ej, i)).join('');
    return `
    <section class="view-section form-session">
      <div class="form-top">
        <button class="link-back" id="cancelar-sesion">‹ Cancelar</button>
        <button class="btn-primary btn-save" id="guardar-sesion">${state.editandoId ? 'Guardar cambios' : 'Guardar'}</button>
      </div>
      ${!state.editandoId && b.inicio ? `<div class="card crono" id="crono"></div>` : ''}
      <div class="card meta-card">
        <input class="input-title" id="meta-tipo" value="${esc(b.tipoSesion)}" placeholder="Nombre de la sesión"/>
        <div class="field block">
          <span>Día</span>
          <div class="chips" id="meta-dias">
            <button class="chip ${b.fecha === DB.todayISO() ? 'active' : ''}" data-dia="0">Hoy</button>
            <button class="chip ${b.fecha === ayerISO(DB.todayISO()) ? 'active' : ''}" data-dia="1">Ayer</button>
            <button class="chip ${b.fecha !== DB.todayISO() && b.fecha !== ayerISO(DB.todayISO()) ? 'active' : ''}" data-dia="otro">Otro día</button>
          </div>
          <input type="date" id="meta-fecha" class="input-ancho ${b.fecha !== DB.todayISO() && b.fecha !== ayerISO(DB.todayISO()) ? '' : 'hidden'}" value="${esc(b.fecha)}"/>
          <span class="campo-eco" id="meta-fecha-eco">${fechaLinda(b.fecha)}</span>
        </div>
        <div class="field block" style="margin-bottom:0">
          <span>Cuánto duró</span>
          <div class="chips" id="meta-durs">
            ${[45, 60, 75, 90].map(n => `<button class="chip ${+b.duracion === n ? 'active' : ''}" data-dur="${n}">${n} min</button>`).join('')}
          </div>
          <input type="number" inputmode="numeric" id="meta-duracion" class="input-ancho" value="${esc(b.duracion)}" placeholder="o escribí los minutos"/>
        </div>
      </div>
      <div id="ejercicios-cont">${ejHtml}</div>
      <button class="btn-ghost btn-block" id="agregar-ejercicio">＋ Agregar ejercicio</button>
      <label class="field block"><span>Observaciones de la sesión</span>
        <textarea id="meta-obs" rows="2" placeholder="Cómo te sentiste, energía, dolores…">${esc(b.observaciones)}</textarea></label>
      <button class="btn-primary btn-block big" id="guardar-sesion-2">${state.editandoId ? 'Guardar cambios' : 'Guardar entrenamiento'}</button>
      ${state.editandoId ? `<button class="btn-danger btn-block" id="eliminar-sesion">Eliminar entrenamiento</button>` : ''}
    </section>`;
  }

  function mejoraActual(ej) {
    const ultima = DB.ultimaCarga(state.usuarioId, ej.ejercicioId);
    if (!ultima) return null;
    const tipo = ej.tipo || DB.tipoDe(ej.ejercicioId, state.usuarioId);
    const lastPeso = maxOf(ultima.series, s => num(s.peso)), lastReps = maxOf(ultima.series, s => num(s.reps));
    const curPeso = maxOf(ej.series, s => num(s.peso)), curReps = maxOf(ej.series, s => num(s.reps));
    if (tipo === 'carga') {
      if (curPeso > lastPeso) return `▲ +${dec(curPeso - lastPeso)} kg respecto al último`;
      if (curPeso > 0 && curPeso === lastPeso && curReps > lastReps) return `▲ +${curReps - lastReps} reps respecto al último`;
    } else if (tipo === 'corporal' || tipo === 'pliometria') {
      if (curReps > lastReps) return `▲ +${curReps - lastReps} reps respecto al último`;
    }
    return null;
  }

  function ejercicioCard(ej, idx) {
    const tipo = ej.tipo || DB.tipoDe(ej.ejercicioId, state.usuarioId);
    const campos = DB.camposTipo(ej.ejercicioId, state.usuarioId);
    const rango = DB.rangoDe(ej.ejercicioId, state.usuarioId);
    const prog = DB.progresion(state.usuarioId, ej.ejercicioId);
    const ultima = DB.ultimaCarga(state.usuarioId, ej.ejercicioId);
    const cols = `28px ${campos.map(() => '1fr').join(' ')} 30px`;

    const xMano = DB.porMano(ej.ejercicioId, state.usuarioId);
    const cabecera = `<div class="serie-head" style="grid-template-columns:${cols}"><span class="serie-n">#</span>${campos.map(c => `<span>${c === 'peso' && xMano ? 'Kg c/u' : CAMPO[c].lbl}</span>`).join('')}<span></span></div>`;
    const series = ej.series.map((se, si) => `
      <div class="serie-row" data-ej="${idx}" data-se="${si}" style="grid-template-columns:${cols}">
        <span class="serie-n">${si + 1}</span>
        ${campos.map(c => `<input class="serie-in ${c}" inputmode="${CAMPO[c].im}" placeholder="${CAMPO[c].ph}" value="${esc(se[c])}" data-ej="${idx}" data-se="${si}" data-k="${c}"/>`).join('')}
        <button class="serie-del" data-ej="${idx}" data-se="${si}" title="Quitar serie">×</button>
      </div>`).join('');

    let ultimaTxt = '';
    if (ultima) {
      ultimaTxt = ultima.series.filter(s => DB.serieValida(s)).map(s => {
        if (tipo === 'carga') return `${esc(s.peso || 0)}×${esc(s.reps)}`;
        if (tipo === 'velocidad') return `${esc(s.distancia || '?')}m ${s.tiempo ? 'en ' + esc(s.tiempo) + 's' : ''}`.trim();
        if (tipo === 'circuito' || tipo === 'minutos') return [s.vueltas ? esc(s.vueltas) + ' vueltas' : '', s.minutos ? esc(s.minutos) + ' min' : ''].filter(Boolean).join(' · ');
        return `${esc(s.reps)}${s.altura ? ' · ' + esc(s.altura) + 'cm' : ''}`;
      }).join(' · ');
    }
    const mejora = mejoraActual(ej);
    return `
    <div class="card ej-card" data-ej="${idx}">
      <div class="ej-head">
        <div class="ej-title">
          <strong>${esc(ej.nombre)}</strong>
          ${ej.principal ? '<span class="tag principal">Principal</span>' : ''}
          ${!ej.repsObjetivo && rango && tipo !== 'velocidad' ? `<span class="tag rango" title="${esc(rango.label)}">${rango.min}–${rango.max} reps</span>` : ''}
        </div>
        <div class="ej-btns">
          <button class="ej-swap" data-ej="${idx}" title="Cambiar por otro ejercicio">${ICONS.swap}</button>
          <button class="ej-del" data-ej="${idx}" title="Quitar ejercicio">${ICONS.trash}</button>
        </div>
      </div>
      ${(tipo === 'circuito' || tipo === 'minutos') ? `<div class="ej-obj">Objetivo: <b>${esc(ej.repsObjetivo || '')}</b></div>${circuitoEstado(ej, idx)}`
        : ej.repsObjetivo ? `<div class="ej-obj">Objetivo: <b>${ej.series.length}×${esc(ej.repsObjetivo)}</b>${ej.rirObjetivo ? ` · RIR ${esc(ej.rirObjetivo)}` : ''}</div>` : ''}
      ${ultima ? `<div class="ej-last"><span>Última vez: ${ultimaTxt || '—'}</span><button class="ej-repetir" data-ej="${idx}" type="button">${ICONS.copy} Repetir</button></div>` : ''}
      <div class="ej-delta ${mejora ? 'show' : ''}" data-delta="${idx}">${mejora || ''}</div>
      ${prog ? `<div class="ej-hint ${prog.tipo === 'subir' ? 'up' : ''}"><span class="hint-ico">${prog.tipo === 'subir' ? ICONS.up : ICONS.info}</span>${esc(prog.texto)}</div>` : ''}
      ${cabecera}
      <div class="series-cont">${series}</div>
      ${(tipo === 'circuito' || tipo === 'minutos') ? '' : `<button class="btn-ghost btn-sm add-serie" data-ej="${idx}">＋ Serie</button>`}
    </div>`;
  }
  // Core / soga: ¿completaron las vueltas y los minutos?
  function circuitoCompleto(ej) {
    const se = (ej.series || [])[0] || {};
    const okV = !ej.vueltasObj || num(se.vueltas) >= ej.vueltasObj;
    const okM = !ej.minObj || num(se.minutos) >= ej.minObj;
    return { okV, okM, ok: okV && okM, cargado: num(se.vueltas) > 0 || num(se.minutos) > 0 };
  }
  function circuitoEstado(ej, idx) {
    const c = circuitoCompleto(ej);
    const estado = !c.cargado ? '' : c.ok ? '<span class="circ-ok">✔ Completo</span>'
      : `<span class="circ-falta">Faltó: ${[!c.okV ? 'vueltas' : '', !c.okM ? 'minutos' : ''].filter(Boolean).join(' y ')}</span>`;
    if (!ej.vueltasObj && ej.minObj) return `<div class="circ-row" data-circ="${idx}"><button class="btn-sm circ-todo" data-ej="${idx}" type="button">✔ Hice los ${ej.minObj} minutos</button>${estado}</div>`;
    return `<div class="circ-row" data-circ="${idx}"><button class="btn-sm circ-todo" data-ej="${idx}" type="button">✔ Lo completé todo</button>${estado}</div>`;
  }

  function iniciarSesion(rutinaId) {
    if (rutinaId === 'libre') {
      state.borrador = { usuarioId: state.usuarioId, fecha: DB.todayISO(), tipoSesion: 'Entrenamiento libre', tipoId: 'libre', rutinaId: null, duracion: '', observaciones: '', ejercicios: [] };
    } else {
      const b = DB.sesionDesdeRutina(state.usuarioId, rutinaId);
      if (!b) { toast('No se encontró la rutina'); return; }
      const h = DB.hoyToca(state.usuarioId);
      if (h.descarga) { b.ejercicios.forEach(ej => { ej.series = ej.series.slice(0, Math.max(1, Math.ceil(ej.series.length / 2))); }); toast('Semana de descarga: mitad de series'); }
      b.ejercicios.forEach(ej => {
        const u = DB.ultimaCarga(state.usuarioId, ej.ejercicioId);
        if (u) ej.series.forEach((se, i) => {
          if (!u.series[i]) return;
          se.peso = u.series[i].peso || ''; se.reps = u.series[i].reps || '';
          se.distancia = u.series[i].distancia || ''; se.tiempo = u.series[i].tiempo || ''; se.altura = u.series[i].altura || '';
        });
      });
      state.borrador = b;
    }
    // Cronómetro: arranca al tocar Empezar
    state.borrador.inicio = Date.now(); state.borrador.fin = null;
    state.editandoId = null;
    render();
  }

  /* ============================================================ VISTA · RUTINAS ============================================================ */
  function vistaRutinas() {
    const rutinas = DB.getRutinas(state.usuarioId);
    const cards = rutinas.map((r, i) => `
      <div class="card rutina-card" data-id="${r.id}">
        <div class="rutina-top">
          <div class="rutina-info">
            <strong>${esc(r.nombre)}</strong>
            <span class="muted">${esc(r.sub || '')}${r.sub ? ' · ' : ''}${(r.ejercicios || []).length} ejercicios</span>
          </div>
          <div class="rutina-move">
            <button class="ic-btn rt-up" data-id="${r.id}" ${i === 0 ? 'disabled' : ''} title="Subir">${ICONS.arrowU}</button>
            <button class="ic-btn rt-down" data-id="${r.id}" ${i === rutinas.length - 1 ? 'disabled' : ''} title="Bajar">${ICONS.arrowD}</button>
          </div>
        </div>
        <div class="rutina-actions">
          <button class="btn-ghost btn-sm rt-edit" data-id="${r.id}">${ICONS.edit} Editar</button>
          <button class="btn-ghost btn-sm rt-dup" data-id="${r.id}">${ICONS.dup} Duplicar</button>
          <button class="btn-ghost btn-sm danger rt-del" data-id="${r.id}">${ICONS.trash} Eliminar</button>
        </div>
      </div>`).join('');
    return `
    <section class="view-section">
      <div class="section-head"><h2>Mis rutinas</h2><p class="muted">Personalizá tus sesiones — solo afecta a ${esc(DB.getUsuario(state.usuarioId).nombre)}</p></div>
      ${cards || `<p class="empty">Todavía no tenés rutinas.</p>`}
      <button class="btn-primary btn-block big" id="nueva-rutina">＋ Nueva rutina</button>
      <button class="btn-ghost btn-block" id="recargar-plan">Volver a cargar las rutinas del Plan Verano</button>
    </section>`;
  }

  function vistaRutinaEditor() {
    const r = DB.getRutina(state.usuarioId, state.rutinaEditId);
    if (!r) { state.rutinaEditId = null; return vistaRutinas(); }
    const ejs = (r.ejercicios || []).map((e, i) => {
      const tipo = e.tipo || 'carga';
      const rango = e.rango && DB.RANGOS[e.rango] ? DB.RANGOS[e.rango] : null;
      return `
      <div class="card re-card" data-i="${i}">
        <div class="re-main">
          <div class="re-info">
            <strong>${esc(e.nombre)}</strong>
            <div class="re-tags">
              <span class="tag tipo tipo-${tipo}">${esc(DB.TIPOS[tipo].label)}</span>
              <span class="tag rango">${num(e.seriesObjetivo) || 3} × ${esc(e.repsObjetivo || (rango ? rango.min + '–' + rango.max : '—'))}</span>
              ${e.rirObjetivo ? `<span class="tag rango">RIR ${esc(e.rirObjetivo)}</span>` : ''}
            </div>
          </div>
          <div class="re-move">
            <button class="ic-btn re-up" data-i="${i}" ${i === 0 ? 'disabled' : ''}>${ICONS.arrowU}</button>
            <button class="ic-btn re-down" data-i="${i}" ${i === r.ejercicios.length - 1 ? 'disabled' : ''}>${ICONS.arrowD}</button>
          </div>
        </div>
        <div class="re-actions">
          <button class="btn-ghost btn-sm re-edit" data-i="${i}">${ICONS.edit} Editar</button>
          <button class="btn-ghost btn-sm danger re-del" data-i="${i}">${ICONS.trash} Quitar</button>
        </div>
      </div>`;
    }).join('');
    return `
    <section class="view-section">
      <div class="form-top"><button class="link-back" id="rt-volver">‹ Mis rutinas</button></div>
      <div class="card meta-card">
        <input class="input-title" id="rt-nombre" value="${esc(r.nombre)}" placeholder="Nombre de la sesión"/>
        <input class="input-sub" id="rt-sub" value="${esc(r.sub || '')}" placeholder="Subtítulo (ej: Pecho / Hombro)"/>
      </div>
      ${ejs || `<p class="empty">Sin ejercicios. Agregá el primero.</p>`}
      <button class="btn-ghost btn-block" id="re-agregar">＋ Agregar ejercicio</button>
    </section>`;
  }

  function formEditarEjercicioRutina(index) {
    const r = DB.getRutina(state.usuarioId, state.rutinaEditId);
    const e = r && r.ejercicios[index]; if (!e) return;
    const tipoOpts = Object.keys(DB.TIPOS).map(k => `<option value="${k}" ${e.tipo === k ? 'selected' : ''}>${DB.TIPOS[k].label}</option>`).join('');
    const rangoOpts = `<option value="">—</option>` + Object.keys(DB.RANGOS).map(k => `<option value="${k}" ${e.rango === k ? 'selected' : ''}>${DB.RANGOS[k].label} (${DB.RANGOS[k].min}–${DB.RANGOS[k].max})</option>`).join('');
    abrirModal(`
      <div class="modal-head"><h3>Editar ejercicio</h3><button class="modal-x" data-close>×</button></div>
      <div class="form-grid">
        <label class="field block"><span>Nombre</span><input id="ee-nombre" value="${esc(e.nombre)}"/></label>
        <label class="field block"><span>Tipo</span><select id="ee-tipo">${tipoOpts}</select></label>
        <div class="meta-row">
          <label class="field"><span>Series</span><input id="ee-series" type="number" inputmode="numeric" value="${num(e.seriesObjetivo) || 3}"/></label>
          <label class="field"><span>Reps (ej: 8-12)</span><input id="ee-reps" value="${esc(e.repsObjetivo || '')}" placeholder="8-12"/></label>
        </div>
        <div class="meta-row">
          <label class="field"><span>RIR objetivo</span><input id="ee-rir" value="${esc(e.rirObjetivo || '')}" placeholder="2"/></label>
          <label class="field"><span>Rango (para progresar)</span><select id="ee-rango">${rangoOpts}</select></label>
        </div>
      </div>
      <button class="btn-primary btn-block" id="ee-guardar">Guardar</button>
    `);
    $('#ee-guardar').addEventListener('click', () => {
      DB.editarEjercicioRutina(state.usuarioId, state.rutinaEditId, index, {
        nombre: $('#ee-nombre').value.trim() || e.nombre,
        tipo: $('#ee-tipo').value,
        rango: $('#ee-rango').value || null,
        seriesObjetivo: Math.max(1, num($('#ee-series').value) || 3),
        repsObjetivo: $('#ee-reps').value.trim(), rirObjetivo: $('#ee-rir').value.trim(),
      });
      cerrarModal(); render();
    });
  }

  /* ============================================================ VISTA · ANALÍTICA ============================================================ */
  function nivelClase(nivel) { return 'nivel-' + Math.max(0, DB.NIVELES.indexOf(nivel)); }
  function vistaAnalisis() {
    const u = DB.getUsuario(state.usuarioId);
    const fr = DB.analisisRelativo(state.usuarioId);
    const recsMap = {}; DB.getRecords(state.usuarioId).forEach(r => { recsMap[r.ejercicioId] = r; });
    const destacados = DB.DESTACADOS.filter(id => recsMap[id] && DB.tipoDe(id, state.usuarioId) !== 'velocidad');
    const charts = destacados.map(id => {
      const ej = DB.getEjercicio(id, state.usuarioId) || { nombre: id };
      const conCarga = DB.tipoDe(id, state.usuarioId) === 'carga';
      const serie = DB.serieTemporal(state.usuarioId, id, state.periodo || null).map(p => ({ fecha: p.fecha, valor: conCarga ? p.e1rm : p.reps }));
      return `<div class="card chart-card"><div class="card-head"><h3>${esc(ej.nombre)}</h3><span class="muted">${conCarga ? '1RM estimado' : 'Reps máximas'}</span></div>${Charts.linea(serie, { color: conCarga ? '#22c55e' : '#38bdf8', unidad: conCarga ? 'kg' : 'reps' })}</div>`;
    }).join('');

    let frHtml;
    if (!u.pesoCorporal) {
      frHtml = `<button class="aviso-perfil" id="aviso-perfil">Cargá tu peso corporal en Perfil físico para calcular fuerza relativa →</button>`;
    } else if (!fr.length) {
      frHtml = `<p class="empty">Registrá ejercicios principales (press banca, sentadilla, peso muerto, dominadas…) para ver tu fuerza relativa.</p>`;
    } else {
      frHtml = `<div class="fr-list">${fr.map(f => {
        const right = f.tipo === 'carga'
          ? `<b>${dec(f.ratio)}×</b> <span class="muted">peso corporal</span>`
          : `<b>${f.reps} reps</b> <span class="muted">a peso corporal</span>`;
        return `<div class="fr-row">
          <div class="fr-name">${esc(f.nombre)}<span class="muted">${f.tipo === 'carga' ? fmt(f.e1rm) + ' kg · 1RM est.' : ''}</span></div>
          <div class="fr-right">${right}${f.nivel ? `<span class="nivel-badge ${nivelClase(f.nivel)}">${f.nivel}</span>` : ''}</div>
        </div>`;
      }).join('')}</div>`;
    }

    return `
    <section class="view-section">
      <div class="section-head"><h2>Analítica</h2><p class="muted">Rendimiento relativo y evolución</p></div>
      <div class="card"><div class="card-head"><h3>Fuerza relativa</h3><span class="muted">peso movido ÷ peso corporal</span></div>${frHtml}</div>
      <div class="period-toggle">
        ${[[30, '30 días'], [90, '90 días'], [0, 'Todo']].map(([d, l]) => `<button class="period-btn ${state.periodo === d ? 'active' : ''}" data-periodo="${d}">${l}</button>`).join('')}
      </div>
      ${charts || `<p class="empty">Registrá entrenamientos para ver tu evolución.</p>`}
    </section>`;
  }

  /* ============================================================ VISTA · HISTORIAL ============================================================ */
  function vistaHistorial() {
    const sesiones = DB.getSesiones(state.usuarioId);
    if (!sesiones.length) return `<section class="view-section"><div class="section-head"><h2>Historial</h2></div><p class="empty">Todavía no registraste entrenamientos.</p></section>`;
    const grupos = {};
    sesiones.forEach(s => { const d = new Date(s.fecha + 'T00:00:00'); const k = `${MESES[d.getMonth()]} ${d.getFullYear()}`; (grupos[k] = grupos[k] || []).push(s); });
    const html = Object.keys(grupos).map(mes => `
      <div class="hist-month">${mes}</div>
      ${grupos[mes].map(s => `
        <button class="hist-card" data-id="${s.id}">
          <div class="hist-date"><span class="hd-day">${new Date(s.fecha + 'T00:00:00').getDate()}</span><span class="hd-dow">${DIAS[new Date(s.fecha + 'T00:00:00').getDay()].slice(0, 3)}</span></div>
          <div class="hist-body"><strong>${esc(s.tipoSesion)}</strong><span class="muted">${DB.ejerciciosSesion(s)} ejercicios · ${DB.seriesSesion(s)} series${DB.volumenSesion(s) ? ' · ' + fmt(DB.volumenSesion(s)) + ' kg' : ''}</span></div>
          <span class="sp-arrow">›</span>
        </button>`).join('')}`).join('');
    return `<section class="view-section"><div class="section-head"><h2>Historial</h2><p class="muted">${sesiones.length} entrenamientos</p></div>${html}</section>`;
  }

  function serieDetalleTxt(se, tipo, xMano) {
    if (tipo === 'carga') return `<b>${esc(se.peso || 0)}kg${xMano ? ' c/u' : ''}</b> × ${esc(se.reps)}${se.rir !== '' && se.rir != null ? ` <i>RIR ${esc(se.rir)}</i>` : ''}`;
    if (tipo === 'velocidad') return `<b>${esc(se.distancia || '?')} m</b>${se.tiempo ? ` en <i>${esc(se.tiempo)}s</i>` : ''}`;
    if (tipo === 'circuito' || tipo === 'minutos') return `<b>${[se.vueltas ? esc(se.vueltas) + ' vueltas' : '', se.minutos ? esc(se.minutos) + ' min' : ''].filter(Boolean).join(' · ') || '—'}</b>`;
    if (tipo === 'pliometria') return `<b>${esc(se.reps)} reps</b>${se.altura ? ` · ${esc(se.altura)}cm` : ''}${se.distancia ? ` · ${esc(se.distancia)}m` : ''}`;
    return `<b>${esc(se.reps)} reps</b>${se.rir !== '' && se.rir != null ? ` <i>RIR ${esc(se.rir)}</i>` : ''}`;
  }
  function detalleSesion(id) {
    const s = DB.getSesion(id); if (!s) return;
    const ejs = (s.ejercicios || []).map(ej => {
      const tipo = ej.tipo || DB.tipoDe(ej.ejercicioId, state.usuarioId);
      const series = (ej.series || []).filter(se => DB.serieValida(se));
      if (!series.length) return '';
      return `<div class="det-ej"><strong>${esc(ej.nombre)}</strong><div class="det-series">${series.map((se, i) => `<span class="det-serie">${i + 1}: ${serieDetalleTxt(se, tipo, DB.porMano(ej.ejercicioId, s.usuarioId))}</span>`).join('')}</div>${ej.notas ? `<div class="det-notas">${esc(ej.notas)}</div>` : ''}</div>`;
    }).join('');
    const vol = DB.volumenSesion(s);
    abrirModal(`
      <div class="modal-head"><div><h3>${esc(s.tipoSesion)}</h3><span class="muted">${fechaLinda(s.fecha)}${s.duracion ? ' · ' + esc(s.duracion) + ' min' : ''}</span></div><button class="modal-x" data-close>×</button></div>
      <div class="modal-stats"><span><b>${DB.ejerciciosSesion(s)}</b> ejercicios</span><span><b>${DB.seriesSesion(s)}</b> series</span>${vol ? `<span><b>${fmt(vol)}</b> kg</span>` : ''}</div>
      ${ejs || '<p class="empty">Sin series cargadas.</p>'}
      ${s.observaciones ? `<div class="det-obs"><span class="muted">Observaciones</span><p>${esc(s.observaciones)}</p></div>` : ''}
      <div class="modal-actions"><button class="btn-ghost" id="editar-sesion">Editar</button><button class="btn-danger" id="eliminar-sesion-modal">Eliminar</button></div>
    `);
    $('#editar-sesion').addEventListener('click', () => { cerrarModal(); editarSesion(s.id); });
    $('#eliminar-sesion-modal').addEventListener('click', () => {
      if (confirm('¿Eliminar este entrenamiento? No se puede deshacer.')) { DB.eliminarSesion(s.id); cerrarModal(); toast('Entrenamiento eliminado'); render(); }
    });
  }
  function editarSesion(id) {
    const s = DB.getSesion(id); if (!s) return;
    state.borrador = JSON.parse(JSON.stringify(s)); state.editandoId = id; state.tab = 'entrenar'; render();
  }

  /* ============================================================ OBJETIVOS ============================================================ */
  function unidadObjetivo(o) { return (DB.OBJ_TIPOS[o.tipo] || {}).unidad || ''; }
  function fmtVal(v, u) { const n = (Math.round(v * 10) / 10).toLocaleString('es-AR'); return u ? `${n} ${u}` : n; }
  function barraProgreso(pct) { const p = Math.round(pct); return `<div class="prog"><div class="prog-fill ${p >= 100 ? 'full' : ''}" style="width:${p}%"></div></div>`; }

  function objetivoCard(u, o) {
    const pr = DB.progresoObjetivo(u, o);
    const un = unidadObjetivo(o);
    const sub = (o.tipo === 'entrenamientos' && o.periodo === 'semanal') ? ' · por semana' : '';
    return `<div class="card goal-card">
      <div class="goal-head">
        <div class="goal-name">${o.principal ? '<span class="goal-star" title="Principal">★</span>' : ''}${esc(o.nombre)}<span class="goal-tipo">${esc((DB.OBJ_TIPOS[o.tipo] || {}).label || '')}${sub}</span></div>
        <button class="goal-menu ic-btn" data-id="${o.id}" title="Opciones">⋯</button>
      </div>
      <div class="goal-vals"><span>Actual <b>${fmtVal(pr.actual, un)}</b></span><span>Meta <b>${fmtVal(pr.meta, un)}</b></span></div>
      ${barraProgreso(pr.porcentaje)}
      <div class="goal-pct">${Math.round(pr.porcentaje)}% completado${o.fechaObjetivo ? ` <span class="muted">· para ${fechaCorta(o.fechaObjetivo)}</span>` : ''}</div>
    </div>`;
  }

  // Widget del Dashboard: hasta 2 objetivos activos (principal + más cercano)
  function widgetObjetivos(u) {
    const objs = DB.getObjetivos(u.id).filter(o => !o.completado);
    if (!objs.length) return '';
    const conP = objs.map(o => ({ o, p: DB.progresoObjetivo(u, o) }));
    conP.sort((a, b) => ((b.o.principal ? 1 : 0) - (a.o.principal ? 1 : 0)) || (b.p.porcentaje - a.p.porcentaje));
    const top = conP.slice(0, 2);
    return `<div class="card goals-widget">
      <div class="card-head"><h3>Objetivos activos</h3><button class="link-mini" id="ver-objetivos">Ver todos ›</button></div>
      ${top.map(({ o, p }) => `<div class="gw-row" data-goto="objetivos">
        <div class="gw-top"><span class="gw-name">${o.principal ? '★ ' : ''}${esc(o.nombre)}</span><span class="gw-pct">${Math.round(p.porcentaje)}%</span></div>
        ${barraProgreso(p.porcentaje)}
      </div>`).join('')}
    </div>`;
  }

  function vistaObjetivos() {
    DB.evaluarObjetivos(state.usuarioId);
    const u = DB.getUsuario(state.usuarioId);
    const objs = DB.getObjetivos(u.id);
    const activos = objs.filter(o => !o.completado).map(o => ({ o, p: DB.progresoObjetivo(u, o) }));
    activos.sort((a, b) => ((b.o.principal ? 1 : 0) - (a.o.principal ? 1 : 0)) || (b.p.porcentaje - a.p.porcentaje));
    const cumplidos = objs.filter(o => o.completado).sort((a, b) => (b.fechaCompletado || '').localeCompare(a.fechaCompletado || ''));
    return `
    <section class="view-section">
      <div class="section-head"><h2>Objetivos</h2><p class="muted">Hacia dónde vas y cuánto te falta</p></div>
      <button class="btn-primary btn-block big" id="nuevo-objetivo">＋ Nuevo objetivo</button>
      ${activos.length ? `<div class="goals-list">${activos.map(x => objetivoCard(u, x.o)).join('')}</div>` : `<p class="empty">Todavía no tenés objetivos activos. Creá el primero ☝</p>`}
      ${cumplidos.length ? `
        <div class="section-head sub"><h3>Objetivos logrados</h3></div>
        <div class="card done-list">${cumplidos.map(o => `<div class="done-row"><span class="done-check">✔</span><span class="done-name">${esc(o.nombre)}</span><span class="muted">${o.fechaCompletado ? fechaCorta(o.fechaCompletado) : ''}</span></div>`).join('')}</div>` : ''}
    </section>`;
  }

  function formObjetivo(existingId) {
    const u = DB.getUsuario(state.usuarioId);
    const o = existingId ? DB.getObjetivos(u.id).find(x => x.id === existingId) : null;
    const tipoActual = o ? o.tipo : 'fuerza';
    abrirModal(`
      <div class="modal-head"><h3>${o ? 'Editar objetivo' : 'Nuevo objetivo'}</h3><button class="modal-x" data-close>×</button></div>
      <div class="form-grid">
        <label class="field block"><span>Nombre del objetivo</span><input id="ob-nombre" autocomplete="off" value="${o ? esc(o.nombre) : ''}" placeholder="Ej: 20 dominadas"/></label>
        <label class="field block"><span>Tipo</span><select id="ob-tipo">${Object.keys(DB.OBJ_TIPOS).map(k => `<option value="${k}" ${tipoActual === k ? 'selected' : ''}>${DB.OBJ_TIPOS[k].label}</option>`).join('')}</select></label>
        <div id="ob-dinamico"></div>
        <div class="meta-row">
          <label class="field"><span>Valor actual</span><input id="ob-actual" type="number" inputmode="decimal" placeholder="—"/></label>
          <label class="field"><span>Meta</span><input id="ob-meta" type="number" inputmode="decimal" value="${o ? o.valorObjetivo : ''}" placeholder="20"/></label>
        </div>
        <label class="field block"><span>Fecha objetivo (opcional)</span><input id="ob-fecha" type="date" value="${o && o.fechaObjetivo ? o.fechaObjetivo : ''}"/></label>
        <label class="check-row"><input type="checkbox" id="ob-principal" ${o && o.principal ? 'checked' : ''}/> <span>Marcar como objetivo principal</span></label>
      </div>
      <button class="btn-primary btn-block" id="ob-guardar">${o ? 'Guardar cambios' : 'Crear objetivo'}</button>
    `);
    const tipoSel = $('#ob-tipo');
    function refrescarActual() {
      const inp = $('#ob-actual'); if (!inp) return;
      const tipo = tipoSel.value;
      if (tipo === 'personalizado') { inp.readOnly = false; inp.placeholder = 'Valor actual'; if (o && o.tipo === 'personalizado') inp.value = o.valorActualManual || ''; return; }
      const fake = { tipo, ejercicioId: ($('#ob-ejercicio') || {}).value, periodo: ($('#ob-periodo') || {}).value || 'total' };
      inp.value = DB.valorActualObjetivo(u, fake); inp.readOnly = true;
    }
    function renderDinamico() {
      const tipo = tipoSel.value, cont = $('#ob-dinamico');
      let html = '';
      if (DB.OBJ_TIPOS[tipo].linkEjercicio) {
        const ejs = DB.getEjerciciosDisponibles(state.usuarioId);
        html = `<label class="field block"><span>Ejercicio</span><select id="ob-ejercicio">${ejs.map(e => `<option value="${e.id}" ${o && o.ejercicioId === e.id ? 'selected' : ''}>${esc(e.nombre)}</option>`).join('')}</select></label>`;
      } else if (tipo === 'entrenamientos') {
        html = `<label class="field block"><span>Modo</span><select id="ob-periodo"><option value="total" ${o && o.periodo === 'total' ? 'selected' : ''}>Total acumulado</option><option value="semanal" ${o && o.periodo === 'semanal' ? 'selected' : ''}>Por semana</option></select></label>`;
      }
      cont.innerHTML = html;
      const eje = $('#ob-ejercicio'); if (eje) eje.addEventListener('change', refrescarActual);
      const per = $('#ob-periodo'); if (per) per.addEventListener('change', refrescarActual);
      refrescarActual();
    }
    tipoSel.addEventListener('change', renderDinamico);
    renderDinamico();
    $('#ob-guardar').addEventListener('click', () => {
      const datos = {
        nombre: $('#ob-nombre').value, tipo: tipoSel.value,
        ejercicioId: ($('#ob-ejercicio') || {}).value || null,
        periodo: ($('#ob-periodo') || {}).value || 'total',
        valorActual: $('#ob-actual').value, valorObjetivo: $('#ob-meta').value,
        fechaObjetivo: $('#ob-fecha').value || null, principal: $('#ob-principal').checked,
      };
      if (!datos.nombre.trim()) { toast('Poné un nombre'); return; }
      if (!num(datos.valorObjetivo)) { toast('Poné una meta'); return; }
      if (o) {
        const cambios = {
          nombre: datos.nombre.trim(), tipo: datos.tipo, ejercicioId: datos.ejercicioId, periodo: datos.periodo,
          valorObjetivo: num(datos.valorObjetivo), fechaObjetivo: datos.fechaObjetivo, principal: datos.principal,
          direccion: (datos.tipo === 'peso_corporal' && num(datos.valorObjetivo) < num(o.valorInicial)) ? 'bajar' : 'subir',
        };
        if (datos.tipo === 'personalizado') cambios.valorActualManual = num(datos.valorActual);
        DB.actualizarObjetivo(state.usuarioId, o.id, cambios);
      } else {
        DB.crearObjetivo(state.usuarioId, datos);
      }
      cerrarModal(); render();
    });
    setTimeout(() => { const n = $('#ob-nombre'); if (n) n.focus(); }, 50);
  }

  function menuObjetivo(id) {
    const u = DB.getUsuario(state.usuarioId);
    const o = DB.getObjetivos(u.id).find(x => x.id === id); if (!o) return;
    abrirModal(`
      <div class="modal-head"><h3>${esc(o.nombre)}</h3><button class="modal-x" data-close>×</button></div>
      <div class="form-grid">
        ${o.tipo === 'personalizado' ? `<button class="btn-ghost btn-block" id="ob-valor">Actualizar valor actual</button>` : ''}
        <button class="btn-ghost btn-block" id="ob-principal">${o.principal ? 'Quitar de principal' : 'Marcar como principal'}</button>
        <button class="btn-ghost btn-block" id="ob-editar">${ICONS.edit} Editar objetivo</button>
        <button class="btn-danger btn-block" id="ob-eliminar">Eliminar objetivo</button>
      </div>
    `);
    const valor = $('#ob-valor');
    if (valor) valor.addEventListener('click', () => {
      const v = prompt('Valor actual:', o.valorActualManual || '');
      if (v != null) { DB.actualizarObjetivo(state.usuarioId, id, { valorActualManual: num(v) }); DB.evaluarObjetivos(state.usuarioId); cerrarModal(); render(); }
    });
    $('#ob-principal').addEventListener('click', () => { DB.actualizarObjetivo(state.usuarioId, id, { principal: !o.principal }); cerrarModal(); render(); });
    $('#ob-editar').addEventListener('click', () => { cerrarModal(); formObjetivo(id); });
    $('#ob-eliminar').addEventListener('click', () => { if (confirm('¿Eliminar este objetivo?')) { DB.eliminarObjetivo(state.usuarioId, id); cerrarModal(); render(); } });
  }

  function bindObjetivos() {
    const nb = $('#nuevo-objetivo'); if (nb) nb.addEventListener('click', () => formObjetivo());
    $$('.goal-menu').forEach(b => b.addEventListener('click', () => menuObjetivo(b.dataset.id)));
  }

  function notificarObjetivos(nuevos) {
    const lista = nuevos.slice(0, 4).map(o => `<div class="pr-row"><span class="pr-name">${esc(o.nombre)}</span><span class="pr-val"><em>✔ cumplido</em></span></div>`).join('');
    const banner = document.createElement('div');
    banner.className = 'pr-banner';
    banner.innerHTML = `<div class="pr-card"><div class="pr-top"><span class="pr-trophy">${ICONS.trophy}</span><strong>${nuevos.length === 1 ? '¡Objetivo cumplido!' : `${nuevos.length} objetivos cumplidos`}</strong></div>${lista}<button class="btn-primary btn-block pr-ok">Genial</button></div>`;
    document.body.appendChild(banner);
    const cerrar = () => banner.remove();
    banner.addEventListener('click', (e) => { if (e.target === banner || e.target.classList.contains('pr-ok')) cerrar(); });
    setTimeout(cerrar, 6000);
  }

  /* ============================================================ GUARDAR ============================================================ */
  function leerFormulario() {
    const b = state.borrador;
    b.tipoSesion = $('#meta-tipo').value.trim() || 'Entrenamiento';
    b.fecha = $('#meta-fecha').value || DB.todayISO();
    b.duracion = $('#meta-duracion').value;
    // Si no tocó Terminar ni escribió la duración, se calcula sola con el cronómetro
    if (!b.duracion && b.inicio && !state.editandoId) b.duracion = String(Math.max(1, Math.round(((b.fin || Date.now()) - b.inicio) / 60000)));
    b.observaciones = $('#meta-obs').value.trim();
  }
  function guardar() {
    leerFormulario();
    const b = state.borrador;
    const hayDatos = b.ejercicios.some(ej => (ej.series || []).some(se => DB.serieValida(se)));
    if (!hayDatos) { toast('Cargá al menos una serie'); return; }
    const editando = !!state.editandoId;
    const guardada = editando ? DB.actualizarSesion(state.editandoId, b) : DB.crearSesion(b);
    const logros = guardada ? DB.detectarRecords(state.usuarioId, guardada) : [];
    const objsCumplidos = DB.evaluarObjetivos(state.usuarioId);
    state.borrador = null; state.editandoId = null; state.tab = 'inicio';
    render();
    if (logros.length) notificarRecords(logros);
    else toast(editando ? 'Entrenamiento actualizado' : 'Entrenamiento guardado');
    if (objsCumplidos.length) setTimeout(() => notificarObjetivos(objsCumplidos), logros.length ? 800 : 0);
  }
  function notificarRecords(logros) {
    const lista = logros.slice(0, 4).map(l => {
      const valor = l.tipo === 'reps' ? `${l.ahora} reps` : `${dec(l.ahora)} ${l.unidad}`;
      const delta = l.tipo === 'reps' ? `+${l.delta}` : `+${dec(l.delta)} ${l.unidad}`;
      return `<div class="pr-row"><span class="pr-name">${esc(l.nombre)}</span><span class="pr-val">${valor} <em>${delta}</em></span></div>`;
    }).join('');
    const banner = document.createElement('div');
    banner.className = 'pr-banner';
    banner.innerHTML = `<div class="pr-card"><div class="pr-top"><span class="pr-trophy">${ICONS.trophy}</span><strong>${logros.length === 1 ? 'Nuevo récord personal' : `${logros.length} récords personales`}</strong></div>${lista}<button class="btn-primary btn-block pr-ok">Seguir</button></div>`;
    document.body.appendChild(banner);
    const cerrar = () => banner.remove();
    banner.addEventListener('click', (e) => { if (e.target === banner || e.target.classList.contains('pr-ok')) cerrar(); });
    setTimeout(cerrar, 6000);
  }

  /* ============================================================ EVENTOS POR VISTA ============================================================ */
  function bindVista() {
    const cta = $('#cta-entrenar'); if (cta) cta.addEventListener('click', () => irA('entrenar'));
    const ap = $('#aviso-perfil'); if (ap) ap.addEventListener('click', formPerfilFisico);
    const vo = $('#ver-objetivos'); if (vo) vo.addEventListener('click', () => irA('objetivos'));
    $$('[data-goto="objetivos"]').forEach(b => b.addEventListener('click', () => irA('objetivos')));

    // OBJETIVOS
    if (state.tab === 'objetivos') bindObjetivos();

    // ENTRENAR
    $$('.session-pick[data-rutina]').forEach(b => b.addEventListener('click', () => iniciarSesion(b.dataset.rutina)));
    const irRut = $('#ir-rutinas'); if (irRut) irRut.addEventListener('click', () => irA('rutinas'));
    if (state.borrador) bindFormulario();

    // RUTINAS
    if (state.tab === 'rutinas') bindRutinas();

    // ANALÍTICA
    $$('.period-btn').forEach(b => b.addEventListener('click', () => { state.periodo = parseInt(b.dataset.periodo, 10); render(); }));

    // HISTORIAL
    $$('.hist-card:not(.cr-item)').forEach(b => b.addEventListener('click', () => detalleSesion(b.dataset.id)));

    // PILARES (comidas, sueño, correr, más)
    bindPilares();
  }

  function bindRutinas() {
    if (state.rutinaEditId) {
      $('#rt-volver').addEventListener('click', () => { state.rutinaEditId = null; render(); });
      const guardarMeta = () => DB.actualizarRutina(state.usuarioId, state.rutinaEditId, { nombre: $('#rt-nombre').value.trim() || 'Sesión', sub: $('#rt-sub').value.trim() });
      $('#rt-nombre').addEventListener('change', guardarMeta);
      $('#rt-sub').addEventListener('change', guardarMeta);
      $$('.re-edit').forEach(b => b.addEventListener('click', () => formEditarEjercicioRutina(+b.dataset.i)));
      $$('.re-del').forEach(b => b.addEventListener('click', () => { DB.quitarEjercicioDeRutina(state.usuarioId, state.rutinaEditId, +b.dataset.i); render(); }));
      $$('.re-up').forEach(b => b.addEventListener('click', () => { guardarMeta(); DB.moverEjercicioRutina(state.usuarioId, state.rutinaEditId, +b.dataset.i, -1); render(); }));
      $$('.re-down').forEach(b => b.addEventListener('click', () => { guardarMeta(); DB.moverEjercicioRutina(state.usuarioId, state.rutinaEditId, +b.dataset.i, 1); render(); }));
      $('#re-agregar').addEventListener('click', () => {
        guardarMeta();
        abrirSelectorEjercicio((ejDef) => { DB.agregarEjercicioARutina(state.usuarioId, state.rutinaEditId, ejDef); render(); });
      });
      return;
    }
    $('#recargar-plan').addEventListener('click', () => {
      if (confirm('¿Agregar las rutinas del Plan Verano que te falten? (Las tuyas no se borran)')) { DB.cargarPlanVerano(state.usuarioId, false); toast('Rutinas del plan cargadas'); render(); }
    });
    $('#nueva-rutina').addEventListener('click', () => {
      const r = DB.crearRutina(state.usuarioId, { nombre: 'Nueva sesión' });
      if (r) { state.rutinaEditId = r.id; render(); }
    });
    $$('.rt-edit').forEach(b => b.addEventListener('click', () => { state.rutinaEditId = b.dataset.id; render(); }));
    $$('.rt-dup').forEach(b => b.addEventListener('click', () => { DB.duplicarRutina(state.usuarioId, b.dataset.id); toast('Rutina duplicada'); render(); }));
    $$('.rt-del').forEach(b => b.addEventListener('click', () => {
      if (confirm('¿Eliminar esta rutina? No borra tu historial de entrenamientos.')) { DB.eliminarRutina(state.usuarioId, b.dataset.id); render(); }
    }));
    const ids = DB.getRutinas(state.usuarioId).map(r => r.id);
    $$('.rt-up').forEach(b => b.addEventListener('click', () => moverRutina(b.dataset.id, -1, ids)));
    $$('.rt-down').forEach(b => b.addEventListener('click', () => moverRutina(b.dataset.id, 1, ids)));
  }
  function moverRutina(id, dir, ids) {
    const i = ids.indexOf(id), j = i + dir;
    if (j < 0 || j >= ids.length) return;
    const arr = ids.slice(); const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    DB.reordenarRutinas(state.usuarioId, arr); render();
  }

  function bindFormulario() {
    $('#cancelar-sesion').addEventListener('click', () => { state.borrador = null; state.editandoId = null; render(); });

    // Día: Hoy / Ayer / Otro día (el calendario del celular sólo aparece si hace falta)
    const inFecha = $('#meta-fecha'), eco = $('#meta-fecha-eco');
    const pintarFecha = () => {
      if (eco) eco.textContent = fechaLinda(inFecha.value);
      const hoy = DB.todayISO(), ayer = ayerISO(hoy);
      $$('#meta-dias .chip').forEach(c => {
        const d = c.dataset.dia;
        const act = d === '0' ? inFecha.value === hoy : d === '1' ? inFecha.value === ayer : (inFecha.value !== hoy && inFecha.value !== ayer);
        c.classList.toggle('active', act);
      });
    };
    $$('#meta-dias .chip').forEach(c => c.addEventListener('click', () => {
      const d = c.dataset.dia;
      if (d === 'otro') { inFecha.classList.remove('hidden'); try { inFecha.showPicker ? inFecha.showPicker() : inFecha.focus(); } catch (e) { inFecha.focus(); } }
      else { inFecha.value = d === '0' ? DB.todayISO() : ayerISO(DB.todayISO()); inFecha.classList.add('hidden'); }
      state.borrador.fecha = inFecha.value;
      pintarFecha();
    }));
    inFecha.addEventListener('change', () => { state.borrador.fecha = inFecha.value || DB.todayISO(); pintarFecha(); });
    pintarFecha();

    // Duración: botones + campo libre
    const inDur = $('#meta-duracion');
    const pintarDur = () => $$('#meta-durs .chip').forEach(c => c.classList.toggle('active', +c.dataset.dur === num(inDur.value)));
    $$('#meta-durs .chip').forEach(c => c.addEventListener('click', () => {
      inDur.value = num(inDur.value) === +c.dataset.dur ? '' : c.dataset.dur;
      state.borrador.duracion = inDur.value; pintarDur();
    }));
    inDur.addEventListener('input', () => { state.borrador.duracion = inDur.value; pintarDur(); });
    pintarDur();

    // Cronómetro de la sesión (Empezar → Terminar); la duración se puede cambiar a mano igual
    const crono = $('#crono');
    if (crono) {
      const b = state.borrador;
      const mmss = ms => { const t = Math.max(0, Math.floor(ms / 1000)); const h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), x = t % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
      const hora = ts => new Date(ts).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
      const pintarCrono = () => {
        crono.innerHTML = b.fin
          ? `<div class="crono-t"><small>Terminaste · ${hora(b.inicio)} a ${hora(b.fin)}</small><b>${Math.max(1, Math.round((b.fin - b.inicio) / 60000))} min</b></div><button class="btn-ghost btn-sm" id="crono-seguir" type="button">Seguir</button>`
          : `<div class="crono-t"><small>⏱ Entrenando desde las ${hora(b.inicio)}</small><b id="crono-reloj">${mmss(Date.now() - b.inicio)}</b></div><button class="btn-primary btn-sm" id="crono-fin" type="button">Terminar</button>`;
        const fin = $('#crono-fin'), seguir = $('#crono-seguir');
        if (fin) fin.addEventListener('click', () => {
          b.fin = Date.now();
          inDur.value = String(Math.max(1, Math.round((b.fin - b.inicio) / 60000)));
          b.duracion = inDur.value; pintarDur(); pintarCrono();
          toast('Listo: ' + inDur.value + ' min. Revisá y guardá');
        });
        if (seguir) seguir.addEventListener('click', () => { b.fin = null; pintarCrono(); });
      };
      pintarCrono();
      clearInterval(state.cronoTimer);
      state.cronoTimer = setInterval(() => {
        const r = document.getElementById('crono-reloj');
        if (!document.getElementById('crono') || state.borrador !== b) { clearInterval(state.cronoTimer); return; }
        if (r) r.textContent = mmss(Date.now() - b.inicio);
      }, 1000);
    }
    ['#guardar-sesion', '#guardar-sesion-2'].forEach(sel => { const el = $(sel); if (el) el.addEventListener('click', guardar); });
    const del = $('#eliminar-sesion');
    if (del) del.addEventListener('click', () => { if (confirm('¿Eliminar este entrenamiento? No se puede deshacer.')) { DB.eliminarSesion(state.editandoId); state.borrador = null; state.editandoId = null; state.tab = 'historial'; render(); } });

    const cont = $('#ejercicios-cont');
    cont.addEventListener('input', (e) => {
      const t = e.target;
      if (t.classList.contains('serie-in')) {
        const ej = +t.dataset.ej, se = +t.dataset.se, k = t.dataset.k;
        state.borrador.ejercicios[ej].series[se][k] = t.value;
        actualizarDelta(ej);
        const circ = $(`[data-circ="${ej}"]`);
        if (circ) circ.outerHTML = circuitoEstado(state.borrador.ejercicios[ej], ej);
      }
    });
    cont.addEventListener('click', (e) => {
      const t = e.target;
      const repetir = t.closest('.ej-repetir');
      if (t.closest('.circ-todo')) {
        const ej = state.borrador.ejercicios[+t.closest('.circ-todo').dataset.ej];
        const se = ej.series[0] || (ej.series[0] = DB.nuevaSerie());
        if (ej.vueltasObj) se.vueltas = String(ej.vueltasObj);
        if (ej.minObj) se.minutos = String(ej.minObj);
        rerenderEjercicios(); return;
      }
      if (t.classList.contains('add-serie')) { state.borrador.ejercicios[+t.dataset.ej].series.push(DB.nuevaSerie()); rerenderEjercicios(); }
      else if (t.classList.contains('serie-del')) {
        const ej = +t.dataset.ej, se = +t.dataset.se;
        state.borrador.ejercicios[ej].series.splice(se, 1);
        if (!state.borrador.ejercicios[ej].series.length) state.borrador.ejercicios[ej].series.push(DB.nuevaSerie());
        rerenderEjercicios();
      } else if (t.closest('.ej-del')) { state.borrador.ejercicios.splice(+t.closest('.ej-del').dataset.ej, 1); rerenderEjercicios(); }
      else if (t.closest('.ej-swap')) {
        const i = +t.closest('.ej-swap').dataset.ej, viejo = state.borrador.ejercicios[i];
        abrirSelectorEjercicio((ejDef) => {
          const nuevo = DB.nuevoEjercicioSesion(ejDef.id, state.usuarioId);
          nuevo.series = viejo.series.map(() => DB.nuevaSerie());
          nuevo.repsObjetivo = viejo.repsObjetivo; nuevo.rirObjetivo = viejo.rirObjetivo;
          state.borrador.ejercicios[i] = nuevo; rerenderEjercicios(); toast('Ejercicio cambiado (solo hoy)');
        });
      }
      else if (repetir) repetirUltima(+repetir.dataset.ej);
    });
    $('#agregar-ejercicio').addEventListener('click', () => {
      abrirSelectorEjercicio((ejDef) => {
        state.borrador.ejercicios.push(DB.nuevoEjercicioSesion(ejDef.id, state.usuarioId));
        if (state.borrador.rutinaId) { DB.agregarEjercicioARutina(state.usuarioId, state.borrador.rutinaId, ejDef); toast('Agregado a tu rutina ✓'); }
        rerenderEjercicios();
      });
    });
  }

  function actualizarDelta(idx) {
    const ej = state.borrador.ejercicios[idx];
    const el = $(`[data-delta="${idx}"]`); if (!el) return;
    const txt = mejoraActual(ej); el.textContent = txt || ''; el.classList.toggle('show', !!txt);
  }
  function repetirUltima(idx) {
    const ej = state.borrador.ejercicios[idx];
    const u = DB.ultimaCarga(state.usuarioId, ej.ejercicioId); if (!u) return;
    ej.series = u.series.map(s => Object.assign(DB.nuevaSerie(), { peso: s.peso || '', reps: s.reps || '', distancia: s.distancia || '', tiempo: s.tiempo || '', altura: s.altura || '', vueltas: s.vueltas || '', minutos: s.minutos || '' }));
    if (!ej.series.length) ej.series = [DB.nuevaSerie()];
    rerenderEjercicios(); toast('Cargado de la última vez');
  }
  function rerenderEjercicios() {
    leerFormulario();
    $('#ejercicios-cont').innerHTML = state.borrador.ejercicios.map((ej, i) => ejercicioCard(ej, i)).join('');
    $('#meta-tipo').value = state.borrador.tipoSesion; $('#meta-fecha').value = state.borrador.fecha;
    $('#meta-duracion').value = state.borrador.duracion; $('#meta-obs').value = state.borrador.observaciones;
  }

  /* ============================================================ SELECTOR DE EJERCICIO (genérico) ============================================================ */
  function abrirSelectorEjercicio(onPick) {
    const ejs = DB.getEjerciciosDisponibles(state.usuarioId);
    const cats = {};
    ejs.forEach(e => { (cats[e.categoria] = cats[e.categoria] || []).push(e); });
    const lista = Object.keys(cats).sort().map(cat => `
      <div class="pick-cat">${esc(cat)}</div>
      ${cats[cat].map(e => `<button class="pick-ej" data-id="${e.id}">${esc(e.nombre)}${e.principal ? ' <span class="dot-principal"></span>' : ''}</button>`).join('')}`).join('');
    abrirModal(`
      <div class="modal-head"><h3>Agregar ejercicio</h3><button class="modal-x" data-close>×</button></div>
      <input id="buscar-ej" class="input-search" placeholder="Buscar…" autocomplete="off"/>
      <div class="pick-list" id="pick-list">${lista}</div>
      <button class="btn-ghost btn-block" id="nuevo-ej">＋ Crear ejercicio nuevo</button>
    `);
    const buscar = $('#buscar-ej');
    buscar.addEventListener('input', () => {
      const q = buscar.value.toLowerCase();
      $$('.pick-ej').forEach(b => { b.style.display = b.textContent.toLowerCase().includes(q) ? '' : 'none'; });
      $$('.pick-cat').forEach(c => { c.style.display = q ? 'none' : ''; });
    });
    $$('.pick-ej').forEach(b => b.addEventListener('click', () => {
      const ejDef = ejs.find(e => e.id === b.dataset.id);
      cerrarModal(); onPick(ejDef);
    }));
    $('#nuevo-ej').addEventListener('click', () => crearEjercicioNuevo(onPick));
  }
  function crearEjercicioNuevo(onPick) {
    const nombre = prompt('Nombre del ejercicio:');
    if (!nombre || !nombre.trim()) return;
    const opciones = Object.keys(DB.TIPOS);
    const lbls = opciones.map((k, i) => `${i + 1}) ${DB.TIPOS[k].label}`).join('\n');
    const tipo = opciones[(parseInt(prompt(`Tipo de ejercicio:\n${lbls}\n\nNúmero:`, '1'), 10) || 1) - 1] || 'carga';
    let rango = 'hipertrofia';
    if (tipo === 'pliometria') rango = 'pliometria';
    else if (tipo === 'velocidad') rango = null;
    else {
      const rk = Object.keys(DB.RANGOS).filter(k => k !== 'pliometria');
      const rl = rk.map((k, i) => `${i + 1}) ${DB.RANGOS[k].label} (${DB.RANGOS[k].min}–${DB.RANGOS[k].max})`).join('\n');
      rango = rk[(parseInt(prompt(`Reps objetivo:\n${rl}\n\nNúmero:`, '2'), 10) || 2) - 1] || 'hipertrofia';
    }
    const principal = tipo === 'carga' && rango === 'fuerza';
    const e = DB.crearEjercicioCustom(state.usuarioId, { nombre: nombre.trim(), categoria: 'Otros', principal, tipo, rango });
    cerrarModal();
    if (e) onPick(e);
  }

  /* ============================================================ VISTA · COMIDAS ============================================================ */
  const norm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  function macroFila(lbl, actual, meta, unidad, cls) {
    return `<div class="macro-row"><div class="macro-top"><span>${lbl}</span><span><b>${fmt(actual)}</b> / ${fmt(meta)} ${unidad}</span></div>${barraMeta(actual, meta, cls)}</div>`;
  }
  function vistaComidas(u) {
    const fecha = state.fechaComidas || DB.todayISO();
    const m = DB.metasDe(u);
    const t = DB.totalesDia(u.id, fecha);
    const agua = DB.aguaDe(u.id, fecha);
    const items = DB.getComidas(u.id, fecha);
    const esHoy = fecha === DB.todayISO();
    const grupos = DB.MOMENTOS.map(mo => {
      const its = items.filter(x => x.momento === mo);
      if (!its.length) return '';
      const kc = its.reduce((a, x) => a + num(x.kcal), 0), pr = its.reduce((a, x) => a + num(x.p), 0);
      return `<div class="card comida-grupo">
        <div class="card-head"><h3>${mo}</h3><span class="muted">${fmt(kc)} kcal · ${dec(pr)} g prot</span></div>
        ${its.map(x => `<button class="comida-item" data-id="${x.id}">
          <div class="ci-main"><strong>${esc(x.nombre)}</strong><span class="muted">${x.marca ? esc(x.marca) + ' · ' : ''}${fmt(x.gramos)} g</span></div>
          <div class="ci-macros"><b>${fmt(x.kcal)} kcal</b><span>P ${dec(x.p)} · C ${dec(x.c)} · G ${dec(x.g)}</span></div>
        </button>`).join('')}
      </div>`;
    }).join('');
    return `
    <section class="view-section">
      <div class="section-head row"><h2>Comidas</h2>
        <div class="date-nav"><button class="ic-btn" id="cm-prev" aria-label="Día anterior">‹</button><span>${esHoy ? 'Hoy' : fechaLinda(fecha)}</span><button class="ic-btn" id="cm-next" aria-label="Día siguiente" ${esHoy ? 'disabled' : ''}>›</button></div>
      </div>
      <div class="card macros-card">
        <div class="kcal-big"><span class="kcal-num">${fmt(t.kcal)}</span><span class="muted">de ${fmt(m.kcal)} kcal</span></div>
        ${barraMeta(t.kcal, m.kcal, 'kcal')}
        <div class="macros-grid">
          ${macroFila('Proteína', t.p, m.p, 'g', 'p')}
          ${macroFila('Carbohidratos', t.c, m.c, 'g', 'c')}
          ${macroFila('Grasas', t.g, m.g, 'g', 'g')}
        </div>
        <p class="muted small">Fibra: ${dec(t.fibra)} g · Metas para ganar músculo (se cambian en Más → Perfil y metas)</p>
      </div>
      <div class="card agua-card">
        <span class="pilar-ico drop">${ICONS.drop}</span>
        <div class="agua-body"><div><strong>${dec(agua / 1000)} L</strong><span class="muted"> de ${dec(m.agua / 1000)} L de agua</span></div>${barraMeta(agua, m.agua, 'agua')}</div>
        <div class="agua-btns"><button class="btn-ghost btn-sm" data-agua="-250" aria-label="Sacar un vaso">−</button><button class="btn-ghost btn-sm" data-agua="250">+ vaso</button><button class="btn-ghost btn-sm" data-agua="500">+ ½ L</button></div>
      </div>
      <button class="btn-primary btn-block big" id="cm-agregar">＋ Agregar comida</button>
      ${grupos || `<p class="empty">Todavía no cargaste comidas ${esHoy ? 'hoy' : 'este día'}.</p>`}
    </section>`;
  }

  function etiquetaTienda(a) {
    if (a.custom) return '<span class="tag tienda propio">Mío</span>';
    const t = a.tienda || '';
    let h = '';
    if (/Día/.test(t)) h += '<span class="tag tienda dia">Día</span>';
    if (/Carrefour/.test(t)) h += '<span class="tag tienda carrefour">Carrefour</span>';
    if (t === 'Genérico') h += '<span class="tag tienda gen">Común</span>';
    return h || '<span class="tag tienda super">Súper</span>';
  }
  function filaAlimento(a, gramosSug) {
    return `<button class="al-row" data-id="${esc(a.id)}" ${gramosSug ? `data-g="${gramosSug}"` : ''}>
      <div class="al-main"><strong>${esc(a.nombre)}</strong><span class="muted">${a.marca ? esc(a.marca) + ' · ' : ''}${fmt(a.kcal)} kcal · P ${dec(a.p)} · C ${dec(a.c)} · G ${dec(a.g)} <small>/100 g</small></span></div>
      <div class="al-tags">${etiquetaTienda(a)}</div>
    </button>`;
  }
  function abrirBuscadorAlimentos(momentoDefault) {
    const u = DB.getUsuario(state.usuarioId);
    const todos = DB.getAlimentos(u.id);
    const recientes = DB.alimentosRecientes(u.id, 8);
    const filtros = [['todos', 'Todos'], ['Genérico', 'Comunes'], ['Día', 'Día'], ['Carrefour', 'Carrefour'], ['super', 'Marcas'], ['mios', 'Míos']];
    abrirModal(`
      <div class="modal-head"><h3>Agregar comida</h3><button class="modal-x" data-close>×</button></div>
      <input id="al-buscar" class="input-search" type="search" placeholder="Buscar: pollo, arroz, yogur, Serenísima…" autocomplete="off"/>
      <div class="chips" id="al-chips">${filtros.map(([k, l]) => `<button class="chip ${state.filtroAl === k ? 'active' : ''}" data-f="${k}">${l}</button>`).join('')}</div>
      <div class="pick-list al-list" id="al-lista"></div>
      <button class="btn-ghost btn-block" id="al-nuevo">＋ Cargar uno que no está (con la etiqueta)</button>
      <p class="muted small fuente">Valores cada 100 g. Productos de Día, Carrefour y marcas: Open Food Facts (datos de las etiquetas). Comunes: tablas USDA y argentinas, aproximados.</p>
    `);
    const lista = $('#al-lista');
    const pinta = () => {
      const q = norm($('#al-buscar').value.trim());
      const f = state.filtroAl;
      let arr = todos.filter(a => {
        if (f === 'mios') return a.custom;
        if (f === 'Genérico') return a.tienda === 'Genérico';
        if (f === 'Día') return /Día/.test(a.tienda || '');
        if (f === 'Carrefour') return /Carrefour/.test(a.tienda || '');
        if (f === 'super') return !a.custom && a.tienda !== 'Genérico';
        return true;
      });
      if (q) {
        const palabras = q.split(/\s+/);
        arr = arr.filter(a => { const h = a._n || (a._n = norm(a.nombre + ' ' + (a.marca || '') + ' ' + (a.cat || ''))); return palabras.every(p => h.includes(p)); });
        // primero los que empiezan con lo buscado
        arr.sort((x, y) => (norm(y.nombre).startsWith(palabras[0]) ? 1 : 0) - (norm(x.nombre).startsWith(palabras[0]) ? 1 : 0));
      }
      let html = '';
      if (!q && f === 'todos' && recientes.length) {
        html += `<div class="pick-cat">Lo último que comiste</div>` + recientes.map(x => {
          const a = todos.find(y => y.id === x.alimentoId);
          return a ? filaAlimento(a, x.gramos) : '';
        }).join('');
        html += `<div class="pick-cat">Todos</div>`;
      }
      html += arr.slice(0, 80).map(a => filaAlimento(a)).join('');
      if (!arr.length) html += `<p class="empty">No está. Probá con otra palabra o cargalo con la etiqueta.</p>`;
      else if (arr.length > 80) html += `<p class="muted small center">Mostrando 80 de ${arr.length}. Escribí más para achicar.</p>`;
      lista.innerHTML = html;
    };
    $('#al-buscar').addEventListener('input', pinta);
    $$('#al-chips .chip').forEach(b => b.addEventListener('click', () => { state.filtroAl = b.dataset.f; $$('#al-chips .chip').forEach(x => x.classList.toggle('active', x === b)); pinta(); }));
    lista.addEventListener('click', (e) => {
      const b = e.target.closest('.al-row'); if (!b) return;
      const a = todos.find(x => x.id === b.dataset.id); if (a) abrirCantidad(a, momentoDefault, b.dataset.g ? num(b.dataset.g) : null);
    });
    $('#al-nuevo').addEventListener('click', () => formAlimentoNuevo(momentoDefault));
    pinta();
  }

  function momentoSegunHora() {
    const h = new Date().getHours();
    if (h < 11) return 'Desayuno'; if (h < 15) return 'Almuerzo'; if (h < 19) return 'Merienda'; return 'Cena';
  }
  function abrirCantidad(a, momentoDefault, gramosSug, comidaExistente) {
    const porcion = num(a.porcion) || 100;
    const gramos = comidaExistente ? num(comidaExistente.gramos) : (gramosSug || porcion);
    const momento = comidaExistente ? comidaExistente.momento : (momentoDefault || momentoSegunHora());
    abrirModal(`
      <div class="modal-head"><div><h3>${esc(a.nombre)}</h3><span class="muted">${a.marca ? esc(a.marca) + ' ' : ''}${etiquetaTienda(a)}</span></div><button class="modal-x" data-close>×</button></div>
      <p class="muted small" style="margin-bottom:6px">Porción: ${esc(a.porcionTxt || porcion + ' g')} (${porcion} g)</p>
      <div class="chips porciones">
        ${[[0.5, '½ porción'], [1, '1 porción'], [1.5, '1½'], [2, '2 porciones']].map(([f, l]) => `<button class="chip" data-gr="${Math.round(porcion * f)}">${l} <small>${Math.round(porcion * f)} g</small></button>`).join('')}
      </div>
      <div class="meta-row">
        <label class="field"><span>Cantidad (g o ml)</span><input id="cq-g" type="number" inputmode="decimal" value="${gramos}"/></label>
        <label class="field"><span>Comida</span><select id="cq-mom">${DB.MOMENTOS.map(mo => `<option ${mo === momento ? 'selected' : ''}>${mo}</option>`).join('')}</select></label>
      </div>
      <div class="cq-prev" id="cq-prev"></div>
      <button class="btn-primary btn-block" id="cq-ok">${comidaExistente ? 'Guardar cambios' : 'Agregar'}</button>
      ${comidaExistente ? `<button class="btn-danger btn-block" id="cq-del">Eliminar</button>` : ''}
    `);
    const prev = () => {
      const m = DB.macrosDe(a, $('#cq-g').value);
      $('#cq-prev').innerHTML = `<div><b>${fmt(m.kcal)}</b><span>kcal</span></div><div><b>${dec(m.p)}</b><span>proteína</span></div><div><b>${dec(m.c)}</b><span>carbos</span></div><div><b>${dec(m.g)}</b><span>grasas</span></div>`;
    };
    $('#cq-g').addEventListener('input', prev);
    $$('.porciones .chip').forEach(b => b.addEventListener('click', () => { $('#cq-g').value = b.dataset.gr; prev(); }));
    prev();
    $('#cq-ok').addEventListener('click', () => {
      const g = num($('#cq-g').value); if (!g) { toast('Poné la cantidad'); return; }
      const fecha = state.fechaComidas || DB.todayISO();
      if (comidaExistente) DB.editarComida(comidaExistente.id, Object.assign({ gramos: g, momento: $('#cq-mom').value }, DB.macrosDe(a, g)));
      else DB.agregarComida(state.usuarioId, { alimento: a, gramos: g, momento: $('#cq-mom').value, fecha });
      cerrarModal(); toast(comidaExistente ? 'Actualizado' : 'Agregado ✓'); render();
    });
    const del = $('#cq-del');
    if (del) del.addEventListener('click', () => { DB.eliminarComida(comidaExistente.id); cerrarModal(); toast('Eliminado'); render(); });
  }
  function editarComidaItem(id) {
    const x = DB.getComidas(state.usuarioId).find(c => c.id === id); if (!x) return;
    const gr = num(x.gramos) || 100;
    const a = DB.getAlimentos(state.usuarioId).find(y => y.id === x.alimentoId)
      || { id: x.alimentoId, nombre: x.nombre, marca: x.marca, kcal: x.kcal / gr * 100, p: x.p / gr * 100, c: x.c / gr * 100, g: x.g / gr * 100, fibra: (x.fibra || 0) / gr * 100, porcion: gr };
    abrirCantidad(a, x.momento, null, x);
  }
  function formAlimentoNuevo(momentoDefault) {
    abrirModal(`
      <div class="modal-head"><h3>Alimento nuevo</h3><button class="modal-x" data-close>×</button></div>
      <p class="muted" style="margin-bottom:12px">Copiá la tabla nutricional de la etiqueta. Si dice los valores "por porción", poné cuántos gramos es esa porción.</p>
      <div class="form-grid">
        <label class="field block"><span>Nombre</span><input id="an-nombre" placeholder="Ej: Yogur bebible frutilla"/></label>
        <div class="meta-row">
          <label class="field"><span>Marca</span><input id="an-marca" placeholder="Ej: La Serenísima"/></label>
          <label class="field"><span>Valores cada (g o ml)</span><input id="an-base" type="number" inputmode="decimal" value="100"/></label>
        </div>
        <div class="meta-row">
          <label class="field"><span>Calorías (kcal)</span><input id="an-kcal" type="number" inputmode="decimal"/></label>
          <label class="field"><span>Proteínas (g)</span><input id="an-p" type="number" inputmode="decimal"/></label>
        </div>
        <div class="meta-row">
          <label class="field"><span>Carbohidratos (g)</span><input id="an-c" type="number" inputmode="decimal"/></label>
          <label class="field"><span>Grasas totales (g)</span><input id="an-g" type="number" inputmode="decimal"/></label>
        </div>
        <label class="field block"><span>Porción que comés normalmente (g)</span><input id="an-porcion" type="number" inputmode="decimal" placeholder="Ej: 200"/></label>
      </div>
      <button class="btn-primary btn-block" id="an-ok">Guardar y usar</button>
    `);
    $('#an-ok').addEventListener('click', () => {
      const base = num($('#an-base').value) || 100, f = 100 / base;
      const a = DB.crearAlimentoCustom(state.usuarioId, {
        nombre: $('#an-nombre').value, marca: $('#an-marca').value,
        kcal: num($('#an-kcal').value) * f, p: num($('#an-p').value) * f, c: num($('#an-c').value) * f, g: num($('#an-g').value) * f,
        porcion: num($('#an-porcion').value) || base,
      });
      if (!a) { toast('Poné un nombre'); return; }
      abrirCantidad(a, momentoDefault);
    });
  }

  /* ============================================================ VISTA · SUEÑO ============================================================ */
  function lsGet(k, d) { try { return localStorage.getItem(k) || d; } catch (e) { return d; } }
  function vistaSueno(u) {
    const hoy = DB.todayISO();
    const m = DB.metasDe(u);
    const reg = DB.suenoDe(u.id, hoy);
    const prom7 = DB.promedioSueno(u.id, 7), prom30 = DB.promedioSueno(u.id, 30);
    const hist = DB.getSueno(u.id).slice(0, 14);
    const maxH = 11;
    return `
    <section class="view-section">
      <div class="section-head"><h2>Sueño</h2><p class="muted">A tu edad: 8 a 10 horas. El músculo se arma durmiendo.</p></div>
      <div class="card">
        <div class="card-head"><h3>¿Cómo dormiste anoche?</h3><span class="muted">${fechaCorta(hoy)}</span></div>
        <div class="sueno-row">
          <div class="field"><span>Me acosté</span>${relojHtml('su-acost', reg ? reg.acostarse : lsGet('gym_ult_acost', '23:00'), '23:00')}</div>
          <div class="field"><span>Me levanté</span>${relojHtml('su-lev', reg ? reg.levantarse : lsGet('gym_ult_lev', '07:00'), '07:00')}</div>
        </div>
        <div class="su-horas" id="su-horas"></div>
        <div class="field block"><span>¿Qué tal dormiste?</span>
          <div class="chips calidad" id="su-cal">${[1, 2, 3, 4, 5].map(n => `<button class="chip ${reg && reg.calidad === n ? 'active' : ''}" data-c="${n}">${['Mal', 'Regular', 'Normal', 'Bien', 'Excelente'][n - 1]}</button>`).join('')}</div>
        </div>
        <button class="btn-primary btn-block" id="su-ok">${reg ? 'Actualizar' : 'Guardar'}</button>
      </div>
      <div class="card">
        <div class="card-head"><h3>Promedios</h3><span class="muted">meta ${m.sueno} h</span></div>
        <div class="semana-grid two">
          <div class="wk ${prom7.n && prom7.prom >= m.sueno ? 'pr' : ''}"><span class="wk-num">${prom7.n ? dec(prom7.prom) : '—'}</span><span class="wk-lbl">últimos 7 días</span></div>
          <div class="wk"><span class="wk-num">${prom30.n ? dec(prom30.prom) : '—'}</span><span class="wk-lbl">últimos 30 días</span></div>
        </div>
      </div>
      ${hist.length ? `<div class="card"><div class="card-head"><h3>Últimas noches</h3></div>
        <div class="su-list">${hist.map(x => `<div class="su-row">
          <span class="su-f">${fechaCorta(x.fecha)}</span>
          <div class="su-bar"><div class="su-fill ${num(x.horas) >= m.sueno ? 'ok' : num(x.horas) >= 7 ? 'mid' : 'low'}" style="width:${Math.min(100, num(x.horas) / maxH * 100)}%"></div></div>
          <b>${dec(x.horas)} h</b>
          <button class="ic-btn su-del" data-id="${x.id}" title="Borrar" aria-label="Borrar">${ICONS.trash}</button>
        </div>`).join('')}</div></div>` : ''}
    </section>`;
  }

  /* ============================================================ VISTA · CORRER ============================================================ */
  function vistaCorrer(u) {
    const hoy = DB.todayISO();
    const carreras = DB.getCarreras(u.id);
    const prox = DB.PLAN_CORRER.find(p => p.fecha >= hoy);
    const plan = DB.PLAN_CORRER.map((p, i) => {
      const hecha = carreras.find(c => c.fecha >= sumarDias(p.fecha, -1) && c.fecha <= sumarDias(p.fecha, 1));
      const pasada = p.fecha < hoy;
      return `<div class="plan-row ${hecha ? 'done' : pasada ? 'miss' : ''} ${prox && prox.fecha === p.fecha ? 'next' : ''}">
        <span class="plan-n">${i + 1}</span>
        <div class="plan-body"><strong>Sáb ${fechaCorta(p.fecha)} · ${p.min}' corriendo</strong><span class="muted">${esc(p.txt)}</span></div>
        <span class="plan-st">${hecha ? '✔' : pasada ? '—' : ''}</span>
      </div>`;
    }).join('');
    const totalKm = carreras.reduce((a, c) => a + num(c.km), 0), totalMin = carreras.reduce((a, c) => a + num(c.minutos), 0);
    return `
    <section class="view-section">
      <div class="section-head"><h2>Correr</h2><p class="muted">Sábados temprano · a ritmo de charla · cada salida como mucho 10% más larga que la más larga del mes</p></div>
      <button class="btn-primary btn-block big" id="cr-nueva">＋ Cargar salida</button>
      <div class="card"><div class="semana-grid three">
        <div class="wk"><span class="wk-num">${carreras.length}</span><span class="wk-lbl">salidas</span></div>
        <div class="wk"><span class="wk-num">${dec(totalKm)}</span><span class="wk-lbl">km</span></div>
        <div class="wk"><span class="wk-num">${fmt(totalMin)}</span><span class="wk-lbl">minutos</span></div>
      </div></div>
      <div class="card"><div class="card-head"><h3>Plan de 12 semanas</h3><span class="muted">dic → feb</span></div><div class="plan-list">${plan}</div>
        <p class="muted small">Si se pierde un sábado, se repite la semana anterior. Dolor en un hueso, en la rodilla o que te haga cojear: cortar y caminar.</p></div>
      ${carreras.length ? `<div class="card"><div class="card-head"><h3>Tus salidas</h3></div>${carreras.map(c => `
        <button class="hist-card cr-item" data-id="${c.id}">
          <div class="hist-date"><span class="hd-day">${new Date(c.fecha + 'T00:00:00').getDate()}</span><span class="hd-dow">${MESES[new Date(c.fecha + 'T00:00:00').getMonth()]}</span></div>
          <div class="hist-body"><strong>${fmt(c.minutos)} min${c.km ? ' · ' + dec(c.km) + ' km' : ''}</strong><span class="muted">${c.km && c.minutos ? ritmo(c.minutos, c.km) + ' por km · ' : ''}${c.seguido ? 'sin parar' : 'con pausas'}${c.sensacion ? ' · cansancio ' + c.sensacion + '/10' : ''}</span></div>
          <span class="sp-arrow">›</span>
        </button>`).join('')}</div>` : ''}
    </section>`;
  }
  function ritmo(min, km) { const s = Math.round(min * 60 / km); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  function formCarrera(id) {
    const c = id ? DB.getCarreras(state.usuarioId).find(x => x.id === id) : null;
    const hoy = DB.todayISO();
    const plan = DB.PLAN_CORRER.find(p => p.fecha === hoy);
    abrirModal(`
      <div class="modal-head"><h3>${c ? 'Editar salida' : 'Salida a correr'}</h3><button class="modal-x" data-close>×</button></div>
      ${plan && !c ? `<p class="aviso-plan">Hoy el plan dice: <b>${esc(plan.txt)}</b></p>` : ''}
      <div class="form-grid">
        <div class="meta-row">
          <label class="field"><span>Fecha</span><input type="date" id="cr-fecha" value="${c ? c.fecha : hoy}"/></label>
          <label class="field"><span>Minutos corriendo</span><input type="number" inputmode="numeric" id="cr-min" value="${c ? c.minutos : (plan ? plan.min : '')}"/></label>
        </div>
        <div class="meta-row">
          <label class="field"><span>Km (si sabés)</span><input type="number" inputmode="decimal" id="cr-km" value="${c && c.km ? c.km : ''}" placeholder="—"/></label>
          <label class="field"><span>Cansancio (1 a 10)</span><input type="number" inputmode="numeric" id="cr-sen" min="1" max="10" value="${c && c.sensacion ? c.sensacion : ''}" placeholder="5"/></label>
        </div>
        <label class="check-row"><input type="checkbox" id="cr-seg" ${c && c.seguido ? 'checked' : ''}/> <span>Corrí todo sin parar</span></label>
        <label class="field block"><span>Notas (dolores, calor, cómo te sentiste)</span><textarea id="cr-notas" rows="2">${c ? esc(c.notas) : ''}</textarea></label>
      </div>
      <button class="btn-primary btn-block" id="cr-ok">Guardar</button>
      ${c ? `<button class="btn-danger btn-block" id="cr-del">Eliminar</button>` : ''}
    `);
    $('#cr-ok').addEventListener('click', () => {
      if (!num($('#cr-min').value)) { toast('Poné los minutos'); return; }
      DB.guardarCarrera(state.usuarioId, { id: c && c.id, fecha: $('#cr-fecha').value, minutos: $('#cr-min').value, km: $('#cr-km').value, sensacion: $('#cr-sen').value, seguido: $('#cr-seg').checked, notas: $('#cr-notas').value.trim() });
      cerrarModal(); toast('Salida guardada ✓'); render();
    });
    const del = $('#cr-del'); if (del) del.addEventListener('click', () => { if (confirm('¿Eliminar esta salida?')) { DB.eliminarCarrera(c.id); cerrarModal(); render(); } });
  }

  /* ============================================================ VISTA · FOTOS DE PROGRESO ============================================================ */
  const POSES = [['frente', 'De frente'], ['perfil', 'De perfil'], ['espalda', 'De espalda']];

  function vistaFotos(u) {
    const todas = DB.getFotos(u.id);
    const pose = state.fotoPose;
    const fotos = todas.filter(f => f.pose === pose);
    const mesActual = DB.todayISO().slice(0, 7);
    const hayDeEsteMes = todas.some(f => (f.fecha || '').slice(0, 7) === mesActual);
    const nueva = fotos[0], vieja = fotos[fotos.length - 1];
    const puedeComparar = fotos.length >= 2;

    const porMes = {};
    fotos.forEach(f => { const m = (f.fecha || '').slice(0, 7); (porMes[m] = porMes[m] || []).push(f); });

    return `
    <section class="view-section">
      <div class="section-head"><h2>Tu cambio</h2><p class="muted">Una foto por mes. Misma luz, mismo lugar, misma pose: así se nota de verdad.</p></div>

      ${!hayDeEsteMes ? `<div class="aviso-plan">📸 Todavía no tenés la foto de ${mesLindo(mesActual).toLowerCase()}. Sacala hoy y comparála el mes que viene.</div>` : ''}

      <button class="btn-primary btn-block big" id="ft-nueva"><span class="bb-ico">${ICONS.camera}</span> Sacar foto de hoy</button>

      <div class="chips chips-pose">${POSES.map(([k, l]) => `<button class="chip ${pose === k ? 'active' : ''}" data-pose="${k}">${l}</button>`).join('')}</div>

      ${puedeComparar ? `
      <div class="card comparar">
        <div class="card-head"><h3>Antes y ahora</h3><span class="muted">${diasEntre(vieja.fecha, nueva.fecha)} días</span></div>
        <div class="cmp-grid">
          <figure><img src="${esc(urlFoto(vieja))}" alt="antes" loading="lazy"/><figcaption>${fechaCorta(vieja.fecha)}${vieja.peso ? ' · ' + dec(vieja.peso) + ' kg' : ''}</figcaption></figure>
          <figure><img src="${esc(urlFoto(nueva))}" alt="ahora" loading="lazy"/><figcaption>${fechaCorta(nueva.fecha)}${nueva.peso ? ' · ' + dec(nueva.peso) + ' kg' : ''}</figcaption></figure>
        </div>
        ${vieja.peso && nueva.peso ? `<p class="cmp-dato">${nueva.peso > vieja.peso ? '+' : ''}${dec(nueva.peso - vieja.peso)} kg en el medio</p>` : ''}
      </div>` : ''}

      ${fotos.length ? Object.keys(porMes).sort().reverse().map(m => `
        <div class="card">
          <div class="card-head"><h3>${mesLindo(m)}</h3><span class="muted">${porMes[m].length} foto${porMes[m].length > 1 ? 's' : ''}</span></div>
          <div class="ft-grid">
            ${porMes[m].map(f => `<button class="ft-item" data-foto="${f.id}">
              <img src="${esc(f.thumb || urlFoto(f))}" alt="" loading="lazy"/>
              <span class="ft-fecha">${fechaCorta(f.fecha)}</span>
              ${f.peso ? `<span class="ft-peso">${dec(f.peso)} kg</span>` : ''}
            </button>`).join('')}
          </div>
        </div>`).join('') : `<p class="empty">Todavía no hay fotos ${pose === 'frente' ? 'de frente' : pose === 'perfil' ? 'de perfil' : 'de espalda'}. Sacate la primera: es la que más vale en dos meses.</p>`}
    </section>`;
  }

  async function sacarFoto() {
    const file = await elegirArchivo(true);
    if (!file) return;
    const u = DB.getUsuario(state.usuarioId);
    let grande, thumb;
    try {
      toast('Preparando la foto…');
      grande = await comprimir(file, 1200, 0.78);
      thumb = await comprimir(file, 240, 0.6);
    } catch (e) { toast('No se pudo usar esa foto'); return; }
    abrirModal(`
      <div class="modal-head"><h3>Foto de hoy</h3><button class="modal-x" data-close>×</button></div>
      <img class="ft-preview" src="${esc(grande.dataUrl)}" alt=""/>
      <div class="form-grid" style="margin-top:14px">
        <div class="field block"><span>Pose</span>
          <div class="chips" id="nf-pose">${POSES.map(([k, l]) => `<button class="chip ${state.fotoPose === k ? 'active' : ''}" data-pose="${k}">${l}</button>`).join('')}</div>
        </div>
        <label class="field block"><span>Peso de hoy (kg) · opcional</span><input id="nf-peso" type="number" inputmode="decimal" class="input-ancho" value="${u && u.pesoCorporal ? u.pesoCorporal : ''}" placeholder="${u && u.pesoCorporal ? u.pesoCorporal : '70'}"/></label>
        <label class="field block"><span>Nota · opcional</span><input id="nf-nota" class="input-ancho" placeholder="Ej: después del gym, en ayunas"/></label>
      </div>
      <button class="btn-primary btn-block" id="nf-ok">Guardar la foto</button>
    `);
    let pose = state.fotoPose;
    $$('#nf-pose .chip').forEach(b => b.addEventListener('click', () => { pose = b.dataset.pose; $$('#nf-pose .chip').forEach(x => x.classList.toggle('active', x === b)); }));
    $('#nf-ok').addEventListener('click', async () => {
      const btn = $('#nf-ok'); btn.disabled = true; btn.textContent = 'Guardando…';
      const peso = $('#nf-peso').value, nota = $('#nf-nota').value.trim();
      const f = DB.guardarFoto(state.usuarioId, { fecha: DB.todayISO(), pose, nota, peso, thumb: thumb.dataUrl, enNube: false });
      if (peso) DB.actualizarPerfilFisico(state.usuarioId, { pesoCorporal: peso });
      state.fotoPose = pose;
      try {
        await subirFotoNube(f.id, grande.dataUrl);
        DB.guardarFoto(state.usuarioId, Object.assign({}, f, { enNube: true }));
        cerrarModal(); toast('Foto guardada ✓'); state.tab = 'fotos'; render();
      } catch (e) {
        encolarFoto(state.usuarioId, f.id, grande.dataUrl);
        cerrarModal(); toast('Guardada en el celu: se sube cuando haya señal'); state.tab = 'fotos'; render();
      }
    });
  }

  function verFoto(id) {
    const f = DB.fotoDe(id); if (!f) return;
    const etiqueta = (POSES.find(p => p[0] === f.pose) || ['', ''])[1];
    abrirModal(`
      <div class="modal-head"><div><h3>${fechaLinda(f.fecha)}</h3><span class="muted">${esc(etiqueta)}${f.peso ? ' · ' + dec(f.peso) + ' kg' : ''}</span></div><button class="modal-x" data-close>×</button></div>
      <img class="ft-preview" src="${esc(urlFoto(f))}" alt="" onerror="this.src='${esc(f.thumb || '')}'"/>
      ${f.nota ? `<p class="muted" style="margin-top:10px">${esc(f.nota)}</p>` : ''}
      ${!f.enNube ? '<p class="muted" style="margin-top:10px">Esta foto todavía no subió a la nube (sólo está en este celular).</p>' : ''}
      <button class="btn-danger btn-block" id="ft-del" style="margin-top:14px">Borrar esta foto</button>
    `);
    $('#ft-del').addEventListener('click', () => {
      if (!confirm('¿Borrar la foto? No se puede deshacer.')) return;
      DB.eliminarFoto(f.id);
      fetch('/api/foto?id=' + encodeURIComponent(f.id), { method: 'DELETE' }).catch(() => {});
      cerrarModal(); render();
    });
  }

  /* ============================================================ VISTA · MÁS ============================================================ */
  function vistaMas(u) {
    const items = [
      ['rutinas', ICONS.dumbbell, 'Rutinas', 'Plan Verano: Pierna A, Push, Pull, Pierna B, Torso'],
      ['correr', ICONS.run, 'Correr', 'Plan de 12 sábados y tus salidas'],
      ['analisis', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4v16h16"/><path d="M7 14l3.5-4 3 2.5L21 7"/></svg>', 'Progreso', 'Fuerza relativa y evolución'],
      ['historial', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="16" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>', 'Historial', 'Todos tus entrenamientos'],
      ['objetivos', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></svg>', 'Objetivos', 'Metas para fin de febrero'],
      ['fotos', ICONS.camera, 'Fotos del cambio', 'Una por mes para comparar'],
    ];
    const fotos = DB.getFotos(u.id).length;
    return `
    <section class="view-section">
      <div class="section-head"><h2>Más</h2><p class="muted">${esc(u.nombre)}</p></div>
      <div class="session-list">
        ${items.map(([tab, ico, t, sub]) => `<button class="session-pick" data-goto="${tab}"><div class="sp-badge ico">${ico}</div><div class="sp-body"><strong>${t}</strong><span class="muted">${sub}</span></div><span class="sp-arrow">›</span></button>`).join('')}
        <button class="session-pick" id="mas-perfil"><div class="sp-badge ico">${avatarHtml(u, '')}</div><div class="sp-body"><strong>Perfil y metas</strong><span class="muted">Foto, peso, altura y metas</span></div><span class="sp-arrow">›</span></button>
        <button class="session-pick" id="mas-pin"><div class="sp-badge ico">${ICONS.lock}</div><div class="sp-body"><strong>Cuenta privada</strong><span class="muted">${u.pin ? 'PIN activado' : 'Poné un PIN para que sea sólo tuya'}</span></div><span class="sp-arrow">›</span></button>
      </div>
      <button class="btn-ghost btn-block" id="mas-sync">Sincronizar ahora</button>
      <button class="btn-ghost btn-block" id="mas-cambiar">Cambiar de atleta</button>
      <p class="muted m-total">${fotos} foto${fotos === 1 ? '' : 's'} de progreso guardadas</p>
    </section>`;
  }

  function formMetas() {
    const u = DB.getUsuario(state.usuarioId); const m = DB.metasDe(u); const man = u.metasManual || {};
    const campos = [['kcal', 'Calorías (kcal)'], ['p', 'Proteína (g)'], ['c', 'Carbohidratos (g)'], ['g', 'Grasas (g)'], ['agua', 'Agua (ml)'], ['sueno', 'Sueño (horas)']];
    abrirModal(`
      <div class="modal-head"><h3>Metas diarias</h3><button class="modal-x" data-close>×</button></div>
      <p class="muted" style="margin-bottom:12px">Vacío = automático según tu peso (para ganar músculo: proteína 1,6 g por kilo y un poco más de calorías de las que gastás).</p>
      <div class="form-grid metas-grid">
        ${campos.map(([k, l]) => `<label class="field"><span>${l}</span><input type="number" inputmode="decimal" data-meta="${k}" value="${man[k] || ''}" placeholder="auto: ${m.auto[k]}"/></label>`).join('')}
      </div>
      <button class="btn-primary btn-block" id="mt-ok">Guardar metas</button>
    `);
    $('#mt-ok').addEventListener('click', () => {
      const nuevo = {}; $$('[data-meta]').forEach(i => { if (num(i.value)) nuevo[i.dataset.meta] = num(i.value); });
      DB.actualizarUsuario(state.usuarioId, { metasManual: nuevo }); cerrarModal(); toast('Metas guardadas'); render();
    });
  }

  function bindPilares() {
    const he = $('#hoy-empezar'); if (he) he.addEventListener('click', () => { state.tab = 'entrenar'; iniciarSesion(he.dataset.rutina); });
    const hc = $('#hoy-correr'); if (hc) hc.addEventListener('click', () => formCarrera());
    const hl = $('#hoy-libre'); if (hl) hl.addEventListener('click', () => { state.tab = 'entrenar'; iniciarSesion('libre'); });
    const pc = $('#pick-correr'); if (pc) pc.addEventListener('click', () => formCarrera());
    $$('[data-goto]').forEach(b => { if (b.dataset.goto !== 'objetivos') b.addEventListener('click', () => irA(b.dataset.goto)); });
    if (state.tab === 'comidas') {
      $('#cm-agregar').addEventListener('click', () => abrirBuscadorAlimentos());
      $('#cm-prev').addEventListener('click', () => { state.fechaComidas = sumarDias(state.fechaComidas || DB.todayISO(), -1); render(); });
      $('#cm-next').addEventListener('click', () => { const n = sumarDias(state.fechaComidas || DB.todayISO(), 1); state.fechaComidas = n >= DB.todayISO() ? null : n; render(); });
      $$('[data-agua]').forEach(b => b.addEventListener('click', () => { DB.sumarAgua(state.usuarioId, state.fechaComidas || DB.todayISO(), num(b.dataset.agua)); render(); }));
      $$('.comida-item').forEach(b => b.addEventListener('click', () => editarComidaItem(b.dataset.id)));
    }
    if (state.tab === 'sueno') {
      let cal = (DB.suenoDe(state.usuarioId, DB.todayISO()) || {}).calidad || null;
      const calc = () => {
        const h = DB.horasEntre(leerReloj('su-acost'), leerReloj('su-lev'));
        const cls = h >= 8 ? 'ok' : h >= 7 ? 'mid' : 'low';
        $('#su-horas').innerHTML = `<b class="${cls}">${dec(h)} h</b> <span class="muted">${h >= 8 ? 'bien ahí' : h >= 7 ? 'casi: un poco más' : 'poco: tratá de acostarte antes'}</span>`;
      };
      onReloj('su-acost', calc); onReloj('su-lev', calc); calc();
      $$('#su-cal .chip').forEach(b => b.addEventListener('click', () => { cal = +b.dataset.c; $$('#su-cal .chip').forEach(x => x.classList.toggle('active', x === b)); }));
      $('#su-ok').addEventListener('click', () => {
        const a = leerReloj('su-acost'), l = leerReloj('su-lev');
        try { localStorage.setItem('gym_ult_acost', a); localStorage.setItem('gym_ult_lev', l); } catch (e) {}
        DB.guardarSueno(state.usuarioId, { fecha: DB.todayISO(), acostarse: a, levantarse: l, calidad: cal });
        toast('Sueño guardado ✓'); render();
      });
      $$('.su-del').forEach(b => b.addEventListener('click', () => { if (confirm('¿Borrar esta noche?')) { DB.eliminarSueno(b.dataset.id); render(); } }));
    }
    if (state.tab === 'correr') {
      $('#cr-nueva').addEventListener('click', () => formCarrera());
      $$('.cr-item').forEach(b => b.addEventListener('click', () => formCarrera(b.dataset.id)));
    }
    if (state.tab === 'fotos') {
      $('#ft-nueva').addEventListener('click', sacarFoto);
      $$('[data-pose]').forEach(b => b.addEventListener('click', () => { state.fotoPose = b.dataset.pose; render(); }));
      $$('.ft-item').forEach(b => b.addEventListener('click', () => verFoto(b.dataset.foto)));
    }
    if (state.tab === 'mas') {
      $('#mas-perfil').addEventListener('click', formPerfilFisico);
      $('#mas-pin').addEventListener('click', formPin);
      $('#mas-cambiar').addEventListener('click', renderSelectorUsuario);
      $('#mas-sync').addEventListener('click', async () => {
        toast('Sincronizando…');
        try { await DB.syncAhora(); toast('Todo guardado en la nube ✓'); render(); } catch (e) { toast('Sin conexión: queda guardado en el celu'); }
        actualizarBadgeNube();
      });
    }
  }

  /* ============================================================ MODAL + TOAST ============================================================ */
  function abrirModal(html) { const m = $('#modal'); $('#modal-content').innerHTML = html; m.classList.remove('hidden'); m.addEventListener('click', onModalClick); }
  function onModalClick(e) { if (e.target.id === 'modal' || e.target.hasAttribute('data-close') || e.target.classList.contains('modal-x')) cerrarModal(); }
  function cerrarModal() { const m = $('#modal'); m.classList.add('hidden'); m.removeEventListener('click', onModalClick); $('#modal-content').innerHTML = ''; }

  let toastT;
  function toast(msg) {
    let t = $('#toast');
    if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); }
    t.textContent = msg; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2200);
  }

  /* ============================================================ NAV GLOBAL ============================================================ */
  document.addEventListener('DOMContentLoaded', () => {
    $$('.nav-btn').forEach(b => b.addEventListener('click', () => irA(b.dataset.tab)));
    $('#switch-user').addEventListener('click', renderSelectorUsuario);
    $('#cloud-badge').addEventListener('click', async () => { try { await DB.syncAhora(); if (state.usuarioId && puedeRefrescar()) render(); } catch (e) {} actualizarBadgeNube(); });
    const pf = $('#perfil-fisico'); if (pf) pf.addEventListener('click', formPerfilFisico);
    start();
  });

  window.App = { irA, render };
})();
