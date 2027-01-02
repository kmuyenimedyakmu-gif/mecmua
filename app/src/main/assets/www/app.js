/* Mecmua — uygulama. Tek sayfa; ekranlar adres çubuğundaki #/... yoluna göre çizilir.
   İçerik, yazarlar ve editör masası Supabase sunucusundadır. Okur içeriği ayrıca telefonda
   önbelleğe alınır, böylece internet yokken de son indirilen sayılar okunabilir. */
(function () {
  'use strict';

  var D = window.MECMUA_DATA;            // bölümler ve ilk açılış için örnek içerik
  var CFG = window.MECMUA_CONFIG;
  var app = document.getElementById('app');
  var KEY = 'mecmua.v2', CKEY = 'mecmua.icerik.v2';

  var sb = window.supabase.createClient(CFG.url, CFG.key, {
    auth: { flowType: 'implicit', detectSessionInUrl: false, persistSession: true, autoRefreshToken: true, storageKey: 'mecmua-oturum' }
  });

  // ------------------------------------------------------------------ yerel ayarlar
  function defaults() {
    return { onboarded: false, saved: [], follows: [], history: [],
      recent: ['yavaş sinema', 'kampüs radyosu', 'Elif Yılmaz'], textSize: 0, notif: false,
      deskFilter: 'hepsi', writerTab: 'hepsi', loginEmail: '' };
  }
  var S;
  try { S = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { S = null; }
  if (!S) S = defaults();
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* dolu */ } }
  function applyTextSize() {
    document.documentElement.classList.remove('ts-1', 'ts-2');
    if (S.textSize) document.documentElement.classList.add('ts-' + S.textSize);
  }
  applyTextSize();

  // ------------------------------------------------------------------ içerik (okur)
  var C;
  function sampleContent() {
    return { authors: D.authors, articles: D.articles, issues: D.issues, columnists: D.columnists, from: 'ornek' };
  }
  try { C = JSON.parse(localStorage.getItem(CKEY) || 'null'); } catch (e) { C = null; }
  if (!C || !C.issues || !C.issues.length) C = sampleContent();

  function loadContent() {
    return Promise.all([
      sb.from('authors').select('*'),
      sb.from('issues').select('*').order('no', { ascending: false }),
      sb.from('articles').select('*')
    ]).then(function (r) {
      for (var i = 0; i < r.length; i++) if (r[i].error) throw r[i].error;
      var authors = {}, cols = [], articles = {};
      r[0].data.forEach(function (a) {
        authors[a.id] = { name: a.name, column: a.column_name, img: a.img, cls: a.class_info, bio: a.bio, short: a.short };
        if (a.columnist_order != null) cols.push([a.columnist_order, a.id]);
      });
      cols.sort(function (x, y) { return x[0] - y[0]; });
      r[2].data.forEach(function (a) {
        articles[a.id] = { id: a.id, section: a.section, issue: a.issue, date: a.date_label, author: a.author, mins: a.mins,
          title: a.title, dek: a.dek, img: a.img, imgCap: a.img_cap, credit: a.credit, body: a.body, html: a.html, cartoon: a.cartoon };
      });
      var issues = r[1].data.map(function (i) {
        return { no: i.no, date: i.date_label, title: i.title, cover: i.cover, lead: i.lead, items: i.items || [], cartoon: i.cartoon,
          more: i.more || [], brief: i.brief || [], contents: i.contents || [], layers: i.layers || null };
      });
      if (!issues.length) return false;
      var next = { authors: authors, articles: articles, issues: issues, columnists: cols.map(function (c) { return c[1]; }), from: 'sunucu' };
      var changed = JSON.stringify(next) !== JSON.stringify(C);
      C = next;
      try { localStorage.setItem(CKEY, JSON.stringify(C)); } catch (e) { /* dolu */ }
      return changed;
    });
  }

  // ------------------------------------------------------------------ oturum
  var ME = { user: null, profile: null, ready: false };
  function role() { return ME.profile ? ME.profile.role : null; }
  function isWriter() { return role() === 'yazar' || role() === 'editor'; }
  function isEditor() { return role() === 'editor'; }
  function loadProfile() {
    return sb.auth.getSession().then(function (r) {
      var s = r.data && r.data.session;
      ME.user = s ? s.user : null;
      if (!ME.user) { ME.profile = null; ME.ready = true; return; }
      return sb.from('profiles').select('*').eq('id', ME.user.id).maybeSingle().then(function (p) {
        // bağlantı hatasında eldeki profil kalsın; editör bir an aday gibi görünmesin
        if (!(p.error && ME.profile && ME.profile.id === ME.user.id)) ME.profile = p.data || { id: ME.user.id, email: ME.user.email, role: 'aday' };
        ME.ready = true;
      });
    });
  }
  sb.auth.onAuthStateChange(function (ev) {
    if (ev === 'SIGNED_IN' || ev === 'SIGNED_OUT' || ev === 'USER_UPDATED') {
      loadProfile().then(function () { W = {}; render(false); });
    }
  });
  // e-postadaki bağlantıyla dönüş (Android: mecmua://giris#access_token=...)
  window.mecmuaAuthCallback = function (url) {
    var frag = (url.split('#')[1] || url.split('?')[1] || '');
    var p = {}; frag.split('&').forEach(function (kv) { var a = kv.split('='); if (a[0]) p[a[0]] = decodeURIComponent((a[1] || '').replace(/\+/g, ' ')); });
    if (p.error_description) { toast('Giriş bağlantısı geçersiz: ' + p.error_description); return; }
    if (!p.access_token || !p.refresh_token) return;
    sb.auth.setSession({ access_token: p.access_token, refresh_token: p.refresh_token }).then(function (r) {
      if (r.error) { toast('Giriş tamamlanamadı: ' + r.error.message); return; }
      toast('Giriş yapıldı.'); afterLogin();
    });
  };

  // ------------------------------------------------------------------ yazar/editör verisi (bellekte)
  var W = {};          // items, desk, people
  var loading = {}, retryAt = {}, stale = {};
  function markStale() { for (var i = 0; i < arguments.length; i++) stale[arguments[i]] = true; }
  function need(key, loader) {
    if (W[key] !== undefined) {
      if (stale[key] && !loading[key]) {
        stale[key] = false; loading[key] = true;
        loader().then(function (v) { W[key] = v; loading[key] = false; render(false); })
          .catch(function () { loading[key] = false; });
      }
      return true;
    }
    if (!loading[key] && !(retryAt[key] > Date.now())) {
      loading[key] = true;
      loader().then(function (v) { W[key] = v; loading[key] = false; render(false); })
        .catch(function (e) { loading[key] = false; retryAt[key] = Date.now() + 8000; toast(errText(e)); });
    }
    return false;
  }
  function errText(e) {
    var m = (e && (e.message || e.error_description)) || String(e);
    if (/Failed to fetch|NetworkError|network/i.test(m)) return 'İnternet bağlantısı yok gibi görünüyor.';
    return 'Bir sorun oldu: ' + m;
  }
  function q(res) { if (res.error) throw res.error; return res.data; }
  var ITEM_COLS = '*, profiles(full_name, email, class_info, img)';
  function loadMyItems() {
    return sb.from('items').select(ITEM_COLS).eq('author_id', ME.user.id).order('edited_at', { ascending: false }).then(q).then(indexItems);
  }
  function loadDeskItems() {
    return sb.from('items').select(ITEM_COLS).in('status', ['editorde', 'incelemede', 'onaylandi', 'duzeltme', 'taslak'])
      .order('edited_at', { ascending: false }).then(q).then(indexItems);
  }
  function indexItems(rows) { var m = { order: [] }; rows.forEach(function (r) { m[r.id] = r; m.order.push(r.id); }); return m; }
  function loadItem(id) { return sb.from('items').select(ITEM_COLS).eq('id', id).maybeSingle().then(q); }
  function loadDesk() { return sb.from('desk').select('*').eq('id', 1).maybeSingle().then(q); }
  function loadPeople() { return sb.from('profiles').select('*').in('role', ['aday', 'yazar']).order('created_at', { ascending: false }).then(q); }
  // Bekleyen yazar başvuruları: editör hangi sayfada olursa olsun sayısını görsün
  function applicants() { return (W.people || []).filter(function (p) { return p.role === 'aday' && p.full_name; }); }
  function unfinished() { return (W.people || []).filter(function (p) { return p.role === 'aday' && !p.full_name; }); }
  var peopleAt = 0;
  function watchPeople(force) {
    if (!isEditor() || loading.people || retryAt.people > Date.now()) return;
    if (!force && W.people !== undefined) return;
    if (Date.now() - peopleAt < 15000 && W.people !== undefined) return;
    loading.people = true;
    loadPeople().then(function (v) {
      var before = applicants().length, same = JSON.stringify(W.people) === JSON.stringify(v), r = route();
      W.people = v; loading.people = false; peopleAt = Date.now();
      if (same) return;
      if (/^(yaz|profil|editor)$/.test(r[0]) && !r[1]) render(false);
      else if (before !== applicants().length) $all('.nav a[data-tab="/profil"]').forEach(function (a) { a.innerHTML = tabInner('profil', 'Profil'); });
    }).catch(function () { loading.people = false; retryAt.people = Date.now() + 8000; });
  }
  function cachedItem(id) {
    var key = 'item:' + id;
    if (W[key] !== undefined) return W[key];
    need(key, function () { return loadItem(id); });
    return undefined;
  }
  // Bellekteki yazı nesnesi tek kalır: düzenleyici aynı nesneye yazar, sunucu yanıtı onun üstüne işlenir.
  function setItem(row, onlyServerFields) {
    var cur = W['item:' + row.id];
    if (cur) {
      if (onlyServerFields) {
        ['status', 'sent_at', 'edited_at', 'comments', 'resolved', 'editor_note', 'issue', 'article_id', 'profiles', 'cartoon'].forEach(function (k) { if (k in row) cur[k] = row[k]; });
      } else { Object.assign(cur, row); }
      row = cur;
    }
    W['item:' + row.id] = row;
    ['mine', 'desk'].forEach(function (k) { if (W[k] && W[k][row.id]) W[k][row.id] = row; });
  }
  function isEmptyDraft(it) { return it && it.status === 'taslak' && !(it.title || '').trim() && !(it.dek || '').trim() && !it.img && !words(it.html); }
  function itemName(it) { return (it.profiles && (it.profiles.full_name || it.profiles.email)) || 'Yazar'; }

  // ------------------------------------------------------------------ yardımcılar
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function sec(slug) { return D.sections.filter(function (s) { return s.slug === slug; })[0] || D.sections[0]; }
  function author(id) { return C.authors[id] || { name: 'Mecmua yazarı', cls: '', bio: '', short: '' }; }
  function issues() { return C.issues; }
  function currentIssue() { return C.issues[0]; }
  function issueByNo(n) { return C.issues.filter(function (i) { return String(i.no) === String(n); })[0]; }
  function art(id) { var a = C.articles[id]; if (a && !a.id) a.id = id; return a; }
  function allArticles() {
    var out = [];
    issues().forEach(function (iss) { (iss.contents || []).forEach(function (c) { var a = art(c[1]); if (a) out.push(a); }); });
    return out;
  }
  function trUpper(s) { return String(s).toLocaleUpperCase('tr-TR'); }
  function trLower(s) { return String(s).toLocaleLowerCase('tr-TR'); }
  var MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  function fmtDate(iso) { if (!iso) return '—'; var d = new Date(iso); return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear(); }
  function fmtStamp(iso) {
    if (!iso) return '—'; var d = new Date(iso);
    return d.getDate() + ' ' + MONTHS[d.getMonth()] + ', ' + ('0' + d.getHours()).slice(-2) + '.' + ('0' + d.getMinutes()).slice(-2);
  }
  function fmtDay(ymd) { if (!ymd) return ''; var p = String(ymd).split('-'); return (+p[2]) + ' ' + MONTHS[+p[1] - 1] + ' ' + p[0]; }
  function fmtInt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function words(html) {
    var t = document.createElement('div'); t.innerHTML = html || '';
    var s = (t.textContent || '').trim(); return s ? s.split(/\s+/).length : 0;
  }
  function minutes(n) { return Math.max(1, Math.round(n / 200)); }
  var toastTimer;
  function toast(msg) {
    var t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove('show'); }, 3000);
  }
  function busy(btn, on) { if (!btn) return; btn.disabled = !!on; btn.style.opacity = on ? '.5' : ''; }

  // ------------------------------------------------------------------ simgeler
  var WEB = 'https://kmuyenimedyakmu-gif.github.io/mecmua/';
  var APK = 'https://github.com/kmuyenimedyakmu-gif/mecmua/releases/download/son-surum/Mecmua.apk';
  var IN_APP = !!window.AndroidMecmua;
  var IOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  var STANDALONE = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
  var I = {
    kapak: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M4 5h13v14H6a2 2 0 0 1-2-2z"/><path d="M17 9h3v8a2 2 0 0 1-2 2"/><path d="M7 9h7M7 12h7M7 15h4"/></svg>',
    bolumler: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6h1M4 12h1M4 18h1"/></svg>',
    arsiv: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><rect x="3" y="4" width="18" height="5"/><path d="M5 9v11h14V9"/><path d="M10 13h4"/></svg>',
    yaz: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M15 4l5 5L9 20H4v-5z"/><path d="M13 6l5 5"/></svg>',
    profil: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="8" r="4"/><path d="M4 20c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
    ara: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>',
    geri: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12H5M11 6l-6 6 6 6"/></svg>',
    kaydet: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M6 3h12v18l-6-4-6 4z"/></svg>',
    kaydetDolu: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M6 3h12v18l-6-4-6 4z"/></svg>',
    paylas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 15V3M7 8l5-5 5 5"/><path d="M5 12v8h14v-8"/></svg>',
    ileri: '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
    disari: '<svg class="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17L17 7M9 7h8v8"/></svg>',
    tik: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7"/></svg>',
    resim: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="5" width="18" height="14"/><circle cx="9" cy="10" r="1.6"/><path d="M4 18l5-5 4 4 3-3 4 4"/></svg>'
  };

  // ------------------------------------------------------------------ gezinme
  var depth = 0, navigating = false, scrollMemo = {};
  function go(path) { navigating = true; depth++; location.hash = '#' + path; }
  function replace(path) { navigating = true; location.replace('#' + path); }
  function back(fallback) { if (depth > 0) history.back(); else replace(fallback || '/'); }
  window.addEventListener('hashchange', function () {
    if (!navigating) depth = Math.max(0, depth - 1);
    var wasNav = navigating; navigating = false;
    render(wasNav);
  });
  window.addEventListener('scroll', function () { scrollMemo[location.hash] = window.scrollY; }, { passive: true });
  function route() { return location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent); }

  function topbar(title, opts) {
    opts = opts || {};
    return '<header class="topbar">' +
      (opts.back ? '<button class="icon-btn" data-act="back" data-fb="' + esc(opts.back) + '" aria-label="Geri">' + I.geri + '</button>' : '') +
      '<h1 class="tb-title' + (opts.sans ? ' sans' : '') + '">' + esc(title) + '</h1>' +
      (opts.right || '') + (opts.progress ? '<div class="progress" id="progress"></div>' : '') + '</header>';
  }
  function searchBtn() { return '<a class="icon-btn" href="#/ara" data-go="/ara" aria-label="Ara">' + I.ara + '</a>'; }
  function tabInner(key, label) {
    var n = key === 'profil' && isEditor() ? applicants().length : 0;
    return I[key] + (n ? '<b class="nav-n" aria-label="' + n + ' yazar başvurusu bekliyor">' + n + '</b>' : '') + '<span>' + label + '</span>';
  }
  function nav(active) {
    watchPeople();
    var tabs = [['kapak', '/', 'Kapak'], ['bolumler', '/bolumler', 'Bölümler'], ['arsiv', '/arsiv', 'Arşiv'], ['yaz', '/yaz', 'Yaz'], ['profil', '/profil', 'Profil']];
    return '<nav class="nav">' + tabs.map(function (t) {
      return '<a href="#' + t[1] + '" data-tab="' + t[1] + '" class="' + (active === t[0] ? 'on' : '') + '">' + tabInner(t[0], t[2]) + '</a>';
    }).join('') + '</nav>';
  }
  // yazar fotoğrafı; fotoğraf yoksa baş harf yerine sade bir siluet
  var SILUET = '<svg viewBox="0 0 24 24" width="58%" height="58%" fill="currentColor" aria-hidden="true"><circle cx="12" cy="8.4" r="4.3"/><path d="M3.4 21.5c.8-4.6 4.3-7.4 8.6-7.4s7.8 2.8 8.6 7.4z"/></svg>';
  function face(img, size) {
    var cls = 'avatar' + (size ? ' s' + size : '');
    if (img && /^(img\/|https:\/\/[a-z0-9]+\.supabase\.co\/storage\/|https:\/\/kmuyenimedyakmu-gif\.github\.io\/mecmua\/img\/)/i.test(img)) return '<img class="' + cls + '" src="' + esc(img) + '" alt="">';
    return '<span class="' + cls + ' bos">' + SILUET + '</span>';
  }
  function avatar(id, size, imgOverride) {
    var a = C.authors[id];
    return face((a && a.img) || imgOverride, size);
  }
  function myImg() { return ME.profile && ME.profile.img; }
  function loadingBox(text) { return '<div class="empty mt16"><p class="ui14 muted" style="margin:0">' + esc(text || 'Yükleniyor…') + '</p></div>'; }

  // ------------------------------------------------------------------ yazı gövdesi
  function blocksToHtml(body) {
    return (body || []).map(function (b) {
      if (b.indexOf('## ') === 0) return '<h3>' + esc(b.slice(3)) + '</h3>';
      if (b.indexOf('> ') === 0) return '<blockquote>' + esc(b.slice(2)) + '</blockquote>';
      if (b.indexOf('!img|') === 0) { var p = b.split('|'); return '<figure><img src="' + esc(p[1]) + '" alt=""><figcaption>' + esc(p[2] || '') + '</figcaption></figure>'; }
      return '<p>' + esc(b) + '</p>';
    }).join('');
  }
  var ALLOWED = { P: 1, H3: 1, B: 1, STRONG: 1, I: 1, EM: 1, BLOCKQUOTE: 1, A: 1, FIGURE: 1, FIGCAPTION: 1, IMG: 1, BR: 1 };
  var IMG_OK = /^(data:image\/|img\/|https:\/\/[a-z0-9]+\.supabase\.co\/storage\/|https:\/\/kmuyenimedyakmu-gif\.github\.io\/mecmua\/img\/)/i;
  function sanitize(html) {
    var tpl = document.createElement('template'); tpl.innerHTML = html || '';
    $all('*', tpl.content).reverse().forEach(function (el) {
      var tag = el.tagName;
      if (tag === 'DIV' || tag === 'H1' || tag === 'H2' || tag === 'H4') {
        var rep = document.createElement(tag === 'DIV' ? 'P' : 'H3');
        while (el.firstChild) rep.appendChild(el.firstChild);
        el.parentNode.replaceChild(rep, el); el = rep; tag = rep.tagName;
      }
      if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'IFRAME' || tag === 'OBJECT') { el.remove(); return; }
      if (!ALLOWED[tag]) { var parent = el.parentNode; while (el.firstChild) parent.insertBefore(el.firstChild, el); parent.removeChild(el); return; }
      Array.prototype.slice.call(el.attributes).forEach(function (at) {
        var ok = (tag === 'A' && at.name === 'href' && /^https?:\/\//i.test(at.value)) || (tag === 'IMG' && at.name === 'src' && IMG_OK.test(at.value));
        if (!ok) el.removeAttribute(at.name);
      });
      if (tag === 'IMG' && !el.getAttribute('src')) el.remove();
    });
    return tpl.innerHTML;
  }
  function articleHtml(a) { return a.html != null && a.html !== '' ? sanitize(a.html) : blocksToHtml(a.body); }
  function addEndmark(root) {
    var ps = $all(':scope > p', root); var last = ps[ps.length - 1];
    if (last) last.insertAdjacentHTML('beforeend', '<span class="endmark">■</span>');
  }

  // ------------------------------------------------------------------ ortak parçalar
  function articleRow(a, opts) {
    opts = opts || {};
    var s = sec(a.section);
    return '<a class="item" href="#/yazi/' + a.id + '" data-go="/yazi/' + a.id + '">' +
      (opts.num ? '<span class="num">' + esc(opts.num) + '</span>' : '') +
      '<div class="grow gap4"><div class="label">' + esc(opts.label || s.label) + '</div>' +
      '<h3 class="h18">' + esc(a.title) + '</h3>' +
      '<div class="meta">' + (opts.meta || ('Yazan: ' + esc(author(a.author).name))) + '</div></div>' +
      (opts.thumb && a.img ? '<img class="thumb" src="' + esc(a.img) + '" alt="">' : '') + '</a>';
  }
  function byline(a, extra) {
    var name = a.authorName || author(a.author).name;
    return '<div class="row mt16">' + avatar(a.author, 48, a.authorImg) + '<div class="grow"><div class="ui14" style="font-weight:500">' +
      (a.cartoon ? 'Çizen: ' : 'Yazan: ') + esc(name) + '</div><div class="meta">' + esc(extra || (a.date + ' · ' + a.mins + ' dk okuma')) + '</div></div></div>';
  }
  function emptyBox(title, text) {
    return '<div class="empty"><div class="h20">' + esc(title) + '</div><p class="muted ui14" style="margin:6px 0 0">' + esc(text) + '</p></div>';
  }

  // ================================================================== OKUR EKRANLARI
  function vSplash() {
    return '<div class="splash"><div class="dot"></div><div class="masthead">Mecmua</div>' +
      '<p class="dek sm mt12" style="max-width:240px">Öğrencilerin kaleminden, haftanın hikâyeleri</p>' +
      '<div class="foot label">Haftalık öğrenci dergisi</div></div>';
  }
  function vWelcome() {
    return '<div class="screen pad" style="padding-top:28px">' +
      '<div class="masthead" style="font-size:40px">Mecmua</div><div class="label mt8">Yeni Medya ve İletişim</div>' +
      '<hr class="rule mt16"><img class="mt24" src="img/bench.jpg" alt="" style="width:100%;aspect-ratio:3/2;object-fit:cover">' +
      '<h1 class="h24 mt24">Mecmua’ya hoş geldin</h1><p class="dek sm mt8">Kampüsten hayata, her hafta öğrencilerin yazdığı yeni hikâyeler.</p>' +
      '<div class="gap12 mt24"><button class="btn primary block" data-act="asReader">Okur olarak devam et</button>' +
      '<button class="btn outline block" data-act="toLogin">Yazar girişi (üniversite e-postası)</button></div></div>';
  }

  // ------------------------------------------------------------------ paralaks kapak
  // Kapak katmanları (gökyüzü, tepeler, açık dergi) derginin sabit kimliği; içerik o haftanın sayısından gelir.
  function pxSec(a) { return sec(a.section); }
  function pxImg(a) { return (a && a.img) || (a ? pxSec(a).img : ''); }
  function pxLive(cls, label) {
    return '<button type="button" class="' + cls + ' px-fm" data-act="radio" aria-pressed="' + (RD.state !== 'off') + '">' +
      (cls === 'px-live' ? '<b></b>' : '') + '<span class="fml">' + esc(pxFmLabel(cls, RD.state)) + '</span></button>';
  }
  function pxFmLabel(cls, st) {
    var t = st === 'on' ? 'Duraklat' : st === 'loading' ? 'Bağlanıyor…' : (cls === 'px-live' ? 'Dinle' : 'Canlı yayını dinle');
    return cls === 'px-live' ? 'Yeni Medya FM · ' + t : t;
  }
  // Sayıya özel kapak katmanları; listede olmayan sayılar derginin sabit kapağını kullanır.
  var PXL = {
    std: { sky: 'img/px/sky.webp', mid: 'img/px/hills.webp', front: 'img/px/book.webp',
      alt: 'Açık bir derginin sayfaları kuşlara dönüşüp ay ışığında tepedeki radyo kulesine doğru uçuyor' },
    14: { cls: 'px-dune', sky: 'img/s14/sky.webp', mid: 'img/s14/dunes.webp', front: 'img/s14/walker.webp',
      alt: 'İki aylı bir çöl göğü altında kum tepesinin sırtında yürüyen pelerinli bir yolcu, arkasında bir deve kervanı ve önünde kumun altında bir şeyin kıpırdadığını gösteren dev halkalar' }
  };
  // Kapak katmanları önce sunucudaki sayı kaydından (issues.layers) gelir; böylece yeni sayının
  // kapağı uygulama yeniden kurulmadan görünür. Kayıt yoksa yukarıdaki listeye, o da yoksa sabit kapağa düşer.
  var PX_SRC = /^(img\/|https:\/\/)/i, PX_VAL = /^[-0-9a-z%.,()\s+*\/]{1,60}$/i;
  function pxLayers(iss) {
    var L = iss.layers;
    if (L && PX_SRC.test(L.sky || '') && PX_SRC.test(L.mid || '') && PX_SRC.test(L.front || '')) return L;
    return PXL[iss.no] || PXL.std;
  }
  function pxBox(w, b) {
    var o = {};
    if (w && PX_VAL.test(w)) { o.width = w; o['margin-left'] = 'calc(' + w + ' / -2)'; }
    if (b && PX_VAL.test(b)) o.bottom = b;
    return o;
  }
  function pxCss(o) {
    var r = Object.keys(o).filter(function (k) { return o[k] && PX_VAL.test(o[k]); }).map(function (k) { return k + ':' + o[k]; });
    return r.length ? ' style="' + r.join(';') + '"' : '';
  }
  function vCover() {
    var iss = currentIssue(); if (!iss) return notFound();
    var lead = art(iss.lead);
    var contents = (iss.contents && iss.contents.length) ? iss.contents :
      [iss.lead].concat(iss.items || [], iss.cartoon ? [iss.cartoon] : [], iss.more || []).map(function (id, k) { return [String(4 + k * 6).padStart(2, '0'), id]; });
    var list = contents.map(function (c) { return art(c[1]); }).filter(Boolean);
    var of = function (slug) { return list.filter(function (a) { return a.section === slug && !a.cartoon; }); };
    var news = of('haber'), kose = of('kose'), rop = of('roportaj')[0], kitap = of('kitap')[0];
    var link = function (a) { return 'href="#/yazi/' + a.id + '" data-go="/yazi/' + a.id + '"'; };

    var h = '<div class="px" id="px">';
    // üst çubuk
    h += '<header class="px-hd" id="pxhd"><div class="bar"><a class="logo" href="#/" data-act="pxTop">Mecmua</a>' +
      '<nav aria-label="Bu sayı"><a href="#pxidx" data-act="pxTo" data-id="pxidx">Bu sayıda</a>' +
      (news.length ? '<a href="#pxhaber" data-act="pxTo" data-id="pxhaber">Haberler</a>' : '') +
      (kose.length ? '<a href="#pxkose" data-act="pxTo" data-id="pxkose">Köşe yazıları</a>' : '') +
      (rop ? '<a href="#pxrop" data-act="pxTo" data-id="pxrop">Röportaj</a>' : '') +
      (kitap ? '<a href="#pxkitap" data-act="pxTo" data-id="pxkitap">Kitap</a>' : '') + '</nav>' +
      '<a class="icon-btn" href="#/ara" data-go="/ara" aria-label="Ara">' + I.ara + '</a>' + pxLive('px-live') + '</div></header>';
    // kapak
    var LY = pxLayers(iss), sinema = window.MecmuaSinema && MecmuaSinema.uygun(LY);
    h += sinema ? MecmuaSinema.html(LY, iss, esc) : '<section class="px-hero' + (LY.cls ? ' ' + LY.cls : '') + '" id="pxhero" aria-label="Kapak, Sayı ' + iss.no + '">' +
      '<div class="ly l-sky"><div class="in"><img src="' + esc(LY.sky) + '" alt=""' + pxCss({ 'object-position': LY.sky_pos }) + '></div></div>' +
      '<div class="ly l-hills"' + pxCss(pxBox(LY.mid_w, LY.mid_b)) + '><div class="in"><img src="' + esc(LY.mid) + '" alt=""></div></div>' +
      '<div class="ly l-book"' + pxCss(pxBox(LY.front_w, LY.front_b)) + '><div class="in"><img src="' + esc(LY.front) + '" alt="' + esc(LY.alt || '') + '"></div></div>' +
      '<div class="h-title"><h1>Mecmua</h1><div class="h-meta"><span><b>Sayı ' + iss.no + '</b> · ' + esc(iss.date) + '</span>' +
      '<span>' + esc(iss.title || 'Yeni Medya öğrencilerinin haftalık dergisi') + '</span></div></div>' +
      '<div class="cue"><span>Sayfayı çevirin</span><i></i></div><div class="h-iris"></div></section>';
    // bu sayıda
    h += '<section class="band" id="pxidx" style="padding-top:clamp(40px,5vw,72px)"><div class="wrap"><div class="idx-top">' +
      '<h2 class="rv"><span>Bu <em>sayıda</em></span></h2>' +
      (lead ? '<p class="lead">' + esc(lead.title) + (lead.dek ? '. ' + esc(lead.dek) : '') + '</p>' : '') + '</div><ul class="idx">' +
      list.map(function (a) {
        return '<li><a ' + link(a) + ' data-pic="' + esc(pxImg(a)) + '"><span class="s">' + (a.id === iss.lead ? 'Kapak konusu' : esc(pxSec(a).name)) + '</span>' +
          '<span class="t">' + esc(a.title) + '</span><span class="a">' + (a.cartoon ? 'Çizen: ' : '') + esc(author(a.author).name) + '</span></a></li>';
      }).join('') + '</ul>' +
      '<p class="small" style="margin-top:16px"><a href="#/sayi/' + iss.no + '" data-go="/sayi/' + iss.no + '">Sayı ' + iss.no + ' içindekiler</a></p></div></section>' +
      '<div class="px-peek" id="pxpeek" aria-hidden="true"><img alt="" id="pxpeekimg"></div>';
    // Yeni Medya FM
    var mqTxt = '<span>Yeni Medya FM<i>●</i>Online Radyo<i>●</i>Okurken dinleyin<i>●</i></span>';
    h += '<section class="px-radio" aria-label="Yeni Medya FM"><div class="mq" aria-hidden="true"><div id="pxmq">' + mqTxt + mqTxt + '</div></div>' +
      '<div class="rrow"><div class="eq" aria-hidden="true">' +
      Array.apply(null, Array(14)).map(function (_, i) { return '<i style="height:' + (16 + ((i * 37) % 24)) + 'px;animation-delay:' + (-(i * .13)).toFixed(2) + 's"></i>'; }).join('') +
      '</div><p>Bilinmeyen güzel şarkılar, tür tür jenerikler ve hafta sonları Kültür Sanat Konuşmaları. Mecmua’yı okurken arka planda açık kalsın.</p>' +
      pxLive('go') + '</div></section>';
    // haberler
    if (news.length) {
      h += '<section class="band" id="pxhaber"><div class="wrap"><div class="head"><h2 class="rv"><span>Haberler</span></h2><span>Kampüsten ve bölümden</span></div>' +
        '<div class="news">' + news.slice(0, 3).map(function (a) {
          return '<a class="card" ' + link(a) + '><div class="pic"><img src="' + esc(pxImg(a)) + '" alt="" loading="lazy"></div>' +
            '<h3>' + esc(a.title) + '</h3><p>' + esc(a.dek || '') + '</p><span class="by">' + esc(author(a.author).name) + ' · ' + a.mins + ' dk</span></a>';
        }).join('') + '</div></div></section>';
    }
    // köşe yazıları
    if (kose.length) {
      h += '<section class="px-kose" id="pxkose" aria-label="Köşe yazıları"><div class="ktrack" id="pxtrack">' +
        '<div class="kp intro"><h2 class="rv"><span>Köşe yazıları</span></h2><p>Her hafta birkaç kalem. Gündelik hayata kısa, keskin, kişisel bakışlar.</p></div>' +
        kose.map(function (a) {
          var au = author(a.author);
          return '<div class="kp"><div class="who">' + avatar(a.author) + '<div>' + esc(au.name) + '<span>' + esc(au.column || pxSec(a).name) + '</span></div></div>' +
            '<div><h3>' + esc(a.title) + '</h3><p>' + esc(a.dek || '') + '</p><a class="ol" ' + link(a) + '>Yazıyı oku</a></div></div>';
        }).join('') + '</div></section>';
    }
    // röportaj
    if (rop) {
      var heads = [], body = rop.body || [];
      if (!(rop.html && rop.html !== '')) {
        body.forEach(function (b, k) {
          if (b.indexOf('## ') === 0) { var nx = body.slice(k + 1).filter(function (x) { return !/^(## |> |!img\|)/.test(x); })[0] || ''; heads.push([b.slice(3), nx]); }
        });
      } else {
        var tmp = document.createElement('div'); tmp.innerHTML = sanitize(rop.html);
        $all('h3', tmp).forEach(function (el) { var n = el.nextElementSibling; heads.push([el.textContent, n && n.tagName === 'P' ? n.textContent : '']); });
      }
      var clip = function (t) { t = String(t || ''); return t.length > 180 ? t.slice(0, 177).replace(/\s+\S*$/, '') + '…' : t; };
      var ri = pxImg(rop);
      h += '<section class="band" id="pxrop"><div class="wrap rop-grid"><div><div class="stick"><div class="stack">' +
        '<img class="bw" src="' + esc(ri) + '" alt=""><img class="col" id="pxcol" src="' + esc(ri) + '" alt="' + esc(rop.imgCap || '') + '"></div></div></div>' +
        '<div class="facets"><p class="eyebrow">Röportaj · ' + esc(author(rop.author).name) + '</p><h2 class="rv"><span>' + esc(rop.title) + '</span></h2>' +
        '<p class="lead">' + esc(rop.dek || '') + '</p>' +
        heads.slice(0, 4).map(function (x) { return '<div class="fc"><h3>' + esc(x[0]) + '</h3><p>' + esc(clip(x[1])) + '</p></div>'; }).join('') +
        '<div class="fc"><a class="pbtn" ' + link(rop) + '>Söyleşiyi oku</a></div></div></div></section>';
    }
    // kitap
    if (kitap) {
      h += '<section class="band px-kitap" id="pxkitap"><div class="wrap grid"><div class="mpic"><img id="pxmimg" src="' + esc(pxImg(kitap)) + '" alt="' + esc(kitap.imgCap || '') + '"></div>' +
        '<div><p class="eyebrow">Kitap · her sayının son sayfası</p><h2 class="rv"><span>' + esc(kitap.title) + '</span></h2>' +
        (kitap.dek ? '<p class="bk">' + esc(kitap.dek) + '</p>' : '') +
        '<p>' + esc(author(kitap.author).name) + ' · ' + kitap.mins + ' dk okuma</p><a class="pbtn" ' + link(kitap) + '>Değerlendirmeyi oku</a></div></div></section>';
    }
    // karikatür ve kısa kısa
    var c = art(iss.cartoon), br = iss.brief || [];
    if (c || br.length) {
      h += '<section class="band" style="padding-bottom:0"><div class="wrap duo">' +
        (c ? '<div><h2 class="rv"><span>Haftanın karikatürü</span></h2><a ' + link(c) + '>' + (c.img ? '<img src="' + esc(c.img) + '" alt="" loading="lazy">' : '') +
          '<p class="cap">' + esc(c.imgCap || c.title) + '</p><span class="by">Çizim: ' + esc(author(c.author).name) + '</span></a></div>' : '<div></div>') +
        (br.length ? '<div><h2 class="rv"><span>Kampüsten kısa kısa</span></h2><div class="brief">' + br.map(function (b) {
          return '<div><b>' + esc(b[0]) + '</b><span>' + esc(b[1]) + '</span></div>'; }).join('') + '</div></div>' : '') + '</div></section>';
    }
    // önceki sayılar
    var past = issues().slice(1);
    if (past.length) {
      h += '<section class="band" id="pxsayilar"><div class="wrap"><div class="head"><h2 class="rv"><span>Önceki sayılar</span></h2>' +
        '<div class="anav"><button data-act="pxArch" data-id="-1" aria-label="Önceki">←</button><button data-act="pxArch" data-id="1" aria-label="Sonraki">→</button></div></div>' +
        '<div class="arch" id="pxarch">' + past.map(function (i) {
          return '<a class="iss" href="#/sayi/' + i.no + '" data-go="/sayi/' + i.no + '"><div class="cv" style="background-image:url(\'' + esc(i.cover) + '\')"><b>Mecmua</b><span>Sayı ' + i.no + ' · ' + esc(i.date) + '</span></div><p>' + esc(i.title) + '</p></a>';
        }).join('') + '</div><p class="small" style="margin-top:14px"><a href="#/arsiv" data-go="/arsiv">Bütün arşiv</a></p></div></section>';
    }
    // alt bilgi
    h += '<footer class="px-foot"><div class="fgrid"><p>Karamanoğlu Mehmetbey Üniversitesi Yeni Medya ve İletişim Bölümü öğrencilerinin haftalık dergisi. Haber, köşe yazısı, söyleşi ve kitap. Yazarlar editör onayıyla katılır.</p>' +
      '<div><h3>Dergi</h3><ul><li><a href="#/bolumler" data-go="/bolumler">Bölümler</a></li><li><a href="#/arsiv" data-go="/arsiv">Arşiv</a></li><li><a href="#/ara" data-go="/ara">Arama</a></li></ul></div>' +
      '<div><h3>Dinle ve yaz</h3><ul><li><a href="#pxhero" data-act="radio">Yeni Medya FM</a></li><li><a href="#/yaz" data-go="/yaz">Yazar olmak</a></li><li><a href="#/profil" data-go="/profil">Profil</a></li></ul></div></div>' +
      '<div class="big" id="pxbig">Mecmua<em>.</em></div></footer>';
    return h + '</div>' + nav('kapak');
  }

  // ------------------------------------------------------------------ paralaks hareketleri
  var PX = { ctx: null, ac: null, intro: false };
  function pxCleanup() {
    if (PX.ctx) { try { PX.ctx.revert(); } catch (e) {} PX.ctx = null; }
    if (PX.ac) { PX.ac.abort(); PX.ac = null; }
  }
  function pxMotionOk() {
    return window.gsap && window.ScrollTrigger && !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  function pxSolid() {
    var hd = $('#pxhd'), hero = $('#pxhero'); if (!hd || !hero) return;
    var yol = $('#pxyol');
    var lim = yol ? yol.offsetHeight - 120 : pxMotionOk() ? window.innerHeight * 1.05 : hero.offsetHeight - 80;
    hd.classList.toggle('solid', window.scrollY > lim);
  }
  function bindCover(fromNav) {
    PX.ac = window.AbortController ? new AbortController() : null;
    var opt = PX.ac ? { passive: true, signal: PX.ac.signal } : { passive: true };
    window.addEventListener('scroll', pxSolid, opt); pxSolid();
    var sinema = !!$('#pxyol');
    if (sinema) MecmuaSinema.canlandir(PX.ac ? PX.ac.signal : null, pxMotionOk());
    if (!pxMotionOk()) return;
    var G = window.gsap, ST = window.ScrollTrigger;
    G.registerPlugin(ST);
    ST.config({ ignoreMobileResize: true });
    var hover = window.matchMedia && matchMedia('(hover:hover) and (pointer:fine)').matches;
    PX.ctx = G.context(function () {
      if (sinema) {
        MecmuaSinema.hareket(G, !PX.sinema && window.scrollY < 40, hover, PX.ac ? PX.ac.signal : null); PX.sinema = PX.intro = true;
      } else if (!PX.intro && fromNav !== 'skip') {
        PX.intro = true;
        G.timeline()
          .from('.l-sky .in', { scale: 1.25, duration: 2.2, ease: 'power3.out' })
          .from('.l-hills .in', { yPercent: 30, duration: 1.8, ease: 'power3.out' }, '<.1')
          .from('.l-book .in', { yPercent: 40, duration: 1.8, ease: 'power3.out' }, '<.1')
          .from('.h-title h1', { yPercent: 60, opacity: 0, duration: 1.4, ease: 'power3.out' }, '<.2')
          .from('.h-meta', { opacity: 0, y: 20, duration: 1 }, '<.4');
      }
      // kapak: derinlik ve sayfaya açılan iris
      if (!sinema) G.timeline({ scrollTrigger: { trigger: '#pxhero', start: 'top top', end: '+=140%', scrub: .6, pin: true } })
        .to('.l-sky', { yPercent: 10, scale: 1.06, ease: 'none' }, 0)
        .to('.l-hills', { yPercent: -12, ease: 'none' }, 0)
        .to('.l-book', { yPercent: -26, scale: 1.3, ease: 'none' }, 0)
        .to('.h-title', { yPercent: -70, opacity: 0, ease: 'none' }, 0)
        .to('.cue', { opacity: 0, ease: 'none' }, 0)
        .fromTo('.h-iris', { clipPath: 'ellipse(140% 0% at 50% 100%)' }, { clipPath: 'ellipse(140% 160% at 50% 100%)', ease: 'power2.in', duration: .5 }, .5);
      if (hover && !sinema) {
        var L = [['.l-sky .in', 10], ['.l-hills .in', 22], ['.l-book .in', 40]].map(function (x) {
          var el = $(x[0]); return [G.quickTo(el, 'x', { duration: 1, ease: 'power3' }), G.quickTo(el, 'y', { duration: 1, ease: 'power3' }), x[1]];
        });
        $('#pxhero').addEventListener('pointermove', function (e) {
          var nx = e.clientX / innerWidth - .5, ny = e.clientY / innerHeight - .5;
          L.forEach(function (l) { l[0](-nx * l[2]); l[1](-ny * l[2] * .6); });
        }, PX.ac ? { signal: PX.ac.signal } : undefined);
      }
      // başlıklar maskeden yükselir
      G.utils.toArray('.px .rv > span').forEach(function (s) {
        G.from(s, { yPercent: 115, duration: 1.2, ease: 'power4.out', scrollTrigger: { trigger: s.parentNode, start: 'top 88%' } });
      });
      if ($('.px .idx-top .lead')) G.from('.px .idx-top .lead', { y: 30, opacity: 0, duration: 1, scrollTrigger: { trigger: '.px .idx-top .lead', start: 'top 88%' } });
      G.from('.px .idx li', { y: 50, opacity: 0, duration: .9, stagger: .07, ease: 'power3.out', scrollTrigger: { trigger: '.px .idx', start: 'top 85%' } });
      // fihristte görsel önizleme
      if (hover) {
        var pk = $('#pxpeek'), pi = $('#pxpeekimg');
        var px = G.quickTo(pk, 'x', { duration: .6, ease: 'power3' }), py = G.quickTo(pk, 'y', { duration: .6, ease: 'power3' });
        G.set(pk, { xPercent: -50, yPercent: -110 });
        $all('.px .idx a').forEach(function (b) {
          b.addEventListener('pointerenter', function () { if (!b.getAttribute('data-pic')) return; pi.src = b.getAttribute('data-pic'); G.to(pk, { autoAlpha: 1, scale: 1, rotate: -2, duration: .45, ease: 'power3.out' }); });
          b.addEventListener('pointerleave', function () { G.to(pk, { autoAlpha: 0, scale: .85, rotate: 0, duration: .35 }); });
        });
        $('.px .idx').addEventListener('pointermove', function (e) { px(e.clientX); py(e.clientY); });
        window.addEventListener('scroll', function () { G.to(pk, { autoAlpha: 0, scale: .85, duration: .25, overwrite: 'auto' }); }, opt);
      }
      // radyo bandı kaydırma hızına tepki verir
      var mq = G.to('#pxmq', { xPercent: -50, repeat: -1, duration: 26, ease: 'none' });
      ST.create({ onUpdate: function (s) {
        var v = Math.min(Math.abs(s.getVelocity()) / 250, 7);
        G.to(mq, { timeScale: (s.direction < 0 ? -1 : 1) * (1 + v), duration: .2, overwrite: true });
        G.to(mq, { timeScale: 1, duration: 1.2, delay: .25 });
      } });
      // haberler: perde ve yavaş yakınlaşma
      G.utils.toArray('.px .card .pic').forEach(function (p) {
        G.fromTo(p, { clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(0% 0 0 0)', duration: 1.3, ease: 'power4.inOut', scrollTrigger: { trigger: p, start: 'top 85%' } });
        G.fromTo(p.querySelector('img'), { scale: 1.3, yPercent: -4 }, { scale: 1.04, yPercent: 4, ease: 'none', scrollTrigger: { trigger: p, start: 'top bottom', end: 'bottom top', scrub: true } });
      });
      if ($('.px .news')) G.from('.px .card h3, .px .card p, .px .card .by', { y: 30, opacity: 0, stagger: .05, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: '.px .news', start: 'top 70%' } });
      // köşe yazıları: geniş ekranda yana akan film şeridi
      var tr = $('#pxtrack');
      if (tr && window.innerWidth >= 900) {
        var dist = function () { return tr.scrollWidth - window.innerWidth; };
        G.to(tr, { x: function () { return -dist(); }, ease: 'none', scrollTrigger: { trigger: '#pxkose', start: 'top top', end: function () { return '+=' + dist(); }, pin: true, scrub: .8, invalidateOnRefresh: true } });
      }
      // röportaj: okudukça siyah beyaz görsele renk yayılır
      if ($('#pxcol')) {
        G.to('#pxcol', { clipPath: 'inset(0% 0 0 0)', ease: 'none', scrollTrigger: { trigger: '.px .facets', start: 'top 60%', end: 'bottom 80%', scrub: true } });
        G.utils.toArray('.px .fc').forEach(function (f) { G.from(f.children, { y: 40, opacity: 0, stagger: .08, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: f, start: 'top 85%' } }); });
      }
      // kitap: görsel sayfaya karşı kayar
      if ($('#pxmimg')) {
        G.fromTo('#pxmimg', { yPercent: -12 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '#pxkitap', start: 'top bottom', end: 'bottom top', scrub: true } });
        G.from('#pxkitap .mpic', { clipPath: 'inset(0 0 0 100%)', duration: 1.4, ease: 'power4.inOut', scrollTrigger: { trigger: '#pxkitap', start: 'top 70%' } });
      }
      if ($('#pxarch')) G.from('.px .iss', { y: 60, opacity: 0, stagger: .06, duration: .9, ease: 'power3.out', scrollTrigger: { trigger: '#pxarch', start: 'top 85%' } });
      G.fromTo('#pxbig', { xPercent: 12 }, { xPercent: -6, ease: 'none', scrollTrigger: { trigger: '.px-foot', start: 'top bottom', end: 'bottom bottom', scrub: true } });
    }, $('#px'));
    // görseller yüklendikçe ölçüleri tazele
    var t; var refresh = function () { clearTimeout(t); t = setTimeout(function () { if (PX.ctx) ST.refresh(); }, 120); };
    $all('#px img').forEach(function (im) { if (!im.complete) im.addEventListener('load', refresh, PX.ac ? { once: true, signal: PX.ac.signal } : { once: true }); });
  }
  function bindArticleMotion(fromNav) {
    if (!fromNav || !pxMotionOk()) return;
    var G = window.gsap;
    PX.ctx = G.context(function () {
      if ($('.px-art .rhero img')) G.from('.px-art .rhero img', { scale: 1.2, duration: 1.6, ease: 'power3.out' });
      G.from('.px-art .rbody > *', { y: 36, opacity: 0, stagger: .06, duration: .9, delay: .1, ease: 'power3.out', clearProps: 'all' });
    }, $('.px-art'));
  }

  function vArticle(id) {
    var a = art(id); if (!a) return notFound();
    if (S.history[0] !== id) { S.history = [id].concat(S.history.filter(function (x) { return x !== id; })).slice(0, 20); save(); }
    var saved = S.saved.indexOf(id) >= 0;
    var right = '<button class="act' + (saved ? ' on' : '') + '" data-act="save" data-id="' + id + '">' + (saved ? I.kaydetDolu : I.kaydet) + '<span>' + (saved ? 'Kaydedildi' : 'Kaydet') + '</span></button>' +
      '<button class="act" data-act="share" data-id="' + id + '">' + I.paylas + '<span>Paylaş</span></button>' +
      '<button class="act" data-act="textsize" style="font-family:var(--serif);font-size:16px">Aa</button>';
    var s = sec(a.section), au = C.authors[a.author], iss = issueByNo(a.issue);
    var h = topbar('', { back: '/', right: right, progress: true }) + '<article>';
    if (a.img) {
      h += '<figure class="rhero' + (a.cartoon ? ' cart' : '') + '" style="margin:0"><img src="' + esc(a.img) + '" alt="' + esc(a.imgCap || '') + '"></figure>' +
        (a.imgCap || a.credit ? '<p class="pcap">' + esc(a.imgCap || '') + (a.imgCap && a.credit ? ' · ' : '') + esc(a.credit || '') + '</p>' : '');
    } else h += '<div class="rhero type" aria-hidden="true">' + esc(s.name) + '</div>';
    h += '<div class="rbody"><p class="eyebrow">' + esc(s.name) + (iss ? ' · Sayı ' + iss.no : '') + '</p>' +
      '<h1>' + esc(a.title || 'Başlıksız yazı') + '</h1>' + (a.cartoon || !a.dek ? '' : '<p class="pdek" id="dek">' + esc(a.dek) + '</p>') +
      '<div class="pby">' + avatar(a.author, 44) + '<div><b>' + (a.cartoon ? 'Çizen: ' : '') + esc(author(a.author).name) + '</b>' + esc(a.date) + (a.cartoon ? '' : ' · ' + a.mins + ' dk okuma') + '</div></div>' +
      (a.cartoon ? '' : '<div class="prose" id="prose">' + articleHtml(a) + '</div>');
    if (au) {
      h += '<div class="ab row mt24" style="align-items:flex-start">' + avatar(a.author, 48) +
        '<div class="grow gap4"><div class="h18">' + esc(au.name) + '</div><p class="ui14 muted" style="margin:0">' + esc(au.short || '') + '</p>' +
        '<a class="link" href="#/yazar/' + a.author + '" data-go="/yazar/' + a.author + '">Yazarın diğer yazıları</a></div></div>';
    }
    h += '</div></article>';
    var more = iss ? (iss.contents || []).map(function (c) { return art(c[1]); }).filter(function (x) { return x && x.id !== id && !x.cartoon; }).slice(0, 3) : [];
    if (more.length) h += '<div class="pad"><hr class="rule mt8"><h2 class="h24 mt24">Bu sayıdan</h2><div class="list mt8">' + more.map(function (x) { return articleRow(x); }).join('') + '</div></div>';
    return '<div class="screen px-art">' + h + '</div>';
  }
  function articleBody(a, o) {
    var s = sec(a.section), au = C.authors[a.author];
    var h = '<article><div class="pad" style="padding-top:20px"><div class="label">' + esc(s.label) + '</div>' +
      '<h1 class="h32 mt8">' + esc(a.title || 'Başlıksız yazı') + '</h1>' +
      (a.cartoon ? '' : '<p class="dek mt12" id="dek">' + (o.dekHtml || esc(a.dek)) + '</p>') + (o.afterDek || '') + byline(a, o.bylineExtra) + '</div>';
    if (a.img) h += '<figure style="margin:20px 0 0"><img class="' + (a.cartoon ? 'wide-img' : 'art-img') + '" src="' + esc(a.img) + '" alt="">' +
      '<figcaption class="pad caption">' + esc(a.imgCap || '') + (a.credit ? '<br>' + esc(a.credit) : '') + '</figcaption></figure>';
    if (!a.cartoon) h += '<div class="pad mt24"><div class="prose" id="prose">' + (o.bodyHtml || articleHtml(a)) + '</div></div>';
    if (!o.noAuthorBox && au) {
      h += '<div class="pad mt16"><div class="card row" style="align-items:flex-start">' + avatar(a.author, 48) +
        '<div class="grow gap4"><div class="h18">' + esc(au.name) + '</div><p class="ui14 muted" style="margin:0">' + esc(au.short || '') + '</p>' +
        '<a class="link" href="#/yazar/' + a.author + '" data-go="/yazar/' + a.author + '">Yazarın diğer yazıları</a></div></div></div>';
    }
    return h + '</article>';
  }

  function vSections() {
    var all = allArticles();
    var h = topbar('Bölümler', { right: searchBtn() }) + '<div class="screen has-nav pad" style="padding-top:20px">' +
      '<div class="label">Dergi rehberi</div><h1 class="h32 mt8">Bölümler</h1><p class="dek mt8">Haberden kitaba, Mecmua’nın dokuz bölümü.</p>' +
      '<div class="sec-grid mt24">';
    D.sections.forEach(function (s) {
      var list = all.filter(function (a) { return a.section === s.slug; }), latest = list[0];
      h += '<a class="sec-tile" href="#/bolum/' + s.slug + '" data-go="/bolum/' + s.slug + '">' +
        '<span class="st-img"><img src="' + esc(s.img) + '" alt=""><span class="st-no">' + s.no + '</span></span>' +
        '<span class="st-name">' + esc(s.name) + '</span>' +
        '<span class="st-desc">' + esc(s.desc) + '</span>' +
        '<span class="st-count">' + (list.length ? list.length + ' yazı' : 'Yakında') + '</span></a>';
    });
    return h + '</div></div>' + nav('bolumler');
  }
  function vSection(slug) {
    var s = sec(slug), list = allArticles().filter(function (a) { return a.section === s.slug; });
    return topbar('Bölüm', { back: '/bolumler' }) + '<div class="screen has-nav pad" style="padding-top:20px">' +
      '<div class="label">Bölüm ' + s.no + '</div><h1 class="h32 mt8">' + esc(s.name) + '</h1><p class="dek mt8">' + esc(s.desc) + '</p>' +
      '<img class="wide-img mt16" style="aspect-ratio:312/150" src="' + esc(list[0] && list[0].img || s.img) + '" alt="">' +
      '<h2 class="h24 mt24">Son Yazılar</h2><div class="list mt8">' +
      (list.length ? list.map(function (a) { return articleRow(a, { meta: 'Yazan: ' + esc(author(a.author).name) + ' · ' + esc(a.date) }); }).join('') : emptyBox('Henüz yazı yok', 'Bu bölümün ilk yazısı yakında.')) +
      '</div></div>' + nav('bolumler');
  }
  function vAuthor(id) {
    var a = author(id), list = allArticles().filter(function (x) { return x.author === id; }), fol = S.follows.indexOf(id) >= 0;
    return topbar(a.column ? 'Köşe yazarı' : 'Yazar', { back: '/' }) + '<div class="screen pad" style="padding-top:24px">' +
      avatar(id, 96) + (a.column ? '<div class="label mt16">' + esc(a.column) + '</div>' : '<div class="mt16"></div>') +
      '<h1 class="h32 mt8">' + esc(a.name) + '</h1>' + (a.bio ? '<p class="dek sm mt8">' + esc(a.bio) + '</p>' : '') +
      (a.cls ? '<div class="meta mt8">' + esc(a.cls) + '</div>' : '') +
      '<button class="btn ' + (fol ? 'dark' : 'outline') + ' sm mt16" data-act="follow" data-id="' + id + '">' + (fol ? 'Takip ediliyor' : 'Takip et') + '</button>' +
      '<h2 class="h24 mt32">Yazıları</h2><div class="list mt8">' +
      (list.length ? list.map(function (x) { return articleRow(x, { meta: esc(x.date), label: trUpper(a.column || sec(x.section).name) }); }).join('') : emptyBox('Henüz yazı yok', 'Yayımlanan yazıları burada görünecek.')) +
      '</div></div>';
  }
  function vArchive() {
    var past = issues().slice(1);
    return topbar('Arşiv', { right: searchBtn() }) + '<div class="screen has-nav pad" style="padding-top:20px">' +
      '<div class="label">Dergi arşivi</div><h1 class="h32 mt8">Eski Sayılar</h1><p class="dek mt8">Her sayı, kampüsten başka bir hikâye.</p>' +
      (past.length ? '<div class="issue-grid mt24">' + past.map(function (i) {
        return '<a class="issue-card" href="#/sayi/' + i.no + '" data-go="/sayi/' + i.no + '"><div class="mini"><span class="masthead">Mecmua</span><span>' + i.no + '</span></div>' +
          '<img src="' + esc(i.cover) + '" alt=""><div class="h18 mt8">' + esc(i.title) + '</div><div class="meta mt4">Sayı ' + i.no + ' · ' + esc(i.date) + '</div></a>';
      }).join('') + '</div>' : '<div class="mt24">' + emptyBox('Arşiv henüz boş', 'Yeni sayı çıktıkça eski sayılar burada toplanır.') + '</div>') +
      '</div>' + nav('arsiv');
  }
  function vIssue(no) {
    var i = issueByNo(no); if (!i) return notFound();
    return topbar('Sayı ' + i.no, { back: '/arsiv' }) + '<div class="screen has-nav pad" style="padding-top:20px">' +
      '<div class="label">Sayı ' + i.no + ' · ' + esc(trUpper(i.date)) + '</div><h1 class="h32 mt8">İçindekiler</h1><p class="dek mt8">' + esc(i.title) + '</p>' +
      '<img class="wide-img mt16" style="aspect-ratio:312/142" src="' + esc(i.cover) + '" alt=""><div class="list mt8">' +
      (i.contents || []).map(function (c) { var a = art(c[1]); return a ? articleRow(a, { num: c[0], meta: esc(author(a.author).name) }) : ''; }).join('') +
      '</div></div>' + nav(currentIssue() && i.no === currentIssue().no ? 'kapak' : 'arsiv');
  }
  function vSearch() {
    return topbar('Arama', { back: '/' }) + '<div class="screen pad" style="padding-top:20px">' +
      '<div class="label">Dergide ara</div><h1 class="h32 mt8">Arama</h1><p class="dek mt8">Arşivdeki yazıları, yazarları ve konuları keşfet.</p>' +
      '<input class="input mt16" id="q" type="search" placeholder="Yazı, yazar ya da konu ara" autocomplete="off" enterkeyhint="search"><div id="results"></div></div>';
  }
  function searchResults(qs) {
    var box = $('#results'); if (!box) return;
    qs = trLower(qs.trim());
    if (!qs) {
      box.innerHTML = '<h2 class="h24 mt24">Son Aramalar</h2><div class="list mt8">' +
        S.recent.map(function (r) { return '<button class="item" style="width:100%;text-align:left;align-items:center" data-act="searchFor" data-q="' + esc(r) + '"><span class="grow" style="font-size:16px">' + esc(r) + '</span>' + I.disari + '</button>'; }).join('') +
        '</div><h2 class="h24 mt24">Popüler Konular</h2><div class="row mt16" style="flex-wrap:wrap;gap:8px">' +
        ['Kampüs', 'Sinema', 'Ekran kültürü', 'Radyo', 'Röportaj', 'Fotoğraf'].map(function (t) { return '<button class="chip" data-act="searchFor" data-q="' + t + '">' + t + '</button>'; }).join('') + '</div>';
      return;
    }
    var tmp = document.createElement('div');
    var res = allArticles().filter(function (a) {
      tmp.innerHTML = a.html || '';
      var hay = trLower([a.title, a.dek, author(a.author).name, sec(a.section).name, (a.body || []).join(' '), tmp.textContent].join(' '));
      return qs.split(/\s+/).every(function (w) { return hay.indexOf(w) >= 0; });
    });
    box.innerHTML = '<div class="meta mt16">' + res.length + ' sonuç</div><div class="list mt8">' +
      (res.length ? res.map(function (a) { return articleRow(a, { thumb: true }); }).join('') : emptyBox('Sonuç bulunamadı', 'Başka bir kelimeyle dene.')) + '</div>';
  }
  function rememberSearch(qs) {
    qs = qs.trim(); if (!qs) return;
    S.recent = [qs].concat(S.recent.filter(function (r) { return trLower(r) !== trLower(qs); })).slice(0, 5); save();
  }

  function vProfile() {
    var p = ME.profile;
    var roleName = !p ? 'Okur hesabı' : { aday: 'Yazar başvurusu', yazar: 'Yazar hesabı', editor: 'Editör hesabı', reddedildi: 'Okur hesabı' }[p.role];
    var h = topbar('Profil', { right: searchBtn() }) + '<div class="screen has-nav pad" style="padding-top:20px">' +
      '<div class="label">' + roleName + '</div><h1 class="h32 mt8">Okuma Defterim</h1><p class="dek mt8">Sakladığın yazılar ve takip ettiğin kalemler.</p>';
    if (p && isWriter()) {
      h += '<a class="card row mt16" style="align-items:center;gap:14px;text-decoration:none;color:inherit" href="#/profil/duzenle" data-go="/profil/duzenle">' + face(p.img, 56) +
        '<div class="grow gap4"><div class="h18">' + esc(p.full_name || p.email) + '</div><div class="meta">' + esc(p.class_info || 'Bölüm ve sınıf eklenmedi') + '</div>' +
        '<div class="ui14" style="color:var(--accent);font-weight:500">' + (p.img && p.bio ? 'Yazar profilini düzenle' : 'Fotoğraf ve kısa tanıtım ekle') + '</div></div>' + I.ileri + '</a>';
    }
    if (isEditor()) {
      var bekleyen = applicants().length;
      h += '<a class="setting mt8" href="#/editor" data-go="/editor" style="color:var(--accent);font-weight:500"><span>Editör masası</span><span class="row" style="gap:6px;align-items:center;color:var(--muted)">' +
        (bekleyen ? '<span class="tag red">' + bekleyen + ' başvuru</span>' : 'Editör') + ' ' + I.ileri + '</span></a>';
    }
    h += '<h2 class="h24 mt24">Kaydedilenler</h2><div class="list mt8">' +
      (S.saved.length ? S.saved.map(function (id) { var a = art(id); return a ? articleRow(a, { meta: esc(a.date) + ' · ' + a.mins + ' dk okuma' }) : ''; }).join('') : emptyBox('Henüz kaydettiğin yazı yok', 'Bir yazıyı okurken “Kaydet”e dokun.')) + '</div>';
    h += '<h2 class="h24 mt24">Takip ettiklerim</h2><div class="list mt8">' +
      (S.follows.length ? S.follows.map(function (id) { var a = author(id); return '<a class="item" style="align-items:center" href="#/yazar/' + id + '" data-go="/yazar/' + id + '">' + avatar(id, 48) + '<div class="grow"><div class="h18">' + esc(a.name) + '</div><div class="meta">' + esc(a.column || '') + '</div></div>' + I.ileri + '</a>'; }).join('') : emptyBox('Kimseyi takip etmiyorsun', 'Köşe yazarlarının sayfasından takip edebilirsin.')) + '</div>';
    h += '<h2 class="h24 mt24">Okuma Geçmişi</h2><div class="list mt8">' +
      (S.history.length ? S.history.slice(0, 5).map(function (id) { var a = art(id); return a ? articleRow(a, { meta: 'Son okuma: ' + esc(a.date) }) : ''; }).join('') : emptyBox('Henüz yazı okumadın', 'Okuduğun yazılar burada listelenir.')) + '</div>';
    h += '<h2 class="h24 mt24">Hesap</h2><div class="mt8">';
    if (p) {
      h += '<div class="setting"><span>E-posta</span><span class="muted ui14">' + esc(p.email || '') + '</span></div>' +
        (p.full_name ? '<div class="setting"><span>Ad soyad</span><span class="muted ui14">' + esc(p.full_name) + '</span></div>' : '') +
        (p.full_name ? '<button class="setting" data-go="/profil/duzenle"><span>Profil bilgilerini düzenle</span>' + I.ileri + '</button>' : '') +
        '<button class="setting" data-act="logout"><span>Çıkış yap</span>' + I.ileri + '</button>';
    } else {
      h += '<button class="setting" data-act="toLogin"><span>Yazar girişi</span>' + I.ileri + '</button>';
    }
    h += '</div><h2 class="h24 mt24">Mecmua her yerde</h2><div class="mt8">';
    if (IOS && !STANDALONE && !IN_APP) h += '<div class="card mt8"><div class="ui14" style="font-weight:600">iPhone’da uygulama gibi kullan</div><p class="meta" style="margin:4px 0 0">Safari’de alttaki Paylaş düğmesine dokun, “Ana Ekrana Ekle”yi seç. Mecmua simgesiyle ana ekranına gelir.</p></div>';
    if (!IN_APP) h += '<a class="setting" href="' + APK + '" target="_blank" rel="noopener"><span>Android uygulamasını indir</span>' + I.ileri + '</a>';
    h += '<button class="setting" data-act="shareSite"><span>Mecmua’yı paylaş</span><span class="muted ui14">' + WEB.replace('https://', '').replace(/\/$/, '') + '</span></button>';
    h += '</div><h2 class="h24 mt24">Ayarlar</h2><div class="mt8">' +
      '<button class="setting" data-act="textsize"><span>Yazı boyutu</span><span class="muted">' + ['Varsayılan', 'Büyük', 'Çok büyük'][S.textSize] + '</span></button>' +
      '<button class="setting" data-act="refresh"><span>Yeni sayıları denetle</span>' + I.ileri + '</button></div>' +
      '<p class="meta mt24">Mecmua 0.10' + (IN_APP ? '' : ' · web') + ' · ' + (C.from === 'sunucu' ? 'İçerik güncel.' : 'Örnek içerik gösteriliyor; sunucuya bağlanınca güncellenir.') + '</p>';
    return h + '</div>' + nav('profil');
  }

  // ------------------------------------------------------------------ yazar profili düzenleme
  var PE = null;
  function shortBio(b) { b = (b || '').trim(); return b.length > 160 ? b.slice(0, 157).replace(/\s+\S*$/, '') + '…' : b; }
  function vProfileEdit() {
    var p = ME.profile;
    if (!ME.ready) return topbar('Yazar profili', { back: '/profil', sans: true }) + '<div class="screen pad">' + loadingBox() + '</div>';
    if (!p) { setTimeout(function () { replace('/profil'); }, 0); return ''; }
    if (!PE || PE.id !== p.id) PE = { id: p.id, name: p.full_name || '', cls: p.class_info || '', bio: p.bio || '', img: p.img || '' };
    var canPhoto = isWriter();
    return topbar('Yazar profili', { back: '/profil', sans: true }) + '<div class="screen pad" style="padding-top:20px">' +
      '<div class="label">Okurların gördüğü</div><h1 class="h32 mt8">Yazar profilin</h1>' +
      '<p class="dek sm mt8">Fotoğrafın ve tanıtımın yazılarının altında ve yazar sayfanda görünür.</p>' +
      '<div class="row mt24" style="gap:18px;align-items:center">' + face(PE.img, 96) + '<div style="display:flex;flex-direction:column;gap:10px;align-items:flex-start">' +
      (canPhoto ? '<button class="btn outline sm" data-act="pickAvatar">' + (PE.img ? 'Fotoğrafı değiştir' : 'Fotoğraf ekle') + '</button>' +
        (PE.img ? '<button class="link" style="color:var(--muted)" data-act="dropAvatar">Fotoğrafı kaldır</button>' : '<span class="meta">Yüzünün net göründüğü kare bir fotoğraf en iyisi.</span>')
        : '<span class="meta">Fotoğraf, yazar başvurun onaylanınca eklenebilir.</span>') +
      '</div></div>' +
      '<label class="field mt24"><span>Ad soyad</span><input class="input" id="pe-name" autocomplete="name" value="' + esc(PE.name) + '"></label>' +
      '<label class="field mt16"><span>Bölüm ve sınıf</span><input class="input" id="pe-cls" placeholder="Yeni Medya ve İletişim, 2. sınıf" value="' + esc(PE.cls) + '"></label>' +
      '<label class="field mt16"><span>Kısa tanıtım</span><textarea class="textarea plain" id="pe-bio" maxlength="240" placeholder="Neler yazdığını bir iki cümleyle anlat.">' + esc(PE.bio) + '</textarea></label>' +
      '<div class="meta mt8" id="pe-count">' + PE.bio.length + ' / 240</div>' +
      '<button class="btn primary block mt24" data-act="saveAuthorProfile">Kaydet</button></div>';
  }
  function bindProfileEdit() {
    [['pe-name', 'name'], ['pe-cls', 'cls'], ['pe-bio', 'bio']].forEach(function (f) {
      var el = $('#' + f[0]); if (!el) return;
      el.addEventListener('input', function () { PE[f[1]] = el.value; if (f[1] === 'bio') $('#pe-count').textContent = el.value.length + ' / 240'; });
    });
  }

  // ================================================================== GİRİŞ
  var LOGIN = { step: 'email', email: '', sentAt: 0 };
  function vLogin() {
    if (ME.user && ME.profile && !ME.profile.full_name) LOGIN.step = 'profil';
    else if (ME.user) { setTimeout(function () { replace('/yaz'); }, 0); return ''; }
    var h = topbar('Yazar girişi', { back: '/' }) + '<div class="screen pad" style="padding-top:20px"><div class="label">Yazar defteri</div>';
    if (LOGIN.step === 'email') {
      h += '<h1 class="h32 mt8">Yazar girişi</h1><p class="dek sm mt8">Mecmua’ya yazmak için üniversite e-postanla giriş yap. Şifre yok; e-postana bir giriş kodu gelecek.</p>' +
        '<label class="field mt24"><span>Üniversite e-postası</span><input class="input" id="lemail" type="email" inputmode="email" autocomplete="email" placeholder="ad.soyad@ogr.kmu.edu.tr" value="' + esc(LOGIN.email || S.loginEmail) + '"></label>' +
        '<button class="btn primary block mt16" data-act="sendCode">Giriş kodu gönder</button>' +
        '<div class="note mt16">Yeni yazarları editör onaylar. Kodla girip adını ve sınıfını kaydedince başvurun editöre iletilir; onaylanınca yazı gönderebilirsin.</div>';
    } else if (LOGIN.step === 'code') {
      h += '<h1 class="h32 mt8">Kodu gir</h1><p class="dek sm mt8">' + esc(LOGIN.email) + ' adresine bir e-posta gönderdik. İçindeki kodu yaz ya da e-postadaki bağlantıya bu telefondan dokun.</p>' +
        '<label class="field mt24"><span>Giriş kodu</span><input class="input" id="lcode" inputmode="numeric" autocomplete="one-time-code" maxlength="10" placeholder="••••••" style="font-size:24px;letter-spacing:.3em;text-align:center"></label>' +
        '<button class="btn primary block mt16" data-act="verifyCode">Giriş yap</button>' +
        '<div class="row between mt16"><button class="link" data-act="changeEmail">E-postayı değiştir</button><button class="link" data-act="sendCode" id="resend">Kodu yeniden gönder</button></div>' +
        '<p class="meta mt16">E-posta birkaç dakika içinde gelmezse gereksiz (spam) klasörüne de bak.</p>';
    } else {
      h += '<h1 class="h32 mt8">Kendini tanıt</h1><p class="dek sm mt8">Yazıların bu adla yayımlanacak.' + (role() === 'aday' ? ' Kaydedince yazar başvurun editöre gider.' : '') + '</p>' +
        '<div class="gap16 mt24"><label class="field"><span>Ad soyad</span><input class="input" id="pname" autocomplete="name" value="' + esc(ME.profile && ME.profile.full_name || '') + '"></label>' +
        '<label class="field"><span>Bölüm ve sınıf</span><input class="input" id="pclass" placeholder="Yeni Medya ve İletişim, 2. sınıf" value="' + esc(ME.profile && ME.profile.class_info || '') + '"></label></div>' +
        '<button class="btn primary block mt24" data-act="saveProfile">Kaydet ve devam et</button>';
    }
    return h + '</div>';
  }
  function afterLogin() {
    loadProfile().then(function () {
      W = {};
      if (ME.profile && !ME.profile.full_name) { LOGIN.step = 'profil'; replace('/giris'); render(false); }
      else replace('/yaz');
    });
  }

  // ================================================================== YAZAR
  var STATUS = {
    taslak: ['Taslak', ''], editorde: ['Editöre gönderildi', 'ink'], incelemede: ['Editör inceliyor', 'ink'],
    duzeltme: ['Düzeltme istendi', 'red'], onaylandi: ['Onaylandı', 'green'], yayinda: ['Yayımlandı', 'green']
  };
  function statusTag(it) {
    var st = STATUS[it.status] || ['', ''], txt = st[0];
    if (it.status === 'yayinda' && it.issue) txt += ' · Sayı ' + it.issue;
    return '<span class="tag ' + st[1] + '">' + esc(txt) + '</span>';
  }
  function gate(title) {
    if (!ME.ready) return topbar(title) + '<div class="screen has-nav pad">' + loadingBox() + '</div>' + nav('yaz');
    if (!ME.user) {
      return topbar(title) + '<div class="screen has-nav pad" style="padding-top:20px"><div class="label">Yazar defteri</div>' +
        '<h1 class="h32 mt8">Mecmua’ya yaz</h1><p class="dek mt8">Haber, köşe yazısı, röportaj ya da deneme: Yazını hazırla, editöre gönder, bir sonraki sayıda yayımlansın.</p>' +
        '<img class="wide-img mt24" src="img/typewriter.jpg" alt=""><button class="btn primary block mt24" data-act="toLogin">Yazar girişi yap</button></div>' + nav('yaz');
    }
    if (!ME.profile.full_name) { setTimeout(function () { LOGIN.step = 'profil'; replace('/giris'); }, 0); return null; }
    if (role() === 'aday' || role() === 'reddedildi') {
      var rej = role() === 'reddedildi';
      return topbar(title) + '<div class="screen has-nav pad" style="padding-top:20px"><div class="label">Yazar defteri</div>' +
        '<h1 class="h32 mt8">' + (rej ? 'Başvurun onaylanmadı' : 'Başvurun editörde') + '</h1>' +
        '<p class="dek mt8">' + (rej ? 'Şimdilik yazar listesine eklenmedin. Sorun olduğunu düşünüyorsan bölüm editörüyle görüş.' :
          'Merhaba ' + esc(ME.profile.full_name.split(' ')[0]) + '. Editör başvurunu onayladığında buradan yazı yazıp gönderebileceksin.') + '</p>' +
        '<div class="card mt24"><div class="meta">Giriş yapılan adres</div><div class="ui14 mt4" style="font-weight:500">' + esc(ME.profile.email) + '</div></div>' +
        '<button class="btn outline block mt16" data-act="recheck">Durumu yenile</button></div>' + nav('yaz');
    }
    return '';
  }

  function vWriter() {
    var g = gate('Yaz'); if (g === null) return ''; if (g) return g;
    var ready = need('mine', loadMyItems);
    var first = (ME.profile.full_name || '').split(' ')[0];
    var h = topbar('Yaz') + '<div class="screen has-nav pad" style="padding-top:20px"><div class="label">Yazar defteri</div>' +
      '<div class="row between mt8"><h1 class="h32">Merhaba, ' + esc(first) + '</h1><button class="btn primary sm" data-act="newDraft">Yeni yazı</button></div>';
    if (!ready) return h + loadingBox() + '</div>' + nav('yaz');
    if (!ME.profile.img) h += '<a class="card row mt16" style="align-items:center;gap:12px;text-decoration:none;color:inherit" href="#/profil/duzenle" data-go="/profil/duzenle">' + face('', 48) +
      '<div class="grow"><div class="ui14" style="font-weight:500">Yazar profiline fotoğraf ekle</div><div class="meta">Okurlar yazılarının altında seni fotoğrafınla görsün.</div></div>' + I.ileri + '</a>';
    var basvuru = isEditor() ? applicants().length : 0;
    if (basvuru) h += '<a class="note mt16" style="display:block;text-decoration:none" href="#/editor" data-go="/editor"><b>' + basvuru + ' öğrenci yazar onayını bekliyor.</b> Başvuruları görmek için dokun.</a>';
    var items = (W.mine ? W.mine.order : []).map(function (id) { return W.mine[id]; });
    var tabs = [['hepsi', 'Tümü'], ['taslak', 'Taslaklar'], ['editorde', 'Editörde'], ['duzeltme', 'Düzeltme istendi'], ['yayinda', 'Yayında']];
    function inTab(it, t) { return t === 'hepsi' || it.status === t || (t === 'editorde' && /incelemede|onaylandi/.test(it.status)); }
    var shown = items.filter(function (it) { return inTab(it, S.writerTab); });
    var pub = items.filter(function (it) { return it.status === 'yayinda'; }).length;
    var wait = items.filter(function (it) { return /editorde|incelemede|onaylandi/.test(it.status); }).length;
    var fix = items.filter(function (it) { return it.status === 'duzeltme'; }).length;
    if (fix) h += '<button class="note mt16" style="display:block;width:100%;text-align:left" data-act="wtab" data-t="duzeltme"><b>Editör ' + fix + ' yazında düzeltme istedi.</b> Yorumları görmek için dokun.</button>';
    h += '<div class="row mt16" style="gap:8px"><div class="stat"><b>' + pub + '</b><span class="meta">Yayımlanan yazı</span></div><div class="stat"><b>' + wait + '</b><span class="meta">Editörde bekleyen</span></div></div>' +
      '<h2 class="h24 mt24">Yazılarım</h2><div class="chips mt12">' + tabs.map(function (t) {
        var n = items.filter(function (it) { return inTab(it, t[0]); }).length;
        return '<button class="chip' + (S.writerTab === t[0] ? ' on' : '') + '" data-act="wtab" data-t="' + t[0] + '">' + t[1] + ' <span class="n">' + n + '</span></button>';
      }).join('') + '</div><div class="list mt8">';
    h += shown.length ? shown.map(function (it) {
      return '<button class="item" style="width:100%;text-align:left;align-items:center" data-act="openItem" data-id="' + it.id + '"><div class="grow gap4">' +
        '<div class="label">' + esc(sec(it.section).label) + '</div><h3 class="h18">' + esc(it.title || 'Başlıksız yazı') + '</h3>' +
        '<div class="meta">Son düzenleme: ' + esc(fmtDate(it.edited_at)) + '</div><div class="mt4">' + statusTag(it) + '</div></div>' + I.ileri + '</button>';
    }).join('') : emptyBox('Burada yazı yok', 'Yeni bir yazıya başlamak için “Yeni yazı”ya dokun.');
    return h + '</div></div>' + nav('yaz');
  }

  function vEditor(id) {
    var g = gate('Yazı düzenleyici'); if (g === null) return ''; if (g) return g;
    var it = cachedItem(id);
    if (it === undefined) return topbar('Yazı düzenleyici', { back: '/yaz', sans: true }) + '<div class="screen pad">' + loadingBox() + '</div>';
    if (!it) return notFound();
    if (!/taslak|duzeltme/.test(it.status) && !isEditor()) { setTimeout(function () { replace('/yaz/onizle/' + id); }, 0); return ''; }
    var resend = it.status === 'duzeltme';
    var right = '<button class="btn outline sm" data-act="preview" data-id="' + id + '">Önizle</button><button class="btn primary sm" style="margin-left:6px" data-act="submit" data-id="' + id + '">' + (resend ? 'Tekrar gönder' : 'Editöre gönder') + '</button>';
    var h = topbar('Yazı düzenleyici', { back: '/yaz', right: right, sans: true }) + '<div class="screen pad" style="padding-top:20px">' +
      '<div class="label">Yazar defteri</div><h1 class="h32 mt8">' + (it.title ? 'Yazını düzenle' : 'Yeni yazı') + '</h1>';
    if (resend && it.comments && it.comments.length) h += '<a class="note mt16" style="display:block" href="#/yaz/geri-bildirim/' + id + '" data-go="/yaz/geri-bildirim/' + id + '">Editör ' + it.comments.length + ' yorum bıraktı. <b>Yorumları gör</b></a>';
    h += '<div class="gap16 mt24">' +
      '<label class="field"><span>Bölüm seç</span><select class="select" data-f="section">' + D.sections.map(function (s) { return '<option value="' + s.slug + '"' + (s.slug === it.section ? ' selected' : '') + '>' + esc(s.name) + '</option>'; }).join('') + '</select></label>' +
      '<label class="field"><span>Başlık</span><input class="input title-input" data-f="title" value="' + esc(it.title) + '" placeholder="Yazının başlığı"></label>' +
      '<label class="field"><span>Spot</span><textarea class="textarea" rows="3" data-f="dek" placeholder="Başlığın altında görünecek bir iki cümle">' + esc(it.dek) + '</textarea></label>' +
      '<div class="field"><span>Kapak görseli</span><button class="cover-pick" style="width:100%" data-act="pickCover" data-id="' + id + '">' +
        (it.img ? '<img src="' + esc(it.img) + '" alt="">' : '<span class="ph" style="display:flex;align-items:center;justify-content:center;color:var(--muted)">' + I.resim + '</span>') +
        '<span class="ui14" style="font-weight:500">' + (it.img ? 'Kapak görselini değiştir' : 'Kapak görseli ekle') + '</span></button></div>' +
      '<label class="field"><span>Görsel alt yazısı</span><input class="input" data-f="img_cap" value="' + esc(it.img_cap) + '" placeholder="Görselin altında görünecek kısa açıklama"></label>' +
      '<label class="field"><span>Çizim / fotoğraf</span><input class="input" data-f="credit" value="' + esc(it.credit) + '" placeholder="Görseli hazırlayan kişi"></label>' +
      '<div class="field"><span>Yazı metni</span><div class="toolbar">' +
        '<button data-cmd="h3"><b>H</b>Ara başlık</button><button data-cmd="bold"><b>B</b>Kalın</button><button data-cmd="italic"><b><i>i</i></b>İtalik</button>' +
        '<button data-cmd="quote"><b>“</b>Alıntı</button><button data-cmd="image"><b>▧</b>Görsel</button><button data-cmd="link"><b>↗</b>Bağlantı</button></div>' +
        '<div class="editor prose" id="ed" contenteditable="true" data-ph="Yazmaya buradan başla…">' + sanitize(it.html) + '</div></div>' +
      '<div class="row between"><span class="meta" id="wc"></span><span class="meta" id="savestate"></span></div>' +
      '<div class="row between"><button class="link" data-act="guide">Yazım kılavuzu</button>' + (it.status === 'taslak' ? '<button class="link" style="color:var(--muted)" data-act="deleteDraft" data-id="' + id + '">Taslağı sil</button>' : '') + '</div>' +
      '</div></div>';
    return h;
  }
  var saveTimer, dirty = {};
  function scheduleSave(id) {
    var st = $('#savestate'); if (st) st.textContent = 'Kaydediliyor…';
    clearTimeout(saveTimer); saveTimer = setTimeout(function () { flushSave(id); }, 900);
  }
  function flushSave(id) {
    clearTimeout(saveTimer);
    var it = W['item:' + id]; if (!it || !dirty[id]) return Promise.resolve();
    var patch = { section: it.section, title: it.title, dek: it.dek, img: it.img, img_cap: it.img_cap, credit: it.credit, html: it.html };
    dirty[id] = false;
    return sb.from('items').update(patch).eq('id', id).select(ITEM_COLS).maybeSingle().then(function (r) {
      if (r.error) throw r.error;
      if (r.data) setItem(r.data, true);
      var st = $('#savestate'); if (st) st.textContent = 'Kaydedildi';
    }).catch(function (e) { dirty[id] = true; var st = $('#savestate'); if (st) st.textContent = 'Kaydedilemedi'; toast(errText(e)); });
  }
  function updateWordCount(id) {
    var it = W['item:' + id], el = $('#wc'); if (!it || !el) return;
    var n = words(it.html); el.textContent = fmtInt(n) + ' kelime · ' + minutes(n) + ' dk';
  }
  function bindEditor(id) {
    var ed = $('#ed'); if (!W['item:' + id] || !ed) return;
    function cur() { return W['item:' + id]; }
    try { document.execCommand('defaultParagraphSeparator', false, 'p'); } catch (e) { /* eski tarayıcı */ }
    function touched() { dirty[id] = true; scheduleSave(id); }
    $all('[data-f]').forEach(function (el) {
      var ev = el.tagName === 'SELECT' ? 'change' : 'input';
      el.addEventListener(ev, function () { cur()[el.getAttribute('data-f')] = el.value; touched(); });
    });
    ed.addEventListener('input', function () {
      if (ed.innerHTML && !ed.firstElementChild && ed.textContent.trim()) document.execCommand('formatBlock', false, 'p');
      cur().html = sanitize(ed.innerHTML); touched(); updateWordCount(id);
    });
    ed.addEventListener('blur', function () { cur().html = sanitize(ed.innerHTML); if (dirty[id]) flushSave(id); });
    ed.addEventListener('paste', function (e) {
      e.preventDefault();
      var text = (e.clipboardData || window.clipboardData).getData('text/plain');
      document.execCommand('insertHTML', false, text.split(/\n{2,}/).map(function (p) { return '<p>' + esc(p).replace(/\n/g, '<br>') + '</p>'; }).join(''));
    });
    $all('.toolbar button').forEach(function (b) {
      b.addEventListener('mousedown', function (e) { e.preventDefault(); });
      b.addEventListener('click', function (e) {
        e.preventDefault(); var c = b.getAttribute('data-cmd');
        if (c !== 'image' && c !== 'link') ed.focus();
        if (c === 'h3') toggleBlock('H3');
        else if (c === 'quote') toggleBlock('BLOCKQUOTE');
        else if (c === 'bold' || c === 'italic') document.execCommand(c);
        else if (c === 'image') pickImage(function (url) {
          ed.focus(); restoreRange();
          document.execCommand('insertHTML', false, '<figure><img src="' + url + '"><figcaption>Görsel açıklaması</figcaption></figure><p><br></p>');
          ed.dispatchEvent(new Event('input'));
        }, true);
        else if (c === 'link') askLink();
        ed.dispatchEvent(new Event('input'));
      });
    });
    document.addEventListener('selectionchange', rememberRange);
    updateWordCount(id);
  }
  var savedRange = null;
  function rememberRange() { var sel = window.getSelection(), ed = $('#ed'); if (ed && sel.rangeCount && ed.contains(sel.anchorNode)) savedRange = sel.getRangeAt(0).cloneRange(); }
  function restoreRange() { if (!savedRange) return; var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(savedRange); }
  function toggleBlock(tag) {
    var sel = window.getSelection(); if (!sel.rangeCount) return;
    var n = sel.anchorNode; while (n && n.nodeType !== 1) n = n.parentNode;
    var inside = n && n.closest && n.closest(tag.toLowerCase());
    document.execCommand('formatBlock', false, inside ? 'P' : tag);
  }
  function askLink() {
    var hadSel = savedRange && !savedRange.collapsed;
    sheet('<div class="h20">Bağlantı ekle</div><p class="ui14 muted" style="margin:6px 0 12px">' + (hadSel ? 'Seçtiğin metin bağlantıya dönüşecek.' : 'Önce metinde bağlantı olacak kelimeleri seç.') + '</p>' +
      '<input class="input" id="linkurl" type="url" placeholder="https://" ' + (hadSel ? '' : 'disabled') + '>' +
      '<div class="row mt16"><button class="btn outline grow" data-act="closeSheet">Vazgeç</button><button class="btn primary grow" data-act="applyLink" ' + (hadSel ? '' : 'disabled') + '>Ekle</button></div>');
    var inp = $('#linkurl'); if (inp && hadSel) setTimeout(function () { inp.focus(); }, 50);
  }

  // görsel seçme ve sunucuya yükleme
  var pickCb = null, pickSmall = false, pickSquare = false;
  function pickImage(cb, small) { pickCb = cb; pickSquare = small === 'kare'; pickSmall = !!small; var f = $('#filepick'); f.value = ''; f.click(); }
  $('#filepick').addEventListener('change', function () {
    var file = this.files && this.files[0]; if (!file || !pickCb) return;
    var cb = pickCb; pickCb = null;
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var sx = 0, sy = 0, w = img.width, h = img.height;
        if (pickSquare) { var m = Math.min(w, h); sx = (w - m) / 2; sy = (h - m) / 2; w = h = m; }
        var max = pickSquare ? 600 : pickSmall ? 1000 : 1400, k = Math.min(1, max / Math.max(w, h));
        var c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
        c.getContext('2d').drawImage(img, sx, sy, w, h, 0, 0, c.width, c.height);
        toast('Görsel yükleniyor…');
        c.toBlob(function (blob) {
          var path = ME.user.id + '/' + Date.now() + '-' + Math.random().toString(36).slice(2, 8) + '.jpg';
          sb.storage.from('gorseller').upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000' }).then(function (r) {
            if (r.error) throw r.error;
            cb(sb.storage.from('gorseller').getPublicUrl(path).data.publicUrl);
            toast('Görsel eklendi.');
          }).catch(function (e) { toast(errText(e)); });
        }, 'image/jpeg', 0.82);
      };
      img.onerror = function () { toast('Bu görsel açılamadı.'); };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });

  function draftAsArticle(it) {
    var n = words(it.html);
    return { id: it.id, section: it.section, title: it.title || 'Başlıksız yazı', dek: it.dek, author: it.author_id, authorName: itemName(it), authorImg: (it.profiles && it.profiles.img) || (ME.user && it.author_id === ME.user.id ? myImg() : ''), mins: minutes(n),
      date: fmtDate(it.edited_at), img: it.img, imgCap: it.img_cap,
      credit: it.credit ? (it.section === 'foto' ? 'Fotoğraf: ' : 'Çizim: ') + it.credit : '', html: it.html, cartoon: it.cartoon || it.section === 'karikatur' };
  }

  function vPreview(id) {
    var g = gate('Yazı önizlemesi'); if (g === null) return ''; if (g) return g;
    var it = cachedItem(id);
    if (it === undefined) return topbar('Yazı önizlemesi', { back: '/yaz', sans: true }) + '<div class="screen pad">' + loadingBox() + '</div>';
    if (!it) return notFound();
    if (it.status === 'yayinda' && it.article_id && art(it.article_id)) { setTimeout(function () { replace('/yazi/' + it.article_id); }, 0); return ''; }
    var mine = ME.user && it.author_id === ME.user.id;
    var editable = mine && /taslak|duzeltme/.test(it.status);
    var a = draftAsArticle(it);
    var label = editable ? 'Önizleme · Henüz yayımlanmadı' : STATUS[it.status][0];
    var btn = editable ? (it.status === 'duzeltme' ? 'Tekrar gönder' : 'Editöre gönder') : '';
    var h = '<div class="banner">' + esc(label) + '</div>' + topbar('Yazı önizlemesi', { back: '/yaz', right: editable ? '<button class="btn primary sm" data-act="submit" data-id="' + id + '">' + btn + '</button>' : '', sans: true });
    h += articleBody(a, { bylineExtra: (editable ? 'Taslak' : 'Gönderim: ' + fmtStamp(it.sent_at)) + ' · ' + a.mins + ' dk okuma', noAuthorBox: true });
    if (editable) h += '<div class="actionbar mt24"><button class="btn outline" data-go="/yaz/duzenle/' + id + '">Düzenlemeye dön</button><button class="btn primary" data-act="submit" data-id="' + id + '">' + btn + '</button></div>';
    return '<div class="screen">' + h + '</div>';
  }

  function markedBody(it) {
    var dekHtml = esc(it.dek), cards = [];
    var tpl = document.createElement('div'); tpl.innerHTML = sanitize(it.html);
    (it.comments || []).forEach(function (c, i) {
      var n = ('0' + (i + 1)).slice(-2);
      var card = '<div class="ccard"><div class="who">' + n + ' · ' + esc(c.by || 'Editör') + '</div>' + esc(c.note) + '</div>';
      if (c.target === 'dek') { dekHtml = '<mark class="c">' + dekHtml + '</mark><span class="cnum">' + n + '</span>'; cards.push({ dek: true, html: card }); return; }
      var placed = false;
      if (c.quote) {
        $all('p, blockquote, h3, figcaption', tpl).some(function (el) {
          if (el.textContent.indexOf(c.quote) < 0) return false;
          var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), node;
          while ((node = walker.nextNode())) {
            var j = node.nodeValue.indexOf(c.quote);
            if (j >= 0) {
              var after = node.splitText(j); after.splitText(c.quote.length);
              var m = document.createElement('mark'); m.className = 'c'; after.parentNode.replaceChild(m, after); m.appendChild(after);
              m.insertAdjacentHTML('afterend', '<span class="cnum">' + n + '</span>');
              break;
            }
          }
          (el.closest('figure') || el).insertAdjacentHTML('afterend', card);
          placed = true; return true;
        });
      }
      if (!placed) cards.push({ html: card });
    });
    return {
      body: tpl.innerHTML + cards.filter(function (c) { return !c.dek; }).map(function (c) { return c.html; }).join(''),
      dek: dekHtml, dekCard: cards.filter(function (c) { return c.dek; }).map(function (c) { return c.html; }).join('')
    };
  }
  function vFeedback(id) {
    var g = gate('Editör geri bildirimi'); if (g === null) return ''; if (g) return g;
    var it = cachedItem(id);
    if (it === undefined) return topbar('Editör geri bildirimi', { back: '/yaz', sans: true }) + '<div class="screen pad">' + loadingBox() + '</div>';
    if (!it) return notFound();
    var mb = markedBody(it), a = draftAsArticle(it);
    var h = topbar('Editör geri bildirimi', { back: '/yaz', sans: true }) + '<div class="screen"><div class="pad" style="padding-top:16px"><div class="tag red">Düzeltme istendi · ' + (it.comments || []).length + ' yorum</div></div>';
    h += articleBody(a, { dekHtml: mb.dek, afterDek: mb.dekCard ? '<div class="mt12">' + mb.dekCard + '</div>' : '', bodyHtml: mb.body, noAuthorBox: true, bylineExtra: 'Gönderim: ' + fmtStamp(it.sent_at) });
    if (it.editor_note) h += '<div class="pad"><div class="card mt8"><div class="label">Editörün notu</div><p class="dek sm mt8" style="color:var(--ink)">' + esc(it.editor_note) + '</p></div></div>';
    if (it.status === 'duzeltme') h += '<div class="actionbar mt24"><button class="btn outline" data-go="/yaz/duzenle/' + id + '">Düzenlemeye dön</button><button class="btn primary" data-act="submit" data-id="' + id + '">Tekrar gönder</button></div>';
    return h + '</div>';
  }

  // ================================================================== EDİTÖR
  function editorGate(title, back) {
    if (!ME.ready) return topbar(title, { back: back, sans: true }) + '<div class="screen pad">' + loadingBox() + '</div>';
    if (!isEditor()) return topbar(title, { back: back || '/profil', sans: true }) + '<div class="screen pad" style="padding-top:24px">' + emptyBox('Bu sayfa editörler için', 'Editör hesabıyla giriş yaptığında burada gelen yazıları görebilirsin.') + '</div>';
    return '';
  }
  function vDesk() {
    var g = editorGate('Editör masası', '/profil'); if (g) return g;
    var r1 = need('desk', loadDeskItems), r2 = need('deskRow', loadDesk), r3 = need('people', loadPeople);
    var h = topbar('Editör masası', { back: '/profil', sans: true }) + '<div class="screen pad" style="padding-top:20px"><div class="label">Editör hesabı</div>';
    if (!(r1 && r2 && r3)) return h + loadingBox() + '</div>';
    // bekleyen başvuru varsa sayfanın en üstünde durur
    var cands = applicants(), half = unfinished();
    var halfBox = half.length ? '<div class="card mt12"><div class="ui14" style="font-weight:500">Başvurusu yarım kalanlar (' + half.length + ')</div>' +
      '<p class="meta mt4">Giriş kodu istediler ama adlarını henüz kaydetmediler. Kaydedince başvuruları onayına düşer.</p>' +
      half.map(function (p) { return '<div class="meta mt4" style="word-break:break-all;color:var(--ink)">' + esc(p.email || '') + '</div>'; }).join('') + '</div>' : '';
    if (cands.length) {
      h += '<h1 class="h32 mt8">Yazar başvuruları</h1><p class="dek sm mt8">' + cands.length + ' öğrenci onayını bekliyor.</p><div class="list mt8">' + cands.map(function (p) {
        return '<div class="item" style="align-items:flex-start">' + face(p.img, 48) + '<div class="grow"><div class="h18">' + esc(p.full_name) + '</div>' +
          '<div class="meta" style="word-break:break-all">' + esc(p.email || '') + '</div>' + (p.class_info ? '<div class="meta">' + esc(p.class_info) + '</div>' : '') +
          '<div class="row mt8" style="gap:8px"><button class="btn outline sm" data-act="rejectWriter" data-id="' + p.id + '">Reddet</button><button class="btn primary sm" data-act="approveWriter" data-id="' + p.id + '">Yazar olarak onayla</button></div></div></div>';
      }).join('') + '</div>' + halfBox + '<h2 class="h32 mt32">Gelen yazılar</h2>';
    } else h += '<h1 class="h32 mt8">Gelen yazılar</h1>';
    var all = W.desk.order.map(function (id) { return W.desk[id]; }), f = S.deskFilter;
    var filters = [['hepsi', 'Tümü'], ['editorde', 'Yeni'], ['incelemede', 'İncelemede'], ['onaylandi', 'Onaylandı'], ['duzeltme', 'Yazarda'], ['taslak', 'Taslaklar']];
    var lbl = { editorde: ['Yeni', 'red'], incelemede: ['İncelemede', 'ink'], onaylandi: ['Onaylandı', 'green'], duzeltme: ['Düzeltme istendi', ''], taslak: ['Taslak', ''] };
    function inF(it, k) { return k === 'hepsi' ? it.status !== 'taslak' : it.status === k; }
    var shown = all.filter(function (it) { return inF(it, f); });
    var empties = all.filter(isEmptyDraft);
    h += '<div class="chips mt16">' + filters.map(function (x) {
      var n = all.filter(function (it) { return inF(it, x[0]); }).length;
      return '<button class="chip' + (f === x[0] ? ' on' : '') + '" data-act="dfilter" data-t="' + x[0] + '">' + x[1] + ' <span class="n">' + n + '</span></button>';
    }).join('') + '</div>';
    if (f === 'taslak') {
      h += '<p class="meta mt12">Yazarların henüz göndermediği taslaklar. Uzun süredir bekleyen ya da boş kalanları silerek masayı temiz tutabilirsin.</p>' +
        (empties.length ? '<button class="btn outline block mt12" data-act="cleanEmpty">Boş taslakları temizle (' + empties.length + ')</button>' : '');
    }
    h += '<div class="list mt8">' +
      (shown.length ? shown.map(function (it) {
        var n = words(it.html), l = lbl[it.status];
        if (it.status === 'taslak') {
          return '<div class="item" style="align-items:center"><div class="grow gap4"><div class="row between"><span class="tag">Taslak</span><span class="meta">Son düzenleme: ' + esc(fmtDate(it.edited_at)) + '</span></div>' +
            '<div class="label mt8">' + esc(sec(it.section).label) + '</div><h3 class="h18">' + esc(it.title || 'Başlıksız yazı') + '</h3>' +
            '<div class="meta">' + esc(itemName(it)) + ' · ' + fmtInt(n) + ' kelime</div></div>' +
            '<button class="btn outline sm" data-act="deleteItem" data-id="' + it.id + '">Sil</button></div>';
        }
        return '<button class="item" style="width:100%;text-align:left;align-items:center" data-act="review" data-id="' + it.id + '"><div class="grow gap4">' +
          '<div class="row between"><span class="tag ' + l[1] + '">' + l[0] + '</span><span class="meta">' + esc(fmtStamp(it.sent_at)) + '</span></div>' +
          '<div class="label mt8">' + esc(sec(it.section).label) + '</div><h3 class="h18">' + esc(it.title || 'Başlıksız yazı') + '</h3>' +
          '<div class="meta">' + esc(itemName(it)) + (it.section === 'karikatur' ? ' · Karikatür' : ' · ' + fmtInt(n) + ' kelime') + '</div></div>' + I.ileri + '</button>';
      }).join('') : emptyBox('Bu listede yazı yok', f === 'taslak' ? 'Bekleyen taslak yok.' : 'Yazarlar yazı gönderdiğinde burada görünür.')) + '</div>';

    var d = W.deskRow;
    if (d) {
      var filled = d.slots.filter(function (s) { return s.item; }).length;
      h += '<div class="card mt24"><div class="label">Yaklaşan sayı</div><h2 class="h24 mt8">Sayı ' + d.next_no + ' · ' + esc(fmtDay(d.next_date)) + '</h2><div class="mt8">' +
        d.slots.map(function (s, i) {
          var it = s.item && W.desk[s.item];
          return '<div class="slot"><span class="ui14" style="width:96px;flex:none;font-weight:500">' + esc(s.name) + '</span>' +
            '<span class="grow">' + (s.item ? '<span style="font-family:var(--serif);font-weight:600">' + esc(it ? it.title : 'Yerleştirilmiş yazı') + '</span>' : '<span class="empty-slot">Yer ayrılmadı</span>') + '</span>' +
            (s.item ? '<button class="link" style="font-size:12px" data-act="unslot" data-i="' + i + '">Çıkar</button>' : '') + '</div>';
        }).join('') + '</div>' +
        '<button class="btn primary block mt16" data-act="publishIssue" ' + (filled ? '' : 'disabled') + '>Sayı ' + d.next_no + '’ü yayımla</button>' +
        '<p class="meta mt8">Yayımlayınca sayı bütün okurların kapağına çıkar, önceki sayı arşive geçer.</p></div>';
    }

    var writers = W.people.filter(function (p) { return p.role === 'yazar'; });
    if (!cands.length) h += '<h2 class="h24 mt32">Yazar başvuruları</h2><div class="list mt8">' +
      emptyBox('Bekleyen başvuru yok', 'Öğrenciler giriş yapıp adını yazınca başvurusu bu sayfanın en üstünde görünür.') + '</div>' + halfBox;
    h += '<h2 class="h24 mt24">Yazarlar</h2><div class="list mt8">' +
      (writers.length ? writers.map(function (p) {
        return '<div class="item" style="align-items:center">' + face(p.img, 48) + '<div class="grow"><div class="h18">' + esc(p.full_name || p.email) + '</div>' +
          '<div class="meta">' + esc(p.email || '') + '</div></div><button class="link" style="color:var(--muted)" data-act="revokeWriter" data-id="' + p.id + '">Yetkiyi kaldır</button></div>';
      }).join('') : emptyBox('Henüz yazar yok', 'Onayladığın öğrenciler burada listelenir.')) + '</div>';
    return h + '</div>';
  }

  var lastSel = { text: '', where: '' };
  document.addEventListener('selectionchange', function () {
    var sel = window.getSelection(); if (!sel.rangeCount) return;
    var t = sel.toString().trim(); if (!t) return;
    var n = sel.anchorNode; while (n && n.nodeType !== 1) n = n.parentNode;
    if (!n) return;
    if (n.closest('#prose')) lastSel = { text: t, where: 'body' };
    else if (n.closest('#dek')) lastSel = { text: t, where: 'dek' };
  });

  function vReview(id) {
    var g = editorGate('Yazı inceleme', '/editor'); if (g) return g;
    var it = cachedItem(id);
    if (it === undefined) return topbar('Yazı inceleme', { back: '/editor', sans: true }) + '<div class="screen pad">' + loadingBox() + '</div>';
    if (!it) return notFound();
    if (it.status === 'editorde') {
      it.status = 'incelemede';
      sb.from('items').update({ status: 'incelemede' }).eq('id', id).then(function () { if (W.desk && W.desk[id]) W.desk[id].status = 'incelemede'; });
    }
    var mb = markedBody(it), a = draftAsArticle(it), n = words(it.html);
    var h = topbar('Yazı inceleme', { back: '/editor', sans: true }) + '<div class="screen"><div class="pad" style="padding-top:16px"><div class="label">Editör masası · İnceleme</div>' +
      '<div class="meta mt4">' + esc(itemName(it)) + (a.cartoon ? ' · Karikatür' : ' · ' + fmtInt(n) + ' kelime') + '</div></div>';
    h += articleBody(a, { dekHtml: mb.dek, afterDek: mb.dekCard ? '<div class="mt12">' + mb.dekCard + '</div>' : '', bodyHtml: mb.body, noAuthorBox: true, bylineExtra: 'Gönderim: ' + fmtStamp(it.sent_at) + ' · ' + a.mins + ' dk okuma' });
    if (!a.cartoon) h += '<div class="pad"><button class="btn outline block mt8" data-act="addComment" data-id="' + id + '">+ Kenar yorumu ekle</button>' +
      '<p class="meta mt8">Yorum eklemek istediğin cümleyi basılı tutarak seç, sonra bu düğmeye dokun.</p></div>';
    h += '<div class="pad mt24"><label class="field"><span>Yazara not</span><textarea class="textarea plain" id="enote" rows="3" placeholder="Yazara genel bir not bırak">' + esc(it.editor_note || '') + '</textarea></label>' +
      '<button class="link mt16" style="color:var(--muted);display:block" data-act="deleteItem" data-id="' + id + '">Bu yazıyı masadan sil</button></div>';
    var placed = W.deskRow && W.deskRow.slots.filter(function (s) { return s.item === id; })[0];
    h += '<div class="actionbar mt24" style="padding-left:16px;padding-right:16px"><button class="btn outline" data-act="requestFix" data-id="' + id + '">Düzeltme iste</button>' +
      (it.status === 'onaylandi' ? '' : '<button class="btn dark" data-act="approve" data-id="' + id + '">Onayla</button>') +
      '<button class="btn primary" data-act="toIssue" data-id="' + id + '">' + (placed ? 'Yeri değiştir' : 'Sayıya ekle') + '</button></div></div>';
    return h;
  }

  function vConfirm(id) {
    var g = editorGate('Sayı planı', '/editor'); if (g) return g;
    var it = cachedItem(id), ready = need('deskRow', loadDesk);
    if (it === undefined || !ready) return topbar('Sayı planı', { back: '/editor', sans: true }) + '<div class="screen pad">' + loadingBox() + '</div>';
    if (!it) return notFound();
    var d = W.deskRow, slot = d.slots.filter(function (s) { return s.item === id; })[0], a = draftAsArticle(it);
    return topbar('Sayı planı', { back: '/editor', sans: true }) + '<div class="screen pad" style="padding-top:28px">' +
      '<div class="check-circle">' + I.tik + '</div><div class="label mt24">Sayı ' + d.next_no + ' · ' + esc(trUpper(fmtDay(d.next_date))) + '</div>' +
      '<h1 class="h24 mt8">Yazı Sayı ' + d.next_no + '’e eklendi</h1>' +
      '<p class="dek sm mt8">Yazı, ' + esc(slot ? trLower(slot.name) : 'sayı') + ' olarak sayı planına yerleştirildi.</p>' +
      '<div class="label muted mt32">Kapaktaki görünüm</div><div class="card mt8">' +
      (a.img ? '<img class="wide-img" src="' + esc(a.img) + '" alt="" style="margin-bottom:12px">' : '') +
      '<div class="label">' + esc(sec(a.section).label) + '</div><h2 class="h24 mt8">' + esc(a.title) + '</h2>' + (a.cartoon ? '' : '<p class="dek sm mt8">' + esc(a.dek) + '</p>') +
      '<div class="meta mt12" style="color:var(--ink)">Yazan: ' + esc(a.authorName) + '</div><div class="meta">' + a.mins + ' dk okuma</div></div>' +
      '<button class="btn primary block mt24" data-act="toDesk">Editör masasına dön</button></div>';
  }

  function notFound() {
    return topbar('Bulunamadı', { back: '/' }) + '<div class="screen pad" style="padding-top:24px">' + emptyBox('Bu sayfa bulunamadı', 'Kapağa dönüp yeniden deneyebilirsin.') + '</div>';
  }

  // ------------------------------------------------------------------ sayfa altı penceresi
  function sheet(html) {
    closeSheet();
    var bg = document.createElement('div'); bg.className = 'sheet-bg'; bg.id = 'sheet';
    bg.innerHTML = '<div class="sheet">' + html + '</div>';
    bg.addEventListener('click', function (e) { if (e.target === bg) closeSheet(); });
    document.body.appendChild(bg);
  }
  function closeSheet() { var s = $('#sheet'); if (s) s.remove(); }
  function confirmSheet(title, text, okLabel, act, id) {
    sheet('<div class="h20">' + esc(title) + '</div><p class="ui14 muted" style="margin:6px 0 16px">' + esc(text) + '</p>' +
      '<div class="row"><button class="btn outline grow" data-act="closeSheet">Vazgeç</button><button class="btn primary grow" data-act="' + act + '" data-id="' + esc(id || '') + '">' + esc(okLabel) + '</button></div>');
  }

  // ------------------------------------------------------------------ çizim
  var started = false, lastRoute = '';
  function render(fromNav) {
    var r = route(), p = r[0] || '';
    // düzenleyiciden çıkarken bekleyen kaydı gönder; hiç yazılmamış taslağı sil
    if (lastRoute.indexOf('yaz/duzenle/') === 0 && location.hash.indexOf('#/yaz/duzenle/') !== 0) {
      var leftId = lastRoute.split('/')[2], li = W['item:' + leftId];
      if (li && li.status === 'taslak' && !(li.title || '').trim() && !(li.dek || '').trim() && !li.img && !words(li.html)) {
        dirty[leftId] = false; clearTimeout(saveTimer);
        sb.from('items').delete().eq('id', leftId).then(function () { delete W['item:' + leftId]; if (W.mine && W.mine[leftId]) { delete W.mine[leftId]; W.mine.order = W.mine.order.filter(function (x) { return x !== leftId; }); render(false); } });
      } else flushSave(leftId);
    }
    if (fromNav && p === 'yaz' && !r[1]) markStale('mine');
    if (fromNav && (p === 'yaz' || p === 'profil') && !r[1]) watchPeople(true);
    if (fromNav && p === 'profil' && r[1] === 'duzenle') PE = null;
    if (fromNav && p === 'editor' && !r[1]) markStale('desk', 'deskRow', 'people');
    if (fromNav && /^(yaz|editor)$/.test(p) && r[2] && r[1] !== 'duzenle') markStale('item:' + r[2]);
    lastRoute = r.join('/');
    if (!started) {
      started = true;
      if (!r.length) { app.innerHTML = vSplash(); setTimeout(function () { replace(S.onboarded ? '/' : '/hosgeldin'); }, 1100); return; }
    }
    closeSheet();
    var h = '', after = null;
    if (p === '') { h = vCover(); after = function () { bindCover(fromNav); }; }
    else if (p === 'hosgeldin') h = vWelcome();
    else if (p === 'giris') h = vLogin();
    else if (p === 'yazi') { h = vArticle(r[1]); after = function () { bindProgress(); bindArticleMotion(fromNav); }; }
    else if (p === 'bolumler') h = vSections();
    else if (p === 'bolum') h = vSection(r[1]);
    else if (p === 'yazar') h = vAuthor(r[1]);
    else if (p === 'arsiv') h = vArchive();
    else if (p === 'sayi') h = vIssue(r[1]);
    else if (p === 'ara') { h = vSearch(); after = bindSearch; }
    else if (p === 'profil' && r[1] === 'duzenle') { h = vProfileEdit(); after = bindProfileEdit; }
    else if (p === 'profil') h = vProfile();
    else if (p === 'yaz' && !r[1]) h = vWriter();
    else if (p === 'yaz' && r[1] === 'duzenle') { h = vEditor(r[2]); after = function () { bindEditor(r[2]); }; }
    else if (p === 'yaz' && r[1] === 'onizle') h = vPreview(r[2]);
    else if (p === 'yaz' && r[1] === 'geri-bildirim') h = vFeedback(r[2]);
    else if (p === 'editor' && !r[1]) h = vDesk();
    else if (p === 'editor' && r[1] === 'incele') h = vReview(r[2]);
    else if (p === 'editor' && r[1] === 'onay') h = vConfirm(r[2]);
    else h = notFound();
    if (!h) return;
    // düzenleyici açıkken arka planda yeniden çizme (yazılanı kaybetmemek için)
    if (!fromNav && p === 'yaz' && r[1] === 'duzenle' && $('#ed') && $('#ed').getAttribute('data-for') === r[2]) return;
    // kapak aynıysa yeniden çizme (açılış hareketi yarıda kesilmesin, kaydırma yeri korunsun)
    if (p === '' && !fromNav && PX.html === h && $('#px')) return;
    PX.html = p === '' ? h : null;
    var y = fromNav ? 0 : (scrollMemo[location.hash] || window.scrollY);
    pxCleanup();
    document.documentElement.classList.toggle('px-wide', p === '');
    app.innerHTML = h;
    var ed = $('#ed'); if (ed) ed.setAttribute('data-for', r[2]);
    if (fromNav) { app.classList.remove('view-enter'); void app.offsetWidth; app.classList.add('view-enter'); }
    $all('#prose').forEach(function (el) { if (p === 'yazi' || r[1] === 'onizle') addEndmark(el); });
    if (after) after();
    window.scrollTo(0, y);
    if (p === '' && window.ScrollTrigger && PX.ctx) window.ScrollTrigger.update();
  }
  function bindProgress() {
    var bar = $('#progress'); if (!bar) return;
    function upd() { var max = document.documentElement.scrollHeight - window.innerHeight; bar.style.width = (max > 0 ? Math.min(100, window.scrollY / max * 100) : 0) + '%'; }
    window.removeEventListener('scroll', window.__mProg || function () {});
    window.__mProg = upd; window.addEventListener('scroll', upd, { passive: true }); upd();
  }
  function bindSearch() {
    var qi = $('#q'); searchResults('');
    var t; qi.addEventListener('input', function () { clearTimeout(t); t = setTimeout(function () { searchResults(qi.value); }, 120); });
    qi.addEventListener('keydown', function (e) { if (e.key === 'Enter') { rememberSearch(qi.value); qi.blur(); } });
    qi.addEventListener('change', function () { rememberSearch(qi.value); });
  }
  function isReaderRoute() { var r = route(), p = r[0] || ''; if (p === 'profil' && r[1]) return false; return /^(|yazi|bolumler|bolum|yazar|arsiv|sayi|profil)$/.test(p); }

  // ------------------------------------------------------------------ eylemler
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-go],[data-act],[data-tab]'); if (!t) return;
    if (t.hasAttribute('data-tab')) {
      e.preventDefault(); var to = t.getAttribute('data-tab');
      if ('#' + to !== location.hash && !(to === '/' && (location.hash === '' || location.hash === '#/'))) go(to); else window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (t.hasAttribute('data-go')) { e.preventDefault(); go(t.getAttribute('data-go')); return; }
    e.preventDefault();
    var A = actions[t.getAttribute('data-act')]; if (A) A(t, t.getAttribute('data-id'));
  });

  function updItem(id, patch, btn) {
    busy(btn, true);
    return sb.from('items').update(patch).eq('id', id).select(ITEM_COLS).maybeSingle().then(function (r) {
      busy(btn, false);
      if (r.error) throw r.error;
      if (!r.data) throw new Error('Bu yazıyı değiştirme yetkin yok.');
      setItem(r.data); return r.data;
    }, function (e) { busy(btn, false); throw e; });
  }
  function updDesk(slots) {
    return sb.from('desk').update({ slots: slots }).eq('id', 1).select('*').maybeSingle().then(function (r) {
      if (r.error) throw r.error; W.deskRow = r.data; return r.data;
    });
  }
  function keepNote(id) { var n = $('#enote'); if (n && W['item:' + id]) W['item:' + id].editor_note = n.value; }

  var actions = {
    back: function (t) { back(t.getAttribute('data-fb')); },
    pxTop: function () { window.scrollTo({ top: 0, behavior: 'smooth' }); },
    pxTo: function (t, id) {
      var el = document.getElementById(id); if (!el) return;
      var top = el.getBoundingClientRect().top + window.scrollY - (($('#pxhd') || {}).offsetHeight || 0);
      window.scrollTo({ top: top, behavior: 'smooth' });
    },
    pxArch: function (t, dir) { var a = $('#pxarch'); if (a) a.scrollBy({ left: (+dir) * a.clientWidth * .8, behavior: 'smooth' }); },
    asReader: function () { S.onboarded = true; save(); replace('/'); },
    toLogin: function () { S.onboarded = true; save(); LOGIN.step = 'email'; go('/giris'); },
    sendCode: function (t) {
      var inp = $('#lemail'), email = ((inp && inp.value) || LOGIN.email || '').trim().replace(/İ/g, 'i').toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { toast('Geçerli bir e-posta adresi yaz.'); return; }
      if (Date.now() - LOGIN.sentAt < 60000 && LOGIN.email === email) { toast('Yeni kod için bir dakika bekle.'); return; }
      busy(t, true);
      sb.auth.signInWithOtp({ email: email, options: { shouldCreateUser: true, emailRedirectTo: IN_APP ? CFG.redirect : location.origin + location.pathname } }).then(function (r) {
        busy(t, false);
        if (r.error) { toast(/rate|limit/i.test(r.error.message) ? 'Çok sık deneme yapıldı; birkaç dakika sonra tekrar dene.' : errText(r.error)); return; }
        LOGIN.email = email; LOGIN.sentAt = Date.now(); LOGIN.step = 'code'; S.loginEmail = email; save(); render(false);
        toast('Giriş kodu gönderildi.');
      });
    },
    verifyCode: function (t) {
      var code = (($('#lcode') || {}).value || '').replace(/\D/g, '');
      if (code.length < 6) { toast('E-postadaki kodu eksiksiz yaz.'); return; }
      busy(t, true);
      sb.auth.verifyOtp({ email: LOGIN.email, token: code, type: 'email' }).then(function (r) {
        busy(t, false);
        if (r.error) { toast(/expired|invalid/i.test(r.error.message) ? 'Kod hatalı ya da süresi dolmuş.' : errText(r.error)); return; }
        LOGIN.step = 'email'; afterLogin();
      });
    },
    changeEmail: function () { LOGIN.step = 'email'; render(false); },
    saveProfile: function (t) {
      var name = ($('#pname').value || '').trim(), cls = ($('#pclass').value || '').trim();
      if (name.split(/\s+/).length < 2) { toast('Adını ve soyadını yaz.'); return; }
      busy(t, true);
      sb.from('profiles').update({ full_name: name, class_info: cls }).eq('id', ME.user.id).select('*').maybeSingle().then(function (r) {
        busy(t, false);
        if (r.error) { toast(errText(r.error)); return; }
        if (!r.data) { toast('Başvurun kaydedilemedi. Çıkış yapıp yeniden giriş yap.'); return; }
        ME.profile = r.data; LOGIN.step = 'email'; replace('/yaz');
        if (ME.profile.role === 'aday') toast('Başvurun editöre iletildi.');
      });
    },
    pickAvatar: function () { pickImage(function (url) { if (PE) PE.img = url; render(false); }, 'kare'); },
    dropAvatar: function () { if (PE) PE.img = ''; render(false); },
    saveAuthorProfile: function (t) {
      if (!PE) return;
      var name = PE.name.trim().replace(/\s+/g, ' '), cls = PE.cls.trim(), bio = PE.bio.trim();
      if (name.split(' ').length < 2) { toast('Adını ve soyadını yaz.'); return; }
      busy(t, true);
      sb.from('profiles').update({ full_name: name, class_info: cls, bio: bio || null, img: PE.img || null }).eq('id', ME.user.id).select('*').maybeSingle().then(function (r) {
        busy(t, false);
        if (r.error) { toast(errText(r.error)); return; }
        if (!r.data) { toast('Profil kaydedilemedi.'); return; }
        ME.profile = r.data; PE = null;
        var a = C.authors[ME.user.id];
        if (a) { a.name = name; a.cls = cls; a.img = r.data.img; a.bio = bio; if (bio) a.short = shortBio(bio); }
        loadContent().catch(function () {});
        back('/profil'); toast('Profilin kaydedildi.');
      });
    },
    recheck: function () { loadProfile().then(function () { W = {}; render(false); toast(isWriter() ? 'Yazar hesabın açıldı.' : 'Başvurun hâlâ editörde.'); }); },
    logout: function () { confirmSheet('Çıkış yapılsın mı?', 'Taslakların sunucuda kalır; tekrar giriş yaptığında karşına çıkar.', 'Çıkış yap', 'doLogout'); },
    doLogout: function () { closeSheet(); sb.auth.signOut().then(function () { W = {}; ME.user = null; ME.profile = null; replace('/profil'); render(false); toast('Çıkış yapıldı.'); }); },
    refresh: function () {
      toast('Denetleniyor…');
      loadContent().then(function (ch) { toast(ch ? 'Yeni içerik indirildi.' : 'Her şey güncel.'); render(false); }).catch(function (e) { toast(errText(e)); });
    },

    save: function (t, id) {
      var i = S.saved.indexOf(id); if (i >= 0) S.saved.splice(i, 1); else S.saved.unshift(id); save();
      var on = S.saved.indexOf(id) >= 0;
      t.classList.toggle('on', on); t.innerHTML = (on ? I.kaydetDolu : I.kaydet) + '<span>' + (on ? 'Kaydedildi' : 'Kaydet') + '</span>';
      toast(on ? 'Okuma defterine kaydedildi.' : 'Kaydedilenlerden çıkarıldı.');
    },
    share: function (t, id) {
      var a = art(id), link = WEB + '#/yazi/' + id;
      var text = a.title + ' — ' + author(a.author).name + '\n\n' + (a.dek || '') + '\n\nMecmua, Sayı ' + a.issue + '\n' + link;
      if (window.AndroidMecmua) window.AndroidMecmua.share(a.title, text);
      else if (navigator.share) navigator.share({ title: a.title, text: (a.dek || a.title), url: link }).catch(function () {});
      else { try { navigator.clipboard.writeText(link); toast('Yazının bağlantısı kopyalandı.'); } catch (e) { toast(link); } }
    },
    radio: function () { radioToggle(); },
    shareSite: function () {
      if (window.AndroidMecmua) window.AndroidMecmua.share('Mecmua', 'Mecmua — Yeni Medya ve İletişim öğrencilerinin haftalık dergisi\n' + WEB);
      else if (navigator.share) navigator.share({ title: 'Mecmua', url: WEB }).catch(function () {});
      else { try { navigator.clipboard.writeText(WEB); toast('Bağlantı kopyalandı.'); } catch (e) { toast(WEB); } }
    },
    textsize: function () {
      S.textSize = (S.textSize + 1) % 3; save(); applyTextSize();
      toast('Yazı boyutu: ' + ['Varsayılan', 'Büyük', 'Çok büyük'][S.textSize]);
      if (route()[0] === 'profil') render(false);
    },
    follow: function (t, id) {
      var i = S.follows.indexOf(id); if (i >= 0) S.follows.splice(i, 1); else S.follows.push(id); save();
      var on = S.follows.indexOf(id) >= 0; t.textContent = on ? 'Takip ediliyor' : 'Takip et';
      t.classList.toggle('dark', on); t.classList.toggle('outline', !on);
    },
    searchFor: function (t) { var qs = t.getAttribute('data-q'); $('#q').value = qs; rememberSearch(qs); searchResults(qs); },
    closeSheet: function () { closeSheet(); },

    // yazar
    wtab: function (t) { S.writerTab = t.getAttribute('data-t'); save(); render(false); },
    newDraft: function (t) {
      busy(t, true);
      sb.from('items').insert({ section: 'kose', author_id: ME.user.id }).select(ITEM_COLS).single().then(function (r) {
        busy(t, false);
        if (r.error) { toast(errText(r.error)); return; }
        setItem(r.data); delete W.mine; go('/yaz/duzenle/' + r.data.id);
      });
    },
    openItem: function (t, id) {
      var it = W.mine && W.mine[id]; if (it) W['item:' + id] = it;
      if (!it || it.status === 'taslak') go('/yaz/duzenle/' + id);
      else if (it.status === 'duzeltme') go('/yaz/geri-bildirim/' + id);
      else if (it.status === 'yayinda' && it.article_id && art(it.article_id)) go('/yazi/' + it.article_id);
      else go('/yaz/onizle/' + id);
    },
    preview: function (t, id) { flushSave(id).then(function () { go('/yaz/onizle/' + id); }); },
    pickCover: function (t, id) {
      pickImage(function (url) {
        var it = W['item:' + id]; it.img = url; dirty[id] = true; flushSave(id);
        var b = $('.cover-pick'); if (b) b.innerHTML = '<img src="' + esc(url) + '" alt=""><span class="ui14" style="font-weight:500">Kapak görselini değiştir</span>';
      });
    },
    deleteDraft: function (t, id) { confirmSheet('Taslak silinsin mi?', 'Bu işlem geri alınamaz.', 'Sil', 'doDelete', id); },
    doDelete: function (t, id) {
      closeSheet(); dirty[id] = false; clearTimeout(saveTimer);
      sb.from('items').delete().eq('id', id).then(function (r) {
        if (r.error) { toast(errText(r.error)); return; }
        delete W['item:' + id]; delete W.mine; replace('/yaz'); toast('Taslak silindi.');
      });
    },
    guide: function () {
      sheet('<div class="h20">Yazım kılavuzu</div><div class="ui14 gap12 mt12" style="font-size:15px;line-height:22px">' +
        '<p style="margin:0"><b>Başlık</b> kısa ve merak uyandırıcı olsun; on kelimeyi geçmesin.</p>' +
        '<p style="margin:0"><b>Spot</b> yazının ne anlattığını bir iki cümlede söylesin.</p>' +
        '<p style="margin:0"><b>İddialar</b> için kaynak göster; röportajlarda konuşanın iznini al.</p>' +
        '<p style="margin:0"><b>Görseller</b> sana ait olsun ya da kullanma izni bulunsun; çizen ya da çekeni belirt.</p>' +
        '<p style="margin:0"><b>Uzunluk:</b> haber 300–600, köşe yazısı ve deneme 600–1.200, röportaj 800–1.500 kelime.</p></div>' +
        '<button class="btn primary block mt24" data-act="closeSheet">Anladım</button>');
    },
    applyLink: function () {
      var url = ($('#linkurl').value || '').trim(); if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
      closeSheet(); var ed = $('#ed'); ed.focus(); restoreRange(); document.execCommand('createLink', false, url); ed.dispatchEvent(new Event('input'));
    },
    submit: function (t, id) {
      var it = W['item:' + id]; if (!it) return;
      var edEl = $('#ed'); if (edEl) { var h = sanitize(edEl.innerHTML); if (h !== it.html) { it.html = h; dirty[id] = true; } }
      var n = words(it.html), cartoon = it.section === 'karikatur', missing = [];
      if (!(it.title || '').trim()) missing.push('başlık');
      if (!cartoon && !(it.dek || '').trim()) missing.push('spot');
      if (cartoon && !it.img) missing.push('karikatür görseli');
      if (!cartoon && n < 30) missing.push('en az 30 kelimelik metin');
      if (missing.length) { toast('Göndermeden önce ekle: ' + missing.join(', ') + '.'); return; }
      confirmSheet(it.status === 'duzeltme' ? 'Yazı tekrar gönderilsin mi?' : 'Yazı editöre gönderilsin mi?',
        'Editör inceleyene kadar yazıyı düzenleyemezsin. ' + fmtInt(n) + ' kelime · ' + minutes(n) + ' dk okuma.', 'Gönder', 'doSubmit', id);
    },
    doSubmit: function (t, id) {
      var re = W['item:' + id].status === 'duzeltme';
      flushSave(id).then(function () { return updItem(id, { status: 'editorde', cartoon: W['item:' + id].section === 'karikatur' }, t); }).then(function () {
        closeSheet(); delete W.mine; S.writerTab = 'hepsi'; save(); replace('/yaz');
        toast(re ? 'Yazın tekrar gönderildi.' : 'Yazın editöre gönderildi.');
      }).catch(function (e) { toast(errText(e)); });
    },

    // editör
    dfilter: function (t) { S.deskFilter = t.getAttribute('data-t'); save(); render(false); },
    review: function (t, id) { if (W.desk && W.desk[id]) W['item:' + id] = W.desk[id]; go('/editor/incele/' + id); },
    addComment: function (t, id) {
      var qs = lastSel.text;
      sheet('<div class="h20">Kenar yorumu</div>' +
        (qs ? '<p class="ui14" style="margin:8px 0 0"><mark class="c">' + esc(qs.length > 140 ? qs.slice(0, 140) + '…' : qs) + '</mark></p>' : '<p class="ui14 muted" style="margin:6px 0 0">Metinde bir yer seçmedin; yorum yazının sonuna genel yorum olarak eklenecek.</p>') +
        '<textarea class="textarea plain mt12" id="cnote" rows="3" placeholder="Yorumun"></textarea>' +
        '<div class="row mt16"><button class="btn outline grow" data-act="closeSheet">Vazgeç</button><button class="btn primary grow" data-act="saveComment" data-id="' + id + '">Ekle</button></div>');
      setTimeout(function () { var c = $('#cnote'); if (c) c.focus(); }, 60);
    },
    saveComment: function (t, id) {
      var note = ($('#cnote').value || '').trim(); if (!note) { toast('Yorum boş olamaz.'); return; }
      keepNote(id);
      var it = W['item:' + id], list = (it.comments || []).slice(), by = (ME.profile.full_name || 'Editör') + ', editör';
      if (lastSel.text && lastSel.where === 'dek') list.push({ target: 'dek', note: note, by: by });
      else list.push({ quote: lastSel.text || '', note: note, by: by });
      updItem(id, { comments: list, editor_note: it.editor_note }, t).then(function () {
        lastSel = { text: '', where: '' }; window.getSelection().removeAllRanges(); closeSheet(); render(false); toast('Yorum eklendi.');
      }).catch(function (e) { toast(errText(e)); });
    },
    requestFix: function (t, id) {
      keepNote(id); var it = W['item:' + id];
      if (!(it.comments || []).length && !(it.editor_note || '').trim()) { toast('Önce bir kenar yorumu ya da yazara not ekle.'); return; }
      var slots = W.deskRow ? W.deskRow.slots.map(function (s) { return s.item === id ? { key: s.key, name: s.name, item: null } : s; }) : null;
      updItem(id, { status: 'duzeltme', editor_note: it.editor_note }, t).then(function () { return slots ? updDesk(slots) : null; })
        .then(function () { markStale('desk', 'deskRow'); back('/editor'); toast('Yazı düzeltme için yazara gönderildi.'); }).catch(function (e) { toast(errText(e)); });
    },
    approve: function (t, id) {
      keepNote(id);
      updItem(id, { status: 'onaylandi', editor_note: W['item:' + id].editor_note }, t).then(function () { render(false); toast('Yazı onaylandı.'); }).catch(function (e) { toast(errText(e)); });
    },
    toIssue: function (t, id) {
      keepNote(id);
      var d = W.deskRow; if (!d) { toast('Sayı planı yükleniyor, birazdan tekrar dene.'); need('deskRow', loadDesk); return; }
      sheet('<div class="h20">Sayı ' + d.next_no + '’de nereye?</div><p class="ui14 muted" style="margin:6px 0 8px">Dolu bir yeri seçersen oradaki yazı listeye geri döner.</p>' +
        d.slots.map(function (s, i) {
          var cur = s.item && W.desk && W.desk[s.item];
          return '<button class="opt" data-act="placeSlot" data-id="' + id + '" data-i="' + i + '"><span>' + esc(s.name) + '</span><span class="meta" style="max-width:55%;text-align:right">' + (s.item ? esc(cur ? cur.title : 'Dolu') : 'Boş') + '</span></button>';
        }).join(''));
    },
    placeSlot: function (t, id) {
      var i = +t.getAttribute('data-i');
      var slots = W.deskRow.slots.map(function (s, k) { var item = s.item === id ? null : s.item; if (k === i) item = id; return { key: s.key, name: s.name, item: item }; });
      updItem(id, { status: 'onaylandi', editor_note: W['item:' + id].editor_note }).then(function () { return updDesk(slots); })
        .then(function () { closeSheet(); replace('/editor/onay/' + id); }).catch(function (e) { toast(errText(e)); });
    },
    unslot: function (t) {
      var i = +t.getAttribute('data-i'), slots = W.deskRow.slots.map(function (s, k) { return k === i ? { key: s.key, name: s.name, item: null } : s; });
      updDesk(slots).then(function () { render(false); }).catch(function (e) { toast(errText(e)); });
    },
    toDesk: function () { markStale('desk', 'deskRow'); back('/editor'); },
    publishIssue: function () {
      var d = W.deskRow; if (!d) return;
      confirmSheet('Sayı ' + d.next_no + ' yayımlansın mı?', 'Sayı planındaki yazılar bütün okurların kapağına çıkar, Sayı ' + (currentIssue() ? currentIssue().no : '') + ' arşive geçer. Boş yerler bu sayıda yer almaz.', 'Yayımla', 'doPublish');
    },
    doPublish: function (t) {
      busy(t, true);
      sb.rpc('publish_issue').then(function (r) {
        busy(t, false);
        if (r.error) { toast(errText(r.error)); return; }
        closeSheet(); W = {};
        loadContent().then(function () { replace('/'); render(false); toast('Sayı ' + r.data + ' yayımlandı.'); });
      });
    },
    approveWriter: function (t, id) { setRole(t, id, 'yazar', 'Yazar onaylandı.'); },
    rejectWriter: function (t, id) { setRole(t, id, 'reddedildi', 'Başvuru reddedildi.'); },
    revokeWriter: function (t, id) { confirmSheet('Yazarlık yetkisi kaldırılsın mı?', 'Bu kişi artık yazı gönderemez; yayımlanmış yazıları yerinde kalır.', 'Yetkiyi kaldır', 'doRevoke', id); },
    doRevoke: function (t, id) { closeSheet(); setRole(t, id, 'aday', 'Yetki kaldırıldı.'); },

    // editör: yazı ve taslak silme
    deleteItem: function (t, id) {
      var it = W['item:' + id] || (W.desk && W.desk[id]); if (!it) return;
      confirmSheet('Yazı silinsin mi?', '“' + (it.title || 'Başlıksız yazı') + '” (' + itemName(it) + ') kalıcı olarak silinecek. Bu işlem geri alınamaz.', 'Sil', 'doDeleteItem', id);
    },
    doDeleteItem: function (t, id) {
      busy(t, true);
      deleteItems([id]).then(function () {
        closeSheet(); toast('Yazı silindi.');
        if (route()[0] === 'editor' && route()[1] === 'incele') back('/editor'); else render(false);
      }).catch(function (e) { busy(t, false); toast(errText(e)); });
    },
    cleanEmpty: function () {
      var n = W.desk ? W.desk.order.filter(function (id) { return isEmptyDraft(W.desk[id]); }).length : 0;
      if (!n) return;
      confirmSheet('Boş taslaklar silinsin mi?', 'Başlığı, spotu ve metni boş olan ' + n + ' taslak silinecek.', 'Temizle', 'doCleanEmpty');
    },
    doCleanEmpty: function (t) {
      busy(t, true);
      var ids = W.desk.order.filter(function (id) { return isEmptyDraft(W.desk[id]); });
      deleteItems(ids).then(function () { closeSheet(); render(false); toast(ids.length + ' boş taslak silindi.'); })
        .catch(function (e) { busy(t, false); toast(errText(e)); });
    }
  };
  function deleteItems(ids) {
    return sb.from('items').delete().in('id', ids).then(function (r) {
      if (r.error) throw r.error;
      ids.forEach(function (id) {
        delete W['item:' + id];
        ['desk', 'mine'].forEach(function (k) { if (W[k] && W[k][id]) { delete W[k][id]; W[k].order = W[k].order.filter(function (x) { return x !== id; }); } });
      });
      var d = W.deskRow;
      if (d && d.slots.some(function (s) { return ids.indexOf(s.item) >= 0; })) {
        return updDesk(d.slots.map(function (s) { return ids.indexOf(s.item) >= 0 ? { key: s.key, name: s.name, item: null } : s; }));
      }
    });
  }
  function setRole(btn, id, roleName, msg) {
    busy(btn, true);
    sb.from('profiles').update({ role: roleName }).eq('id', id).select('*').maybeSingle().then(function (r) {
      busy(btn, false);
      if (r.error || !r.data) { toast(r.error ? errText(r.error) : 'Bu işlem için yetkin yok.'); return; }
      W.people = W.people.map(function (p) { return p.id === id ? r.data : p; }); render(false); toast(msg);
    });
  }

  // ------------------------------------------------------------------ Yeni Medya FM: canlı yayın düğmesi
  var RADIO_URL = CFG.radio || 'https://stream.zeno.fm/fehl0wb907xuv';
  var RD = { audio: null, state: 'off' };
  var RK_PLAY = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>';
  var RK_PAUSE = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><rect x="6.5" y="5" width="4" height="14" rx="1"/><rect x="13.5" y="5" width="4" height="14" rx="1"/></svg>';
  function radioLabel(st) { return st === 'on' ? 'Yayında · durdurmak için dokun' : st === 'loading' ? 'Bağlanıyor…' : 'Canlı yayını dinle'; }
  function radioCard() {
    var st = RD.state;
    return '<div class="pad"><button type="button" class="radyo-kart mt24" data-act="radio" data-state="' + st + '" aria-pressed="' + (st !== 'off') + '">' +
      '<span class="rk-play">' + (st === 'off' ? RK_PLAY : RK_PAUSE) + '</span>' +
      '<span class="rk-txt"><span class="rk-ad">Yeni Medya FM</span><span class="rk-alt">' + radioLabel(st) + '</span></span>' +
      '<span class="rk-canli"><i></i>Canlı</span></button></div>';
  }
  function radioSet(st) {
    RD.state = st;
    $all('.radyo-kart').forEach(function (b) {
      b.setAttribute('data-state', st); b.setAttribute('aria-pressed', st === 'off' ? 'false' : 'true');
      b.querySelector('.rk-play').innerHTML = st === 'off' ? RK_PLAY : RK_PAUSE;
      b.querySelector('.rk-alt').textContent = radioLabel(st);
    });
    $all('.px-fm').forEach(function (b) {
      b.setAttribute('aria-pressed', st === 'off' ? 'false' : 'true');
      b.querySelector('.fml').textContent = pxFmLabel(b.classList.contains('px-live') ? 'px-live' : 'go', st);
    });
    document.body.classList.toggle('air', st !== 'off');
  }
  function radioStop() { if (RD.audio) { RD.audio.pause(); RD.audio.removeAttribute('src'); RD.audio.load(); } radioSet('off'); }
  function radioToggle() {
    if (RD.state !== 'off') { radioStop(); return; }
    if (!RD.audio) {
      RD.audio = new Audio(); RD.audio.preload = 'none';
      RD.audio.addEventListener('playing', function () { radioSet('on'); });
      RD.audio.addEventListener('waiting', function () { if (RD.state !== 'off') radioSet('loading'); });
      RD.audio.addEventListener('error', function () { if (RD.state !== 'off') { radioSet('off'); toast('Radyoya şu an bağlanılamadı.'); } });
    }
    RD.audio.src = RADIO_URL + (RADIO_URL.indexOf('?') < 0 ? '?' : '&') + 't=' + Date.now();
    radioSet('loading');
    var pr = RD.audio.play(); if (pr && pr.catch) pr.catch(function () { radioSet('off'); toast('Radyo başlatılamadı.'); });
    if ('mediaSession' in navigator && window.MediaMetadata) {
      try {
        navigator.mediaSession.metadata = new MediaMetadata({ title: 'Yeni Medya FM', artist: 'Canlı yayın · Online Radyo', album: 'Mecmua', artwork: [{ src: 'img/icon-512.png', sizes: '512x512', type: 'image/png' }] });
        navigator.mediaSession.setActionHandler('pause', radioStop);
        navigator.mediaSession.setActionHandler('stop', radioStop);
        navigator.mediaSession.setActionHandler('play', function () { if (RD.state === 'off') radioToggle(); });
      } catch (e) {}
    }
  }
  // ------------------------------------------------------------------ açılış
  render(false);
  loadProfile().then(function () { render(false); }).catch(function () { ME.ready = true; render(false); });
  loadContent().then(function (changed) { if (changed && isReaderRoute()) render(false); }).catch(function () { /* çevrimdışı: önbellek */ });
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState !== 'visible') return;
    loadContent().then(function (ch) { if (ch && isReaderRoute()) render(false); }).catch(function () {});
    var r = route();
    if (r[0] === 'yaz' && !r[1]) { markStale('mine'); render(false); }
    if (r[0] === 'editor' && !r[1]) { markStale('desk', 'deskRow', 'people'); render(false); }
    else watchPeople(true);
  });
})();
