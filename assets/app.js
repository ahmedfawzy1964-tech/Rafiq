/* رفيق — سكربت الموقع */
(function () {
  'use strict';
  var page = document.body.dataset.page || '';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  function getJSON(u) { return fetch(u, { cache: 'force-cache' }).then(function (r) { if (!r.ok) throw new Error(u + ' ' + r.status); return r.json(); }); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }
  function store(k, v) {
    try { if (v === undefined) { var x = localStorage.getItem('rafiq:' + k); return x ? JSON.parse(x) : null; } localStorage.setItem('rafiq:' + k, JSON.stringify(v)); } catch (e) { }
    return null;
  }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function hijri(d) {
    try { return new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric' }).format(d); }
    catch (e) { return ''; }
  }
  function greg(d) {
    return new Intl.DateTimeFormat('ar-EG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(d);
  }

  /* ---------- shared player ---------- */
  var player = null;
  function play(title, url) {
    var box = $('#player');
    if (!box) {
      box = document.createElement('div');
      box.id = 'player'; box.className = 'player';
      box.innerHTML = '<div class="wrap"><div class="now"><span id="pnow"></span><button class="btn small" id="pclose" type="button">إغلاق</button></div><audio id="paudio" controls preload="none"></audio></div>';
      document.body.appendChild(box);
      $('#pclose').addEventListener('click', function () { var a = $('#paudio'); a.pause(); box.classList.remove('on'); });
    }
    player = box;
    $('#pnow').textContent = title;
    var a = $('#paudio');
    if (a.dataset.src !== url) { a.dataset.src = url; a.src = url; }
    box.classList.add('on');
    a.play().catch(function () { });
    document.body.style.paddingBottom = '96px';
  }

  /* ---------- home ---------- */
  if (page === 'home') {
    var now = new Date();
    var el = $('#today');
    if (el) el.textContent = greg(now) + ' — ' + hijri(now);
    var t = $('#nextprayer');
    if (t) {
      var saved = store('coords') || { lat: 30.42, lon: 31.57, city: 'بلبيس' };
      getTimes(saved).then(function (d) { renderNext(t, d); }).catch(function () { t.textContent = ''; });
    }
  }

  /* ---------- prayer times ---------- */
  var CITIES = [
    { name: 'بلبيس', lat: 30.42, lon: 31.57 }, { name: 'الزقازيق', lat: 30.59, lon: 31.50 },
    { name: 'القاهرة', lat: 30.04, lon: 31.24 }, { name: 'الجيزة', lat: 30.01, lon: 31.21 },
    { name: 'الإسكندرية', lat: 31.20, lon: 29.92 }, { name: 'المنصورة', lat: 31.04, lon: 31.38 },
    { name: 'طنطا', lat: 30.79, lon: 31.00 }, { name: 'بورسعيد', lat: 31.26, lon: 32.30 },
    { name: 'أسيوط', lat: 27.18, lon: 31.18 }, { name: 'الأقصر', lat: 25.69, lon: 32.64 },
    { name: 'أسوان', lat: 24.09, lon: 32.90 }, { name: 'الغردقة', lat: 27.26, lon: 33.81 },
    { name: 'شرم الشيخ', lat: 27.92, lon: 34.33 }, { name: 'مرسى مطروح', lat: 31.35, lon: 27.24 }
  ];
  var PRAYERS = [['Fajr', 'الفجر'], ['Sunrise', 'الشروق'], ['Dhuhr', 'الظهر'], ['Asr', 'العصر'], ['Maghrib', 'المغرب'], ['Isha', 'العشاء']];
  function getTimes(c) {
    var d = new Date();
    var key = 'times:' + c.lat.toFixed(2) + ',' + c.lon.toFixed(2) + ':' + d.toISOString().slice(0, 10);
    var cached = store(key);
    if (cached) return Promise.resolve(cached);
    var url = 'https://api.aladhan.com/v1/timings/' + pad(d.getDate()) + '-' + pad(d.getMonth() + 1) + '-' + d.getFullYear() +
      '?latitude=' + c.lat + '&longitude=' + c.lon + '&method=5';
    return getJSON(url).then(function (j) {
      var out = { timings: j.data.timings, hijri: j.data.date.hijri, meta: j.data.meta };
      store(key, out);
      return out;
    });
  }
  function hm(s) { return String(s).split(' ')[0]; }
  function toMin(s) { var p = hm(s).split(':'); return (+p[0]) * 60 + (+p[1]); }
  function renderNext(node, d) {
    var now = new Date(); var cur = now.getHours() * 60 + now.getMinutes();
    var next = null;
    PRAYERS.forEach(function (p) {
      if (p[0] === 'Sunrise') return;
      var m = toMin(d.timings[p[0]]);
      if (m > cur && !next) next = { ar: p[1], m: m };
    });
    if (!next) next = { ar: 'الفجر', m: toMin(d.timings.Fajr) + 1440 };
    var diff = next.m - cur;
    node.innerHTML = 'الصلاة القادمة: <b>' + esc(next.ar) + '</b> بعد ' +
      Math.floor(diff / 60) + ' س ' + (diff % 60) + ' د';
  }
  if (page === 'times') {
    var sel = $('#city'), table = $('#ttable'), cd = $('#cd'), loc = $('#loc');
    CITIES.forEach(function (c) { var o = document.createElement('option'); o.value = c.name; o.textContent = c.name; sel.appendChild(o); });
    var saved = store('coords');
    if (saved && saved.name) sel.value = saved.name;
    function draw(c) {
      store('coords', { lat: c.lat, lon: c.lon, city: c.name, name: c.name });
      loc.textContent = 'المواقيت محسوبة لـ ' + c.name + ' بطريقة الهيئة المصرية العامة للمساحة';
      getTimes(c).then(function (d) {
        var now = new Date(); var cur = now.getHours() * 60 + now.getMinutes(); var nextName = '';
        PRAYERS.forEach(function (p) { if (p[0] !== 'Sunrise' && toMin(d.timings[p[0]]) > cur && !nextName) nextName = p[0]; });
        table.innerHTML = '<div class="times">' + PRAYERS.map(function (p) {
          return '<div class="time-card' + (p[0] === nextName ? ' next' : '') + '"><b>' + hm(d.timings[p[0]]) + '</b><span>' + p[1] + '</span></div>';
        }).join('') + '</div>';
        var h = d.hijri;
        $('#hdate').textContent = h.day + ' ' + h.month.ar + ' ' + h.year + ' هـ — ' + greg(now);
        clearInterval(window.__cdTimer);
        function tick() { renderNext(cd, d); }
        tick(); window.__cdTimer = setInterval(tick, 30000);
      }).catch(function () { table.innerHTML = '<p class="note">تعذر جلب المواقيت. تحقق من الاتصال بالإنترنت.</p>'; });
    }
    sel.addEventListener('change', function () { var c = CITIES.filter(function (x) { return x.name === sel.value; })[0]; if (c) draw(c); });
    $('#geo').addEventListener('click', function () {
      if (!navigator.geolocation) { alert('المتصفح لا يدعم تحديد الموقع'); return; }
      loc.textContent = 'جاري تحديد موقعك…';
      navigator.geolocation.getCurrentPosition(function (p) {
        draw({ name: 'موقعي', lat: p.coords.latitude, lon: p.coords.longitude });
      }, function () { loc.textContent = 'تعذر تحديد الموقع، اختَر مدينتك من القائمة'; });
    });
    draw(saved && saved.lat ? { name: saved.city || 'بلبيس', lat: saved.lat, lon: saved.lon } : CITIES[0]);
  }

  /* ---------- imsakiya ---------- */
  if (page === 'imsakiya') {
    var sel2 = $('#city2'), box = $('#ims');
    CITIES.forEach(function (c) { var o = document.createElement('option'); o.value = c.name; o.textContent = c.name; sel2.appendChild(o); });
    function hijriParts(d) {
      var p = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric' }).formatToParts(d);
      var o = {}; p.forEach(function (x) { o[x.type] = x.value; }); return { y: +o.year, m: +o.month };
    }
    function build(c) {
      box.innerHTML = '<p class="note">جاري التحميل…</p>';
      var hp = hijriParts(new Date());
      var year = hp.y; if (hp.m > 9) year = hp.y + 1; // رمضان القادم
      var url = 'https://api.aladhan.com/v1/hijriCalendar/' + year + '/9?latitude=' + c.lat + '&longitude=' + c.lon + '&method=5';
      getJSON(url).then(function (j) {
        var rows = j.data.map(function (d) {
          var t = d.timings, h = d.date.hijri;
          var g = String(d.date.gregorian.date).slice(0, 5).replace(/-/g, '/');
          return '<tr><td>' + h.day + '</td><td>' + g + '</td><td>' + hm(t.Imsak) + '</td><td>' + hm(t.Fajr) + '</td><td>' + hm(t.Dhuhr) + '</td><td>' + hm(t.Asr) + '</td><td><b style="color:#E3B47C">' + hm(t.Maghrib) + '</b></td><td>' + hm(t.Isha) + '</td></tr>';
        }).join('');
        box.innerHTML = '<h3 class="sub">إمساكية رمضان ' + year + ' هـ — ' + esc(c.name) + '</h3>' +
          '<div class="table-scroll"><table class="ims"><thead><tr><th>رمضان</th><th>الميلادي</th><th>الإمساك</th><th>الفجر</th><th>الظهر</th><th>العصر</th><th>المغرب</th><th>العشاء</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
          '<p class="note">المغرب هو موعد الإفطار، والإمساك قبله بعشر دقائق من الفجر. المواقيت محسوبة بطريقة الهيئة المصرية العامة للمساحة.</p>';
      }).catch(function () { box.innerHTML = '<p class="note">تعذر جلب الإمساكية. تحقق من الاتصال بالإنترنت.</p>'; });
    }
    sel2.addEventListener('change', function () { build(CITIES.filter(function (x) { return x.name === sel2.value; })[0]); });
    build(CITIES[0]);
  }

  /* ---------- qibla ---------- */
  if (page === 'qibla') {
    var needle = $('#needle'), deg = $('#deg'), info = $('#qinfo');
    var K = { lat: 21.4224779, lon: 39.8251832 };
    function bearing(lat, lon) {
      var p1 = lat * Math.PI / 180, p2 = K.lat * Math.PI / 180, dl = (K.lon - lon) * Math.PI / 180;
      var y = Math.sin(dl) * Math.cos(p2), x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
      return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
    }
    var brg = null, heading = 0;
    function paint() { if (brg == null) return; needle.style.transform = 'rotate(' + (brg - heading) + 'deg)'; }
    navigator.geolocation && navigator.geolocation.getCurrentPosition(function (p) {
      brg = bearing(p.coords.latitude, p.coords.longitude);
      deg.textContent = 'اتجاه القبلة: ' + brg.toFixed(1) + '° من الشمال';
      info.textContent = 'موقعك: ' + p.coords.latitude.toFixed(3) + ' , ' + p.coords.longitude.toFixed(3);
      paint();
    }, function () { info.textContent = 'لم نتمكن من تحديد موقعك. اسمح بالوصول للموقع ثم أعد المحاولة.'; });
    window.addEventListener('deviceorientationabsolute', function (e) { heading = e.alpha || 0; paint(); }, true);
    window.addEventListener('deviceorientation', function (e) { if (e.webkitCompassHeading != null) { heading = e.webkitCompassHeading; paint(); } }, true);
  }

  /* ---------- tasbih ---------- */
  if (page === 'tasbih') {
    var n = store('tasbih') || 0, target = store('tasbihTarget') || 33;
    var cEl = $('#count'), tEl = $('#target'), pEl = $('#phrase');
    function draw() { cEl.textContent = n; tEl.textContent = target; }
    draw();
    $('#tap').addEventListener('click', function () {
      n++; store('tasbih', n);
      if (navigator.vibrate) navigator.vibrate(n % target === 0 ? [40, 60, 40] : 18);
      draw();
    });
    $('#reset').addEventListener('click', function () { n = 0; store('tasbih', 0); draw(); });
    $$('.chip[data-t]').forEach(function (b) {
      b.addEventListener('click', function () {
        target = +b.dataset.t; store('tasbihTarget', target);
        pEl.textContent = b.dataset.p; $$('.chip[data-t]').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        n = 0; store('tasbih', 0); draw();
      });
    });
  }

  /* ---------- hijri calendar ---------- */
  if (page === 'hijri') {
    var cal = $('#cal'), title = $('#ctitle');
    var today = new Date(); var view = { y: null, m: null };
    var HIF = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { day: 'numeric', month: 'numeric', year: 'numeric' });
    function parts(d) {
      var p = HIF.formatToParts(d);
      var o = {}; p.forEach(function (x) { o[x.type] = x.value; }); return { y: +o.year, m: +o.month, d: +o.day };
    }
    var tp = parts(today); view.y = tp.y; view.m = tp.m;
    var MONTHS = ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة', 'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'];
    function render() {
      title.textContent = MONTHS[view.m - 1] + ' ' + view.y + ' هـ';
      var start = new Date(today.getTime() - 45 * 86400000);
      var days = [];
      for (var i = 0; i < 430; i++) {
        var d2 = new Date(start.getTime() + i * 86400000);
        var p = parts(d2);
        if (p.y === view.y && p.m === view.m) days.push({ g: d2, h: p.d });
      }
      if (!days.length) { cal.innerHTML = '<p class="note">تعذر عرض هذا الشهر.</p>'; return; }
      var first = days[0].g;
      var lead = (first.getDay() + 1) % 7; // الشبكة تبدأ بالسبت
      var cells = [];
      for (var i = 0; i < lead; i++) cells.push('<td></td>');
      days.forEach(function (x) {
        var isToday = x.g.toDateString() === today.toDateString();
        cells.push('<td' + (isToday ? ' style="background:rgba(227,180,124,.22);border-radius:8px;color:#E3B47C;font-weight:700"' : '') + ' title="' + x.g.toISOString().slice(0, 10) + '">' + x.h + '</td>');
      });
      while (cells.length % 7) cells.push('<td></td>');
      var rows = ''; for (var i = 0; i < cells.length; i += 7) rows += '<tr>' + cells.slice(i, i + 7).join('') + '</tr>';
      cal.innerHTML = '<div class="table-scroll"><table><thead><tr><th>السبت</th><th>الأحد</th><th>الاثنين</th><th>الثلاثاء</th><th>الأربعاء</th><th>الخميس</th><th>الجمعة</th></tr></thead><tbody>' + rows + '</tbody></table></div>';
    }
    $('#prev').addEventListener('click', function () { view.m--; if (view.m < 1) { view.m = 12; view.y--; } render(); });
    $('#next').addEventListener('click', function () { view.m++; if (view.m > 12) { view.m = 1; view.y++; } render(); });
    $('#todayBtn').addEventListener('click', function () { var p = parts(new Date()); view.y = p.y; view.m = p.m; render(); });
    $('#hnow').textContent = greg(today) + ' — ' + hijri(today);
    render();
  }

  /* ---------- khatma plan ---------- */
  if (page === 'khatma') {
    var plan = store('khatma') || null;
    var out = $('#plan');
    function dkey(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
    function todayKey() { return dkey(new Date()); }
    function build(days) {
      var pages = 604, per = Math.ceil(pages / days);
      var start = new Date(); start.setHours(0, 0, 0, 0);
      var rows = [], done = store('khatmaDone') || {};
      for (var i = 0; i < days; i++) {
        var from = i * per + 1, to = Math.min((i + 1) * per, pages);
        if (from > pages) break;
        var d = new Date(start.getTime() + i * 86400000);
        var key = dkey(d);
        rows.push({ key: key, day: i + 1, from: from, to: to, label: greg(d), done: !!done[key] });
      }
      store('khatma', { days: days, start: start.toISOString(), per: per });
      render(rows);
    }
    function render(rows) {
      if (!rows) {
        var p = store('khatma'); if (!p) return;
        rows = []; var start = new Date(p.start); var done = store('khatmaDone') || {};
        for (var i = 0; i * p.per + 1 <= 604; i++) {
          var d = new Date(start.getTime() + i * 86400000);
          rows.push({ key: dkey(d), day: i + 1, from: i * p.per + 1, to: Math.min((i + 1) * p.per, 604), label: greg(d), done: !!done[dkey(d)] });
        }
      }
      var doneCount = rows.filter(function (r) { return r.done; }).length;
      var tk = todayKey();
      var todayRow = rows.filter(function (r) { return r.key === tk; })[0];
      out.innerHTML =
        (todayRow ? '<section class="block"><h3 class="sub">ورد اليوم</h3><p>من صفحة <b>' + todayRow.from + '</b> إلى <b>' + todayRow.to + '</b> — اليوم ' + todayRow.day + ' من ' + rows.length + '</p><p class="note">' + todayRow.label + '</p><a class="btn solid" href="quran.html?mode=page&p=' + todayRow.from + '">افتح المصحف على صفحة ' + todayRow.from + '</a></section>' : '') +
        '<p class="note">أنجزت ' + doneCount + ' من ' + rows.length + ' يومًا (' + Math.round(doneCount / rows.length * 100) + '%)</p>' +
        '<ul class="list">' + rows.map(function (r) {
          return '<li><button class="item" data-k="' + r.key + '"><span>اليوم ' + r.day + ' — صفحة ' + r.from + ' إلى ' + r.to + (r.done ? ' ✓' : '') + '</span><span class="meta">' + r.label.replace(/^[^,]*,/, '') + '</span></button></li>';
        }).join('') + '</ul>';
      $$('button.item[data-k]').forEach(function (b) {
        b.addEventListener('click', function () {
          var done = store('khatmaDone') || {}; done[b.dataset.k] = !done[b.dataset.k]; store('khatmaDone', done); render();
        });
      });
    }
    $$('.chip[data-days]').forEach(function (b) {
      b.addEventListener('click', function () { build(+b.dataset.days); $$('.chip[data-days]').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); }); });
    });
    var saved = store('khatma');
    if (saved) { $$('.chip[data-days]').forEach(function (x) { x.setAttribute('aria-pressed', +x.dataset.days === saved.days ? 'true' : 'false'); }); render(); }
    else build(30);
  }

  /* ---------- quran ---------- */
  if (page === 'quran') {
    var qs = new URLSearchParams(location.search);
    var idxBox = $('#surahs'), reader = $('#reader');
    if (!qs.get('s') && qs.get('p')) {
      // لينك صفحة مصحف فقط: نحدد السورة التي تقع فيها الصفحة
      getJSON('data/quran/index.json').then(function (idx) {
        var p = +qs.get('p'), s = idx[0].n;
        idx.forEach(function (x) { if (x.start <= p) s = x.n; });
        location.replace('quran.html?s=' + s + '&mode=page&p=' + p);
      });
    } else if (!qs.get('s')) {
      getJSON('data/quran/index.json').then(function (idx) {
        var groups = [['مكية', idx.filter(function (s) { return s.type === 'مكية'; })], ['مدنية', idx.filter(function (s) { return s.type === 'مدنية'; })]];
        idxBox.innerHTML = '<div class="row" style="margin-bottom:12px"><input id="qsearch" type="search" placeholder="ابحث باسم السورة أو رقمها" style="flex:1"></div>' +
          '<ul class="list" id="qlist">' + idx.map(function (s) {
            return '<li><a href="quran.html?s=' + s.n + '"><span>' + s.n + '. ' + esc(s.name) + '</span><span class="meta">' + s.type + ' · ' + s.count + ' آية</span></a></li>';
          }).join('') + '</ul>';
        var q = $('#qsearch');
        q.addEventListener('input', function () {
          var v = q.value.trim();
          $$('#qlist li').forEach(function (li) { li.style.display = !v || li.textContent.indexOf(v) > -1 ? '' : 'none'; });
        });
        var last = store('lastRead');
        if (last) { $('#resume').innerHTML = '<a class="btn" href="quran.html?s=' + last.s + '">متابعة القراءة: ' + esc(last.name) + '</a>'; }
      });
    } else {
      var n = +qs.get('s'), mode = qs.get('mode') || 'text';
      idxBox.style.display = 'none';
      getJSON('data/quran/' + ('00' + n).slice(-3) + '.json').then(function (s) {
        store('lastRead', { s: n, name: s.name });
        var head = '<div class="surah-head"><div class="name">' + esc(s.name) + '</div><p class="note">' + (s.type === 'Meccan' ? 'مكية' : 'مدنية') + ' · ' + s.ayahs.length + ' آية</p>' +
          '<div class="row" style="justify-content:center;margin-top:10px"><a class="btn small" href="quran.html?s=' + n + '&mode=text">نص</a><a class="btn small" href="quran.html?s=' + n + '&mode=page&p=' + (s.ayahs[0].p) + '">صفحات</a></div></div>';
        if (mode === 'page') {
          var p = +qs.get('p') || s.ayahs[0].p;
          reader.innerHTML = head + '<div id="pagebox"></div><div class="pager"><button class="btn" id="pprev" type="button">الصفحة السابقة</button><span class="meta">صفحة <b id="pnum">' + p + '</b> من 604</span><button class="btn" id="pnext" type="button">الصفحة التالية</button></div>';
          function showPage(pg) {
            if (pg < 1) pg = 1; if (pg > 604) pg = 604;
            var url = 'https://cdn.jsdelivr.net/gh/tarekeldeeb/madina_images@w1024/w1024_page' + ('00' + pg).slice(-3) + '.png';
            var box = $('#pagebox');
            box.innerHTML = '<img class="pageimg" alt="صفحة ' + pg + ' من مصحف المدينة" src="' + url + '" loading="lazy" onerror="this.onerror=null;this.src=\'https://raw.githubusercontent.com/tarekeldeeb/madina_images/w1024/w1024_page' + ('00' + pg).slice(-3) + '.png\'">';
            $('#pnum').textContent = pg;
            history.replaceState(null, '', 'quran.html?s=' + n + '&mode=page&p=' + pg);
            store('lastPage', pg);
          }
          showPage(p);
          $('#pprev').addEventListener('click', function () { showPage(+$('#pnum').textContent - 1); window.scrollTo({ top: 0, behavior: 'smooth' }); });
          $('#pnext').addEventListener('click', function () { showPage(+$('#pnum').textContent + 1); window.scrollTo({ top: 0, behavior: 'smooth' }); });
        } else {
          var bism = n === 1 || n === 9 ? '' : '<p class="verse">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</p>';
          reader.innerHTML = head + bism + '<div class="ayahs">' + s.ayahs.map(function (a) {
            return '<span class="ay">' + esc(a.t) + '<span class="num">' + a.n + '</span></span> ';
          }).join('') + '</div><div class="pager"><a class="btn" href="quran.html?s=' + Math.max(1, n - 1) + '">السورة السابقة</a><a class="btn" href="quran.html">فهرس السور</a><a class="btn" href="quran.html?s=' + Math.min(114, n + 1) + '">السورة التالية</a></div>';
        }
      }).catch(function () { reader.innerHTML = '<p class="note">تعذر تحميل السورة.</p>'; });
    }
  }

  /* ---------- adhkar & duas ---------- */
  function dhikrHTML(item, key) {
    var txt = (item.text || []).map(function (t) { return '<div>' + esc(t) + '</div>'; }).join('');
    var fn = (item.footnote || []).map(function (t) { return '<div>' + esc(t) + '</div>'; }).join('');
    return '<div class="dhikr"><div class="txt">' + txt + '</div>' + (fn ? '<div class="src">' + fn + '</div>' : '') +
      '<div class="tools"><button class="btn small" type="button" data-c="' + key + '">عدّ</button><span class="count" id="c-' + key + '">0</span><span class="note" style="font-size:.78rem">اضغط «عدّ» لعدّ التكرار</span></div></div>';
  }
  function wireCounters() {
    $$('button[data-c]').forEach(function (b) {
      b.addEventListener('click', function () {
        var id = 'c-' + b.dataset.c, el = document.getElementById(id);
        el.textContent = (+el.textContent) + 1;
      });
    });
  }
  if (page === 'adhkar') {
    var box = $('#cats'), search = $('#asearch');
    getJSON('data/hisn.json').then(function (h) {
      var keys = Object.keys(h);
      box.innerHTML = keys.map(function (k, i) {
        var item = h[k];
        return '<details class="cat" data-name="' + esc(k) + '"><summary>' + esc(k) + '</summary><div class="body">' + dhikrHTML(item, 'a' + i) + '</div></details>';
      }).join('');
      wireCounters();
      search.addEventListener('input', function () {
        var v = search.value.trim();
        $$('details.cat').forEach(function (d) {
          var hit = !v || d.dataset.name.indexOf(v) > -1 || d.textContent.indexOf(v) > -1;
          d.style.display = hit ? '' : 'none';
          if (v && hit) d.open = true;
        });
      });
    });
  }
  if (page === 'duas') {
    var dbox = $('#duas');
    getJSON('data/hisn.json').then(function (h) {
      var keys = Object.keys(h).filter(function (k) { return k.indexOf('دعاء') > -1 || k.indexOf('الدعاء') > -1 || k.indexOf('التعزية') > -1; });
      var mayyit = keys.filter(function (k) { return /الميت|القبر|التعزية|القبور|المصيبة/.test(k); });
      var other = keys.filter(function (k) { return mayyit.indexOf(k) < 0; });
      function block(title, list, prefix) {
        if (!list.length) return '';
        return '<h2 class="title">' + title + '</h2>' + list.map(function (k, i) {
          return '<details class="cat"><summary>' + esc(k) + '</summary><div class="body">' + dhikrHTML(h[k], prefix + i) + '</div></details>';
        }).join('');
      }
      dbox.innerHTML = block('أدعية للمتوفى وللتعزية', mayyit, 'm') + block('أدعية من الكتاب والسنة', other, 'd');
      wireCounters();
    });
  }

  /* ---------- names ---------- */
  if (page === 'names') {
    var g = $('#names');
    getJSON('data/names.json').then(function (list) {
      g.innerHTML = list.map(function (x, i) {
        return '<button class="name-card" type="button" data-i="' + i + '"><span class="idx">' + x.n + '</span><span class="nm">' + esc(x.name) + '</span><span class="mn">' + esc(x.meaning).slice(0, 70) + (x.meaning.length > 70 ? '…' : '') + '</span></button>';
      }).join('');
      $$('.name-card').forEach(function (b) {
        b.addEventListener('click', function () {
          var x = list[+b.dataset.i];
          $('#mTitle').textContent = x.name;
          $('#mMeaning').textContent = x.meaning;
          $('#mExplain').textContent = x.explain || '';
          $('#modal').classList.add('on');
        });
      });
    });
    $('#modal').addEventListener('click', function (e) { if (e.target.id === 'modal' || e.target.id === 'mClose') $('#modal').classList.remove('on'); });
  }

  /* ---------- prophets ---------- */
  if (page === 'prophets') {
    var list = $('#plist'), reader2 = $('#preader');
    var c = new URLSearchParams(location.search).get('c');
    if (!c) {
      getJSON('data/qisas/index.json').then(function (idx) {
        list.innerHTML = '<ul class="list">' + idx.map(function (ch) {
          return '<li><a href="prophets.html?c=' + ch.i + '"><span>' + esc(ch.t) + '</span><span class="meta">الجزء ' + ch.p + '</span></a></li>';
        }).join('') + '</ul>';
      });
    } else {
      list.style.display = 'none';
      getJSON('data/qisas/' + ('00' + c).slice(-3) + '.json').then(function (ch) {
        document.title = ch.title + ' — رفيق';
        var n = +c;
        reader2.innerHTML = '<div class="surah-head"><div class="name">' + esc(ch.title) + '</div><p class="note">من «قصص الأنبياء» لابن كثير — الجزء ' + (ch.part || '') + '</p></div>' +
          ch.paras.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') +
          '<div class="pager">' + (n > 1 ? '<a class="btn" href="prophets.html?c=' + (n - 1) + '">القصة السابقة</a>' : '') +
          '<a class="btn" href="prophets.html">فهرس القصص</a>' +
          (n < 85 ? '<a class="btn" href="prophets.html?c=' + (n + 1) + '">القصة التالية</a>' : '') + '</div>';
      });
    }
  }

  /* ---------- shaarawy ---------- */
  if (page === 'shaarawy') {
    var box2 = $('#sh');
    getJSON('data/elsharawy.json').then(function (d) {
      box2.innerHTML = '<div class="row" style="margin-bottom:12px"><input id="shsearch" type="search" placeholder="ابحث عن سورة" style="flex:1"></div>' +
        d.surahs.map(function (s, i) {
          var eps = s.eps.map(function (e) {
            var btns = [];
            if (e.mp3) btns.push('<button class="btn small" type="button" data-play="' + esc(e.mp3) + '" data-t="' + esc(s.name + ' — ' + e.title) + '">استماع</button>');
            if (e.pdf) btns.push('<a class="btn small" href="' + esc(e.pdf) + '" target="_blank" rel="noopener">PDF</a>');
            if (e.yt) btns.push('<a class="btn small" href="https://www.youtube.com/watch?v=' + esc(e.yt) + '" target="_blank" rel="noopener">فيديو</a>');
            return '<li><div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;padding:10px 12px;border-radius:12px;background:rgba(255,255,255,.035)"><span style="flex:1;min-width:180px">' + esc(e.title) + '</span><span class="row">' + btns.join('') + '</span></div></li>';
          }).join('');
          return '<details class="cat" data-name="' + esc(s.name) + '"><summary>' + s.n + '. ' + esc(s.name) + ' <span class="badge">' + s.eps.length + ' حلقة</span></summary><div class="body"><ul class="list">' + eps + '</ul></div></details>';
        }).join('') +
        (d.books && d.books.length ? '<h2 class="title">كتب ومجلدات PDF</h2>' + d.books.map(function (b) {
          var items = (b.items || []).map(function (it) {
            var u = it.pdf || it.url || '';
            if (u && u.indexOf('http') !== 0) u = 'https://elsharawy.com/' + u;
            return '<li><a href="' + esc(u) + '" target="_blank" rel="noopener"><span>' + esc(it.titleAr || it.title || '') + '</span><span class="meta">PDF</span></a></li>';
          }).join('');
          return '<details class="cat"><summary>' + esc(b.titleAr) + '</summary><div class="body"><ul class="list">' + items + '</ul></div></details>';
        }).join('') : '');
      $$('button[data-play]').forEach(function (b) { b.addEventListener('click', function () { play(b.dataset.t, b.dataset.play); }); });
      var ss = $('#shsearch');
      ss.addEventListener('input', function () {
        var v = ss.value.trim();
        $$('#sh details.cat').forEach(function (dd) { dd.style.display = !v || dd.dataset.name.indexOf(v) > -1 ? '' : 'none'; });
      });
    });
  }

  /* ---------- preachers ---------- */
  if (page === 'preachers') {
    var pb = $('#preach');
    getJSON('data/preachers.json').then(function (list) {
      pb.innerHTML = list.filter(function (p) { return p.videos.length; }).map(function (p) {
        var chline = p.channel ? '<p class="note" style="margin:-8px 0 12px">المصدر: ' + esc(p.channel) + ' على يوتيوب</p>' : '';
        return '<h2 class="title">' + esc(p.name) + '</h2>' + chline + '<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(240px,1fr))">' +
          p.videos.map(function (v) {
            var t = String(v.title).replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{2190}-\u{21FF}\u{2B00}-\u{2BFF}]/gu, '').replace(/\s+/g, ' ').trim();
            return '<div class="vid" data-id="' + esc(v.id) + '" data-title="' + esc(t) + '"><button class="thumb" type="button" style="position:absolute;inset:0;height:auto;background-image:url(https://i.ytimg.com/vi/' + esc(v.id) + '/mqdefault.jpg)"><span class="pl">▶</span><span class="cap">' + esc(t) + '</span></button></div>';
          }).join('') + '</div>';
      }).join('') + '<p class="note">الفيديوهات مضمّنة من يوتيوب كما هي من القنوات الرسمية، ولا يقوم الموقع بتحميلها أو إعادة رفعها.</p>';
      $$('.vid .thumb').forEach(function (b) {
        b.addEventListener('click', function () {
          var box = b.parentElement;
          box.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + box.dataset.id + '?autoplay=1&rel=0" title="' + esc(box.dataset.title) + '" allow="accelerometer;autoplay;encrypted-media;picture-in-picture" allowfullscreen loading="lazy"></iframe>';
        });
      });
    });
  }

  /* ---------- radio ---------- */
  if (page === 'radio') {
    var rb = $('#radios');
    getJSON('data/radio.json').then(function (list) {
      rb.innerHTML = '<ul class="list">' + list.map(function (s) {
        return '<li><button class="item" type="button" data-u="' + esc(s.url) + '" data-n="' + esc(s.name) + '"><span>' + esc(s.name) + '</span><span class="meta">▶ بث مباشر</span></button></li>';
      }).join('') + '</ul>';
      $$('#radios button[data-u]').forEach(function (b) { b.addEventListener('click', function () { play(b.dataset.n, b.dataset.u); }); });
    });
  }

  /* ---------- salah audio ---------- */
  if (page === 'salahaudio') {
    var sb = $('#tracks');
    getJSON('data/salah_audio.json').then(function (list) {
      sb.innerHTML = '<ul class="list">' + list.map(function (t) {
        return '<li><button class="item" type="button" data-u="' + esc(t.url) + '" data-n="' + esc(t.title) + '"><span>' + esc(t.title) + '</span><span class="meta">▶ استماع</span></button></li>';
      }).join('') + '</ul>';
      $$('#tracks button[data-u]').forEach(function (b) { b.addEventListener('click', function () { play(b.dataset.n, b.dataset.u); }); });
    });
  }
})();
