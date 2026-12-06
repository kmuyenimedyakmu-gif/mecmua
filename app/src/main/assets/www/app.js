/* Mecmua — uygulama. Tek sayfa; ekranlar adres çubuğundaki #/... yoluna göre çizilir.
   Okur, yazar ve editör verisi bu sürümde telefonda (localStorage) saklanır. */
(function () {
  'use strict';

  var D = window.MECMUA_DATA;
  var app = document.getElementById('app');
  var KEY = 'mecmua.v1';

  // ------------------------------------------------------------------ durum
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function defaults() {
    return {
      onboarded: false, role: 'okur', saved: [], follows: [], history: [],
      recent: ['yavaş sinema', 'kampüs radyosu', 'Elif Yılmaz'],
      textSize: 0, notif: false, deskFilter: 'hepsi', writerTab: 'hepsi',
      desk: clone(D.desk), extraIssues: [], extraArticles: {}, seq: 1
    };
  }
  var S;
  try { S = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { S = null; }
  if (!S || !S.desk) S = defaults();
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); return true; }
    catch (e) { toast('Telefonda yer kalmadı; görseli daha küçük seçmeyi dene.'); return false; }
  }
  function applyTextSize() {
    document.documentElement.classList.remove('ts-1', 'ts-2');
    if (S.textSize) document.documentElement.classList.add('ts-' + S.textSize);
  }
  applyTextSize();

  // ------------------------------------------------------------------ yardımcılar
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function sec(slug) { return D.sections.filter(function (s) { return s.slug === slug; })[0] || D.sections[0]; }
  function author(id) { return D.authors[id] || { name: id || 'Bilinmeyen', cls: '', bio: '', short: '' }; }
  function issues() { return S.extraIssues.concat(D.issues); }
  function currentIssue() { return issues()[0]; }
  function issueByNo(n) { return issues().filter(function (i) { return String(i.no) === String(n); })[0]; }
  function art(id) { var a = D.articles[id] || S.extraArticles[id]; if (a && !a.id) a.id = id; return a; }
  function allArticles() {
    var out = [];
    issues().forEach(function (iss) { (iss.contents || []).forEach(function (c) { var a = art(c[1]); if (a) out.push(a); }); });
    return out;
  }
  function trUpper(s) { return String(s).toLocaleUpperCase('tr-TR'); }
  function trLower(s) { return String(s).toLocaleLowerCase('tr-TR'); }
  var MONTHS = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
  function today() { var d = new Date(); return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear(); }
  function nowStamp() { var d = new Date(); return d.getDate() + ' ' + MONTHS[d.getMonth()] + ', ' + ('0' + d.getHours()).slice(-2) + '.' + ('0' + d.getMinutes()).slice(-2); }
  function addDays(label, n) {
    var p = label.split(' '); var d = new Date(+p[2], MONTHS.indexOf(p[1]), +p[0] + n);
    return d.getDate() + ' ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear();
  }
  function fmtInt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function words(html) {
    var t = document.createElement('div'); t.innerHTML = html || '';
    var s = (t.textContent || '').trim(); return s ? s.split(/\s+/).length : 0;
  }
  function minutes(n) { return Math.max(1, Math.round(n / 200)); }

  var toastTimer;
  function toast(msg) {
    var t = $('#toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }

  // ------------------------------------------------------------------ simgeler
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
  function back(fallback) {
    if (depth > 0) { history.back(); }
    else { replace(fallback || '/'); }
  }
  window.addEventListener('hashchange', function () {
    if (!navigating) depth = Math.max(0, depth - 1);
    var wasNav = navigating; navigating = false;
    render(wasNav);
  });
  var lastHash = location.hash;
  window.addEventListener('scroll', function () { scrollMemo[lastHash] = window.scrollY; }, { passive: true });

  function route() {
    var h = location.hash.replace(/^#\/?/, '');
    return h.split('/').filter(Boolean).map(decodeURIComponent);
  }

  function topbar(title, opts) {
    opts = opts || {};
    return '<header class="topbar">' +
      (opts.back ? '<button class="icon-btn" data-act="back" data-fb="' + esc(opts.back) + '" aria-label="Geri">' + I.geri + '</button>' : '') +
      '<h1 class="tb-title' + (opts.sans ? ' sans' : '') + '">' + esc(title) + '</h1>' +
      (opts.right || '') + (opts.progress ? '<div class="progress" id="progress"></div>' : '') + '</header>';
  }
  function searchBtn() { return '<a class="icon-btn" href="#/ara" data-go="/ara" aria-label="Ara">' + I.ara + '</a>'; }
  function nav(active) {
    var tabs = [['kapak', '/', 'Kapak'], ['bolumler', '/bolumler', 'Bölümler'], ['arsiv', '/arsiv', 'Arşiv'], ['yaz', '/yaz', 'Yaz'], ['profil', '/profil', 'Profil']];
    return '<nav class="nav">' + tabs.map(function (t) {
      return '<a href="#' + t[1] + '" data-tab="' + t[1] + '" class="' + (active === t[0] ? 'on' : '') + '">' + I[t[0]] + '<span>' + t[2] + '</span></a>';
    }).join('') + '</nav>';
  }
  function avatar(id, size) {
    var a = author(id), cls = 'avatar' + (size ? ' s' + size : '');
    if (a.img) return '<img class="' + cls + '" src="' + a.img + '" alt="">';
    var ini = a.name.split(' ').map(function (p) { return p.charAt(0); }).join('').slice(0, 2);
    return '<span class="' + cls + '">' + esc(ini) + '</span>';
  }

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
  function sanitize(html) {
    var tpl = document.createElement('template'); tpl.innerHTML = html || '';
    (function clean(node) {
      $all('*', node).reverse().forEach(function (el) {
        var tag = el.tagName;
        if (tag === 'DIV' || tag === 'H1' || tag === 'H2' || tag === 'H4') {
          var rep = document.createElement(tag === 'DIV' ? 'P' : 'H3');
          while (el.firstChild) rep.appendChild(el.firstChild);
          el.parentNode.replaceChild(rep, el); el = rep; tag = rep.tagName;
        }
        if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'IFRAME' || tag === 'OBJECT') { el.remove(); return; }
        if (!ALLOWED[tag]) {
          var parent = el.parentNode; while (el.firstChild) parent.insertBefore(el.firstChild, el); parent.removeChild(el); return;
        }
        Array.prototype.slice.call(el.attributes).forEach(function (at) {
          var ok = (tag === 'A' && at.name === 'href' && /^https?:\/\//i.test(at.value)) ||
                   (tag === 'IMG' && at.name === 'src' && /^(data:image\/|img\/)/i.test(at.value));
          if (!ok) el.removeAttribute(at.name);
        });
        if (tag === 'IMG' && !el.getAttribute('src')) el.remove();
      });
    })(tpl.content);
    return tpl.innerHTML;
  }
  function articleHtml(a) { return a.html != null ? sanitize(a.html) : blocksToHtml(a.body); }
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
      '<div class="grow gap4"><div class="label">' + esc(s.label) + '</div>' +
      '<h3 class="h18">' + esc(a.title) + '</h3>' +
      '<div class="meta">' + (opts.meta || ('Yazan: ' + esc(author(a.author).name))) + '</div></div>' +
      (opts.thumb && a.img ? '<img class="thumb" src="' + a.img + '" alt="">' : '') + '</a>';
  }
  function byline(a, extra) {
    return '<div class="row mt16">' + avatar(a.author, 48) + '<div class="grow"><div class="ui14" style="font-weight:500">' + (a.cartoon ? 'Çizen: ' : 'Yazan: ') + esc(author(a.author).name) + '</div>' +
      '<div class="meta">' + esc(extra || (a.date + ' · ' + a.mins + ' dk okuma')) + '</div></div></div>';
  }
  function emptyBox(title, text) {
    return '<div class="empty"><div class="h20">' + esc(title) + '</div><p class="muted ui14" style="margin:6px 0 0">' + esc(text) + '</p></div>';
  }

  // ================================================================== EKRANLAR

  // 01 · Açılış
  function vSplash() {
    return '<div class="splash"><div class="dot"></div><div class="masthead">Mecmua</div>' +
      '<p class="dek sm mt12" style="max-width:240px">Öğrencilerin kaleminden, haftanın hikâyeleri</p>' +
      '<div class="foot label">Haftalık öğrenci dergisi</div></div>';
  }

  // 02 · Hoş geldin
  function vWelcome() {
    return '<div class="screen pad" style="padding-top:28px">' +
      '<div class="masthead" style="font-size:40px">Mecmua</div><div class="label mt8">Yeni Medya ve İletişim</div>' +
      '<hr class="rule mt16">' +
      '<img class="mt24" src="img/bench.jpg" alt="" style="width:100%;aspect-ratio:3/2;object-fit:cover">' +
      '<h1 class="h24 mt24">Mecmua’ya hoş geldin</h1>' +
      '<p class="dek sm mt8">Kampüsten hayata, her hafta öğrencilerin yazdığı yeni hikâyeler.</p>' +
      '<div class="gap12 mt24"><button class="btn primary block" data-act="asReader">Okur olarak devam et</button>' +
      '<button class="btn outline block" data-go="/giris">Yazar girişi (üniversite e-postası)</button></div></div>';
  }

  // Yazar girişi (deneme hesabı)
  function vLogin() {
    var me = author(S.desk.me);
    return topbar('Yazar girişi', { back: '/hosgeldin' }) + '<div class="screen pad" style="padding-top:20px">' +
      '<div class="label">Yazar defteri</div><h1 class="h32 mt8">Yazar girişi</h1>' +
      '<p class="dek sm mt8">Mecmua’ya yazmak için üniversite e-postanla giriş yap.</p>' +
      '<div class="gap16 mt24"><label class="field"><span>Ad soyad</span><input class="input" value="' + esc(me.name) + '" readonly></label>' +
      '<label class="field"><span>Üniversite e-postası</span><input class="input" value="elif.yilmaz@ogr.kmu.edu.tr" readonly></label></div>' +
      '<div class="note mt16">Bu deneme sürümünde örnek yazar hesabıyla giriş yapılır. Herkesin kendi hesabıyla yazabilmesi, uygulamaya sunucu bağlandığında açılacak.</div>' +
      '<button class="btn primary block mt24" data-act="asWriter">Yazar olarak devam et</button></div>';
  }

  // 03 · Kapak
  function vCover() {
    var iss = currentIssue(), lead = art(iss.lead);
    var h = '<header class="cover-head"><div class="masthead">Mecmua</div>' + searchBtn().replace('icon-btn', 'icon-btn') +
      '<div class="label">Sayı ' + iss.no + ' · ' + esc(trUpper(iss.date)) + '</div></header>';
    h += '<div class="screen has-nav">';
    h += '<img class="hero" src="' + iss.cover + '" alt="">';
    h += '<div class="pad"><div class="row between" style="height:44px;border-bottom:1px solid var(--rule)"><span class="label muted">Haftanın sayısı</span>' +
      '<a class="link" href="#/sayi/' + iss.no + '" data-go="/sayi/' + iss.no + '">Bu sayıyı oku</a></div>';
    if (lead) {
      h += '<a class="gap4" style="display:block;padding:20px 0 24px" href="#/yazi/' + lead.id + '" data-go="/yazi/' + lead.id + '">' +
        '<div class="label">' + esc(sec(lead.section).label) + '</div>' +
        '<h2 class="h32 mt8">' + esc(lead.title) + '</h2>' +
        '<p class="dek mt8">' + esc(lead.dek) + '</p>' +
        '<div class="meta mt12" style="color:var(--ink)">Yazan: ' + esc(author(lead.author).name) + '</div>' +
        '<div class="meta">' + lead.mins + ' dk okuma</div></a>';
    }
    h += '<hr class="rule"><h2 class="h24 mt24">Bu Sayıda</h2><div class="list mt8">' +
      (iss.items || []).map(function (id) { var a = art(id); return a ? articleRow(a, { thumb: true }) : ''; }).join('') + '</div>';
    h += '<hr class="rule mt16"><h2 class="h24 mt24">Köşe Yazarları</h2><div class="col-row mt16">' +
      D.columnists.map(function (id) {
        var a = author(id);
        return '<a href="#/yazar/' + id + '" data-go="/yazar/' + id + '">' + avatar(id, 56) +
          '<span class="ui14" style="font-weight:500;font-family:var(--serif);font-size:15px">' + esc(a.name) + '</span><span class="meta">' + esc(a.column) + '</span></a>';
      }).join('') + '</div>';
    var c = art(iss.cartoon);
    if (c) {
      h += '<hr class="rule mt24"><h2 class="h24 mt24">Haftanın Karikatürü</h2>' +
        '<a href="#/yazi/' + c.id + '" data-go="/yazi/' + c.id + '" style="display:block" class="mt16"><img class="wide-img" src="' + c.img + '" alt="">' +
        '<p class="dek sm mt12" style="color:var(--ink)">' + esc(c.imgCap || ('“' + c.title + '”')) + '</p><div class="caption">Çizim: ' + esc(author(c.author).name) + '</div></a>';
    }
    if (iss.more && iss.more.length) {
      h += '<hr class="rule mt24"><h2 class="h24 mt24">Ayrıca</h2><div class="list mt8">' +
        iss.more.map(function (id) { var a = art(id); return a ? articleRow(a, { thumb: true }) : ''; }).join('') + '</div>';
    }
    if (iss.brief && iss.brief.length) {
      h += '<hr class="rule mt16"><h2 class="h24 mt24">Kampüsten Kısa Kısa</h2><div class="gap16 mt16">' +
        iss.brief.map(function (b) { return '<div><div class="h18" style="font-size:16px">' + esc(b[0]) + '</div><p class="ui14 muted" style="margin:2px 0 0">' + esc(b[1]) + '</p></div>'; }).join('') + '</div>';
    }
    h += '</div></div>' + nav('kapak');
    return h;
  }

  // 04 · Yazı
  function vArticle(id) {
    var a = art(id);
    if (!a) return notFound();
    if (S.history[0] !== id) { S.history = [id].concat(S.history.filter(function (x) { return x !== id; })).slice(0, 20); save(); }
    var saved = S.saved.indexOf(id) >= 0;
    var right = '<button class="act' + (saved ? ' on' : '') + '" data-act="save" data-id="' + id + '">' + (saved ? I.kaydetDolu : I.kaydet) + '<span>' + (saved ? 'Kaydedildi' : 'Kaydet') + '</span></button>' +
      '<button class="act" data-act="share" data-id="' + id + '">' + I.paylas + '<span>Paylaş</span></button>' +
      '<button class="act" data-act="textsize" style="font-family:var(--serif);font-size:16px">Aa</button>';
    var h = topbar('', { back: '/', right: right, progress: true });
    h += articleBody(a, {});
    var iss = issueByNo(a.issue);
    var more = iss ? (iss.contents || []).map(function (c) { return art(c[1]); }).filter(function (x) { return x && x.id !== id && !x.cartoon; }).slice(0, 3) : [];
    if (more.length) h += '<div class="pad"><hr class="rule mt8"><h2 class="h24 mt24">Bu sayıdan</h2><div class="list mt8">' + more.map(function (x) { return articleRow(x); }).join('') + '</div></div>';
    return '<div class="screen">' + h + '</div>';
  }
  function articleBody(a, o) {
    var s = sec(a.section), au = author(a.author);
    var h = '<article><div class="pad" style="padding-top:20px"><div class="label">' + esc(s.label) + '</div>' +
      '<h1 class="h32 mt8">' + esc(a.title) + '</h1>' +
      (a.cartoon ? '' : '<p class="dek mt12" id="dek">' + (o.dekHtml || esc(a.dek)) + '</p>') + (o.afterDek || '') +
      byline(a, o.bylineExtra) + '</div>';
    if (a.img) h += '<figure style="margin:20px 0 0"><img class="' + (a.cartoon ? 'wide-img' : 'art-img') + '" src="' + a.img + '" alt="">' +
      '<figcaption class="pad caption">' + esc(a.imgCap || '') + (a.credit ? '<br>' + esc(/:/.test(a.credit) ? a.credit : 'Çizim: ' + a.credit) : '') + '</figcaption></figure>';
    if (!a.cartoon) h += '<div class="pad mt24"><div class="prose" id="prose">' + (o.bodyHtml || articleHtml(a)) + '</div></div>';
    if (!o.noAuthorBox && au && D.authors[a.author]) {
      h += '<div class="pad mt16"><div class="card row" style="align-items:flex-start">' + avatar(a.author, 48) +
        '<div class="grow gap4"><div class="h18">' + esc(au.name) + '</div><p class="ui14 muted" style="margin:0">' + esc(au.short) + '</p>' +
        '<a class="link" href="#/yazar/' + a.author + '" data-go="/yazar/' + a.author + '">Yazarın diğer yazıları</a></div></div></div>';
    }
    return h + '</article>';
  }

  // 05 · Bölümler
  function vSections() {
    var h = topbar('Bölümler', { right: searchBtn() }) + '<div class="screen has-nav pad" style="padding-top:20px">' +
      '<div class="label">Dergi rehberi</div><h1 class="h32 mt8">Bölümler</h1><p class="dek mt8">Haberden karikatüre, Mecmua’nın sekiz bölümü.</p><div class="list mt16">';
    D.sections.forEach(function (s) {
      var latest = allArticles().filter(function (a) { return a.section === s.slug; })[0];
      h += '<a class="item" href="#/bolum/' + s.slug + '" data-go="/bolum/' + s.slug + '"><span class="num sm" style="padding-top:4px">' + s.no + '</span>' +
        '<div class="grow gap4"><div class="h20">' + esc(s.name) + '</div><div class="ui14 muted">' + esc(s.desc) + '</div>' +
        (latest ? '<div class="meta" style="color:var(--ink);font-family:var(--serif);font-size:14px;line-height:19px;margin-top:6px">' + esc(latest.title) + '</div>' : '') + '</div>' +
        '<img class="thumb tall" src="' + (latest && latest.img || s.img) + '" alt=""></a>';
    });
    return h + '</div></div>' + nav('bolumler');
  }

  // 06 · Bölüm sayfası
  function vSection(slug) {
    var s = sec(slug);
    var list = allArticles().filter(function (a) { return a.section === s.slug; });
    return topbar('Bölüm', { back: '/bolumler' }) + '<div class="screen has-nav pad" style="padding-top:20px">' +
      '<div class="label">Bölüm ' + s.no + '</div><h1 class="h32 mt8">' + esc(s.name) + '</h1><p class="dek mt8">' + esc(s.desc) + '</p>' +
      '<img class="wide-img mt16" style="aspect-ratio:312/150" src="' + (list[0] && list[0].img || s.img) + '" alt="">' +
      '<h2 class="h24 mt24">Son Yazılar</h2><div class="list mt8">' +
      (list.length ? list.map(function (a) { return articleRow(a, { meta: 'Yazan: ' + esc(author(a.author).name) + ' · ' + esc(a.date) }); }).join('') : emptyBox('Henüz yazı yok', 'Bu bölümün ilk yazısı yakında.')) +
      '</div></div>' + nav('bolumler');
  }

  // 07 · Köşe yazarı
  function vAuthor(id) {
    var a = author(id), list = allArticles().filter(function (x) { return x.author === id; });
    var fol = S.follows.indexOf(id) >= 0;
    return topbar(a.column ? 'Köşe yazarı' : 'Yazar', { back: '/' }) + '<div class="screen pad" style="padding-top:24px">' +
      avatar(id, 96) + (a.column ? '<div class="label mt16">' + esc(a.column) + '</div>' : '<div class="mt16"></div>') +
      '<h1 class="h32 mt8">' + esc(a.name) + '</h1><p class="dek sm mt8">' + esc(a.bio) + '</p>' +
      '<div class="meta mt8">' + esc(a.cls) + '</div>' +
      '<button class="btn ' + (fol ? 'dark' : 'outline') + ' sm mt16" data-act="follow" data-id="' + id + '">' + (fol ? 'Takip ediliyor' : 'Takip et') + '</button>' +
      '<h2 class="h24 mt32">Yazıları</h2><div class="list mt8">' +
      list.map(function (x) { return articleRow(x, { meta: esc(x.date) }).replace('<div class="label">' + esc(sec(x.section).label) + '</div>', '<div class="label">' + esc(trUpper(a.column || sec(x.section).name)) + '</div>'); }).join('') +
      '</div></div>';
  }

  // 08 · Arşiv
  function vArchive() {
    var past = issues().slice(1);
    return topbar('Arşiv', { right: searchBtn() }) + '<div class="screen has-nav pad" style="padding-top:20px">' +
      '<div class="label">Dergi arşivi</div><h1 class="h32 mt8">Eski Sayılar</h1><p class="dek mt8">Her sayı, kampüsten başka bir hikâye.</p>' +
      '<div class="issue-grid mt24">' + past.map(function (i) {
        return '<a class="issue-card" href="#/sayi/' + i.no + '" data-go="/sayi/' + i.no + '"><div class="mini"><span class="masthead">Mecmua</span><span>' + i.no + '</span></div>' +
          '<img src="' + i.cover + '" alt=""><div class="h18 mt8">' + esc(i.title) + '</div><div class="meta mt4">Sayı ' + i.no + ' · ' + esc(i.date) + '</div></a>';
      }).join('') + '</div></div>' + nav('arsiv');
  }

  // 09 · İçindekiler
  function vIssue(no) {
    var i = issueByNo(no); if (!i) return notFound();
    return topbar('Sayı ' + i.no, { back: '/arsiv' }) + '<div class="screen has-nav pad" style="padding-top:20px">' +
      '<div class="label">Sayı ' + i.no + ' · ' + esc(trUpper(i.date)) + '</div><h1 class="h32 mt8">İçindekiler</h1><p class="dek mt8">' + esc(i.title) + '</p>' +
      '<img class="wide-img mt16" style="aspect-ratio:312/142" src="' + i.cover + '" alt=""><div class="list mt8">' +
      (i.contents || []).map(function (c) { var a = art(c[1]); return a ? articleRow(a, { num: c[0], meta: esc(author(a.author).name) }) : ''; }).join('') +
      '</div></div>' + nav(i.no === currentIssue().no ? 'kapak' : 'arsiv');
  }

  // 10 · Arama
  function vSearch() {
    return topbar('Arama', { back: '/' }) + '<div class="screen pad" style="padding-top:20px">' +
      '<div class="label">Dergide ara</div><h1 class="h32 mt8">Arama</h1><p class="dek mt8">Arşivdeki yazıları, yazarları ve konuları keşfet.</p>' +
      '<input class="input mt16" id="q" type="search" placeholder="Yazı, yazar ya da konu ara" autocomplete="off" enterkeyhint="search">' +
      '<div id="results"></div></div>';
  }
  function searchResults(q) {
    var box = $('#results'); if (!box) return;
    q = trLower(q.trim());
    if (!q) {
      box.innerHTML = '<h2 class="h24 mt24">Son Aramalar</h2><div class="list mt8">' +
        S.recent.map(function (r) { return '<button class="item" style="width:100%;text-align:left;align-items:center" data-act="searchFor" data-q="' + esc(r) + '"><span class="grow ui14" style="font-size:16px">' + esc(r) + '</span>' + I.disari + '</button>'; }).join('') +
        '</div><h2 class="h24 mt24">Popüler Konular</h2><div class="row mt16" style="flex-wrap:wrap;gap:8px">' +
        ['Kampüs', 'Sinema', 'Ekran kültürü', 'Radyo', 'Röportaj', 'Fotoğraf'].map(function (t) { return '<button class="chip" data-act="searchFor" data-q="' + t + '">' + t + '</button>'; }).join('') + '</div>';
      return;
    }
    var res = allArticles().filter(function (a) {
      var hay = trLower([a.title, a.dek, author(a.author).name, sec(a.section).name, (a.body || []).join(' ')].join(' '));
      return q.split(/\s+/).every(function (w) { return hay.indexOf(w) >= 0; });
    });
    box.innerHTML = '<div class="meta mt16">' + res.length + ' sonuç</div><div class="list mt8">' +
      (res.length ? res.map(function (a) { return articleRow(a, { thumb: true }); }).join('') : emptyBox('Sonuç bulunamadı', 'Başka bir kelimeyle dene.')) + '</div>';
  }
  function rememberSearch(q) {
    q = q.trim(); if (!q) return;
    S.recent = [q].concat(S.recent.filter(function (r) { return trLower(r) !== trLower(q); })).slice(0, 5); save();
  }

  // 11 · Profil
  function vProfile() {
    var roleName = { okur: 'Okur hesabı', yazar: 'Yazar hesabı', editor: 'Editör hesabı' }[S.role];
    var h = topbar('Profil', { right: searchBtn() }) + '<div class="screen has-nav pad" style="padding-top:20px">' +
      '<div class="label">' + roleName + '</div><h1 class="h32 mt8">Okuma Defterim</h1><p class="dek mt8">Sakladığın yazılar ve takip ettiğin kalemler.</p>';
    if (S.role === 'editor') h += '<a class="setting mt8" href="#/editor" data-go="/editor" style="color:var(--accent);font-weight:500"><span>Editör masası</span><span class="row" style="gap:4px;color:var(--muted)">Editör ' + I.ileri + '</span></a>';
    h += '<h2 class="h24 mt24">Kaydedilenler</h2><div class="list mt8">' +
      (S.saved.length ? S.saved.map(function (id) { var a = art(id); return a ? articleRow(a, { meta: esc(a.date) + ' · ' + a.mins + ' dk okuma' }) : ''; }).join('') : emptyBox('Henüz kaydettiğin yazı yok', 'Bir yazıyı okurken “Kaydet”e dokun.')) + '</div>';
    h += '<h2 class="h24 mt24">Takip ettiklerim</h2><div class="list mt8">' +
      (S.follows.length ? S.follows.map(function (id) { var a = author(id); return '<a class="item" style="align-items:center" href="#/yazar/' + id + '" data-go="/yazar/' + id + '">' + avatar(id, 48) + '<div class="grow"><div class="h18">' + esc(a.name) + '</div><div class="meta">' + esc(a.column || '') + '</div></div>' + I.ileri + '</a>'; }).join('') : emptyBox('Kimseyi takip etmiyorsun', 'Köşe yazarlarının sayfasından takip edebilirsin.')) + '</div>';
    h += '<h2 class="h24 mt24">Okuma Geçmişi</h2><div class="list mt8">' +
      (S.history.length ? S.history.slice(0, 5).map(function (id) { var a = art(id); return a ? articleRow(a, { meta: 'Son okuma: ' + esc(a.date) }) : ''; }).join('') : emptyBox('Henüz yazı okumadın', 'Okuduğun yazılar burada listelenir.')) + '</div>';
    h += '<h2 class="h24 mt24">Ayarlar</h2><div class="mt8">' +
      '<button class="setting" data-act="textsize"><span>Yazı boyutu</span><span class="muted">' + ['Varsayılan', 'Büyük', 'Çok büyük'][S.textSize] + '</span></button>' +
      '<button class="setting" data-act="notif"><span>Bildirimler</span><span class="toggle' + (S.notif ? ' on' : '') + '"></span></button>' +
      '<button class="setting" data-act="role"><span>Hesap türü <span class="tag" style="margin-left:6px">Deneme</span></span><span class="muted">' + { okur: 'Okur', yazar: 'Yazar', editor: 'Editör' }[S.role] + '</span></button>' +
      '<button class="setting" data-act="reset"><span>Deneme verilerini sıfırla</span>' + I.ileri + '</button></div>' +
      '<p class="meta mt24">Mecmua 0.1 · Deneme sürümü. Yazılar ve ayarlar bu telefonda saklanır.</p>';
    return h + '</div>' + nav('profil');
  }

  // ------------------------------------------------------------------ YAZAR
  var STATUS = {
    taslak: ['Taslak', ''], editorde: ['Editör inceliyor', 'ink'], incelemede: ['Editör inceliyor', 'ink'],
    duzeltme: ['Düzeltme istendi', 'red'], onaylandi: ['Onaylandı', 'green'], yayinda: ['Yayımlandı', 'green']
  };
  function myItems() {
    var out = [];
    Object.keys(S.desk.items).forEach(function (k) { var it = S.desk.items[k]; if (it.author === S.desk.me) { it.id = k; out.push(it); } });
    return out.reverse();
  }
  function statusTag(it) {
    var st = STATUS[it.status] || ['', ''], txt = st[0];
    if (it.status === 'yayinda') txt += ' · Sayı ' + it.issue;
    if (it.status === 'onaylandi') txt += ' · Sayı ' + S.desk.nextIssue.no + ' bekliyor';
    return '<span class="tag ' + st[1] + '">' + esc(txt) + '</span>';
  }

  // 12 · Yazar defteri
  function vWriter() {
    if (S.role === 'okur') {
      return topbar('Yaz') + '<div class="screen has-nav pad" style="padding-top:20px"><div class="label">Yazar defteri</div>' +
        '<h1 class="h32 mt8">Mecmua’ya yaz</h1><p class="dek mt8">Haber, köşe yazısı, röportaj ya da deneme: Yazını hazırla, editöre gönder, bir sonraki sayıda yayımlansın.</p>' +
        '<img class="wide-img mt24" src="img/typewriter.jpg" alt=""><button class="btn primary block mt24" data-go="/giris">Yazar girişi yap</button></div>' + nav('yaz');
    }
    var me = author(S.desk.me), items = myItems();
    var tabs = [['hepsi', 'Tümü'], ['taslak', 'Taslaklar'], ['editorde', 'Editörde'], ['duzeltme', 'Düzeltme istendi'], ['yayinda', 'Yayında']];
    function inTab(it, t) { return t === 'hepsi' || it.status === t || (t === 'editorde' && (it.status === 'incelemede' || it.status === 'onaylandi')); }
    var shown = items.filter(function (it) { return inTab(it, S.writerTab); });
    var pub = items.filter(function (it) { return it.status === 'yayinda'; }).length;
    var wait = items.filter(function (it) { return /editorde|incelemede|onaylandi/.test(it.status); }).length;
    var h = topbar('Yaz') + '<div class="screen has-nav pad" style="padding-top:20px"><div class="label">Yazar defteri</div>' +
      '<div class="row between mt8"><h1 class="h32">Merhaba, ' + esc(me.name.split(' ')[0]) + '</h1><button class="btn primary sm" data-act="newDraft">Yeni yazı</button></div>' +
      '<div class="row mt16" style="gap:8px"><div class="stat"><b>' + pub + '</b><span class="meta">Yayımlanan yazı</span></div><div class="stat"><b>' + wait + '</b><span class="meta">Editörde bekleyen</span></div></div>' +
      '<h2 class="h24 mt24">Yazılarım</h2><div class="chips mt12">' + tabs.map(function (t) {
        var n = items.filter(function (it) { return inTab(it, t[0]); }).length;
        return '<button class="chip' + (S.writerTab === t[0] ? ' on' : '') + '" data-act="wtab" data-t="' + t[0] + '">' + t[1] + ' <span class="n">' + n + '</span></button>';
      }).join('') + '</div><div class="list mt8">';
    h += shown.length ? shown.map(function (it) {
      return '<button class="item" style="width:100%;text-align:left;align-items:center" data-act="openItem" data-id="' + it.id + '"><div class="grow gap4">' +
        '<div class="label">' + esc(sec(it.section).label) + '</div><h3 class="h18">' + esc(it.title || 'Başlıksız yazı') + '</h3>' +
        '<div class="meta">Son düzenleme: ' + esc(it.edited || '—') + '</div><div class="mt4">' + statusTag(it) + '</div></div>' + I.ileri + '</button>';
    }).join('') : emptyBox('Burada yazı yok', 'Yeni bir yazıya başlamak için “Yeni yazı”ya dokun.');
    return h + '</div></div>' + nav('yaz');
  }

  // 13 · Yazı düzenleyici
  function vEditor(id) {
    var it = S.desk.items[id]; if (!it) return notFound();
    if (!/taslak|duzeltme/.test(it.status)) { setTimeout(function () { replace('/yaz/onizle/' + id); }, 0); return ''; }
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
        (it.img ? '<img src="' + it.img + '" alt="">' : '<span class="ph" style="display:flex;align-items:center;justify-content:center;color:var(--muted)">' + I.resim + '</span>') +
        '<span class="ui14" style="font-weight:500">' + (it.img ? 'Kapak görselini değiştir' : 'Kapak görseli ekle') + '</span></button></div>' +
      '<label class="field"><span>Görsel alt yazısı</span><input class="input" data-f="imgCap" value="' + esc(it.imgCap) + '" placeholder="Görselin altında görünecek kısa açıklama"></label>' +
      '<label class="field"><span>Çizim / fotoğraf</span><input class="input" data-f="credit" value="' + esc(it.credit) + '" placeholder="Görseli hazırlayan kişi"></label>' +
      '<div class="field"><span>Yazı metni</span>' +
        '<div class="toolbar">' +
          '<button data-cmd="h3"><b>H</b>Ara başlık</button><button data-cmd="bold"><b>B</b>Kalın</button><button data-cmd="italic"><b><i>i</i></b>İtalik</button>' +
          '<button data-cmd="quote"><b>“</b>Alıntı</button><button data-cmd="image"><b>▧</b>Görsel</button><button data-cmd="link"><b>↗</b>Bağlantı</button></div>' +
        '<div class="editor prose" id="ed" contenteditable="true" data-ph="Yazmaya buradan başla…">' + sanitize(it.html) + '</div></div>' +
      '<div class="row between"><span class="meta" id="wc"></span><button class="link" data-act="guide">Yazım kılavuzu</button></div>' +
      '</div></div>';
    return h;
  }
  function updateWordCount(id) {
    var it = S.desk.items[id], el = $('#wc'); if (!it || !el) return;
    var n = words(it.html); el.textContent = fmtInt(n) + ' kelime · ' + minutes(n) + ' dk';
  }
  var saveTimer;
  function bindEditor(id) {
    var it = S.desk.items[id], ed = $('#ed'); if (!it || !ed) return;
    try { document.execCommand('defaultParagraphSeparator', false, 'p'); } catch (e) { /* eski tarayıcı */ }
    function persist() {
      it.edited = today(); clearTimeout(saveTimer); saveTimer = setTimeout(save, 400);
    }
    $all('[data-f]').forEach(function (el) {
      el.addEventListener('input', function () { it[el.getAttribute('data-f')] = el.value; persist(); });
    });
    ed.addEventListener('input', function () {
      if (ed.innerHTML && !ed.firstElementChild && ed.textContent.trim()) {
        // ilk yazılan metni paragrafa al
        document.execCommand('formatBlock', false, 'p');
      }
      it.html = sanitize(ed.innerHTML); persist(); updateWordCount(id);
    });
    ed.addEventListener('paste', function (e) {
      e.preventDefault();
      var text = (e.clipboardData || window.clipboardData).getData('text/plain');
      var html = text.split(/\n{2,}/).map(function (p) { return '<p>' + esc(p).replace(/\n/g, '<br>') + '</p>'; }).join('');
      document.execCommand('insertHTML', false, html);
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
  function rememberRange() {
    var sel = window.getSelection(), ed = $('#ed');
    if (ed && sel.rangeCount && ed.contains(sel.anchorNode)) savedRange = sel.getRangeAt(0).cloneRange();
  }
  function restoreRange() {
    if (!savedRange) return; var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(savedRange);
  }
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

  var pickCb = null, pickSmall = false;
  function pickImage(cb, small) { pickCb = cb; pickSmall = !!small; var f = $('#filepick'); f.value = ''; f.click(); }
  $('#filepick').addEventListener('change', function () {
    var file = this.files && this.files[0]; if (!file || !pickCb) return;
    var cb = pickCb; pickCb = null;
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var max = pickSmall ? 900 : 1100, w = img.width, h = img.height, k = Math.min(1, max / Math.max(w, h));
        var c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        cb(c.toDataURL('image/jpeg', 0.78));
      };
      img.onerror = function () { toast('Bu görsel açılamadı.'); };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });

  function draftAsArticle(it, id) {
    var n = words(it.html);
    return { id: id, section: it.section, title: it.title || 'Başlıksız yazı', dek: it.dek, author: it.author, mins: minutes(n), date: it.edited || today(),
      img: it.img, imgCap: it.imgCap, credit: it.credit ? (it.section === 'foto' ? 'Fotoğraf: ' : 'Çizim: ') + it.credit : '', html: it.html, cartoon: it.cartoon };
  }

  // 14 · Önizleme
  function vPreview(id) {
    var it = S.desk.items[id]; if (!it) return notFound();
    if (it.status === 'yayinda' && it.articleId) { setTimeout(function () { replace('/yazi/' + it.articleId); }, 0); return ''; }
    var editable = /taslak|duzeltme/.test(it.status);
    var a = draftAsArticle(it, id);
    var banner = editable ? 'Önizleme · Henüz yayımlanmadı' : (STATUS[it.status][0] + (it.status === 'onaylandi' ? ' · Sayı ' + S.desk.nextIssue.no + ' için bekliyor' : ''));
    var right = editable ? '<button class="btn primary sm" data-act="submit" data-id="' + id + '">' + (it.status === 'duzeltme' ? 'Tekrar gönder' : 'Editöre gönder') + '</button>' : '';
    var h = '<div class="banner">' + esc(banner) + '</div>' + topbar('Yazı önizlemesi', { back: '/yaz', right: right, sans: true });
    h += articleBody(a, { bylineExtra: (editable ? 'Taslak' : 'Gönderim: ' + (it.sent || '—')) + ' · ' + a.mins + ' dk okuma', noAuthorBox: false });
    if (editable) h += '<div class="actionbar mt24"><button class="btn outline" data-go="/yaz/duzenle/' + id + '">Düzenlemeye dön</button><button class="btn primary" data-act="submit" data-id="' + id + '">' + (it.status === 'duzeltme' ? 'Tekrar gönder' : 'Editöre gönder') + '</button></div>';
    return '<div class="screen">' + h + '</div>';
  }

  // 15 · Editör geri bildirimi
  function markedBody(it, numbered) {
    var html = sanitize(it.html), dekHtml = esc(it.dek), cards = [];
    var tpl = document.createElement('div'); tpl.innerHTML = html;
    (it.comments || []).forEach(function (c, i) {
      var n = ('0' + (i + 1)).slice(-2);
      var card = '<div class="ccard"><div class="who">' + n + ' · ' + esc(author('derya').name) + ', editör</div>' + esc(c.note) + '</div>';
      if (c.target === 'dek') {
        dekHtml = '<mark class="c">' + dekHtml + '</mark><span class="cnum">' + n + '</span>';
        cards.push({ dek: true, html: card });
        return;
      }
      var placed = false;
      if (c.quote) {
        $all('p, blockquote, h3, figcaption', tpl).some(function (el) {
          var idx = el.textContent.indexOf(c.quote);
          if (idx < 0) return false;
          // metin düğümleri içinde alıntıyı bul ve işaretle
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
          var block = el.closest('figure') || el;
          block.insertAdjacentHTML('afterend', card);
          placed = true; return true;
        });
      }
      if (!placed) cards.push({ html: card });
    });
    var loose = cards.filter(function (c) { return !c.dek; }).map(function (c) { return c.html; }).join('');
    var dekCard = cards.filter(function (c) { return c.dek; }).map(function (c) { return c.html; }).join('');
    return { body: tpl.innerHTML + loose, dek: dekHtml, dekCard: dekCard };
  }
  function vFeedback(id) {
    var it = S.desk.items[id]; if (!it) return notFound();
    var mb = markedBody(it), a = draftAsArticle(it, id);
    var h = topbar('Editör geri bildirimi', { back: '/yaz', sans: true }) + '<div class="screen">' +
      '<div class="pad" style="padding-top:16px"><div class="tag red">Düzeltme istendi · ' + (it.comments || []).length + ' yorum</div></div>';
    h += articleBody(a, { dekHtml: mb.dek, afterDek: mb.dekCard ? '<div class="mt12">' + mb.dekCard + '</div>' : '', bodyHtml: mb.body, noAuthorBox: true, bylineExtra: 'Gönderim: ' + (it.sent || '—') });
    if (it.editorNote) h += '<div class="pad"><div class="card mt8"><div class="label">Editörün notu</div><p class="dek sm mt8" style="color:var(--ink)">' + esc(it.editorNote) + '</p><div class="meta mt8">' + esc(author('derya').name) + ', editör</div></div></div>';
    h += '<div class="actionbar mt24"><button class="btn outline" data-go="/yaz/duzenle/' + id + '">Düzenlemeye dön</button><button class="btn primary" data-act="submit" data-id="' + id + '">Tekrar gönder</button></div></div>';
    return h;
  }

  // ------------------------------------------------------------------ EDİTÖR
  function deskItems() {
    return Object.keys(S.desk.items).map(function (k) { var it = S.desk.items[k]; it.id = k; return it; })
      .filter(function (it) { return /editorde|incelemede|onaylandi|duzeltme/.test(it.status); }).reverse();
  }
  // 16 · Editör masası
  function vDesk() {
    var all = deskItems(), f = S.deskFilter;
    var filters = [['hepsi', 'Tümü'], ['editorde', 'Yeni'], ['incelemede', 'İncelemede'], ['onaylandi', 'Onaylandı'], ['duzeltme', 'Yazarda']];
    var shown = all.filter(function (it) { return f === 'hepsi' || it.status === f; });
    var lbl = { editorde: ['Yeni', 'red'], incelemede: ['İncelemede', 'ink'], onaylandi: ['Onaylandı', 'green'], duzeltme: ['Düzeltme istendi', ''] };
    var nx = S.desk.nextIssue, filled = S.desk.slots.filter(function (s) { return s.item; }).length;
    var h = topbar('Editör masası', { back: '/profil', sans: true }) + '<div class="screen pad" style="padding-top:20px">' +
      '<div class="label">Editör hesabı</div><h1 class="h32 mt8">Gelen yazılar</h1>' +
      '<div class="chips mt16">' + filters.map(function (x) {
        var n = all.filter(function (it) { return x[0] === 'hepsi' || it.status === x[0]; }).length;
        return '<button class="chip' + (f === x[0] ? ' on' : '') + '" data-act="dfilter" data-t="' + x[0] + '">' + x[1] + ' <span class="n">' + n + '</span></button>';
      }).join('') + '</div><div class="list mt8">' +
      (shown.length ? shown.map(function (it) {
        var n = words(it.html), l = lbl[it.status];
        return '<button class="item" style="width:100%;text-align:left;align-items:center" data-act="review" data-id="' + it.id + '"><div class="grow gap4">' +
          '<div class="row between"><span class="tag ' + l[1] + '">' + l[0] + '</span><span class="meta">' + esc(it.sent || '') + '</span></div>' +
          '<div class="label mt8">' + esc(sec(it.section).label) + '</div><h3 class="h18">' + esc(it.title) + '</h3>' +
          '<div class="meta">' + esc(author(it.author).name) + (it.cartoon ? ' · Karikatür' : ' · ' + fmtInt(n) + ' kelime') + '</div></div>' + I.ileri + '</button>';
      }).join('') : emptyBox('Bu listede yazı yok', 'Yazarlar yazı gönderdiğinde burada görünür.')) + '</div>';
    h += '<div class="card mt24"><div class="label">Yaklaşan sayı</div><h2 class="h24 mt8">Sayı ' + nx.no + ' · ' + esc(nx.date) + '</h2><div class="mt8">' +
      S.desk.slots.map(function (s, i) {
        var it = s.item && S.desk.items[s.item];
        return '<div class="slot"><span class="ui14" style="width:96px;flex:none;font-weight:500">' + esc(s.name) + '</span>' +
          '<span class="grow">' + (it ? '<span style="font-family:var(--serif);font-weight:600">' + esc(it.title) + '</span>' : '<span class="empty-slot">Yer ayrılmadı</span>') + '</span>' +
          (it ? '<button class="link" style="font-size:12px" data-act="unslot" data-i="' + i + '">Çıkar</button>' : '') + '</div>';
      }).join('') + '</div>' +
      '<button class="btn primary block mt16" data-act="publishIssue" ' + (filled ? '' : 'disabled') + '>Sayı ' + nx.no + '’ü yayımla</button>' +
      '<p class="meta mt8">Yayımlayınca sayı kapağa çıkar, önceki sayı arşive geçer.</p></div></div>';
    return h;
  }

  // 17 · Yazı inceleme
  function vReview(id) {
    var it = S.desk.items[id]; if (!it) return notFound();
    if (it.status === 'editorde') { it.status = 'incelemede'; save(); }
    var mb = markedBody(it), a = draftAsArticle(it, id), n = words(it.html);
    var h = topbar('Yazı inceleme', { back: '/editor', sans: true }) + '<div class="screen">' +
      '<div class="pad" style="padding-top:16px"><div class="label">Editör masası · İnceleme</div><div class="meta mt4">' + esc(author(it.author).name) + (it.cartoon ? ' · Karikatür' : ' · ' + fmtInt(n) + ' kelime') + '</div></div>';
    h += articleBody(a, { dekHtml: mb.dek, afterDek: mb.dekCard ? '<div class="mt12">' + mb.dekCard + '</div>' : '', bodyHtml: mb.body, noAuthorBox: true, bylineExtra: 'Gönderim: ' + (it.sent || '—') + ' · ' + a.mins + ' dk okuma' });
    if (!it.cartoon) h += '<div class="pad"><button class="btn outline block mt8" data-act="addComment" data-id="' + id + '">+ Kenar yorumu ekle</button>' +
      '<p class="meta mt8">Yorum eklemek istediğin cümleyi basılı tutarak seç, sonra bu düğmeye dokun.</p></div>';
    h += '<div class="pad mt24"><label class="field"><span>Yazara not</span><textarea class="textarea plain" id="enote" rows="3" placeholder="Yazara genel bir not bırak">' + esc(it.editorNote || '') + '</textarea></label></div>';
    var placed = S.desk.slots.filter(function (s) { return s.item === id; })[0];
    h += '<div class="actionbar mt24" style="padding-left:16px;padding-right:16px"><button class="btn outline" data-act="requestFix" data-id="' + id + '">Düzeltme iste</button>' +
      (it.status === 'onaylandi' ? '' : '<button class="btn dark" data-act="approve" data-id="' + id + '">Onayla</button>') +
      '<button class="btn primary" data-act="toIssue" data-id="' + id + '">' + (placed ? 'Yeri değiştir' : 'Sayıya ekle') + '</button></div></div>';
    return h;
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

  // 18 · Yayın onayı
  function vConfirm(id) {
    var it = S.desk.items[id]; if (!it) return notFound();
    var slot = S.desk.slots.filter(function (s) { return s.item === id; })[0];
    var nx = S.desk.nextIssue, a = draftAsArticle(it, id);
    return topbar('Sayı planı', { back: '/editor', sans: true }) + '<div class="screen pad" style="padding-top:28px">' +
      '<div class="check-circle">' + I.tik + '</div><div class="label mt24">Sayı ' + nx.no + ' · ' + esc(trUpper(nx.date)) + '</div>' +
      '<h1 class="h24 mt8">Yazı Sayı ' + nx.no + '’e eklendi</h1>' +
      '<p class="dek sm mt8">Yazı, ' + esc(slot ? trLower(slot.name) : 'sayı') + ' olarak sayı planına yerleştirildi.</p>' +
      '<div class="label muted mt32">Kapaktaki görünüm</div><div class="card mt8">' +
      (a.img ? '<img class="wide-img" src="' + a.img + '" alt="" style="margin-bottom:12px">' : '') +
      '<div class="label">' + esc(sec(a.section).label) + '</div><h2 class="h24 mt8">' + esc(a.title) + '</h2>' + (a.cartoon ? '' : '<p class="dek sm mt8">' + esc(a.dek) + '</p>') +
      '<div class="meta mt12" style="color:var(--ink)">Yazan: ' + esc(author(a.author).name) + '</div><div class="meta">' + a.mins + ' dk okuma</div></div>' +
      '<button class="btn primary block mt24" data-act="toDesk">Editör masasına dön</button></div>';
  }

  function publishIssue() {
    var nx = S.desk.nextIssue, slots = S.desk.slots.filter(function (s) { return s.item && S.desk.items[s.item]; });
    if (!slots.length) return;
    var ids = [], lead = null, cartoon = null, page = 4;
    var contents = [];
    slots.forEach(function (s) {
      var it = S.desk.items[s.item], aid = 'u' + (S.seq++);
      var a = draftAsArticle(it, aid); a.issue = nx.no; a.date = nx.date; delete a.id;
      S.extraArticles[aid] = a;
      it.status = 'yayinda'; it.issue = nx.no; it.articleId = aid;
      if (s.key === 'kapak' && !lead) lead = aid;
      else if (it.cartoon || s.key === 'karikatur') cartoon = aid;
      else ids.push(aid);
      contents.push([('0' + page).slice(-2), aid]); page += it.cartoon ? 2 : 6;
    });
    if (!lead) lead = ids.shift() || cartoon;
    var leadA = S.extraArticles[lead];
    S.extraIssues.unshift({ no: nx.no, date: nx.date, title: leadA.title, cover: leadA.img || 'img/cover.jpg', lead: lead, items: ids, cartoon: cartoon, contents: contents });
    S.desk.nextIssue = { no: nx.no + 1, date: addDays(nx.date, 7) };
    S.desk.slots.forEach(function (s) { s.item = null; });
    save();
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

  // ------------------------------------------------------------------ çizim
  var started = false;
  function render(fromNav) {
    closeSheet();
    var r = route(), h = '', after = null, prevHash = lastHash;
    lastHash = location.hash;
    if (!started) {
      started = true;
      if (!r.length) {
        app.innerHTML = vSplash();
        setTimeout(function () { replace(S.onboarded ? '/' : '/hosgeldin'); }, 1200);
        return;
      }
    }
    var p = r[0] || '';
    if (p === '' ) h = vCover();
    else if (p === 'hosgeldin') h = vWelcome();
    else if (p === 'giris') h = vLogin();
    else if (p === 'yazi') { h = vArticle(r[1]); after = bindProgress; }
    else if (p === 'bolumler') h = vSections();
    else if (p === 'bolum') h = vSection(r[1]);
    else if (p === 'yazar') h = vAuthor(r[1]);
    else if (p === 'arsiv') h = vArchive();
    else if (p === 'sayi') h = vIssue(r[1]);
    else if (p === 'ara') { h = vSearch(); after = bindSearch; }
    else if (p === 'profil') h = vProfile();
    else if (p === 'yaz' && !r[1]) h = vWriter();
    else if (p === 'yaz' && r[1] === 'duzenle') { h = vEditor(r[2]); after = function () { bindEditor(r[2]); }; }
    else if (p === 'yaz' && r[1] === 'onizle') { h = vPreview(r[2]); after = function () { $all('#prose').forEach(addEndmark); }; }
    else if (p === 'yaz' && r[1] === 'geri-bildirim') h = vFeedback(r[2]);
    else if (p === 'editor' && !r[1]) h = vDesk();
    else if (p === 'editor' && r[1] === 'incele') h = vReview(r[2]);
    else if (p === 'editor' && r[1] === 'onay') h = vConfirm(r[2]);
    else h = notFound();
    if (!h) return;
    app.innerHTML = h;
    app.firstElementChild && app.classList.remove('view-enter');
    void app.offsetWidth; app.classList.add('view-enter');
    if (p === 'yazi') $all('#prose').forEach(addEndmark);
    if (after) after();
    var y = (!fromNav && scrollMemo[location.hash]) || 0;
    window.scrollTo(0, y);
    if (fromNav) scrollMemo[location.hash] = 0;
    void prevHash;
  }

  function bindProgress() {
    var bar = $('#progress'); if (!bar) return;
    function upd() {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.width = (max > 0 ? Math.min(100, window.scrollY / max * 100) : 0) + '%';
    }
    window.removeEventListener('scroll', window.__mProg || function () {});
    window.__mProg = upd; window.addEventListener('scroll', upd, { passive: true }); upd();
  }
  function bindSearch() {
    var q = $('#q'); searchResults('');
    var t; q.addEventListener('input', function () { clearTimeout(t); t = setTimeout(function () { searchResults(q.value); }, 120); });
    q.addEventListener('keydown', function (e) { if (e.key === 'Enter') { rememberSearch(q.value); q.blur(); } });
    q.addEventListener('change', function () { rememberSearch(q.value); });
  }

  // ------------------------------------------------------------------ eylemler
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-go],[data-act],[data-tab]'); if (!t) return;
    if (t.hasAttribute('data-tab')) { e.preventDefault(); var to = t.getAttribute('data-tab'); if ('#' + to !== location.hash && !(to === '/' && (location.hash === '' || location.hash === '#/'))) go(to); else window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    if (t.hasAttribute('data-go')) { e.preventDefault(); go(t.getAttribute('data-go')); return; }
    var act = t.getAttribute('data-act'), id = t.getAttribute('data-id');
    e.preventDefault();
    var A = actions[act]; if (A) A(t, id);
  });

  var actions = {
    back: function (t) { back(t.getAttribute('data-fb')); },
    asReader: function () { S.onboarded = true; save(); replace('/'); },
    asWriter: function () { S.onboarded = true; if (S.role === 'okur') S.role = 'yazar'; save(); replace('/yaz'); toast('Yazar defterine hoş geldin.'); },
    save: function (t, id) {
      var i = S.saved.indexOf(id); if (i >= 0) S.saved.splice(i, 1); else S.saved.unshift(id); save();
      var on = S.saved.indexOf(id) >= 0;
      t.classList.toggle('on', on); t.innerHTML = (on ? I.kaydetDolu : I.kaydet) + '<span>' + (on ? 'Kaydedildi' : 'Kaydet') + '</span>';
      toast(on ? 'Okuma defterine kaydedildi.' : 'Kaydedilenlerden çıkarıldı.');
    },
    share: function (t, id) {
      var a = art(id); var text = a.title + ' — ' + author(a.author).name + '\n\n' + (a.dek || '') + '\n\nMecmua, Sayı ' + a.issue;
      if (window.AndroidMecmua) window.AndroidMecmua.share(a.title, text);
      else if (navigator.share) navigator.share({ title: a.title, text: text }).catch(function () {});
      else { try { navigator.clipboard.writeText(text); toast('Yazı bilgisi kopyalandı.'); } catch (e) { toast(text); } }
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
    searchFor: function (t) { var q = t.getAttribute('data-q'); var inp = $('#q'); inp.value = q; rememberSearch(q); searchResults(q); },
    notif: function () { S.notif = !S.notif; save(); render(false); toast(S.notif ? 'Yeni sayı çıktığında bildirim gelecek (sunucu bağlanınca).' : 'Bildirimler kapatıldı.'); },
    role: function () {
      sheet('<div class="h20">Hesap türü</div><p class="ui14 muted" style="margin:6px 0 8px">Deneme sürümünde rolleri buradan değiştirerek okur, yazar ve editör ekranlarını deneyebilirsin.</p>' +
        [['okur', 'Okur'], ['yazar', 'Yazar'], ['editor', 'Editör']].map(function (r) {
          return '<button class="opt" data-act="setRole" data-id="' + r[0] + '"><span>' + r[1] + '</span>' + (S.role === r[0] ? '<span class="accent">' + I.tik.replace('<svg', '<svg width="20" height="20"') + '</span>' : '') + '</button>';
        }).join(''));
    },
    setRole: function (t, id) { S.role = id; S.onboarded = true; save(); closeSheet(); render(false); toast({ okur: 'Okur', yazar: 'Yazar', editor: 'Editör' }[id] + ' hesabına geçildi.'); },
    reset: function () {
      sheet('<div class="h20">Deneme verilerini sıfırla</div><p class="ui14 muted" style="margin:6px 0 16px">Kaydedilenler, taslaklar, editör kararları ve yayımlanan sayılar silinir; uygulama ilk açıldığı haline döner.</p>' +
        '<div class="row"><button class="btn outline grow" data-act="closeSheet">Vazgeç</button><button class="btn primary grow" data-act="doReset">Sıfırla</button></div>');
    },
    doReset: function () { S = defaults(); save(); applyTextSize(); closeSheet(); replace('/hosgeldin'); toast('Deneme verileri sıfırlandı.'); },
    closeSheet: function () { closeSheet(); },

    wtab: function (t) { S.writerTab = t.getAttribute('data-t'); save(); render(false); },
    newDraft: function () {
      var id = 'n' + (S.seq++);
      S.desk.items[id] = { author: S.desk.me, section: 'kose', status: 'taslak', edited: today(), title: '', dek: '', img: '', imgCap: '', credit: '', html: '' };
      save(); go('/yaz/duzenle/' + id);
    },
    openItem: function (t, id) {
      var it = S.desk.items[id];
      if (it.status === 'taslak') go('/yaz/duzenle/' + id);
      else if (it.status === 'duzeltme') go('/yaz/geri-bildirim/' + id);
      else if (it.status === 'yayinda' && it.articleId) go('/yazi/' + it.articleId);
      else go('/yaz/onizle/' + id);
    },
    preview: function (t, id) { save(); go('/yaz/onizle/' + id); },
    pickCover: function (t, id) {
      pickImage(function (url) { var it = S.desk.items[id]; var old = it.img; it.img = url; if (save()) render(false); else it.img = old; });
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
      var it = S.desk.items[id], n = words(it.html);
      var missing = [];
      if (!(it.title || '').trim()) missing.push('başlık');
      if (!(it.dek || '').trim()) missing.push('spot');
      if (!it.cartoon && n < 30) missing.push('en az 30 kelimelik metin');
      if (missing.length) { toast('Göndermeden önce ekle: ' + missing.join(', ') + '.'); return; }
      var re = it.status === 'duzeltme';
      sheet('<div class="h20">' + (re ? 'Yazı tekrar gönderilsin mi?' : 'Yazı editöre gönderilsin mi?') + '</div>' +
        '<p class="ui14 muted" style="margin:6px 0 16px">Editör inceleyene kadar yazıyı düzenleyemezsin. ' + fmtInt(n) + ' kelime · ' + minutes(n) + ' dk okuma.</p>' +
        '<div class="row"><button class="btn outline grow" data-act="closeSheet">Vazgeç</button><button class="btn primary grow" data-act="doSubmit" data-id="' + id + '">Gönder</button></div>');
    },
    doSubmit: function (t, id) {
      var it = S.desk.items[id], re = it.status === 'duzeltme';
      it.status = 'editorde'; it.sent = nowStamp(); it.edited = today();
      if (re) { it.resolved = (it.resolved || []).concat(it.comments || []); it.comments = []; }
      save(); closeSheet(); S.writerTab = 'editorde'; save(); replace('/yaz');
      toast(re ? 'Yazın tekrar gönderildi.' : 'Yazın editöre gönderildi.');
    },

    dfilter: function (t) { S.deskFilter = t.getAttribute('data-t'); save(); render(false); },
    review: function (t, id) { go('/editor/incele/' + id); },
    addComment: function (t, id) {
      var q = lastSel.text;
      sheet('<div class="h20">Kenar yorumu</div>' +
        (q ? '<p class="ui14" style="margin:8px 0 0"><mark class="c">' + esc(q.length > 140 ? q.slice(0, 140) + '…' : q) + '</mark></p>' : '<p class="ui14 muted" style="margin:6px 0 0">Metinde bir yer seçmedin; yorum yazının sonuna genel yorum olarak eklenecek.</p>') +
        '<textarea class="textarea plain mt12" id="cnote" rows="3" placeholder="Yorumun"></textarea>' +
        '<div class="row mt16"><button class="btn outline grow" data-act="closeSheet">Vazgeç</button><button class="btn primary grow" data-act="saveComment" data-id="' + id + '">Ekle</button></div>');
      setTimeout(function () { var c = $('#cnote'); if (c) c.focus(); }, 60);
    },
    saveComment: function (t, id) {
      var note = ($('#cnote').value || '').trim(); if (!note) { toast('Yorum boş olamaz.'); return; }
      var it = S.desk.items[id]; it.comments = it.comments || [];
      if (lastSel.text && lastSel.where === 'dek') it.comments.push({ target: 'dek', note: note });
      else it.comments.push({ quote: lastSel.text || '', note: note });
      lastSel = { text: '', where: '' }; window.getSelection().removeAllRanges();
      keepNote(id); save(); closeSheet(); render(false); toast('Yorum eklendi.');
    },
    requestFix: function (t, id) {
      keepNote(id); var it = S.desk.items[id];
      if (!(it.comments || []).length && !(it.editorNote || '').trim()) { toast('Önce bir kenar yorumu ya da yazara not ekle.'); return; }
      it.status = 'duzeltme'; unslot(id); save(); replace('/editor'); toast('Yazı düzeltme için yazara gönderildi.');
    },
    approve: function (t, id) { keepNote(id); S.desk.items[id].status = 'onaylandi'; save(); render(false); toast('Yazı onaylandı.'); },
    toIssue: function (t, id) {
      keepNote(id); save();
      sheet('<div class="h20">Sayı ' + S.desk.nextIssue.no + '’de nereye?</div><p class="ui14 muted" style="margin:6px 0 8px">Dolu bir yeri seçersen oradaki yazı listeye geri döner.</p>' +
        S.desk.slots.map(function (s, i) {
          var cur = s.item && S.desk.items[s.item];
          return '<button class="opt" data-act="placeSlot" data-id="' + id + '" data-i="' + i + '"><span>' + esc(s.name) + '</span><span class="meta" style="max-width:55%;text-align:right">' + (cur ? esc(cur.title) : 'Boş') + '</span></button>';
        }).join(''));
    },
    placeSlot: function (t, id) {
      var i = +t.getAttribute('data-i'); unslot(id);
      S.desk.slots[i].item = id; S.desk.items[id].status = 'onaylandi'; save(); closeSheet(); replace('/editor/onay/' + id);
    },
    unslot: function (t) { var i = +t.getAttribute('data-i'); S.desk.slots[i].item = null; save(); render(false); },
    toDesk: function () { replace('/editor'); },
    publishIssue: function () {
      var nx = S.desk.nextIssue;
      sheet('<div class="h20">Sayı ' + nx.no + ' yayımlansın mı?</div><p class="ui14 muted" style="margin:6px 0 16px">Sayı planındaki yazılar kapağa çıkar, Sayı ' + currentIssue().no + ' arşive geçer. Boş yerler bu sayıda yer almaz.</p>' +
        '<div class="row"><button class="btn outline grow" data-act="closeSheet">Vazgeç</button><button class="btn primary grow" data-act="doPublish">Yayımla</button></div>');
    },
    doPublish: function () { var no = S.desk.nextIssue.no; publishIssue(); closeSheet(); replace('/'); toast('Sayı ' + no + ' yayımlandı.'); }
  };
  function keepNote(id) { var n = $('#enote'); if (n) S.desk.items[id].editorNote = n.value; }
  function unslot(id) { S.desk.slots.forEach(function (s) { if (s.item === id) s.item = null; }); }

  render(false);
})();
