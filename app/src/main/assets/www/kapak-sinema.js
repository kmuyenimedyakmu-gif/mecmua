/* Mecmua: sinema kapağı. issues.layers içinde fx: "sinema" varsa app.js bu kapağı kullanır;
   bilmeyen eski uygulamalar aynı kaydın sky, mid ve front katmanlarını düz kapak olarak gösterir. */
window.MecmuaSinema = (function () {
  'use strict';
  var OK = /^(img\/|https:\/\/)/i, $ = function (s) { return document.querySelector(s); };
  function uygun(L) { return !!(L && L.fx === 'sinema' && OK.test(L.perde || '') && OK.test(L.salon || '') && OK.test(L.salon_dikey || '') && OK.test(L.front || '')); }
  function html(L, iss, esc) {
    return '<div class="sm-yol" id="pxyol"><section class="px-hero sm" id="pxhero" aria-label="Kapak, Sayı ' + iss.no + '">' +
      '<div class="ly" id="smfilm"><div class="gate"><img src="' + esc(L.perde) + '" alt="' + esc(L.alt || '') + '"><div id="smyildiz"></div><canvas id="smciz" width="480" height="270"></canvas>' +
      '<div id="smsayac" aria-hidden="true"><i></i><u></u><b>3</b></div></div></div><div id="smglow"></div>' +
      '<div class="ly" id="smsalon"><img class="y" src="' + esc(L.salon) + '" alt=""><img class="d" src="' + esc(L.salon_dikey) + '" alt=""></div><canvas id="smtoz"></canvas>' +
      '<div class="ly" id="smsira"><img src="' + esc(L.front) + '" alt=""><svg id="smduman" viewBox="0 0 100 300" preserveAspectRatio="none" aria-hidden="true"><path/><path/><path/></svg><div id="smkor"></div></div>' +
      '<div id="smvig"></div><div class="h-title"><h1>Mecmua</h1><div class="h-meta"><span><b>Sayı ' + iss.no + '</b> · ' + esc(iss.date) + '</span><span>' + esc(iss.title || '') + '</span></div></div>' +
      '<div class="cue"><span>Perdeye yaklaşın</span><i></i></div>' +
      '<div id="smson"><h2>' + esc(iss.title || '') + '</h2><p>' + esc(L.son || '') + '</p></div></section></div>';
  }
  // toz zerreleri, film çizikleri, titreyen projeksiyon ve sigara dumanı
  function canlandir(sinyal, hareketli) {
    var yolEl = $('#pxyol'), hero = $('#pxhero'), c = $('#smtoz'), z = $('#smciz'); if (!hero || !c || !z) return;
    if (!hareketli) { yolEl.classList.add('dur'); return; }
    var x = c.getContext('2d'), y = z.getContext('2d'), P = [], W, H, R = Math.random, gor = true, son = 0, t0 = performance.now();
    function boy() {
      W = c.width = window.innerWidth; H = c.height = hero.clientHeight; P = [];
      for (var i = 0; i < (W < 700 ? 45 : 110); i++) P.push({ x: R() * W, y: R() * H, r: .4 + R() * 1.5, v: .06 + R() * .22, f: R() * 6.3, h: .12 + R() * .3 });
    }
    boy(); window.addEventListener('resize', boy, sinyal ? { signal: sinyal } : undefined);
    if (window.IntersectionObserver) new IntersectionObserver(function (e) { gor = e[0].isIntersecting; }).observe(hero);
    var yollar = document.querySelectorAll('#smduman path'), gate = $('#smfilm .gate'), film = $('#smfilm img'), glow = $('#smglow');
    function kare(t) {
      if (!document.body.contains(hero)) return;
      requestAnimationFrame(kare);
      if (!gor || t - son < 30) return; son = t; var s = (t - t0) / 1000;
      x.clearRect(0, 0, W, H);
      P.forEach(function (p) {
        p.y -= p.v; p.x += Math.sin(s * .5 + p.f) * .25; if (p.y < -4) { p.y = H * .95; p.x = R() * W; }
        var m = 1 - Math.min(1, Math.abs(p.x / W - .5) * 2.1);
        x.globalAlpha = p.h * m * (.6 + .4 * Math.sin(s * 1.4 + p.f)); x.fillStyle = '#e8ecf2'; x.beginPath(); x.arc(p.x, p.y, p.r, 0, 7); x.fill();
      });
      y.clearRect(0, 0, 480, 270); y.fillStyle = 'rgba(255,255,255,.5)';
      for (var i = 0; i < 4; i++) if (R() < .5) y.fillRect(R() * 480, R() * 270, 1 + R() * 1.5, 1 + R() * 2);
      if (R() < .16) { y.fillStyle = 'rgba(255,255,255,.28)'; y.fillRect(R() * 480, 0, .7, 270); }
      gate.style.transform = 'translate(' + ((R() - .5) * 1.1).toFixed(2) + 'px,' + ((R() - .5) * 1.3).toFixed(2) + 'px)';
      var fl = .93 + .07 * R(); film.style.filter = 'brightness(' + (1.12 * fl).toFixed(3) + ') contrast(1.05)';
      yollar.forEach(function (e, k) {
        var d = 'M50 300', a = 3 + k * 2;
        for (var q = 1; q <= 12; q++) { var h = q / 12; d += ' L' + (50 + Math.sin(h * 5.2 + k * 1.3 - s * (1.1 + k * .15)) * a * h * 3.2 + Math.sin(h * 11 - s * 1.9 + k) * a * h).toFixed(1) + ' ' + (300 - h * (230 + k * 30)).toFixed(1); }
        e.setAttribute('d', d); e.style.opacity = .3 - k * .07;
      });
    }
    requestAnimationFrame(kare);
  }
  // açılıştaki geri sayım ve kaydırınca perdenin içine giriş (app.js bunu gsap.context içinde çağırır)
  function hareket(G, acilis, hover, sinyal) {
    var he = $('#pxhero'), F = $('#smfilm'), dik = matchMedia('(max-aspect-ratio:1/1)').matches, sayac = $('#smsayac');
    if (acilis) {
      var say = $('#smsayac b'), a = { d: 0 }, T = G.timeline(); sayac.classList.add('ac');
      T.from('#smsalon img', { scale: 1.12, duration: 3, ease: 'power2.out' }, 0).from('#smsira img', { yPercent: 22, duration: 2.6, ease: 'power3.out' }, 0);
      [3, 2, 1].forEach(function (n, i) {
        T.call(function () { say.textContent = n; }, null, .25 + i * .62)
          .fromTo(a, { d: 0 }, { d: 360, duration: .6, ease: 'none', onUpdate: function () { sayac.style.setProperty('--a', a.d + 'deg'); } }, .25 + i * .62);
      });
      T.call(function () { sayac.classList.remove('ac'); }, null, 2.12).fromTo('#smfilm img', { opacity: 0 }, { opacity: 1, duration: .7, ease: 'power1.in' }, 2.12)
        .from('.sm .h-title h1', { opacity: 0, y: 40, duration: 1.1, ease: 'power3.out' }, 2.3).from('.sm .h-meta', { opacity: 0, y: 20, duration: 1 }, 2.6);
    }
    var K = function () { return Math.max(he.clientWidth / F.offsetWidth, he.clientHeight / F.offsetHeight) * 1.06; };
    G.timeline({ scrollTrigger: { trigger: '#pxyol', start: 'top top', end: 'bottom bottom', scrub: .5, invalidateOnRefresh: true } })
      .to('.sm .h-title', { yPercent: -60, opacity: 0, duration: .3, ease: 'none' }, 0)
      .to('.sm .cue', { opacity: 0, duration: .15, ease: 'none' }, 0)
      .to('#smsalon', { scale: dik ? 2.1 : 2.5, transformOrigin: '50% 48%', duration: 1, ease: 'power1.in' }, 0)
      .to('#smsira', { yPercent: dik ? 120 : 95, scale: 1.45, transformOrigin: '50% 40%', duration: .85, ease: 'power1.in' }, 0)
      .to('#smfilm', { scale: K, x: function () { return dik ? 0 : he.clientWidth / 2 - (F.offsetLeft + F.offsetWidth / 2); }, y: function () { return he.clientHeight / 2 - (F.offsetTop + F.offsetHeight / 2); }, transformOrigin: '50% 50%', duration: 1, ease: 'power1.inOut' }, 0)
      .to('#smglow', { opacity: 0, duration: .6 }, .3)
      .fromTo('#smson', { opacity: 0, y: 40 }, { opacity: 1, y: 0, duration: .28 }, .82)
      .to({}, { duration: .2 });
    if (!hover) {
      [['#smfilm .gate img', 5, 7], ['#smsalon img', -5, 6], ['#smsira img', -9, 5]].forEach(function (q) { G.fromTo(q[0], { x: -q[1] }, { x: q[1], duration: q[2], ease: 'sine.inOut', repeat: -1, yoyo: true }); });
    } else {
      var Q = [['#smfilm .gate img', 8], ['#smsalon img', -10], ['#smsira img', -26]].map(function (q) { return [G.quickTo(q[0], 'x', { duration: .9, ease: 'power2' }), q[1]]; });
      he.addEventListener('pointermove', function (e) { var u = e.clientX / window.innerWidth - .5; Q.forEach(function (q) { q[0](u * q[1]); }); }, sinyal ? { signal: sinyal } : undefined);
    }
  }
  return { uygun: uygun, html: html, canlandir: canlandir, hareket: hareket };
})();
