'use strict';
// 내려받기 차례, 휴대폰의 메뉴, 설명서의 차례, 영상 틀기와 멈추기, 몸 색 바꾸기, 어항 채우기, 재료 갈래
(() => {
  const en = document.documentElement.lang === 'en', by = (ko, e) => (en ? e : ko), all = (q, from = document) => [...from.querySelectorAll(q)];
  const still = matchMedia('(prefers-reduced-motion: reduce)'), narrow = matchMedia('(max-width: 760px)');

  // 쓰는 컴퓨터에 맞는 내려받기를 앞에 둠
  const os = /Windows/.test(navigator.userAgent) ? 'win' : /Mac/.test(navigator.userAgent) && navigator.maxTouchPoints < 2 ? 'mac' : '';
  if (os) for (const mine of all(`.get [data-os=${os}]`)) { mine.parentNode.classList.add('known'); mine.classList.add('mine'); mine.parentNode.prepend(mine); }

  const menu = document.querySelector('.menu'); // 휴대폰의 메뉴는 고르거나 바깥을 누르면 닫힘
  addEventListener('click', (e) => { if (menu.open && (!menu.contains(e.target) || e.target.closest('.menu a'))) menu.open = false; });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); } });

  // 설명서의 차례. 지금 읽는 곳을 표시함
  const toc = all('.toc a'), spots = toc.map((a) => document.querySelector(a.getAttribute('href')));
  if (toc.length) {
    const mark = () => { let k = 0; spots.forEach((p, i) => { if (p.getBoundingClientRect().top < innerHeight * .4) k = i; }); if (scrollY + innerHeight > document.documentElement.scrollHeight - 4) k = spots.length - 1; toc.forEach((a, i) => { if (i === k) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }); };
    addEventListener('scroll', mark, { passive: true }); mark();
  }

  // ---- 영상. 보일 때만 틀고, 저마다 멈추는 단추가 있음. 움직임을 줄이도록 해 둔 컴퓨터에서는 눌러야 움직임
  const films = new Map(); // 어항 -> { film, on, seen }
  const run = (tank) => { const f = films.get(tank); if (f.on && f.seen) f.film.play().catch(() => {}); else f.film.pause(); };
  const eye = new IntersectionObserver((list) => { for (const e of list) { films.get(e.target).seen = e.isIntersecting; run(e.target); } }, { rootMargin: '80px' });
  for (const film of all('.tank > video')) {
    const tank = film.parentNode, f = { film, on: !still.matches, seen: false }, hold = Object.assign(document.createElement('button'), { type: 'button', className: 'hold' });
    const name = () => { hold.textContent = f.on ? by('멈추기', 'Pause') : by('재생', 'Play'); hold.setAttribute('aria-label', `${hold.textContent}: ${film.getAttribute('aria-label')}`); };
    films.set(tank, f); tank.append(hold); name(); eye.observe(tank);
    hold.addEventListener('click', () => { f.on = !f.on; name(); run(tank); });
    still.addEventListener('change', () => { f.on = !still.matches; name(); run(tank); });
  }

  // ---- 몸 색. 여섯 영상은 같은 움직임이라, 같은 때부터 틀면 헤엄치던 자리에서 색만 바뀜
  const hero = document.getElementById('hero'), base = document.currentScript.src.replace(/[^/]*$/, ''); let turn = 0;
  const coats = all('.coats button');
  const wear = (button) => {
    const mine = ++turn, f = films.get(hero), old = f.film, i = button.dataset.coat;
    for (const b of coats) b.setAttribute('aria-pressed', String(b === button));
    hero.setAttribute('aria-busy', 'true');
    const next = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, preload: 'auto', width: 1920, height: 1080 });
    next.setAttribute('aria-label', by(`${button.textContent.trim()} 우파루파가 수초와 바위 사이를 헤엄치는 어항`, `A ${button.textContent.trim().toLowerCase()} axolotl swimming among plants and rocks`));
    next.className = 'next'; next.src = `${base}media/coat${i}${narrow.matches ? '-small' : ''}.mp4`; old.after(next);
    const show = async () => {
      if (mine !== turn) { next.remove(); return; }
      const swap = () => { // 새 영상의 첫 장면이 그려진 뒤에 겹쳐서 바꿈
        next.className = 'next come'; f.film = next; run(hero); hero.removeAttribute('aria-busy');
        setTimeout(() => { for (const v of all('video', hero)) if (v !== next && mine === turn) { v.pause(); v.removeAttribute('src'); v.replaceChildren(); v.load(); v.remove(); } if (mine === turn) next.className = ''; }, still.matches ? 0 : 420);
      };
      next.addEventListener('seeked', () => {
        if (mine !== turn) { next.remove(); return; }
        if (!f.on) { swap(); return; }
        next.play().then(() => { const gap = old.currentTime - next.currentTime; if (Math.abs(gap) > .05 && Math.abs(gap) < 2) next.currentTime = old.currentTime + .03; swap(); }).catch(swap);
      }, { once: true });
      next.currentTime = Math.max(old.currentTime, .001);
    };
    next.addEventListener('canplay', show, { once: true });
    next.addEventListener('error', () => { next.remove(); if (mine === turn) hero.removeAttribute('aria-busy'); }, { once: true });
    next.load();
  };
  for (const b of coats) b.addEventListener('click', () => { if (b.getAttribute('aria-pressed') !== 'true') wear(b); });

  // ---- 빈 어항이 차례로 채워짐. 처음 보일 때 한 번 저절로 채우고, 누르면 그 차례에 머묾
  const stack = document.querySelector('.stack');
  if (stack) {
    const shots = all('img', stack), steps = all('.steps button'); let timer = 0, now = shots.length - 1;
    const go = (i) => { now = i; shots.forEach((s, k) => { s.classList.toggle('on', k <= i); s.setAttribute('aria-hidden', String(k !== i)); }); steps.forEach((b, k) => { if (k === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); }); };
    stack.classList.add('live'); go(still.matches ? now : 0);
    steps.forEach((b, i) => b.addEventListener('click', () => { clearTimeout(timer); look.disconnect(); for (const s of shots) s.loading = 'eager'; go(i); }));
    const look = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; look.disconnect(); for (const s of shots) s.loading = 'eager'; Promise.allSettled(shots.map((s) => s.decode())).then(() => { const on = () => { if (now < shots.length - 1) { go(now + 1); timer = setTimeout(on, 1100); } }; timer = setTimeout(on, 700); }); }, { threshold: .6 });
    if (!still.matches) look.observe(stack);
  }

  // ---- 재료의 갈래. 이 단추가 없으면 모든 갈래가 차례로 보임
  const tabs = document.querySelector('.tabs');
  if (tabs) {
    const kinds = all('.kind'), pick = (i) => { kinds.forEach((k, j) => { k.hidden = j !== i; }); all('button', tabs).forEach((b, j) => b.setAttribute('aria-pressed', String(j === i))); };
    tabs.append(...kinds.map((k, i) => { const b = Object.assign(document.createElement('button'), { type: 'button' }); b.append(k.querySelector('h3').textContent, Object.assign(document.createElement('small'), { textContent: k.querySelectorAll('li').length })); b.addEventListener('click', () => pick(i)); return b; }));
    document.getElementById('things').classList.add('tabbed'); tabs.hidden = false; pick(0);
  }
})();
