(function () {
  'use strict';
  const ui = document.querySelector('main');
  const video = document.querySelector('video');
  const names = ['Bé Ngoan', 'Bé Bi', 'Bé Bống', 'Bé Na', 'Bé Bắp'];
  const key = 'boxhead-v1';
  const data = {kid:0, stars:{}, limit:20, elapsed:0};
  let persistent = true;
  try { Object.assign(data, JSON.parse(localStorage.getItem(key))); }
  catch (_) { persistent = false; }

  const remoteCatalogUrl = 'https://vddinh89.github.io/boxhead-kids-tv/catalog.json';
  const cacheKey = 'boxhead-catalog-v1';
  let bundledIds = new Set();

  let episodes, index = 0, screen, stage, activeSince;
  function save() {
    try { localStorage.setItem(key, JSON.stringify(data)); }
    catch (_) { persistent = false; }
  }
  function tick() {
    const day = new Date().toDateString();
    if (day !== data.day) {
      data.day = day;
      data.elapsed = 0;
    }
    if (activeSince) {
      data.elapsed += Math.max(0, Date.now() - activeSince);
      activeSince = Date.now();
      save();
    }
    return data.limit && data.elapsed >= data.limit * 60000;
  }
  function stop() {
    tick();
    activeSince = null;
    stage = null;
    video.pause();
    video.removeAttribute('src');
    video.load();
  }
  function add(tag, text, parent) {
    const el = document.createElement(tag);
    el.textContent = text;
    (parent || ui).appendChild(el);
    return el;
  }
  function page(name, title, hint) {
    // LG's browser may consume Back before delivering a key event.
    if (!window.bundled && screen === 'home' && name !== 'home' && !history.state) {
      history.pushState({inside:true}, '');
    }
    screen = name;
    ui.textContent = '';
    ui.className = name === 'playing' ? 'playing' : (stage ? 'overlay' : '');
    if (title) add('h1', title);
    if (hint) add('p', hint);
  }
  function button(label, action, parent, focus) {
    const b = add('button', label, parent);
    b.onclick = action;
    b.onmouseenter = () => b.focus();
    if (focus) b.focus();
    return b;
  }
  function backButton() { button('Về trang chủ', home); }
  function menu(title, hint, items, action, selected) {
    page('menu', title, hint);
    const row = add('div','');
    items.forEach((item,i) => button(item, () => action(i), row, i === selected));
    backButton();
  }
  function profiles() {
    menu('Ai đang xem?', '', names, i => { data.kid = i; save(); home(); }, data.kid);
  }
  function stars() { return data.stars[data.kid] || []; }
  function board() {
    page('menu','Ngôi Sao Tự Lập', names[data.kid] + '  ·  ' + stars().length + ' / ' + episodes.length);
    add('p', stars().map(id => '★ Tập ' + id).join('    ') || 'Xem hết nhánh A để nhận sao nhé!');
    button('Về trang chủ',home,ui,true);
  }
  function gate() {
    const x = 3 + Math.floor(Math.random()*7), y = 4 + Math.floor(Math.random()*6);
    const correct = Math.floor(Math.random()*3);
    menu('Dành cho phụ huynh', x + ' × ' + y + ' = ?', [0,1,2].map(i => x*y + i - correct),
      i => i === correct ? settings() : home(), 0);
  }
  function settings() {
    const limits = [10,20,30,0];
    tick();
    menu('Thời gian xem mỗi ngày', 'Đã xem ' + Math.floor(data.elapsed / 60000) + ' phút trên thiết bị này',
      ['10 phút','20 phút','30 phút','Không giới hạn'],
      i => { data.limit = limits[i]; save(); home(); }, limits.indexOf(data.limit));
  }
  function epDir(ep) {
    return 'episodes/tap-' + String(ep.episode).padStart(2, '0') + '/';
  }
  function isHttps(u) {
    return typeof u === 'string' && u.indexOf('https://') === 0;
  }
  function mediaUrl(ep, file) {
    if (!ep) return '';
    if (!window.bundled) return '../' + epDir(ep) + file;
    if (bundledIds.has(ep.episode)) return epDir(ep) + file;
    if (file === 'thumbnail.jpg') return isHttps(ep.thumbUrl) ? ep.thumbUrl : '';
    if (file === 'intro.mp4') return isHttps(ep.introSource) ? ep.introSource : '';
    if (file === 'branch_a.mp4') return isHttps(ep.branchASource) ? ep.branchASource : '';
    if (file === 'branch_b.mp4') return isHttps(ep.branchBSource) ? ep.branchBSource : '';
    return '';
  }
  function mergeCatalog(baseEps, remoteEps) {
    const map = new Map();
    if (Array.isArray(baseEps)) {
      baseEps.forEach(e => {
        if (e && Number.isInteger(e.episode) && e.episode > 0) map.set(e.episode, Object.assign({}, e));
      });
    }
    if (Array.isArray(remoteEps)) {
      remoteEps.forEach(r => {
        if (!r || !Number.isInteger(r.episode) || r.episode <= 0) return;
        const base = map.get(r.episode);
        if (bundledIds.has(r.episode) && base) {
          map.set(r.episode, Object.assign({}, base, {
            title: r.title || base.title,
            habit: r.habit || base.habit,
            moralSummary: r.moralSummary || base.moralSummary,
            badgeTitle: r.badgeTitle || base.badgeTitle,
            choiceALabel: r.choiceALabel || base.choiceALabel,
            choiceBLabel: r.choiceBLabel || base.choiceBLabel,
            playable: true
          }));
          return;
        }
        const intro = isHttps(r.introSource) ? r.introSource : '';
        const brA = isHttps(r.branchASource) ? r.branchASource : '';
        const brB = isHttps(r.branchBSource) ? r.branchBSource : '';
        const thumb = isHttps(r.thumbUrl) ? r.thumbUrl : '';
        const playable = !!(r.playable && intro && brA && brB);
        map.set(r.episode, Object.assign({}, base || {}, r, {
          thumbUrl: thumb,
          introSource: intro,
          branchASource: brA,
          branchBSource: brB,
          playable: playable
        }));
      });
    }
    return Array.from(map.values()).sort((a, b) => a.episode - b.episode);
  }
  function home() {
    stop();
    if (!window.bundled && history.state && history.state.inside) history.back();
    page('home');
    const ep = episodes[index];
    const ready = episodes.filter(e => e.playable).length;
    const header = add('header','Chú Đầu Hộp & Bé Cún Vàng');
    const tools = add('div','',header);
    button(names[data.kid],profiles,tools);
    button('★ ' + stars().length + ' / ' + episodes.length,board,tools);
    button('Phụ huynh',gate,tools);
    const section = add('section','');
    const intro = add('article','',section);
    add('strong','Tập ' + ep.episode + ' / ' + ep.habit + '   ·   ' + ready + '/' + episodes.length + ' tập sẵn sàng',intro);
    add('h1',ep.title,intro);
    add('p',ep.moralSummary,intro);
    button(ep.playable ? '▶  Xem ngay' : 'Sắp ra mắt', () => {
      if (ep.playable) play('intro');
    },intro,true);
    const thumb = mediaUrl(ep, 'thumbnail.jpg');
    if (ep.playable && thumb) {
      const image = add('img','',section);
      image.alt = ep.title;
      image.src = thumb;
      image.onclick = () => play('intro');
    } else add('div',ep.episode,section).className = 'poster';
    const nav = add('nav','');
    button('◀  Tập trước',() => move(-1),nav);
    add('small',persistent ? '◀ ▶  Chọn tập      •      OK  Xem      •      ▲  Menu' : 'Không lưu được tiến độ trên TV này',nav);
    button('Tập sau  ▶',() => move(1),nav);
  }
  function move(delta) {
    index = (index + delta + episodes.length) % episodes.length;
    home();
  }
  function limit() {
    stop();
    page('menu','Đến giờ nghỉ rồi!', 'Hẹn gặp lại bé ngày mai.');
    button('Về trang chủ',home,ui,true);
  }
  function choices() {
    const ep = episodes[index];
    page('choice','Bé chọn cách nào?');
    const row = add('div','');
    button('A  ·  ' + ep.choiceALabel,() => play('branch_a'),row,true);
    button('B  ·  ' + ep.choiceBLabel,() => play('branch_b'),row);
    backButton();
  }
  function pause() {
    video.pause();
    tick();
    activeSince = null;
    page('pause','Tạm dừng');
    button('▶  Tiếp tục',resume,ui,true);
    button('Xem lại từ đầu',() => play('intro'));
    backButton();
  }
  function resume() {
    if (tick()) return limit();
    page('playing');
    const result = video.play();
    if (result) result.catch(err => {
      if (screen === 'playing' && err.name !== 'AbortError') {
        if (err.name === 'NotAllowedError') pause();
        else failed();
      }
    });
  }
  function failed() {
    if (!stage) return;
    const retry = stage;
    stop();
    page('menu','Chưa mở được video','Kiểm tra kết nối hoặc tệp ' + retry + '.mp4');
    button('Thử lại',() => play(retry),ui,true);
    backButton();
  }
  function play(part) {
    stop();
    const src = mediaUrl(episodes[index], part + '.mp4');
    if (!src) {
      stage = part;
      failed();
      return;
    }
    stage = part;
    video.src = src;
    resume();
  }
  video.onerror = failed;
  video.onplaying = () => {
    if (screen !== 'playing' || document.hidden) video.pause();
    else activeSince = Date.now();
  };
  video.onwaiting = video.onpause = () => { tick(); activeSince = null; };
  setInterval(() => { if (activeSince && tick()) limit(); },1000);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === 'playing') pause();
  });
  video.onended = () => {
    if (!stage) return;
    tick();
    activeSince = null;
    if (stage === 'intro') return choices();
    const ep = episodes[index];
    if (stage === 'branch_b') {
      page('result','Cùng thử lại nhé!');
      button('Chọn lại',choices,ui,true);
    } else {
      if (stars().indexOf(ep.episode) < 0) {
        data.stars[data.kid] = stars().concat(ep.episode);
        save();
      }
      page('result','★ ' + ep.badgeTitle,ep.moralSummary);
      const nextIdx = (index + 1 < episodes.length && episodes[index + 1].playable) ? index + 1 : -1;
      if (nextIdx >= 0) {
        button('Tập tiếp theo  ▶', () => { index = nextIdx; play('intro'); }, ui, true);
        button('Xem lại', () => play('intro'));
      } else {
        button('Xem lại', () => play('intro'), ui, true);
      }
    }
    backButton();
  };
  ui.onclick = e => { if (screen === 'playing' && e.target === ui) pause(); };
  window.addEventListener('popstate', () => {
    if (episodes && screen !== 'home') home();
  });
  document.addEventListener('keydown', e => {
    const code = e.keyCode;
    if ([8,27,461,10009].includes(code)) {
      if (!episodes) return;
      if (screen === 'home') {
        if (window.bundled) window.close();
        return;
      }
      e.preventDefault();
      if (!e.repeat) home();
      return;
    }
    if (![13,32,37,38,39,40,49,50,415,19,413,179].includes(code)) return;
    e.preventDefault();
    if (e.repeat && !(code >= 37 && code <= 40)) return;
    if (code === 413 && stage) return home();
    if (screen === 'playing') {
      if ([13,32,19,179].includes(code)) pause();
      return;
    }
    if (screen === 'pause' && [415,179].includes(code)) return resume();
    const buttons = Array.from(ui.querySelectorAll('button'));
    if (!buttons.length) return;
    const i = Math.max(0,buttons.indexOf(document.activeElement));
    if (code === 13 || code === 32) return buttons[i].click();
    if (screen === 'choice' && (code === 49 || code === 50)) return buttons[code-49].click();
    if (code < 37 || code > 40) return;
    if (screen === 'home') {
      if (code === 38) return buttons[0].focus();
      if (code === 40) return buttons[3].focus();
      if (i >= 3) return move(code === 37 ? -1 : 1);
      return buttons[(i + (code === 37 ? 2 : 1)) % 3].focus();
    }
    if (screen === 'choice' && (code === 37 || code === 39)) return buttons[code === 37 ? 0 : 1].focus();
    buttons[(i + (code <= 38 ? -1 : 1) + buttons.length) % buttons.length].focus();
  });
  function start(catalog) {
    if (!catalog || !catalog.episodes || !catalog.episodes.length) throw Error('catalog');
    episodes = catalog.episodes;
    save();
    home();
  }
  if (window.bundled) {
    bundledIds = new Set(window.bundled.episodes.filter(e => e.playable).map(e => e.episode));
    let initialEps = window.bundled.episodes;
    try {
      const cached = JSON.parse(localStorage.getItem(cacheKey) || 'null');
      if (cached && Array.isArray(cached.episodes) && cached.episodes.length) {
        initialEps = mergeCatalog(initialEps, cached.episodes);
      }
    } catch (_) {}
    start({ episodes: initialEps });
    if (navigator.onLine !== false && typeof fetch === 'function') {
      fetch(remoteCatalogUrl, { cache: 'no-cache' })
        .then(r => { if (!r.ok) throw Error(r.status); return r.json(); })
        .then(remote => {
          if (!remote || !Array.isArray(remote.episodes) || !remote.episodes.length) return;
          try { localStorage.setItem(cacheKey, JSON.stringify(remote)); } catch (_) {}
          const currentEp = episodes[index] ? episodes[index].episode : null;
          episodes = mergeCatalog(window.bundled.episodes, remote.episodes);
          if (currentEp !== null) {
            const found = episodes.findIndex(e => e.episode === currentEp);
            if (found >= 0) index = found;
          }
          if (screen === 'home') home();
        })
        .catch(() => {});
    }
  } else fetch('../catalog.json', {cache:'no-cache'}).then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).then(start).catch(() => {
    page('error','Không tải được danh sách tập');
    button('Thử lại',() => location.reload(),ui,true);
  });
})();
