(function () {
  var P = window.PRICES, T = window.TXT, L = document.documentElement.lang;
  var root = document.getElementById('tool');
  if (!root || !P || !T) return;

  var mk = {}; P.markets.forEach(function (m) { mk[m.id] = m; });
  var st = { v: 'reel', ytm: 10, yl: 'mid', c: 'B', l: 'mid', m: L === 'en' ? 'US' : 'LATAM', cur: 'USD', r: 1, on: {}, q: {} };
  P.techniques.forEach(function (t) { st.on[t.id] = !!t.default_on; st.q[t.id] = 1; });
  readUrl();

  function readUrl() {
    var s = new URLSearchParams(location.search);
    if (s.get('v') === 'yt') { st.v = 'yt'; st.ytm = Math.max(1, +s.get('min') || 10); if (s.get('yl')) st.yl = s.get('yl'); }
    if (!s.get('t') && !s.get('v')) return;
    if (s.get('c')) st.c = s.get('c');
    if (s.get('l')) st.l = s.get('l');
    if (s.get('m') && mk[s.get('m')]) st.m = s.get('m');
    if (s.get('cur') === 'local') st.cur = 'local';
    if (s.get('r')) st.r = Math.max(1, +s.get('r') || 1);
    if (s.get('b')) st.b = +s.get('b') || 0;
    Object.keys(st.on).forEach(function (k) { st.on[k] = false; });
    (s.get('t') || '').split(',').forEach(function (x) {
      var p = x.split(':');
      if (p[0] in st.on) { st.on[p[0]] = true; st.q[p[0]] = Math.max(1, +p[1] || 1); }
    });
  }
  function opt(list, sel, label) {
    return list.map(function (o) {
      return '<option value="' + o.id + '"' + (o.id === sel ? ' selected' : '') + '>' + label(o) + '</option>';
    }).join('');
  }
  function ct(s) { var m = s.match(/^(\d)\.\s*(.*)$/); return '<p class="card-title">' + (m ? '<span class="n">' + m[1] + '</span>' + m[2] : s) + '</p>'; }
  function esc(s) { var d = document.createElement('div'); d.textContent = s; return d.innerHTML; }

  root.innerHTML = '<div class="tool-grid"><div class="tool-main">' +
    '<section class="card">' + ct(T.card_setup) + '' +
    '<div class="vtype" role="radiogroup" aria-label="' + T.vtype + '">' +
    '<button type="button" role="radio" data-v="reel"><b>' + T.v_reel + '</b><small>' + T.v_reel_sub + '</small></button>' +
    '<button type="button" role="radio" data-v="yt"><b>' + T.v_yt + '</b><small>' + T.v_yt_sub + '</small></button></div>' +
    '<div class="calc-ctl">' +
    '<label>' + T.country + '<select id="q-m">' + opt(P.markets, st.m, function (o) { return T.markets[o.id]; }) + '</select></label>' +
    '<label>' + T.client + '<select id="q-c">' + opt(P.client_types, st.c, function (o) { return o[L].name; }) + '</select></label>' +
    '<label>' + T.currency + '<select id="q-cur"></select></label>' +
    '<label>' + T.level + '<select id="q-l">' + opt(P.editor_levels, st.l, function (o) { return o[L]; }) + '</select></label>' +
    '</div><p class="calc-desc" id="q-cd"></p></section>' +
    '<section class="card" id="q-tech">' + ct(T.card_tech) + '<div class="calc-list" id="q-list"></div></section>' +
    '<section class="card" id="q-yt">' + ct(T.card_yt) + '' +
    '<label class="yt-min">' + T.minutes + '<input type="number" id="q-ytm" min="1" value="' + st.ytm + '"></label>' +
    '<p class="yt-lbl">' + T.yt_level + '</p><div class="yt-levels" id="q-ytl"></div></section>' +
    '</div><aside class="tool-side" id="q-res"><section class="card">' + ct(T.card_result) + '' +
    '<div class="calc-row calc-rev"><span></span><label for="q-r">' + T.revisions + '</label>' +
    '<input type="number" id="q-r" min="1" value="' + st.r + '"><span class="price"></span><span class="sub" id="q-rs"></span></div>' +
    '<div class="calc-tot"><div><small>' + T.total + '</small><b id="q-tot"></b></div>' +
    '<div><small>' + T.budget + '</small><input type="number" id="q-b" min="0" placeholder="0"></div>' +
    '<div><small id="q-dl">' + T.diff + '</small><b id="q-df">-</b></div></div>' +
    '<p class="calc-note" id="q-note"></p>' +
    '<label class="calc-msg">' + T.message + '<textarea id="q-txt" readonly></textarea></label>' +
    '<div class="calc-btns"><button id="q-cp" type="button">' + T.copy_msg + '</button>' +
    '<button id="q-ln" type="button">' + T.copy_link + '</button><span id="q-ok"></span></div>' +
    '<p class="calc-disclaimer">' + T.disclaimer + '</p></section></aside></div>' +
    '<div id="q-bar"><div><small>' + T.total + '</small><b id="q-bt"></b></div><button type="button" id="q-go">' + T.see_quote + '</button></div>';

  var list = document.getElementById('q-list');
  var head = '<div class="calc-row calc-head"><span></span><span>' + T.technique + '</span><span>' + T.qty + '</span><span>' + T.price + '</span><span>' + T.subtotal + '</span></div>';
  list.innerHTML = head + P.techniques.map(function (t) {
    return '<div class="calc-row" data-id="' + t.id + '">' +
      '<input type="checkbox" aria-label="' + esc(t[L]) + '"' + (st.on[t.id] ? ' checked' : '') + (t.fixed ? ' disabled' : '') + '>' +
      '<span>' + esc(t[L]) + '</span>' +
      (t.per_unit ? '<input type="number" min="1" value="' + st.q[t.id] + '" aria-label="' + T.qty + '">' : '<span class="sub">1</span>') +
      '<span class="sub price"></span><span class="sub stot"></span></div>';
  }).join('');
  if (st.b) document.getElementById('q-b').value = st.b;

  function money(usd, dec) {
    var cur = curNow(), v = usd * P.fx_per_usd[cur];
    var loc = L === 'en' ? 'en-US' : (cur === 'USD' ? 'es-AR' : (st.m === 'BR' ? 'pt-BR' : (st.m === 'DE' ? 'de-DE' : 'es-' + st.m)));
    try { return new Intl.NumberFormat(loc, { style: 'currency', currency: cur, minimumFractionDigits: 0, maximumFractionDigits: dec || 0 }).format(v); }
    catch (e) { return cur + ' ' + Math.round(v); }
  }
  function find(arr, id) { for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i]; }

  function calc() {
    var cm = find(P.client_types, st.c).multiplier, lm = find(P.editor_levels, st.l).multiplier, mm = mk[st.m].multiplier;
    var mult = cm * lm * mm, sum = 0, lines = [], yt = st.v === 'yt';
    document.getElementById('q-tech').hidden = yt; document.getElementById('q-yt').hidden = !yt;
    [].forEach.call(document.querySelectorAll('.vtype button'), function (b) { var on = b.getAttribute('data-v') === st.v; b.classList.toggle('sel', on); b.setAttribute('aria-checked', on); });
    if (yt) {
      var lv = find(P.youtube.levels, st.yl), u = lv.price * mult;
      P.youtube.levels.forEach(function (x) { var el = document.querySelector('[data-yl="' + x.id + '"]'); el.classList.toggle('sel', x.id === st.yl); el.querySelector('.yp').textContent = money(x.price * mult, 1) + ' ' + T.per_min; });
      sum = u * st.ytm;
      lines.push('- ' + T.yt_line.replace('{n}', st.ytm).replace('{lvl}', lv[L].name.toLowerCase()) + ' (' + lv[L].desc + '): ' + money(sum));
    }
    document.getElementById('q-cd').textContent = find(P.client_types, st.c)[L].desc;
    if (!yt) P.techniques.forEach(function (t) {
      var row = list.querySelector('[data-id="' + t.id + '"]'), unit = t.price * mult, v = unit * st.q[t.id];
      row.querySelector('.price').textContent = money(unit);
      row.querySelector('.stot').textContent = st.on[t.id] ? money(v) : '-';
      row.classList.toggle('off', !st.on[t.id]);
      if (st.on[t.id]) { sum += v; lines.push('- ' + t[L] + (t.per_unit && st.q[t.id] > 1 ? ' x' + st.q[t.id] : '') + ': ' + money(v)); }
    });
    var extra = Math.max(0, st.r - P.revisions.included), rv = extra * P.revisions.extra_price * mm;
    document.getElementById('q-rs').textContent = extra ? money(rv) : T.included;
    sum += rv;
    if (extra) lines.push('- ' + T.extra_rev + ' x' + extra + ': ' + money(rv));
    var te = document.getElementById('q-tot'), tv = money(sum);
    if (te.textContent !== tv) { te.textContent = tv; te.classList.remove('bump'); void te.offsetWidth; te.classList.add('bump'); }
    document.getElementById('q-bt').textContent = tv;

    var bIn = document.getElementById('q-b'), b = +bIn.value || 0, cur = curNow();
    var bUsd = b / P.fx_per_usd[cur], df = document.getElementById('q-df'), dl = document.getElementById('q-dl'), nt = document.getElementById('q-note');
    if (!b) { df.textContent = '-'; df.className = ''; dl.textContent = T.diff; nt.textContent = T.hint_budget; nt.className = 'calc-note'; }
    else if (bUsd >= sum) { dl.textContent = T.left; df.textContent = money(bUsd - sum); df.className = 'ok'; nt.textContent = T.fits; nt.className = 'calc-note ok'; }
    else { dl.textContent = T.missing; df.textContent = money(sum - bUsd); df.className = 'bad'; nt.textContent = T.over.replace('{x}', money(sum - bUsd)); nt.className = 'calc-note bad'; }

    var msg = (yt ? T.msg_intro_yt : T.msg_intro) + '\n' + lines.join('\n') + '\n\n' + T.client + ': ' + find(P.client_types, st.c)[L].name +
      '\n' + T.total + ': ' + money(sum) + (b ? '\n' + T.budget + ': ' + money(bUsd) : '') + '\n\n' + T.msg_link + ' ' + link();
    document.getElementById('q-txt').value = msg;
  }
  function link() {
    var t = P.techniques.filter(function (x) { return st.on[x.id]; }).map(function (x) { return x.id + (x.per_unit ? ':' + st.q[x.id] : ''); }).join(',');
    var s = new URLSearchParams({ m: st.m, c: st.c, l: st.l, r: st.r, t: t });
    if (st.cur === 'local') s.set('cur', 'local');
    if (st.v === 'yt') { s.set('v', 'yt'); s.set('min', st.ytm); s.set('yl', st.yl); s.delete('t'); }
    var b = +document.getElementById('q-b').value; if (b) s.set('b', b);
    return location.origin + location.pathname + '?' + s.toString();
  }
  function copy(text) {
    var ok = document.getElementById('q-ok');
    (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { ok.textContent = T.copied; },
      function () { var ta = document.getElementById('q-txt'); ta.select(); try { document.execCommand('copy'); ok.textContent = T.copied; } catch (e) {} });
    setTimeout(function () { ok.textContent = ''; }, 2500);
  }

  list.addEventListener('input', function (e) {
    var row = e.target.closest('[data-id]'); if (!row) return;
    var id = row.getAttribute('data-id');
    if (e.target.type === 'checkbox') setOn(id, e.target.checked);
    else st.q[id] = Math.max(1, +e.target.value || 1);
    calc();
  });
  function setOn(id, on) {
    st.on[id] = on;
    var g = find(P.techniques, id).group;
    if (on && g) P.techniques.forEach(function (t) {
      if (t.group === g && t.id !== id) { st.on[t.id] = false; list.querySelector('[data-id="' + t.id + '"] input[type=checkbox]').checked = false; }
    });
  }
  list.addEventListener('change', function (e) { if (e.target.type === 'checkbox') { setOn(e.target.closest('[data-id]').getAttribute('data-id'), e.target.checked); calc(); } });
  [['q-m', 'm'], ['q-c', 'c'], ['q-l', 'l'], ['q-cur', 'cur']].forEach(function (p) {
    document.getElementById(p[0]).addEventListener('change', function (e) { st[p[1]] = e.target.value; if (p[1] === 'm') curOpts(); calc(); });
  });
  function curNow() { return st.cur === 'local' ? mk[st.m].currency : 'USD'; }
  function curOpts() {
    var lc = mk[st.m].currency, sel = document.getElementById('q-cur');
    if (lc === 'USD') st.cur = 'USD';
    sel.innerHTML = '<option value="USD">' + T.usd + '</option>' + (lc !== 'USD' ? '<option value="local"' + (st.cur === 'local' ? ' selected' : '') + '>' + lc + '</option>' : '');
  }
  curOpts();
  document.getElementById('q-ytl').innerHTML = P.youtube.levels.map(function (x) {
    return '<button type="button" class="yl" data-yl="' + x.id + '"><b>' + esc(x[L].name) + '</b><span class="yp"></span><small>' + esc(x[L].desc) + '</small></button>';
  }).join('');
  document.getElementById('q-ytl').addEventListener('click', function (e) { var b = e.target.closest('[data-yl]'); if (b) { st.yl = b.getAttribute('data-yl'); calc(); } });
  document.querySelector('.vtype').addEventListener('click', function (e) { var b = e.target.closest('[data-v]'); if (b) { st.v = b.getAttribute('data-v'); calc(); } });
  document.getElementById('q-ytm').addEventListener('input', function (e) { st.ytm = Math.max(1, +e.target.value || 1); calc(); });
  if (!new URLSearchParams(location.search).get('m')) {
    fetch('/api/geo').then(function (r) { return r.json(); }).then(function (g) {
      var id = mk[g.country] ? g.country : (mk.LATAM.countries.indexOf(g.country) > -1 ? 'LATAM' : '');
      if (id && id !== st.m) { st.m = id; document.getElementById('q-m').value = st.m; curOpts(); calc(); }
    }).catch(function () {});
  }
  document.getElementById('q-r').addEventListener('input', function (e) { st.r = Math.max(1, +e.target.value || 1); calc(); });
  document.getElementById('q-b').addEventListener('input', calc);
  document.getElementById('q-cp').addEventListener('click', function () { copy(document.getElementById('q-txt').value); });
  document.getElementById('q-ln').addEventListener('click', function () { copy(link()); });
  document.getElementById('q-go').addEventListener('click', function () { document.getElementById('q-res').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { document.getElementById('q-bar').classList.toggle('hide', es[0].isIntersecting); }).observe(document.getElementById('q-res'));
  var how = document.querySelector('.howto'); if (how) document.getElementById('q-res').appendChild(how);
  calc();
})();
