/* Gold Star Awards — single-page client */
const $app = document.getElementById('app');
const STARTER = ['Most likely to reply-all', 'Chai break champion', 'Best excuse for a late meeting', 'Meeting MVP', 'Calm in chaos', 'Best desk snacks'];
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} } };

async function api(path, opts = {}, hostKey) {
  const headers = { 'content-type': 'application/json' };
  if (hostKey) headers['x-host-key'] = hostKey;
  const r = await fetch('/api' + path, { ...opts, headers, body: opts.body ? JSON.stringify(opts.body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Something went wrong');
  return j;
}
function toast(msg) { const t = document.getElementById('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 2400); }
function trophy(size = 120) {
  return `<svg class="trophy shine" width="${size}" height="${size}" viewBox="0 0 120 120" aria-hidden="true">
  <defs><linearGradient id="tg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1b8"/><stop offset=".5" stop-color="#e8b94a"/><stop offset="1" stop-color="#a8791c"/></linearGradient></defs>
  <path d="M30 14h60v26c0 22-13 36-30 36S30 62 30 40z" fill="url(#tg)"/>
  <path d="M30 22H12c0 22 8 32 22 34M90 22h18c0 22-8 32-22 34" fill="none" stroke="url(#tg)" stroke-width="7" stroke-linecap="round"/>
  <rect x="54" y="74" width="12" height="18" fill="url(#tg)"/><path d="M36 106c0-9 10-14 24-14s24 5 24 14z" fill="url(#tg)"/>
  <path d="M60 26l5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="#b3122f"/></svg>`;
}
(function sparkles() {
  const box = document.getElementById('sparkles');
  for (let i = 0; i < 26; i++) { const s = document.createElement('i'); s.className = 'sp'; s.style.left = Math.random() * 100 + '%'; s.style.top = Math.random() * 100 + '%'; s.style.animationDelay = Math.random() * 4 + 's'; s.style.animationDuration = 3 + Math.random() * 3 + 's'; box.appendChild(s); }
})();

let cleanup = null; // per-page teardown
let fresh = true; // scroll to top only on real navigation, not on background refreshes
function mount(html, bodyClass = '') { document.body.className = bodyClass; $app.innerHTML = html; if (fresh) { window.scrollTo(0, 0); fresh = false; } }
function route() {
  fresh = true;
  if (cleanup) { cleanup(); cleanup = null; }
  const p = location.hash.replace(/^#\/?/, '').split('/');
  if (p[0] === 'host' && p[1]) return hostPage(p[1]);
  if (p[0] === 'e' && p[1]) return personPage(p[1]);
  if (p[0] === 'reveal' && p[1]) return revealPage(p[1]);
  if (p[0] === 'cert' && p[1]) return certPage(p[1], p[2], p[3]);
  return homePage();
}
window.addEventListener('hashchange', route);

/* ------------------------------------------------ HOME / CREATE */
function homePage() {
  let cats = STARTER.slice();
  mount(`
  <div class="center" style="margin-top:8px">${trophy(110)}</div>
  <div class="kicker">Year-end awards night</div>
  <h1 class="title gold">Gold Star<br>Awards</h1>
  <p class="sub">Nominate. Vote in secret. Reveal the winners with a drumroll. One link for the whole team.</p>
  <div class="card"><h3>1 · The event</h3>
    <label for="evname">Event name</label><input id="evname" placeholder="e.g. Acme Team Awards 2026" maxlength="80">
    <label for="evdate">Date of the big night</label><input id="evdate" type="date" value="${new Date().toISOString().slice(0, 10)}">
  </div>
  <div class="card"><h3>2 · Award categories <span class="hint" id="catcount"></span></h3>
    <div id="cats"></div>
    <div class="row" style="margin-top:12px"><button class="btn ghost small" id="addcat">+ Add category</button><button class="btn ghost small" id="reset">Reset to starter set</button></div>
    <label for="desc">✨ Describe your team in one line — AI suggests more</label>
    <div class="row"><input id="desc" placeholder="e.g. 12 engineers, endless coffee, one very loud printer"><button class="btn small" id="suggest">Suggest</button></div>
    <div class="chips" id="sugg"></div>
  </div>
  <div class="card"><h3>3 · Your team</h3>
    <label for="people">Paste names — one per line, or comma-separated</label>
    <textarea id="people" placeholder="Asha&#10;Ben&#10;Chitra&#10;…"></textarea>
    <p class="hint">Everyone picks their own name when they open the link. Tip: use first names, and add a last initial if two people match.</p>
  </div>
  <div class="err" id="err"></div>
  <button class="btn red block" id="create" style="margin-top:12px;font-size:1.15rem">🏆 Create event &amp; get the link</button>
  <div class="foot">Votes are anonymous. Nominators are hidden from everyone, including you.</div>`);

  const $ = id => document.getElementById(id);
  function drawCats() {
    $('cats').innerHTML = cats.map((c, i) => `<div class="row" style="margin-top:8px"><input data-i="${i}" value="${esc(c)}" maxlength="60" aria-label="Category ${i + 1}"><button class="x" data-del="${i}" aria-label="Remove">×</button></div>`).join('');
    $('catcount').textContent = `(${cats.length} — pick 5 to 8)`;
    $('addcat').disabled = cats.length >= 8;
  }
  drawCats();
  $('cats').addEventListener('input', e => { if (e.target.dataset.i != null) cats[+e.target.dataset.i] = e.target.value; });
  $('cats').addEventListener('click', e => { const d = e.target.dataset.del; if (d != null) { cats.splice(+d, 1); drawCats(); } });
  $('addcat').onclick = () => { if (cats.length < 8) { cats.push(''); drawCats(); $('cats').querySelector('.row:last-child input').focus(); } };
  $('reset').onclick = () => { cats = STARTER.slice(); drawCats(); };
  $('suggest').onclick = async () => {
    const b = $('suggest'); b.disabled = true; b.textContent = '…';
    try {
      const r = await api('/suggest', { method: 'POST', body: { description: $('desc').value || 'a friendly team' } });
      $('sugg').innerHTML = r.categories.map(c => `<button class="chip" data-add="${esc(c)}">+ ${esc(c)}</button>`).join('') + (r.ai ? '' : '<p class="hint" style="width:100%">Showing built-in ideas (AI key not set on the server).</p>');
    } catch (e) { toast(e.message); }
    b.disabled = false; b.textContent = 'Suggest';
  };
  $('sugg').addEventListener('click', e => {
    const c = e.target.dataset.add; if (!c) return;
    if (cats.length >= 8) return toast('Max 8 categories — remove one first.');
    cats = cats.filter(x => x.trim()); cats.push(c); e.target.remove(); drawCats();
  });
  $('create').onclick = async () => {
    $('err').textContent = '';
    const people = $('people').value.split(/[\n,;]+/).map(s => s.trim()).filter(Boolean);
    try {
      const r = await api('/events', { method: 'POST', body: { name: $('evname').value, date: $('evdate').value, categories: cats.filter(c => c.trim()), people } });
      ls.set('hk_' + r.id, r.hostKey);
      location.hash = '#/host/' + r.id;
    } catch (e) { $('err').textContent = e.message; }
  };
}

/* ------------------------------------------------ HOST DASHBOARD */
async function hostPage(id) {
  const key = ls.get('hk_' + id);
  if (!key) return mount(`<h1 class="title gold">Host only</h1><p class="sub">This browser doesn't have the host key for this event. Open the dashboard on the device you created it from.</p><p class="center"><a class="btn" href="#/">Home</a></p>`);
  let editing = false;
  async function load() {
    let d; try { d = await api(`/e/${id}/host`, {}, key); } catch (e) { return mount(`<p class="err">${esc(e.message)}</p><a href="#/">Home</a>`); }
    if (editing) return;
    const link = location.origin + '/#/e/' + id;
    const st = d.stage, idx = ['nominating', 'voting', 'reveal'].indexOf(st);
    const steps = ['1 · Nominate', '2 · Vote', '3 · Reveal'].map((s, i) => `<div class="step ${i === idx ? 'on' : i < idx ? 'done' : ''}">${s}</div>`).join('');
    const totalNoms = d.byCat.reduce((s, c) => s + c.nominations.length, 0);
    let action = '';
    if (st === 'nominating') action = `<button class="btn red block" data-stage="voting">🗳️ Open voting</button><p class="hint center">Review the nominations below first — remove any that feel unkind.</p>`;
    if (st === 'voting') action = `<a class="btn red block" href="#/reveal/${id}" data-stage-then="reveal">🎬 Close voting &amp; go to reveal screen</a><p class="center"><button class="btn ghost small" data-stage="nominating" style="margin-top:10px">← Back to nominations</button></p>`;
    if (st === 'reveal') action = `<a class="btn red block" href="#/reveal/${id}">🎬 Open the reveal screen</a><p class="center"><button class="btn ghost small" data-stage="voting" style="margin-top:10px">← Re-open voting</button></p>`;
    mount(`
    <div class="center">${trophy(70)}</div><div class="kicker">Host dashboard</div>
    <h1 class="title gold" style="font-size:clamp(2rem,8vw,3rem)">${esc(d.name)}</h1>
    <div class="stepper">${steps}</div>
    <div class="card"><h3>Share this link</h3><div class="link">${esc(link)}</div>
      <div class="row" style="margin-top:10px"><button class="btn small" id="copy">Copy link</button>${navigator.share ? '<button class="btn ghost small" id="share">Share…</button>' : ''}</div></div>
    <div class="card"><h3>Next step</h3>${action}</div>
    <div class="card"><h3>Progress</h3>
      <div>${d.nominators} of ${d.totalPeople} people have nominated · ${totalNoms} nominations</div>
      <div class="bar"><i style="width:${Math.round(100 * d.nominators / Math.max(1, d.totalPeople))}%"></i></div>
      ${st !== 'nominating' ? d.byCat.map(c => `<div class="hint">${esc(c.name)}: ${c.voters} voted</div>`).join('') : ''}
    </div>
    <div class="card"><h3>Review nominations</h3><p class="hint">Nominators' names are hidden — only the reason is shown.</p>
      ${d.byCat.map(c => `<div style="margin-top:14px"><div class="cat-title">${esc(c.name)}</div>${c.nominations.length ? c.nominations.map(n => `<div class="nom"><div><b>${esc(n.nominee)}</b><small>“${esc(n.reason)}”</small></div><button class="btn ghost small" data-rm="${n.id}">Remove</button></div>`).join('') : '<p class="hint">No nominations yet.</p>'}</div>`).join('')}
    </div>
    <div class="card"><h3>Team members</h3><textarea id="people">${esc(d.people.map(p => p.name).join('\n'))}</textarea>
      <button class="btn ghost small" id="savepeople" style="margin-top:10px">Save team list</button></div>
    <p class="center"><a href="#/">+ New event</a></p>`);
    const $ = i => document.getElementById(i);
    $('copy').onclick = () => { navigator.clipboard.writeText(link).then(() => toast('Link copied!'), () => toast('Select the link and copy it')); };
    if ($('share')) $('share').onclick = () => navigator.share({ title: d.name, url: link }).catch(() => {});
    $app.querySelectorAll('[data-stage]').forEach(b => b.onclick = async () => { await api(`/e/${id}/stage`, { method: 'POST', body: { stage: b.dataset.stage } }, key).catch(e => toast(e.message)); load(); });
    $app.querySelectorAll('[data-stage-then]').forEach(a => a.addEventListener('click', () => api(`/e/${id}/stage`, { method: 'POST', body: { stage: a.dataset.stageThen } }, key)));
    $app.querySelectorAll('[data-rm]').forEach(b => b.onclick = async () => { if (confirm('Remove this nomination?')) { await api(`/e/${id}/nomination/${b.dataset.rm}`, { method: 'DELETE' }, key); load(); } });
    $('people').addEventListener('focus', () => editing = true);
    $('savepeople').onclick = async () => {
      try { await api(`/e/${id}/people`, { method: 'PUT', body: { people: $('people').value.split(/[\n,;]+/) } }, key); editing = false; toast('Team saved'); load(); } catch (e) { toast(e.message); }
    };
  }
  await load();
  const t = setInterval(load, 5000); cleanup = () => clearInterval(t);
}

/* ------------------------------------------------ PARTICIPANT */
async function personPage(id) {
  let ev; try { ev = await api(`/e/${id}`); } catch (e) { return mount(`<h1 class="title gold">Oops</h1><p class="sub">${esc(e.message)}</p>`); }
  let me = ls.get('me_' + id);
  if (!ev.people.some(p => p.id === me)) me = null;
  if (!me) {
    mount(`<div class="center">${trophy(90)}</div><div class="kicker">You're invited</div><h1 class="title gold">${esc(ev.name)}</h1>
      <p class="sub">Tap your own name to get started.</p><div class="names">${ev.people.map(p => `<button class="name" data-id="${p.id}">${esc(p.name)}</button>`).join('')}</div>`);
    $app.querySelectorAll('.name').forEach(b => b.onclick = () => { ls.set('me_' + id, b.dataset.id); personPage(id); });
    return;
  }
  const myName = ev.people.find(p => p.id === me).name;
  let busy = false;
  async function draw() {
    if (busy) return;
    let fresh, st;
    try { fresh = await api(`/e/${id}`); st = await api(`/e/${id}/me?person=${me}`); } catch (e) { return; }
    ev = fresh;
    const head = `<div class="center">${trophy(64)}</div><div class="kicker">${esc(ev.name)}</div><h2 class="title gold" style="font-size:2.2rem">Hi ${esc(myName)}!</h2>
      <p class="center hint"><a href="#" id="notme">Not you?</a></p>`;
    const others = ev.people.filter(p => p.id !== me);
    let body = '';
    if (ev.stage === 'nominating') {
      const done = Object.keys(st.mine).length;
      body = `<p class="sub" style="margin-bottom:6px">Nominate a colleague for each award (not yourself!) and say why in a few words. Be kind — the host reviews everything.</p>
        <div class="bar"><i style="width:${100 * done / ev.categories.length}%"></i></div><p class="hint center">${done} of ${ev.categories.length} done</p>` +
        ev.categories.map(c => { const m = st.mine[c.id]; return `<div class="card" data-cat="${c.id}">
          <div class="cat-title">${esc(c.name)} ${m ? '<span class="tick">✓ saved</span>' : ''}</div>
          <label>Who?</label><select>${'<option value="">Choose a colleague…</option>' + others.map(p => `<option value="${p.id}" ${m && m.nominee === p.id ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}</select>
          <label>Why? (one short reason)</label><input maxlength="140" placeholder="e.g. Replied-all to the whole company, twice" value="${esc(m ? m.reason : '')}">
          <button class="btn small block" style="margin-top:12px">${m ? 'Update nomination' : 'Save nomination'}</button></div>`; }).join('');
    } else if (ev.stage === 'voting') {
      const left = ev.categories.filter(c => !st.voted.includes(c.id) && st.ballot[c.id] && st.ballot[c.id].length).length;
      body = `<p class="sub" style="margin-bottom:6px">One vote per category. Votes are completely anonymous, and you can't vote for yourself. Votes can't be changed once cast.</p>` +
        ev.categories.map(c => {
          const opts = st.ballot[c.id] || []; const voted = st.voted.includes(c.id);
          return `<div class="card" data-cat="${c.id}"><div class="cat-title">${esc(c.name)} ${voted ? '<span class="tick">✓ voted</span>' : ''}</div>` +
            (opts.length ? opts.map(o => `<button class="opt ${voted ? 'locked' : ''}" data-nom="${o.id}"><b>${esc(o.name)}</b><span>“${esc(o.reason)}”</span></button>`).join('') + (voted ? '' : `<button class="btn red small block" style="margin-top:12px" disabled>Cast my vote</button>`)
              : '<p class="hint">No one else was nominated here — nothing to vote on.</p>') + `</div>`;
        }).join('') + `<p class="center hint">${left ? left + ' categor' + (left === 1 ? 'y' : 'ies') + ' still to vote' : '🎉 All done — thank you!'}</p>`;
    } else {
      body = `<div class="card center"><h3>Eyes on the big screen! 🎬</h3><p class="hint">The winners are being revealed. Your certificate-worthy moment awaits.</p></div>`;
    }
    busy = false;
    mount(head + body + `<div class="foot">Your vote is anonymous 🔒</div>`);
    $('notme') && ($('notme').onclick = e => { e.preventDefault(); localStorage.removeItem('me_' + id); personPage(id); });
    wire(st);
  }
  const $ = i => document.getElementById(i);
  function wire(st) {
    $app.querySelectorAll('[data-cat]').forEach(card => {
      const cat = card.dataset.cat;
      if (ev.stage === 'nominating') {
        const sel = card.querySelector('select'), inp = card.querySelector('input'), btn = card.querySelector('button');
        btn.onclick = async () => {
          try { await api(`/e/${id}/nominate`, { method: 'POST', body: { person: me, cat, nominee: sel.value, reason: inp.value } }); toast('Saved ✓'); busy = false; draw(); } catch (e) { toast(e.message); }
        };
        card.addEventListener('input', () => busy = true);
      } else if (ev.stage === 'voting') {
        let pick = null; const go = card.querySelector('.btn');
        card.querySelectorAll('.opt').forEach(o => o.onclick = () => { if (o.classList.contains('locked')) return; busy = true; pick = o.dataset.nom; card.querySelectorAll('.opt').forEach(x => x.classList.toggle('sel', x === o)); go.disabled = false; });
        if (go) go.onclick = async () => { busy = false; try { await api(`/e/${id}/vote`, { method: 'POST', body: { person: me, cat, nominee: pick } }); toast('Vote cast 🔒'); } catch (e) { toast(e.message); } draw(); };
      }
    });
  }
  await draw();
  const t = setInterval(draw, 5000); cleanup = () => clearInterval(t);
}

/* ------------------------------------------------ REVEAL */
let audio = null;
function ctx() { if (!audio) { try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } return audio; }
function noiseBuf(a, dur) { const b = a.createBuffer(1, Math.max(1, a.sampleRate * dur), a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; }
function drumroll(sec) {
  const a = ctx(); if (!a) return; if (a.state === 'suspended') a.resume();
  const t0 = a.currentTime;
  for (let t = 0; t < sec; t += 0.07 - 0.04 * (t / sec)) {
    const src = a.createBufferSource(); src.buffer = noiseBuf(a, 0.06);
    const f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 180 + 120 * (t / sec); f.Q.value = 0.9;
    const g = a.createGain(); const v = 0.25 + 0.75 * (t / sec);
    g.gain.setValueAtTime(v, t0 + t); g.gain.exponentialRampToValueAtTime(0.001, t0 + t + 0.06);
    src.connect(f); f.connect(g); g.connect(a.destination); src.start(t0 + t);
  }
}
function crash() {
  const a = ctx(); if (!a) return; const t0 = a.currentTime;
  const src = a.createBufferSource(); src.buffer = noiseBuf(a, 2);
  const f = a.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 3000;
  const g = a.createGain(); g.gain.setValueAtTime(0.7, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + 2);
  src.connect(f); f.connect(g); g.connect(a.destination); src.start(t0);
  const o = a.createOscillator(); const og = a.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(110, t0); og.gain.setValueAtTime(0.5, t0); og.gain.exponentialRampToValueAtTime(0.001, t0 + 0.5);
  o.connect(og); og.connect(a.destination); o.start(t0); o.stop(t0 + 0.5);
}
let confettiStop = null;
function confetti(ms = 5000) {
  if (confettiStop) confettiStop();
  const cv = document.createElement('canvas'); cv.id = 'confetti'; document.body.appendChild(cv);
  const c = cv.getContext('2d'); const W = cv.width = innerWidth, H = cv.height = innerHeight;
  const cols = ['#e8b94a', '#fff1b8', '#e0284a', '#ffffff', '#b3122f'];
  const ps = Array.from({ length: 260 }, () => ({ x: W / 2 + (Math.random() - .5) * W * .3, y: H * .45, vx: (Math.random() - .5) * 26, vy: -Math.random() * 24 - 6, s: 6 + Math.random() * 10, r: Math.random() * 6, vr: (Math.random() - .5) * .4, col: cols[(Math.random() * cols.length) | 0] }));
  const start = performance.now(); let raf, dead = false;
  (function tick(now) {
    if (dead) return;
    c.clearRect(0, 0, W, H);
    const fade = Math.max(0, Math.min(1, (start + ms - now) / 1200));
    c.globalAlpha = fade;
    for (const p of ps) { p.vy += 0.45; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.r += p.vr; c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.fillStyle = p.col; c.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); c.restore(); }
    if (now - start < ms) raf = requestAnimationFrame(tick); else stop();
  })(start);
  function stop() { dead = true; cancelAnimationFrame(raf); cv.remove(); confettiStop = null; }
  confettiStop = stop;
}

async function revealPage(id) {
  const key = ls.get('hk_' + id) || new URLSearchParams(location.search).get('key');
  if (!key) return mount(`<h1 class="title gold">Host only</h1><p class="sub">Open the reveal screen from the device you created the event on.</p>`);
  let data; try { data = await api(`/e/${id}/results`, {}, key); } catch (e) { return mount(`<p class="err">${esc(e.message)}</p>`); }
  const list = data.results.filter(r => r.winners.length);
  let i = -1, phase = 'intro', timers = [], busy = false;
  const clear = () => { timers.forEach(clearTimeout); timers = []; };
  cleanup = () => { clear(); document.removeEventListener('keydown', onKey); if (confettiStop) confettiStop(); };

  function shell(inner, cls = '') {
    document.body.className = 'reveal';
    $app.innerHTML = `<div class="stage ${cls}" id="stage"><div class="beam l"></div><div class="beam r"></div>
      <div class="r-prog">${list.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</div>${inner}
      <div class="r-ctl"><a class="btn ghost small" href="#/host/${id}">Dashboard</a><button class="btn ghost small" id="fs">⛶ Fullscreen</button></div></div>`;
    document.getElementById('fs').onclick = e => { e.stopPropagation(); document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); };
    document.getElementById('stage').onclick = e => { if (!e.target.closest('.r-ctl, a')) next(); };
  }
  function intro() {
    shell(`${trophy(Math.min(innerHeight * .3, 260))}<div class="r-event" style="margin-top:3vh">${esc(data.event)}</div>
      <div class="r-cat gold">The Awards</div><div class="r-hint">${list.length ? 'Click or press Space to begin' : 'No votes yet — nothing to reveal!'}</div>`);
  }
  function showCat() {
    phase = 'cat'; const r = list[i];
    shell(`<div class="r-event">Award ${i + 1} of ${list.length}</div><div class="r-cat gold">${esc(r.name)}</div><div class="r-hint">And the winner is… (click or Space)</div>`);
  }
  async function roll() {
    phase = 'drum'; busy = true; const r = list[i];
    drumroll(4.6);
    const cites = Promise.all(r.winners.map(w => api(`/e/${id}/citation`, { method: 'POST', body: { cat: r.cat, nominee: w.id } }, key).then(x => x.citation).catch(() => '')));
    let n = 3;
    const tick = () => { shell(`<div class="r-event">${esc(r.name)}</div><div class="r-drum">${n}</div>`, 'drum'); };
    tick();
    timers.push(setTimeout(() => { n = 2; tick(); }, 1500), setTimeout(() => { n = 1; tick(); }, 3000));
    timers.push(setTimeout(async () => { const c = await cites; busy = false; win(r, c); }, 4600));
  }
  function win(r, cites) {
    phase = 'win'; crash(); confetti(6500);
    const many = r.winners.length > 1, v = r.winners[0].votes;
    shell(`<div class="r-event">${esc(r.name)}</div>
      ${r.winners.map((w, k) => `${k ? '<div class="r-and">&amp;</div>' : ''}<div class="r-win gold ${many ? 'many' : ''}">${esc(w.name)}</div>`).join('')}
      <div class="r-votes">${many ? `🤝 A tie! ${v} vote${v === 1 ? '' : 's'} each` : `🏆 ${v} vote${v === 1 ? '' : 's'}`}</div>
      ${r.winners.map(w => w.reason ? `<div class="r-reason">“${esc(w.reason)}”${many ? ' — for ' + esc(w.name) : ''}</div>` : '').join('')}
      ${cites.filter(Boolean).map(c => `<div class="r-cite">${esc(c)}</div>`).join('')}`, 'win');
  }
  function finale() {
    phase = 'end'; confetti(4000); crash();
    shell(`<div class="r-event">${esc(data.event)}</div><div class="r-cat gold" style="font-size:clamp(2.4rem,6vw,6rem)">Congratulations, everyone!</div>
      <ul class="wrap-list">${list.map(r => r.winners.map(w => `<li><b>${esc(r.name)}</b> — ${esc(w.name)} · <a href="#/cert/${id}/${r.cat}/${w.id}" target="_blank">certificate</a></li>`).join('')).join('')}</ul>
      <div class="r-hint" style="animation:none">Thank you for a wonderful year 💛</div>`);
  }
  function next() {
    if (busy) return;
    if (!list.length) return;
    if (phase === 'intro') { ctx() && ctx().resume(); i = 0; return showCat(); }
    if (phase === 'cat') return roll();
    if (phase === 'win') { if (i + 1 < list.length) { i++; return showCat(); } return finale(); }
  }
  function onKey(e) { if (e.code === 'Space' || e.key === 'Enter' || e.key === 'ArrowRight') { e.preventDefault(); next(); } }
  document.addEventListener('keydown', onKey);
  intro();
}

/* ------------------------------------------------ CERTIFICATE */
async function certPage(id, cat, nominee) {
  let c; try { c = await api(`/e/${id}/cert?cat=${encodeURIComponent(cat)}&nominee=${encodeURIComponent(nominee)}`); } catch (e) { return mount(`<h1 class="title gold">Hmm…</h1><p class="sub">${esc(e.message)}</p>`); }
  const dt = new Date(c.date + 'T12:00:00').toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
  mount(`<div class="cert-wrap"><div class="cert-tools"><button class="btn" onclick="window.print()">🖨️ Print / Save as PDF</button>
    <p class="hint">In the print dialog choose "Save as PDF", landscape, and turn on "Background graphics".</p></div>
    <div class="certificate"><div class="frame"></div><div class="frame2"></div><i class="corner tl"></i><i class="corner tr"></i><i class="corner bl"></i><i class="corner br"></i>
      <div class="inner">
        <div class="c-event">${esc(c.event)}</div>
        ${trophy(70).replace('class="trophy shine"', 'class="trophy" style="filter:none;margin:1% auto"')}
        <div class="c-title">Certificate of Awesomeness</div>
        <div class="c-small">Proudly presented to</div>
        <div class="c-name">${esc(c.name)}</div>
        <div class="c-small">for being our</div>
        <div class="c-award">${esc(c.award)}</div>
        <div class="c-cite">${esc(c.citation)}</div>
        <div class="c-foot"><span>${esc(dt)}</span><span>Signed with love by the team</span></div>
      </div></div></div>`, 'cert');
}

route();
