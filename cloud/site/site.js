const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
let sayT; const say = (m, ms = 3200) => { const b = $('#say'); b.textContent = m; b.classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => b.classList.remove('on'), ms); };
const copy = async (t, m) => { try { await navigator.clipboard.writeText(t); say(m); } catch { say('Your browser blocked copying. Select the text and copy it.'); } };
const call = async (method, url, body) => { const r = await fetch(url, { method, ...(body instanceof Blob ? { body } : body ? { body: JSON.stringify(body), headers: { 'content-type': 'application/json' } } : {}) }), d = await r.json().catch(() => ({})); if (!r.ok) throw new Error(d.error || 'That did not work. Try again.'); return d; };
$$('[data-copy]').forEach((b) => b.addEventListener('click', () => copy(b.dataset.copy, b.dataset.said || 'Copied')));

/* Home */
const link = (s) => /^https?:\/\/|^(www\.)?[a-z0-9-]+(\.[a-z]{2,})+\//i.test(s);
$('#ask')?.addEventListener('submit', (e) => { e.preventDefault(); const f = new FormData(e.target), r = f.get('ref').trim(), p = f.get('product').trim(); if (!p) { say('Add your product first'); e.target.elements.product.focus(); return; } copy(`/sipic ${r ? `${link(r) ? 'Reference' : 'Format'}: ${r} ` : ''}Product: ${p}`, 'Copied. Paste it into Claude.'); });
/* Clips play only while they can be seen, and one button stops them all */
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches; let held = calm; const seen = new Set();
const run = (v) => { if (!v.getAttribute('src')) v.src = v.dataset.src; v.muted = true; v.play().catch(() => {}); };
const eyes = 'IntersectionObserver' in window && new IntersectionObserver((list) => list.forEach(({ target: v, isIntersecting: on }) => { if (on) { seen.add(v); if (!held) run(v); } else { seen.delete(v); v.pause(); } }), { threshold: 0.35 });
$$('.wall button video, .screen video').forEach((v) => eyes && eyes.observe(v));
const holds = $$('[data-hold]'), mark = () => holds.forEach((b) => { b.textContent = held ? 'Play' : 'Pause'; b.setAttribute('aria-label', held ? 'Play the sample films' : 'Pause the sample films'); }); mark();
holds.forEach((b) => b.addEventListener('click', () => { held = !held; mark(); seen.forEach((v) => (held ? v.pause() : run(v))); }));
const stage = $('#stage');
if (stage) {
  const v = $('video', stage), tabs = $$('[data-show]', stage), field = $('#ask').elements.ref; let typed = false; field.addEventListener('input', () => { typed = true; });
  const show = (b) => { tabs.forEach((x) => { x.setAttribute('aria-pressed', x === b); x.firstChild.style.setProperty('--p', 0); }); const id = b.dataset.show; v.poster = `/formats/${id}.jpg`; v.dataset.src = `/formats/${id}.mp4`; v.removeAttribute('src'); if (held) v.load(); else run(v); if (!typed) field.value = b.lastChild.textContent; };
  tabs.forEach((b) => b.addEventListener('click', () => { typed = false; show(b); })); v.addEventListener('ended', () => show(tabs[(tabs.findIndex((x) => x.getAttribute('aria-pressed') === 'true') + 1) % tabs.length]));
  v.addEventListener('timeupdate', () => { const b = tabs.find((x) => x.getAttribute('aria-pressed') === 'true'); if (v.duration) b.firstChild.style.setProperty('--p', v.currentTime / v.duration); });
}
$$('.filter [data-kind]').forEach((b) => b.addEventListener('click', () => { $$('.filter [data-kind]').forEach((x) => x.setAttribute('aria-pressed', x === b)); const k = b.dataset.kind, wall = $('.wall'), on = $$('.wall > li').filter((l) => { l.hidden = Boolean(k) && l.dataset.kind !== k; return !l.hidden; }); wall.dataset.cols = !k ? '' : on.length === 3 && !on.some((l) => l.classList.contains('tall')) ? 3 : 2; }));
const view = $('#view');
if (view) {
  let back; const box = $('.in', view);
  $$('[data-open]').forEach((b) => b.addEventListener('click', () => { back = b.nextElementSibling; box.append(...back.childNodes); $('h2', box).id = 'view-name'; view.setAttribute('aria-labelledby', 'view-name'); const v = $('video', box); if (!v.getAttribute('src')) v.src = v.dataset.src; reel?.pause(); stop(); view.showModal(); v.play().catch(() => {}); }));
  view.addEventListener('close', () => { $('video', box).pause(); $('h2', box).removeAttribute('id'); back.append(...box.childNodes); }); view.addEventListener('click', (e) => { if (e.target === view) view.close(); });
}
const reel = $('#reel');
if (reel) {
  const bars = $$('.strip button'); bars.forEach((b) => { b.style.flexGrow = b.dataset.len; b.addEventListener('click', () => { reel.currentTime = Number(b.dataset.at) + 0.02; reel.play().catch(() => {}); }); });
  const draw = () => { const t = reel.currentTime; bars.forEach((b) => { const p = Math.max(0, Math.min(1, (t - b.dataset.at) / b.dataset.len)); b.firstChild.style.setProperty('--p', p); b.classList.toggle('on', p > 0 && p < 1); }); };
  let on = false; const loop = () => { draw(); if (on) requestAnimationFrame(loop); }; reel.addEventListener('play', () => { on = true; stop(); loop(); }); reel.addEventListener('pause', () => { on = false; }); reel.addEventListener('seeked', draw);
}
let voice, playing; const stop = () => { voice?.pause(); playing?.classList.remove('on'); playing = undefined; };
$$('[data-voice]').forEach((b) => b.addEventListener('click', () => { const same = playing === b; stop(); if (same) return; reel?.pause(); voice = new Audio(`/voices/${b.dataset.voice}.mp3`); playing = b; b.classList.add('on'); voice.onended = stop; voice.play().catch(() => { stop(); say('The sample could not be played'); }); }));

