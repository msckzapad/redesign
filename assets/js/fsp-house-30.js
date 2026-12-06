(function () {
  var IMG = {"trad-std": [["trad-std-main", "assets/img/fsp30-trad-std-main.webp"], ["trad-std-front", "assets/img/fsp30-trad-std-front.webp"], ["trad-std-long", "assets/img/fsp30-trad-std-long.webp"], ["trad-std-side", "assets/img/fsp30-trad-std-side.webp"], ["trad-std-living", "assets/img/fsp30-mod-std-living.webp"], ["trad-std-bedroom", "assets/img/fsp30-mod-std-bedroo.webp"], ["trad-std-bath", "assets/img/fsp30-mod-std-bath.webp"], ["trad-std-plan", "assets/img/fsp30-trad-std-plan.webp"]], "trad-lounge": [["trad-lounge-main", "assets/img/fsp30-trad-lounge-ma.webp"], ["trad-lounge-plan", "assets/img/fsp30-trad-lounge-pl.webp"]], "mod-std": [["mod-std-main", "assets/img/fsp30-mod-std-main.webp"], ["mod-std-front", "assets/img/fsp30-mod-std-front.webp"], ["mod-std-long", "assets/img/fsp30-mod-std-long.webp"], ["mod-std-side", "assets/img/fsp30-mod-std-side.webp"], ["mod-std-living", "assets/img/fsp30-mod-std-living.webp"], ["mod-std-bedroom", "assets/img/fsp30-mod-std-bedroo.webp"], ["mod-std-bath", "assets/img/fsp30-mod-std-bath.webp"], ["mod-std-plan", "assets/img/fsp30-mod-std-plan.webp"]], "mod-lounge": [["mod-lounge-main", "assets/img/fsp30-mod-lounge-mai.webp"], ["mod-lounge-plan", "assets/img/fsp30-mod-lounge-pla.webp"]]};
  var PRICE = { 'trad-std': 2400000, 'trad-lounge': 2750000, 'mod-std': 3100000, 'mod-lounge': 3650000 };
  var KIT = { trad: 'традиционная комплектация', mod: 'модифицированная комплектация' };
  var CFG = {
    std: { out: 'терраса 5 м²', room: ['Терраса', '5 м²'], info: 'Дом с открытой террасой 5 м² у входа.' },
    lounge: { out: 'веранда 12,5 м²', room: ['Веранда', '12,5 м²'], info: 'Дом с большой крытой верандой 12,5 м²: обеденная зона, место под гриль и тёплая вечерняя подсветка.' }
  };
  var NAMES = { main: 'общий вид', front: 'главный фасад', long: 'боковой фасад', side: 'торец', living: 'кухня-гостиная', bedroom: 'спальня', bath: 'санузел', plan: 'планировка' };
  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' ₽'; }
  function init(card) {
    if (card.zfReady) return; card.zfReady = true;
    var stage = card.querySelector('[data-zf-stage]'), thumbsBox = card.querySelector('[data-zf-thumbs]');
    var sw = card.querySelector('.zf-switch'), price = card.querySelector('[data-zf-price]');
    var st = { kit: 'trad', cfg: 'std', i: 0 }, cache = {};
    var first = stage.querySelector('.zf-shot'); cache[first.getAttribute('data-src-key')] = first;
    function list() { return IMG[st.kit + '-' + st.cfg]; }
    function layer(item) {
      var key = item[0], el = cache[key];
      if (!el) {
        el = document.createElement('img'); el.className = 'zf-shot' + (/plan$/.test(key) ? ' is-plan' : '');
        el.decoding = 'async'; el.src = item[1]; el.setAttribute('data-src-key', key);
        el.alt = 'FSP HOUSE - 30, ' + KIT[st.kit] + ', ' + (st.cfg === 'std' ? 'Standard' : 'Lounge Zone') + ' — ' + (NAMES[key.split('-').pop()] || 'визуализация');
        stage.appendChild(el); cache[key] = el;
      }
      return el;
    }
    function ready(el, cb) { if (el.complete && el.naturalWidth) cb(); else { var done = false, go = function () { if (!done) { done = true; cb(); } }; el.addEventListener('load', go); el.addEventListener('error', go); setTimeout(go, 2500); } }
    function show(k, quick) {
      var items = list(); st.i = (k + items.length) % items.length;
      var el = layer(items[st.i]); st.want = el;
      ready(el, function () {
        if (st.want !== el) return;
        Object.keys(cache).forEach(function (key) { var s = cache[key]; s.classList.toggle('is-quick', !!quick); s.classList.toggle('is-on', s === el); });
      });
      [].forEach.call(thumbsBox.children, function (t, n) { t.setAttribute('aria-selected', String(n === st.i)); });
    }
    function thumbs() {
      thumbsBox.innerHTML = list().map(function (it, n) {
        return '<button class="zf-thumb' + (/plan$/.test(it[0]) ? ' is-plan' : '') + '" type="button" aria-label="Фото ' + (n + 1) + '"><img src="' + it[1] + '" alt="" loading="lazy"></button>';
      }).join('');
      [].forEach.call(thumbsBox.children, function (t, n) { t.addEventListener('click', function () { show(n, true); }); });
    }
    function sync() {
      var key = st.kit + '-' + st.cfg, c = CFG[st.cfg];
      card.querySelectorAll('[data-kit]').forEach(function (b) { b.setAttribute('aria-checked', String(b.getAttribute('data-kit') === st.kit)); });
      card.querySelectorAll('[data-cfg]').forEach(function (b) { b.setAttribute('aria-checked', String(b.getAttribute('data-cfg') === st.cfg)); });
      sw.setAttribute('data-cur', st.cfg);
      card.querySelectorAll('[data-kitinfo]').forEach(function (d) { d.classList.toggle('is-on', d.getAttribute('data-kitinfo') === st.kit); });
      card.querySelectorAll('[data-p]').forEach(function (b) { b.classList.toggle('is-cur', b.getAttribute('data-p') === key); });
      card.querySelector('[data-zf-out]').textContent = c.out;
      card.querySelector('[data-zf-cfginfo]').textContent = c.info;
      var room = card.querySelector('[data-zf-room]'); room.firstChild.nodeValue = c.room[0]; room.querySelector('b').textContent = c.room[1];
      price.classList.add('is-swap'); setTimeout(function () { price.textContent = fmt(PRICE[key]); price.classList.remove('is-swap'); }, 220);
    }
    function change(kit, cfg) {
      if (kit === st.kit && cfg === st.cfg) return;
      st.kit = kit; st.cfg = cfg; sync();
      thumbsBox.classList.add('is-out');
      layer(list()[0]);                         /* начинаем грузить главное фото сразу */
      setTimeout(function () { thumbs(); show(0); thumbsBox.classList.remove('is-out'); }, 380);
    }
    card.querySelectorAll('[data-kit]').forEach(function (b) { b.addEventListener('click', function () { change(b.getAttribute('data-kit'), st.cfg); }); });
    card.querySelectorAll('[data-cfg]').forEach(function (b) { b.addEventListener('click', function () { change(st.kit, b.getAttribute('data-cfg')); }); });
    thumbs(); sync(); show(0);
    /* заранее подгружаем главные фото остальных вариантов, чтобы смена была мгновенной и плавной */
    setTimeout(function () { ['trad-lounge', 'mod-std', 'mod-lounge'].forEach(function (k) { var im = new Image(); im.src = IMG[k][0][1]; }); }, 1500);
  }
  function boot() { document.querySelectorAll('[data-zf]').forEach(init); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
