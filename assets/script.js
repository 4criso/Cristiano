(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var root = document.documentElement;
  var reduce = false; // animações mantidas mesmo com economia de bateria
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

  /* ---------- language ---------- */
  function getLang() { return root.getAttribute('data-lang') || 'pt'; }
  var T = function (pt, en) { return getLang() === 'pt' ? pt : en; };
  var fmt = function (n, d) { var s = n.toFixed(d); return getLang() === 'pt' ? s.replace('.', ',') : s; };
  function setLang(l) {
    root.setAttribute('data-lang', l);
    root.setAttribute('lang', l === 'pt' ? 'pt-BR' : 'en');
    document.title = l === 'pt' ? 'Cristiano Lima · Contábil e Fiscal' : 'Cristiano Lima · Accounting & Tax';
    try { localStorage.setItem('cl-lang', l); } catch (e) {}
    typerRestart();
    try { document.dispatchEvent(new Event('langchange')); } catch (e) {}
  }
  function vt(fn, cls) {
    if (!document.startViewTransition || reduce) { fn(); return; }
    if (cls) root.classList.add(cls);
    var t = document.startViewTransition(fn);
    t.finished.then(function () { if (cls) root.classList.remove(cls); });
  }
  $('#langBtn').addEventListener('click', function () { vt(function () { setLang(getLang() === 'pt' ? 'en' : 'pt'); moveInd(); }); });

  /* ---------- theme ---------- */
  function setTheme(t) {
    root.setAttribute('data-theme', t);
    try { localStorage.setItem('cl-theme', t); } catch (e) {}
    var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute('content', t === 'dark' ? '#0b1424' : '#f5f7fa');
  }
  $('#themeBtn').addEventListener('click', function (e) {
    var r = e.currentTarget.getBoundingClientRect();
    root.style.setProperty('--vx', (r.left + r.width / 2) + 'px');
    root.style.setProperty('--vy', (r.top + r.height / 2) + 'px');
    vt(function () { setTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'); }, 'vt-theme');
  });

  /* ---------- drawer menu ---------- */
  var menuBtn = $('#menuBtn'), drawer = $('#drawer'), scrim = $('#scrim');
  var menuHist = false, pendingTarget = null;
  function applyMenu(open) {
    root.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    drawer.setAttribute('aria-hidden', open ? 'false' : 'true');
    drawer.style.transform = '';
    if (open) setTimeout(function () { $('#drawerClose').focus(); }, 300); else menuBtn.focus({ preventScroll: true });
  }
  function setMenu(open) {
    if (open) {
      if (!menuHist) { history.pushState({ mmMenu: 1 }, ''); menuHist = true; }
      applyMenu(true);
    } else {
      applyMenu(false);
      if (menuHist) { menuHist = false; history.back(); } else goPending();
    }
  }
  function goPending() {
    if (!pendingTarget) return;
    var t = document.querySelector(pendingTarget); pendingTarget = null;
    if (t) setTimeout(function () { t.scrollIntoView({ behavior: 'smooth' }); }, 60);
  }
  // back button (PC or phone) closes the drawer instead of leaving the page
  window.addEventListener('popstate', function () {
    if (root.classList.contains('menu-open')) { menuHist = false; applyMenu(false); }
    goPending();
  });
  menuBtn.addEventListener('click', function () { setMenu(!root.classList.contains('menu-open')); });
  $('#drawerClose').addEventListener('click', function () { setMenu(false); });
  scrim.addEventListener('click', function () { setMenu(false); });
  $$('.drawer a[href^="#"]').forEach(function (a) {
    a.addEventListener('click', function (e) { e.preventDefault(); pendingTarget = a.getAttribute('href'); setMenu(false); });
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && root.classList.contains('menu-open')) setMenu(false); });
  // swipe right to close
  var sx = null, dx = 0;
  drawer.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; dx = 0; drawer.style.transition = 'none'; }, { passive: true });
  drawer.addEventListener('touchmove', function (e) { if (sx === null) return; dx = Math.max(0, e.touches[0].clientX - sx); drawer.style.transform = 'translateX(' + dx + 'px)'; }, { passive: true });
  drawer.addEventListener('touchend', function () { drawer.style.transition = ''; if (dx > 80) setMenu(false); else drawer.style.transform = ''; sx = null; });

  /* ---------- typer ---------- */
  var PHR = {
    pt: ['Apuração de ICMS, ISS, PIS e COFINS', 'SPED Fiscal, EFD-Reinf e DCTF', 'Conciliações e fechamento mensal', 'Reforma Tributária: IBS e CBS', 'Excel VBA, Power BI, SQL e IA'],
    en: ['ICMS, ISS, PIS and COFINS assessment', 'SPED Fiscal, EFD-Reinf and DCTF filings', 'Reconciliations and month-end close', 'Tax Reform: IBS and CBS', 'Excel VBA, Power BI, SQL and AI']
  };
  var typerEl = $('#typer'), tTimer = null, tI = 0, tC = 0, tDel = false;
  function typerTick() {
    var list = PHR[getLang()], word = list[tI % list.length];
    if (!tDel) { tC++; typerEl.textContent = word.slice(0, tC); if (tC >= word.length) { tDel = true; tTimer = setTimeout(typerTick, 1800); return; } }
    else { tC--; typerEl.textContent = word.slice(0, tC); if (tC <= 0) { tDel = false; tI++; } }
    tTimer = setTimeout(typerTick, tDel ? 28 : 55);
  }
  function typerRestart() {
    clearTimeout(tTimer); tI = 0; tC = 0; tDel = false;
    if (reduce) { typerEl.textContent = PHR[getLang()][0]; return; }
    typerTick();
  }

  /* ---------- scroll: progress, header, active nav, timeline fill ---------- */
  var prog = $('#progress'), top = $('.top'), tl = $('#timeline'), fill = $('.tl-fill');
  var secs = ['sobre', 'competencias', 'reforma', 'trajetoria', 'contato'].map(function (id) { return document.getElementById(id); });
  var ind = $('.ind'), ring = $('#ringFg'), toTop = $('#toTop');
  var nativeProg = window.CSS && CSS.supports && CSS.supports('animation-timeline: scroll()');
  function moveInd() {
    var a = $('.desk-nav a.active');
    if (!ind) return;
    if (!a) { ind.style.opacity = 0; return; }
    ind.style.opacity = 1; ind.style.width = a.offsetWidth + 'px'; ind.style.transform = 'translateX(' + a.offsetLeft + 'px)';
  }
  toTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); });
  var ticking = false;
  function onScroll() {
    var y = window.scrollY, h = document.documentElement.scrollHeight - window.innerHeight;
    var pr = h > 0 ? y / h : 0;
    if (!nativeProg) prog.style.transform = 'scaleX(' + pr + ')';
    ring.style.strokeDashoffset = 132 * (1 - pr);
    toTop.classList.toggle('show', y > window.innerHeight * .8);
    top.classList.toggle('scrolled', y > 10);
    var cur = null;
    secs.forEach(function (s) { if (s && s.getBoundingClientRect().top < window.innerHeight * .4) cur = s.id; });
    $$('.desk-nav a, .drawer-nav a').forEach(function (a) { a.classList.toggle('active', a.getAttribute('href') === '#' + cur); });
    moveInd();
    if (tl) {
      var r = tl.getBoundingClientRect(), total = r.height - 32;
      var done = Math.max(0, Math.min(total, window.innerHeight * .6 - r.top));
      fill.style.height = done + 'px';
    }
    ticking = false;
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  window.addEventListener('resize', onScroll);

  /* ---------- accordion ---------- */
  $$('.acc > .acc-h').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var item = btn.parentNode, open = !item.classList.contains('open');
      if (open) Array.prototype.forEach.call(item.parentNode.children, function (sib) {
        if (sib !== item && sib.classList.contains('open')) { sib.classList.remove('open'); var h = sib.querySelector('.acc-h'); if (h) h.setAttribute('aria-expanded', 'false'); }
      });
      var y0 = btn.getBoundingClientRect().top, minTop = (top ? top.offsetHeight : 66) + 12;
      var target = Math.max(minTop, Math.min(y0, window.innerHeight * .45));
      item.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      // keep the tapped header on screen while siblings collapse/expand
      var tStart = null;
      (function keep(ts) {
        if (tStart === null) tStart = ts;
        var d = btn.getBoundingClientRect().top - target;
        if (Math.abs(d) > 1) window.scrollBy(0, d);
        if (ts - tStart < 650) requestAnimationFrame(keep); else onScroll();
      })(performance.now());
    });
  });
  // stagger indexes
  $$('.chips, .ticks').forEach(function (ul) { $$('li', ul).forEach(function (li, i) { li.style.setProperty('--i', i); li.style.transitionDelay = li.style.transitionDelay || ''; }); });
  $$('.reveal .chips').forEach(function (ul) { $$('li', ul).forEach(function (li, i) { li.style.transitionDelay = (0.25 + i * 0.03) + 's'; }); });

  /* ---------- reveal + counters ---------- */
  function countUp(el) {
    var to = +el.getAttribute('data-to'), t0 = null;
    function step(ts) { if (!t0) t0 = ts; var p = Math.min(1, (ts - t0) / 1300); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); }
    requestAnimationFrame(step);
  }
  var obs = $$('.reveal, .count');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        var t = en.target, isCount = t.classList.contains('count');
        if (en.isIntersecting) {
          if (isCount) { if (!t._on) { t._on = true; countUp(t); } }
          else t.classList.add('in');
        } else if (en.boundingClientRect.top > 0 || en.boundingClientRect.bottom < 0) {
          // left the screen (above or below): reset so it animates again next time
          if (isCount) { t._on = false; t.textContent = '0'; }
          else t.classList.remove('in');
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    obs.forEach(function (e) { io.observe(e); });
  } else {
    obs.forEach(function (e) { e.classList.add('in'); if (e.classList.contains('count')) e.textContent = e.getAttribute('data-to'); });
  }

  /* ---------- spotlight + tilt (pointer devices) ---------- */
  if (window.matchMedia('(hover: hover)').matches && !reduce) {
    $$('.spot').forEach(function (el) {
      el.addEventListener('mousemove', function (e) {
        var r = el.getBoundingClientRect();
        el.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        el.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
    var tilt = $('#tilt');
    if (tilt) {
      tilt.addEventListener('mousemove', function (e) {
        var r = tilt.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        tilt.style.transform = 'perspective(900px) rotateY(' + (x * 7) + 'deg) rotateX(' + (-y * 7) + 'deg)';
      });
      tilt.addEventListener('mouseleave', function () { tilt.style.transform = ''; });
    }
  }

  /* ---------- hero: monthly tax assessment (illustrative) ---------- */
  (function () {
    var svg = $('#heroChart');
    if (!svg) return;
    var W = 340, H = 210, L = 30, R = 10, Tp = 14, B = 24, MAXV = 100;
    var D = [62, 70, 58, 75, 81, 68, 77, 85, 72, 90, 79, 94];
    var C = [48, 51, 50, 57, 60, 55, 59, 63, 58, 66, 61, 70];
    var MP = ['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
    var ME = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    var slot = (W - L - R) / 12, bw = slot * .32;
    var y = function (v) { return H - B - (H - Tp - B) * v / MAXV; };
    function el(tag, a, txt, parent) { var e = document.createElementNS(NS, tag); for (var k in a) e.setAttribute(k, a[k]); if (txt != null) e.textContent = txt; (parent || svg).appendChild(e); return e; }
    var g;
    for (g = 0; g <= 100; g += 25) { el('line', { x1: L, x2: W - R, y1: y(g), y2: y(g), class: 'ch-grid' }); el('text', { x: L - 6, y: y(g) + 3, 'text-anchor': 'end', class: 'ch-tk' }, g); }
    el('line', { x1: L, x2: L, y1: Tp, y2: H - B, class: 'ch-ax' });
    el('line', { x1: L, x2: W - R, y1: H - B, y2: H - B, class: 'ch-ax' });
    var defs = el('defs', {});
    defs.innerHTML = '<linearGradient id="gd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1fae7a"/><stop offset="1" stop-color="#0f7a5c"/></linearGradient>' +
      '<linearGradient id="gc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f3cf6b"/><stop offset="1" stop-color="#c98f1a"/></linearGradient>';
    var bars = [], labels = [];
    for (var i = 0; i < 12; i++) {
      var cx = L + slot * i + slot / 2;
      bars.push({
        d: el('rect', { x: cx - bw - 1, width: bw, y: y(0), height: 0, rx: 2, fill: 'url(#gd)' }),
        c: el('rect', { x: cx + 1, width: bw, y: y(0), height: 0, rx: 2, fill: 'url(#gc)' })
      });
      labels.push(el('text', { x: cx, y: H - B + 13, 'text-anchor': 'middle', class: 'ch-tk' }, ''));
    }
    var line = el('path', { fill: 'none', stroke: '#9fe6c6', 'stroke-width': 2, 'stroke-dasharray': '4 3', d: '' });
    var head = el('circle', { r: 4.5, fill: '#e8b23a', stroke: '#fff', 'stroke-width': 2, opacity: 0 });
    var lg = el('g', { class: 'ch-leg' });
    el('rect', { x: L + 6, y: Tp - 2, width: 8, height: 8, rx: 2, fill: '#1fae7a' }, null, lg);
    var lgD = el('text', { x: L + 18, y: Tp + 5, class: 'ch-tk' }, '', lg);
    el('rect', { x: L + 82, y: Tp - 2, width: 8, height: 8, rx: 2, fill: '#e8b23a' }, null, lg);
    var lgC = el('text', { x: L + 94, y: Tp + 5, class: 'ch-tk' }, '', lg);
    var rT = $('#rT'), rS = $('#rS'), rP = $('#rP');
    function labelsLang() {
      var M = getLang() === 'pt' ? MP : ME;
      labels.forEach(function (t, i) { t.textContent = M[i].charAt(0).toUpperCase(); });
      lgD.textContent = T('débitos', 'debits'); lgC.textContent = T('créditos', 'credits');
    }
    labelsLang();
    document.addEventListener('langchange', labelsLang);
    function render(p, alpha) {
      var d = '', cur = Math.min(11, Math.floor(p));
      for (var i = 0; i < 12; i++) {
        var f = Math.max(0, Math.min(1, p - i)); f = 1 - Math.pow(1 - f, 3);
        var hd = (y(0) - y(D[i])) * f, hc = (y(0) - y(C[i])) * f;
        bars[i].d.setAttribute('y', y(0) - hd); bars[i].d.setAttribute('height', hd);
        bars[i].c.setAttribute('y', y(0) - hc); bars[i].c.setAttribute('height', hc);
        bars[i].d.setAttribute('opacity', alpha); bars[i].c.setAttribute('opacity', alpha);
        if (f > 0) { var cx = L + slot * i + slot / 2, v = (D[i] - C[i]) * 3 * f; d += (d ? 'L' : 'M') + cx.toFixed(1) + ' ' + y(v).toFixed(1); if (i === cur) { head.setAttribute('cx', cx); head.setAttribute('cy', y(v)); } }
      }
      line.setAttribute('d', d); line.setAttribute('opacity', alpha); head.setAttribute('opacity', p > 0 ? alpha : 0);
      var M = getLang() === 'pt' ? MP : ME;
      rT.textContent = M[cur] + '/26';
      rS.textContent = String(D[cur] - C[cur]);
      rP.textContent = p < 12 ? T('apurando', 'assessing') : T('fechado ✓', 'closed ✓');
    }
    if (reduce) { render(12, 1); return; }
    var DRAW = 6000, HOLD = 2000, FADE = 500, CYCLE = DRAW + HOLD + FADE, t0 = null, visible = true, raf = null;
    function frame(ts) {
      if (t0 === null) t0 = ts;
      var e = (ts - t0) % CYCLE, p, alpha = 1;
      if (e < DRAW) p = 12 * e / DRAW; else if (e < DRAW + HOLD) p = 12; else { p = 12; alpha = 1 - (e - DRAW - HOLD) / FADE; }
      render(p, alpha);
      raf = visible ? requestAnimationFrame(frame) : null;
    }
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible && !raf) raf = requestAnimationFrame(frame); }).observe(svg);
    raf = requestAnimationFrame(frame);
  })();

  /* ---------- T-account (razonete) balancing ---------- */
  (function () {
    var box = $('#ledger'); if (!box) return;
    var Dv = [12500, 8300, 4200], Cv = [9800, 6700, 8500];
    var uD = $('#lgD'), uC = $('#lgC'), tD = $('#lgTD'), tC = $('#lgTC'), ok = $('#lgOk'), timers = [];
    function money(n) { return n.toLocaleString(getLang() === 'pt' ? 'pt-BR' : 'en-US'); }
    function clear() { timers.forEach(clearTimeout); timers = []; uD.innerHTML = ''; uC.innerHTML = ''; tD.textContent = '0'; tC.textContent = '0'; ok.classList.remove('on'); }
    function run() {
      clear(); var sd = 0, sc = 0, k = 0;
      for (var i = 0; i < 3; i++) (function (i) {
        timers.push(setTimeout(function () { var li = document.createElement('li'); li.textContent = money(Dv[i]); uD.appendChild(li); sd += Dv[i]; tD.textContent = money(sd); }, 400 + k++ * 520));
        timers.push(setTimeout(function () { var li = document.createElement('li'); li.textContent = money(Cv[i]); uC.appendChild(li); sc += Cv[i]; tC.textContent = money(sc); }, 400 + k++ * 520));
      })(i);
      timers.push(setTimeout(function () { ok.classList.add('on'); }, 400 + k * 520 + 200));
      timers.push(setTimeout(run, 400 + k * 520 + 4200));
    }
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { if (es[0].isIntersecting) run(); else clear(); }, { threshold: .35 }).observe(box);
    else run();
  })();

  /* ---------- tax reform timeline ---------- */
  (function () {
    var r = $('#rfRange'); if (!r) return;
    // shares (0-100) of each tax in the transition; t = test rate
    var Y = {
      2026: { a: 100, b: 6, c: 100, d: 6, pt: 'Ano de teste: CBS de 0,9% e IBS de 0,1% destacados nas notas fiscais, compensáveis com PIS/COFINS. Os tributos atuais seguem integralmente.', en: 'Test year: 0.9% CBS and 0.1% IBS shown on invoices, offset against PIS/COFINS. Current taxes remain in full.' },
      2027: { a: 0, b: 100, c: 100, d: 6, pt: 'A CBS passa a ser cobrada e substitui o PIS e a COFINS. O IBS segue em 0,1% e começa o Imposto Seletivo.', en: 'CBS is collected and replaces PIS and COFINS. IBS stays at 0.1% and the Selective Tax begins.' },
      2028: { a: 0, b: 100, c: 100, d: 6, pt: 'CBS plena. IBS ainda em 0,1%; ICMS e ISS sem redução.', en: 'Full CBS. IBS still at 0.1%; ICMS and ISS unchanged.' },
      2029: { a: 0, b: 100, c: 90, d: 10, pt: 'Começa a troca do ICMS e do ISS pelo IBS: os tributos antigos caem para 90%.', en: 'ICMS and ISS start being replaced by IBS: old taxes drop to 90%.' },
      2030: { a: 0, b: 100, c: 80, d: 20, pt: 'ICMS e ISS em 80%; o IBS ganha espaço.', en: 'ICMS and ISS at 80%; IBS grows.' },
      2031: { a: 0, b: 100, c: 70, d: 30, pt: 'ICMS e ISS em 70%.', en: 'ICMS and ISS at 70%.' },
      2032: { a: 0, b: 100, c: 60, d: 40, pt: 'ICMS e ISS em 60%. Último ano de convivência dos dois sistemas.', en: 'ICMS and ISS at 60%. Last year both systems coexist.' },
      2033: { a: 0, b: 100, c: 0, d: 100, pt: 'Fim da transição: ICMS e ISS extintos. IBS e CBS em vigor integral.', en: 'Transition ends: ICMS and ISS are abolished. IBS and CBS fully in force.' }
    };
    var bars = [$('#b1'), $('#b2'), $('#b3'), $('#b4')], vals = [$('#v1'), $('#v2'), $('#v3'), $('#v4')];
    function lab(v, test) { if (test) return T('teste', 'test'); return v === 0 ? T('extinto', 'abolished') : v + '%'; }
    function show() {
      var yv = +r.value, d = Y[yv];
      $('#rfYear').textContent = yv;
      $('#rfTxt').textContent = d[getLang()];
      var arr = [d.a, d.b, d.c, d.d];
      arr.forEach(function (v, i) { bars[i].style.width = Math.max(v, 0) + '%'; });
      vals[0].textContent = lab(d.a);
      vals[1].textContent = yv === 2026 ? '0,9% ' + T('teste', 'test') : lab(d.b);
      vals[2].textContent = lab(d.c);
      vals[3].textContent = yv <= 2028 ? '0,1%' + (yv === 2026 ? ' ' + T('teste', 'test') : '') : lab(d.d);
      if (getLang() === 'en') { vals[1].textContent = vals[1].textContent.replace(',', '.'); vals[3].textContent = vals[3].textContent.replace(',', '.'); }
      r.style.setProperty('--p', ((yv - 2026) / 7 * 100) + '%');
    }
    r.addEventListener('input', function () { stop(); show(); });
    document.addEventListener('langchange', show);
    show();
    // auto-play once when it appears
    var auto = null, played = false;
    function stop() { clearInterval(auto); auto = null; }
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) {
      if (es[0].isIntersecting && !played) { played = true; r.value = 2026; show(); auto = setInterval(function () { if (+r.value >= 2033) return stop(); r.value = +r.value + 1; show(); }, 1100); }
    }, { threshold: .5 }).observe($('#rf'));
  })();


  /* ---------- AI terminal in skills ---------- */
  (function () {
    var out = $('#aiType'), ok = $('#aiOk'); if (!out) return;
    var P = {
      pt: ['gere uma macro VBA para conciliar extrato × razão', 'resuma o que muda na LC 214/2025 para serviços', 'escreva uma query SQL das notas sem lançamento', 'monte um painel Power BI de tributos a recolher'],
      en: ['write a VBA macro to reconcile bank statement × ledger', 'summarize what LC 214/2025 changes for services', 'write a SQL query for invoices without entries', 'build a Power BI dashboard of taxes payable']
    };
    var i = 0, c = 0, t = null, on = false;
    function tick() {
      var w = P[getLang()][i % 4];
      if (c < w.length) { c++; out.textContent = w.slice(0, c); t = setTimeout(tick, 32 + Math.random() * 40); }
      else { ok.classList.add('on'); t = setTimeout(function () { ok.classList.remove('on'); c = 0; i++; out.textContent = ''; t = setTimeout(tick, 350); }, 1900); }
    }
    function start() { if (on) return; on = true; tick(); }
    function stop() { on = false; clearTimeout(t); }
    document.addEventListener('langchange', function () { stop(); c = 0; out.textContent = ''; ok.classList.remove('on'); start(); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { if (es[0].isIntersecting) start(); else stop(); }).observe(out);
    else start();
  })();

  /* ---------- copy e-mail + toast ---------- */
  var toast = $('#toast'), toastT = null;
  function showToast(msg) { toast.textContent = msg; toast.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(function () { toast.classList.remove('show'); }, 2200); }
  var cp = $('#copyMail');
  if (cp) cp.addEventListener('click', function () {
    var txt = cp.getAttribute('data-copy');
    function ok() { showToast(T('E-mail copiado', 'E-mail copied')); }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(txt).then(ok, fallback); else fallback();
    function fallback() { var ta = document.createElement('textarea'); ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); ok(); } catch (e) {} document.body.removeChild(ta); }
  });


  /* ---------- floating figures in strip ---------- */
  (function () {
    var box = $('#bubbles'); if (!box) return;
    var G = ['R$', '%', 'Σ', 'D', 'C', '0,00', '+', '=', '∑', '§'];
    for (var i = 0; i < 18; i++) {
      var b = document.createElement('span'), s = 11 + Math.random() * 12;
      b.textContent = G[i % G.length];
      b.style.fontSize = s + 'px';
      b.style.left = (Math.random() * 100) + '%';
      b.style.animationDuration = (6 + Math.random() * 6) + 's';
      b.style.animationDelay = (-Math.random() * 10) + 's';
      b.style.setProperty('--sw', ((Math.random() - .5) * 40) + 'px');
      box.appendChild(b);
    }
  })();

  /* ---------- molecular network in hero ---------- */
  (function () {
    var cv = $('#net'); if (!cv || !cv.getContext) return;
    var hero = cv.parentNode, ctx = cv.getContext('2d'), dpr = Math.min(2, window.devicePixelRatio || 1);
    var W = 0, H = 0, atoms = [], mouse = { x: -999, y: -999 }, run = true;
    var EL = [{ s: '', r: 3, c: [31, 174, 122] }, { s: '', r: 3, c: [31, 174, 122] }, { s: '', r: 2.4, c: [120, 150, 170] }, { s: 'R$', r: 4.6, c: [232, 178, 58] }, { s: '%', r: 4.6, c: [52, 196, 142] }, { s: 'Σ', r: 4.8, c: [90, 140, 220] }];
    function resize() {
      W = hero.clientWidth; H = hero.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.min(70, Math.max(26, Math.round(W * H / 16000)));
      while (atoms.length < n) {
        var e = EL[Math.floor(Math.random() * EL.length)];
        atoms.push({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .35, vy: (Math.random() - .5) * .35, e: e });
      }
      atoms.length = n;
    }
    function dark() { return root.getAttribute('data-theme') === 'dark'; }
    function frame() {
      ctx.clearRect(0, 0, W, H);
      var D = Math.min(130, W / 6), i, k, a, b, dx, dy, d;
      var lineCol = dark() ? '150,230,196' : '15,122,92';
      for (i = 0; i < atoms.length; i++) {
        a = atoms[i];
        dx = a.x - mouse.x; dy = a.y - mouse.y; d = Math.sqrt(dx * dx + dy * dy);
        if (d < 110 && d > 0) { a.vx += dx / d * .06; a.vy += dy / d * .06; }
        a.vx *= .985; a.vy *= .985;
        var sp = Math.sqrt(a.vx * a.vx + a.vy * a.vy);
        if (sp < .12) { a.vx += (Math.random() - .5) * .05; a.vy += (Math.random() - .5) * .05; }
        a.x += a.vx; a.y += a.vy;
        if (a.x < -10) a.x = W + 10; if (a.x > W + 10) a.x = -10;
        if (a.y < -10) a.y = H + 10; if (a.y > H + 10) a.y = -10;
      }
      for (i = 0; i < atoms.length; i++) for (k = i + 1; k < atoms.length; k++) {
        a = atoms[i]; b = atoms[k]; dx = a.x - b.x; dy = a.y - b.y; d = Math.sqrt(dx * dx + dy * dy);
        if (d < D) {
          var al = (1 - d / D) * (dark() ? .35 : .28);
          ctx.strokeStyle = 'rgba(' + lineCol + ',' + al + ')'; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          if (false) { // double bond
            var nx = -dy / d * 3, ny = dx / d * 3;
            ctx.beginPath(); ctx.moveTo(a.x + nx, a.y + ny); ctx.lineTo(b.x + nx, b.y + ny); ctx.stroke();
          }
        }
      }
      for (i = 0; i < atoms.length; i++) {
        a = atoms[i]; var c = a.e.c;
        ctx.beginPath(); ctx.arc(a.x, a.y, a.e.r, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (dark() ? .7 : .45) + ')'; ctx.fill();
        if (a.e.r >= 4.4) { ctx.font = '600 9px "IBM Plex Mono",monospace'; ctx.fillStyle = dark() ? 'rgba(230,240,240,.6)' : 'rgba(13,40,48,.4)'; ctx.fillText(a.e.s, a.x + 6, a.y - 5); }
      }
      if (run) requestAnimationFrame(frame);
    }
    function pt(e) { var r = hero.getBoundingClientRect(), s = e.touches ? e.touches[0] : e; mouse.x = s.clientX - r.left; mouse.y = s.clientY - r.top; }
    hero.addEventListener('mousemove', pt);
    hero.addEventListener('touchstart', pt, { passive: true });
    hero.addEventListener('touchmove', pt, { passive: true });
    hero.addEventListener('mouseleave', function () { mouse.x = mouse.y = -999; });
    hero.addEventListener('touchend', function () { mouse.x = mouse.y = -999; });
    window.addEventListener('resize', resize);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { var v = es[0].isIntersecting; if (v && !run) { run = true; requestAnimationFrame(frame); } else if (!v) run = false; }).observe(hero);
    resize(); requestAnimationFrame(frame);
  })();


  /* ---------- touch/tap feedback: ripple ---------- */
  function ripple(e) {
    var el = e.currentTarget, r = el.getBoundingClientRect(), p = e.touches ? e.touches[0] : e;
    var s = Math.max(r.width, r.height) * 1.2, d = document.createElement('span');
    d.className = 'rip'; d.style.width = d.style.height = s + 'px';
    d.style.left = (p.clientX - r.left - s / 2) + 'px'; d.style.top = (p.clientY - r.top - s / 2) + 'px';
    el.appendChild(d); setTimeout(function () { d.remove(); }, 700);
  }
  $$('.cc, .btn, .acc-h, .card, .cc-btn, .icon-btn, .drawer-nav a').forEach(function (el) {
    el.classList.add('has-rip');
    el.addEventListener('pointerdown', ripple);
  });

  /* ---------- staggered entrance for card groups (great on mobile) ---------- */
  if ('IntersectionObserver' in window) {
    var so = new IntersectionObserver(function (es) {
      es.forEach(function (en) {
        var kids = Array.prototype.slice.call(en.target.children);
        if (en.isIntersecting) kids.forEach(function (k, i) { k.style.transitionDelay = (i * 110) + 'ms'; k.classList.add('pop'); });
        else if (en.boundingClientRect.top > 0) kids.forEach(function (k) { k.style.transitionDelay = '0ms'; k.classList.remove('pop'); });
      });
    }, { threshold: 0.15 });
    $$('.stagger').forEach(function (g) { so.observe(g); });
  }

  /* ---------- init ---------- */
  var saved = null;
  try { saved = localStorage.getItem('cl-lang'); } catch (e) {}
  setLang(saved === 'en' ? 'en' : 'pt');
  onScroll();
})();