/* Signed in */
$$('[data-del]').forEach((b) => { let armed; b.addEventListener('click', async () => { if (!armed) { armed = b.textContent; b.textContent = 'Press again to confirm'; setTimeout(() => { if (armed) { b.textContent = armed; armed = undefined; } }, 4000); return; } b.disabled = true; try { await call('DELETE', b.dataset.del); location.href = b.dataset.to || location.pathname; } catch (x) { say(x.message); b.disabled = false; } }); });
$('#bye')?.addEventListener('submit', async (e) => { e.preventDefault(); try { await call('DELETE', '/api/account', { password: e.target.elements.password?.value }); location.href = '/'; } catch (x) { say(x.message); } });
const P = $('[data-project]');
if (P) {
  const slug = P.dataset.project, job = $('#job');
  const watch = async () => { for (;;) { await new Promise((r) => setTimeout(r, 2000)); let p; try { p = await call('GET', `/api/p/${slug}`); } catch { continue; } if (!p.job) { location.reload(); return; } job.textContent = `${p.job.step} (${Math.round(p.job.progress * 100)}%)`; } };
  if (P.dataset.busy) watch();
  const send = (file, as, label) => new Promise((ok, no) => { const x = new XMLHttpRequest(); x.open('POST', `/api/p/${slug}/upload?as=${as}&name=${encodeURIComponent(file.name)}`); x.upload.onprogress = (e) => { label.firstChild.textContent = e.loaded < e.total ? `Adding ${file.name}, ${Math.round((100 * e.loaded) / e.total)}%` : `Checking ${file.name}`; }; x.onload = () => { let d = {}; try { d = JSON.parse(x.responseText); } catch { /* not JSON */ } x.status < 300 ? ok(d) : no(new Error(d.error || 'The file could not be added')); }; x.onerror = () => no(new Error('The connection was lost. Try again.')); x.send(file); });
  $$('.drop').forEach((l) => {
    const input = $('input', l), text = l.firstChild.textContent, go = async (files) => { if (!files.length) return; input.disabled = true; let bad = 0, j; for (const f of l.dataset.as === 'reference' ? [files[0]] : files) try { j = (await send(f, l.dataset.as, l)).job; } catch (x) { bad++; say(`${f.name}: ${x.message}`, 7000); } l.firstChild.textContent = text; input.disabled = false; input.value = ''; if (j) { say('Added. Sipic is studying it now.'); watch(); } else if (!bad) location.reload(); };
    input.addEventListener('change', () => go([...input.files])); for (const t of ['dragover', 'dragleave', 'drop']) l.addEventListener(t, (e) => { e.preventDefault(); l.classList.toggle('over', t === 'dragover'); if (t === 'drop') go([...e.dataTransfer.files]); });
  });
  $('.link').addEventListener('submit', async (e) => { e.preventDefault(); const b = $('button', e.target); b.disabled = true; try { await call('POST', `/api/p/${slug}/link`, { url: e.target.elements.url.value }); say('Getting the video'); watch(); } catch (x) { say(x.message, 7000); b.disabled = false; } });
}
