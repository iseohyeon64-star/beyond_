/* ==========================================================================
   script.js — 사이트의 "동작"
   --------------------------------------------------------------------------
   목차
   0. 공통 도구 / 0-1. 모션 시스템 / 0-2. 미디어 불러오기(파일 확장자 자동 찾기)
   1. 데이터를 화면에 채우기 (projects.js → HTML)
   2. 인트로
   3. 하단 무한 캐러셀 (드래그 · 관성 · 휠 · 스와이프 · 키보드)
   4. 작품 상세 화면 (FLIP 확대 · 마스크 이미지 전환 · 갤러리 · 연계 프로젝트)
   4-1. 전체화면 감상 모드 (Lightbox)
   5. 페이지 전환 & 주소(#about 등) 관리
   6. 커서 라벨 · 좌표 · 시계 등 작은 디테일
   6-1. 상세 화면 하단 캐러셀 서랍
   7. 시작!
   ※ 내용(텍스트/이미지)을 바꾸려면 projects.js 를,
     색상/폰트/속도를 바꾸려면 style.css 맨 위 변수를 수정하세요.
   ========================================================================== */
{
  'use strict';

  /* ======================================================================
     0. 공통 도구
     ====================================================================== */
  const D = ARCHIVE;   // projects.js 에 있는 데이터
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const root = document.documentElement;
  const body = document.body;
  const mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = () => mqReduce.matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const pad = (n, l = 3) => String(n).padStart(l, '0');
  // HTML 특수문자 처리 (데이터에 < > 등이 있어도 안전하게)
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // CSS 변수에서 숫자 읽기 (예: --autoplay)
  const cssNum = (name, fallback) => {
    const v = parseFloat(getComputedStyle(root).getPropertyValue(name));
    return Number.isFinite(v) ? v : fallback;
  };
  const isExternal = (href) => /^https?:/i.test(href || '');
  // "INTERACTIVE" → "Interactive" (카테고리 표시용)
  const label = (s) => { s = String(s || ''); return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase(); };

  const projects = D.projects;
  const TOTAL = projects.length;
  const byId = new Map(projects.map((p, i) => [p.id, { ...p, index: i }]));
  // 썸네일: thumb 가 없으면 첫 번째 이미지(또는 영상 포스터)를 사용
  const thumbOf = (p) => p.thumb || (p.media.find((m) => m.type === 'image') || {}).src || (p.media[0] || {}).poster || '';
  const visualOf = (m) => (m.type === 'video' ? m.poster : m.src) || '';

  // 이미지가 상자 안에 contain으로 들어갔을 때의 실제 위치 (axv/ayv: 정렬 기준 0~1)
  function containRect(box, w, h, axv = .5, ayv = .5) {
    if (!w || !h) return { left: box.left, top: box.top, width: box.width, height: box.height };
    const s = Math.min(box.width / w, box.height / h);
    const width = w * s, height = h * s;
    return { left: box.left + (box.width - width) * axv, top: box.top + (box.height - height) * ayv, width, height };
  }


  /* ======================================================================
     0-1. 모션 시스템
     · Ticker : 화면을 그리는 루프(requestAnimationFrame)를 하나로 모아요
     · spring : 목표값을 향해 부드럽게 따라가는 값 (도중에 목표가 바뀌어도 자연스럽게)
     ====================================================================== */
  const EASE = 'cubic-bezier(.22,1,.36,1)';      // power3.out 계열
  const EASE_IO = 'cubic-bezier(.7,0,.2,1)';     // 이미지 마스크 전환용
  const easeIO = (t) => (t < .5 ? 8 * t ** 4 : 1 - ((-2 * t + 2) ** 4) / 2);

  const Ticker = (() => {
    let jobs = [], running = false, last = 0;
    const remove = (j) => { jobs = jobs.filter((x) => x !== j); };
    function loop(t) {
      const dt = Math.min(0.05, Math.max(0, (t - last) / 1000));
      last = t;
      for (const j of jobs.slice()) if (j.fn(dt, t) === false) remove(j);
      if (jobs.length) requestAnimationFrame(loop);
      else running = false;
    }
    return {
      add(fn, order = 0) {
        const j = { fn, order };
        jobs.push(j);
        jobs.sort((a, b) => a.order - b.order);
        if (!running) { running = true; last = performance.now(); requestAnimationFrame(loop); }
        return () => remove(j);
      },
    };
  })();

  // 임계 감쇠 스프링: 튕기지 않고 목표에 부드럽게 도착
  function spring(initial, onUpdate, omega = 8) {
    let x = initial, v = 0, target = initial, stop = null;
    function step(dt) {
      const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
      for (let i = 0; i < n; i++) {
        const a = -omega * omega * (x - target) - 2 * omega * v;
        v += a * h;
        x += v * h;
      }
      if (Math.abs(x - target) < 0.0008 && Math.abs(v) < 0.002) {
        x = target; v = 0; stop = null; onUpdate();
        return false;
      }
      onUpdate();
    }
    return {
      get value() { return x; },
      to(t, instant = false) {
        target = t;
        if (instant || reduced()) {
          x = t; v = 0;
          if (stop) { stop(); stop = null; }
          onUpdate();
          return;
        }
        if (!stop) stop = Ticker.add(step, 0);
      },
    };
  }


  /* ======================================================================
     0-2. 미디어 불러오기
     ----------------------------------------------------------------------
     · 이미지를 미리 받아서 크기를 알아 둬요 (깜빡임 방지 + 확대 전환 계산용)
     · projects.js 에 ".jpg"로 적었는데 실제 파일이 ".png"여도 자동으로 찾아요
     · 파일이 없으면 "FILE NOT FOUND" 안내를 보여줘요
     ====================================================================== */
  const Media = (() => {
    const cache = new Map();   // 원래 경로 → { src, w, h, missing }
    const pending = new Map();
    const EXTS = ['jpg', 'jpeg', 'png', 'webp', 'JPG', 'JPEG', 'PNG', 'WEBP'];

    function candidates(src) {
      const m = /^(.*)\.([a-z0-9]+)$/i.exec(src);
      if (!m) return [src];
      return [...new Set([src, ...EXTS.map((e) => `${m[1]}.${e}`)])];
    }
    function loadOne(src, timeout) {
      return new Promise((res) => {
        const img = new Image();
        let done = false;
        const fin = (v) => { if (!done) { done = true; res(v); } };
        img.onload = () => {
          const ok = () => fin({ w: img.naturalWidth, h: img.naturalHeight });
          img.decode ? img.decode().then(ok, ok) : ok();
        };
        img.onerror = () => fin(null);
        setTimeout(() => fin('slow'), timeout);
        img.src = src;
      });
    }
    function preload(src) {
      if (!src) return Promise.resolve({ src: '', w: 0, h: 0, missing: true });
      if (cache.has(src)) return Promise.resolve(cache.get(src));
      if (pending.has(src)) return pending.get(src);
      const job = (async () => {
        for (const c of candidates(src)) {
          const r = await loadOne(c, 2200);
          if (r === 'slow') return { src: c, w: 0, h: 0 };          // 느린 네트워크: 크기는 모르지만 그대로 사용
          if (r) { const v = { src: c, w: r.w, h: r.h }; cache.set(src, v); return v; }
        }
        const v = { src, w: 0, h: 0, missing: true };
        cache.set(src, v);
        return v;
      })();
      pending.set(src, job);
      job.finally(() => pending.delete(src));
      return job;
    }
    return { preload, get: (src) => cache.get(src) || null };
  })();

  // 파일이 없을 때 안내 표시
  function markMissing(el, path) {
    if (el.classList.contains('is-missing')) return;
    el.classList.add('is-missing');
    const p = document.createElement('p');
    p.className = 'missing';
    p.innerHTML = `<b>File not found</b><span>${esc(path)}</span>`;
    el.appendChild(p);
  }

  // 이미지 요소 만들기 (확장자 자동 찾기 + 없을 때 안내)
  function makeImage(m, holder) {
    const img = new Image();
    img.alt = m.alt || '';
    img.decoding = 'async';
    img.draggable = false;
    const r = Media.get(m.src);
    if (r && r.missing) { markMissing(holder, m.src); return img; }
    img.src = r ? r.src : m.src;
    if (!r) {
      img.onerror = () => {
        img.onerror = null;
        Media.preload(m.src).then((x) => {
          if (x.missing) markMissing(holder, m.src);
          else if (!img.src.endsWith(x.src)) img.src = x.src;
        });
      };
    }
    return img;
  }

  /* ----------------------------------------------------------------------
     영상 플레이어 — HTML5 video + 블랙·실버 커스텀 컨트롤
     · 자동재생 없음 (재생 버튼을 눌러야 재생), playsinline, preload="metadata"
     · 재생/일시정지, 재생 위치, 음량/음소거, 전체화면
     · 플레이어(.vp)는 영상의 원본 비율 그대로 자리를 잡아요
     · 상세 화면 ↔ 전체화면 감상 모드로 "같은 플레이어"를 옮겨서
       재생 위치·음량이 그대로 유지돼요
     ---------------------------------------------------------------------- */
  const ICON = {
    play: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.5v11l9-5.5z" fill="currentColor"/></svg>',
    pause: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.5h3v11H4zM9 2.5h3v11H9z" fill="currentColor"/></svg>',
    vol: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 6h3l4-3.5v11L5 10H2z" fill="currentColor"/><path d="M11 5.5a3.5 3.5 0 0 1 0 5M12.6 3.6a6 6 0 0 1 0 8.8" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>',
    mute: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2 6h3l4-3.5v11L5 10H2z" fill="currentColor"/><path d="M11 6l4 4M15 6l-4 4" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>',
    fs: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1.5 5.5v-4h4M10.5 1.5h4v4M14.5 10.5v4h-4M5.5 14.5h-4v-4" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>',
    fsExit: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5.5 1.5v4h-4M14.5 5.5h-4v-4M10.5 14.5v-4h4M1.5 10.5h4v4" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>',
  };
  const fmtTime = (t) => {
    if (!Number.isFinite(t) || t < 0) t = 0;
    const m = Math.floor(t / 60), sec = Math.floor(t % 60);
    return `${pad(m, 2)}:${pad(sec, 2)}`;
  };
  const fsElement = () => document.fullscreenElement || document.webkitFullscreenElement || null;

  function makeVideo(m) {
    const vp = document.createElement('div');
    vp.className = 'vp is-paused';
    vp.innerHTML =
      `<video playsinline webkit-playsinline preload="metadata" disablepictureinpicture controlslist="nodownload noplaybackrate"></video>` +
      `<button type="button" class="vp__big" aria-label="영상 재생">${ICON.play}</button>` +
      `<div class="vp__bar">` +
        `<button type="button" class="vp__btn vp__play" aria-label="재생">${ICON.play}</button>` +
        `<span class="vp__time"><b class="vp__cur">00:00</b> / <span class="vp__dur">--:--</span></span>` +
        `<input type="range" class="vp__seek" min="0" max="1000" step="1" value="0" aria-label="재생 위치">` +
        `<button type="button" class="vp__btn vp__mute" aria-label="음소거">${ICON.vol}</button>` +
        `<input type="range" class="vp__vol" min="0" max="1" step="0.05" value="1" aria-label="음량">` +
        `<button type="button" class="vp__btn vp__fs" aria-label="전체화면">${ICON.fs}</button>` +
      `</div>`;
    const v = $('video', vp);
    const big = $('.vp__big', vp), play = $('.vp__play', vp), mute = $('.vp__mute', vp), fs = $('.vp__fs', vp);
    const seek = $('.vp__seek', vp), vol = $('.vp__vol', vp), cur = $('.vp__cur', vp), dur = $('.vp__dur', vp);
    v.setAttribute('aria-label', m.alt || '');

    // 원본 비율: 포스터 크기로 먼저 잡고, 영상 정보를 받으면 정확한 값으로
    let ar = 16 / 9;
    if (m.poster) {
      const r = Media.get(m.poster);
      if (r && r.w) ar = r.w / r.h;
      v.poster = r && !r.missing ? r.src : m.poster;
      Media.preload(m.poster).then((x) => {
        if (x.missing) return;
        if (!v.poster.endsWith(x.src)) v.poster = x.src;
        if (!v.videoWidth && x.w) { ar = x.w / x.h; layout(); }
      });
    }
    v.src = m.src;

    // 부모 상자 안에서 원본 비율 그대로 배치 (상세: 위쪽 정렬 / 전체화면 감상: 가운데)
    let observed = null;
    const ro = new ResizeObserver(() => layout());
    function layout() {
      const parent = vp.parentElement;
      if (!parent) return;
      if (observed !== parent) { if (observed) ro.unobserve(observed); ro.observe(parent); observed = parent; }
      if (fsElement() === vp) { vp.style.cssText = ''; return; }
      const W = parent.clientWidth, H = parent.clientHeight;
      if (!W || !H) return;
      const ay = parent.closest('.lb') ? .5 : 0;
      const c = containRect({ left: 0, top: 0, width: W, height: H }, ar, 1, .5, ay);
      Object.assign(vp.style, { left: c.left + 'px', top: c.top + 'px', width: c.width + 'px', height: c.height + 'px' });
      vp.dispatchEvent(new Event('vplayout', { bubbles: true }));
    }
    vp._layout = layout;

    const setState = () => {
      const paused = v.paused || v.ended;
      vp.classList.toggle('is-paused', paused);
      play.innerHTML = paused ? ICON.play : ICON.pause;
      play.setAttribute('aria-label', paused ? '재생' : '일시정지');
    };
    const setVol = () => {
      const muted = v.muted || v.volume === 0;
      mute.innerHTML = muted ? ICON.mute : ICON.vol;
      mute.setAttribute('aria-label', muted ? '소리 켜기' : '음소거');
      vol.value = v.muted ? 0 : v.volume;
      vol.style.setProperty('--p', (vol.value * 100) + '%');
    };
    let scrubbing = false;
    const setTime = () => {
      if (!scrubbing && v.duration) seek.value = Math.round((v.currentTime / v.duration) * 1000);
      seek.style.setProperty('--p', (seek.value / 10) + '%');
      cur.textContent = fmtTime(v.currentTime);
    };
    const toggle = () => { if (v.paused || v.ended) v.play().catch(() => { }); else v.pause(); };

    v.addEventListener('loadedmetadata', () => {
      if (v.videoWidth) { ar = v.videoWidth / v.videoHeight; layout(); }
      dur.textContent = fmtTime(v.duration);
      setTime();
    });
    v.addEventListener('play', setState);
    v.addEventListener('pause', setState);
    v.addEventListener('ended', setState);
    v.addEventListener('timeupdate', setTime);
    v.addEventListener('volumechange', setVol);
    v.addEventListener('error', () => markMissing(vp, m.src));
    v.addEventListener('click', toggle);
    big.addEventListener('click', toggle);
    play.addEventListener('click', toggle);
    mute.addEventListener('click', () => { if (v.muted || v.volume === 0) { v.muted = false; if (!v.volume) v.volume = .6; } else v.muted = true; });
    vol.addEventListener('input', () => { v.volume = +vol.value; v.muted = +vol.value === 0; });
    seek.addEventListener('input', () => {
      scrubbing = true;
      if (v.duration) v.currentTime = (seek.value / 1000) * v.duration;
      setTime();
    });
    seek.addEventListener('change', () => { scrubbing = false; });
    fs.addEventListener('click', () => {
      if (fsElement() === vp) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
      if (vp.requestFullscreen) vp.requestFullscreen().catch(() => { });
      else if (vp.webkitRequestFullscreen) vp.webkitRequestFullscreen();
      else if (v.webkitEnterFullscreen) v.webkitEnterFullscreen();     // iPhone: 기본 전체화면 플레이어
    });
    const onFs = () => {
      const on = fsElement() === vp;
      vp.classList.toggle('is-fs', on);
      fs.innerHTML = on ? ICON.fsExit : ICON.fs;
      fs.setAttribute('aria-label', on ? '전체화면 종료' : '전체화면');
      layout();
    };
    document.addEventListener('fullscreenchange', onFs);
    document.addEventListener('webkitfullscreenchange', onFs);

    // 재생 중 마우스를 멈추면 컨트롤이 조용히 사라짐
    let idle = 0;
    const wake = () => {
      vp.classList.remove('is-idle');
      clearTimeout(idle);
      idle = setTimeout(() => { if (!v.paused && !vp.contains(document.activeElement)) vp.classList.add('is-idle'); }, 2200);
    };
    vp.addEventListener('pointermove', wake);
    vp.addEventListener('pointerdown', wake);
    vp.addEventListener('focusin', wake);
    v.addEventListener('play', wake);

    // 키보드: 플레이어 안에서 스페이스=재생/정지, M=음소거, F=전체화면
    vp.addEventListener('keydown', (e) => {
      if (e.target.matches('input[type="range"]') && e.key !== ' ') return;
      if (e.key === ' ' || e.key === 'k') { if (e.target.tagName === 'BUTTON' && e.key === ' ') return; e.preventDefault(); toggle(); }
      else if (e.key === 'm') mute.click();
      else if (e.key === 'f') fs.click();
    });

    setState(); setVol();
    return vp;
  }
  const videoOf = (el) => (el ? (el.tagName === 'VIDEO' ? el : $('video', el)) : null);
  // 페이지 안의 모든 영상 일시정지
  const pauseAll = (scope = document) => $$('video', scope).forEach((v) => v.pause());

  // 요소를 다른 곳으로 옮기기 — 영상은 재생 위치/음량/재생 상태를 그대로 유지
  function moveMedia(el, parent) {
    const v = videoOf(el);
    const playing = v && !v.paused;
    if (parent.moveBefore && el.isConnected && parent.isConnected) {
      try { parent.moveBefore(el, null); } catch (e) { parent.appendChild(el); }
    } else parent.appendChild(el);
    if (playing && v.paused) v.play().catch(() => { });
    if (el._layout) el._layout();
  }


  /* ======================================================================
     1. 데이터를 화면에 채우기
     ====================================================================== */
  function fillContent() {
    const o = D.owner;

    $('#logo').textContent = o.wordmark || o.nameEn;
    $('#heroIntro').textContent = o.subtitle || '';

    $('#heroMeta').innerHTML = esc(o.meta || '').replace(/\n/g, '<br>');

    // 제목: 두 줄(Beyond / Frame.)로 나눠 비대칭 배치. 줄마다 마스크 안에서 아래→위로 등장
    const name = $('#heroName');
    const title = Array.isArray(o.title) ? o.title.join(' ') : o.title;
    const words = title.split(/\s+/);
    const lines = words.length > 1 ? [words.slice(0, -1).join(' '), words[words.length - 1]] : [title];
    name.setAttribute('aria-label', title);
    // 둘째 줄 앞에는 대문자 높이만 한 오렌지 삼각형 — 윗줄에서 내려오는 경사로 두 줄을 하나로 묶어요
    name.innerHTML = lines.map((l, i) => `<span class="line line--${i + 1}" style="--n:${i}" aria-hidden="true"><span>${i === lines.length - 1 && lines.length > 1 ? '<i class="tri"></i>' : ''}${esc(l)}</span></span>`).join('');

    // ABOUT
    const pr = D.profile;
    if (pr.photo) {
      $('#aPhoto').src = pr.photo;
      $('#aPhoto').alt = pr.photoAlt || '';
    } else {
      $('#aPortrait').remove();
      $('#aMain').classList.add('no-photo');
    }
    $('#aStatement').textContent = pr.statement;
    const ko = Array.isArray(pr.statementKo) ? pr.statementKo : [pr.statementKo];
    $('#aStatementKo').innerHTML = ko.filter(Boolean).map((t) => `<p>${esc(t)}</p>`).join('');
    $('#aData').innerHTML = pr.data.map(([k, v]) => `<div><dt>${esc(label(k))}</dt><dd>${esc(v)}</dd></div>`).join('');
    $('#aInterests').innerHTML = pr.interests.map((t) => `<li>${esc(t)}</li>`).join('');
    $('#aPhilo').textContent = pr.philosophy;
    $('#aPhiloKo').textContent = pr.philosophyKo;
    if (pr.tools && pr.tools.length) {
      $('#aTools').innerHTML = pr.tools.map((g) =>
        `<div><h4>${esc(label(g.group))}</h4><ul>${g.items.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>`).join('');
    } else $('#secTools').remove();
    // 작품 목록 (제목을 누르면 해당 작품 상세 화면으로)
    $('#aLog tbody').innerHTML = projects.map((p) =>
      `<tr><td>${esc(p.id)}</td><td><a href="#work-${esc(p.id)}">${esc(p.title)}</a></td><td>${esc(p.format)}</td><td>${esc(p.role)}</td></tr>`).join('');
    const foot = `© ${o.year} ${(o.wordmark || o.nameEn).replace(/\.$/, '')}`;
    $('#aFoot').textContent = foot;
    $('#cFoot').textContent = foot;

    // CONTACT — 항목은 항상 표시. 값과 주소가 모두 있는 항목만 링크로 (가짜 연락처는 만들지 않아요)
    const contacts = (D.contacts || []).filter((c) => c && c.label);
    const ready = (c) => !!(c.value && c.href);
    const anyReady = contacts.some(ready);
    $('#cNote').innerHTML = esc(anyReady ? (D.contactNote || '') : 'Contact details will be added soon.').replace(/\n/g, '<br>');
    $('#cLinks').innerHTML = contacts.map((c, i) => {
      const no = `<span class="l-no">${pad(i + 1, 2)}</span>`;
      const lab = `<span class="l-label">${esc(c.label)}</span>`;
      if (!ready(c)) {
        return `<li class="rv is-empty" style="--i:${i + 3}"><div class="l-row">${no}${lab}<span class="l-value">To be added</span><span class="l-arrow" aria-hidden="true"></span></div></li>`;
      }
      const external = isExternal(c.href);
      return `<li class="rv" style="--i:${i + 3}">
        <a class="l-row" href="${esc(c.href)}" ${external ? 'target="_blank" rel="noopener"' : ''}>
          ${no}${lab}<span class="l-value">${esc(c.value)}</span><span class="l-arrow" aria-hidden="true">↗</span>
        </a>
        ${c.copy ? `<button class="copy" type="button" data-copy="${esc(c.value)}">Copy</button>` : ''}
      </li>`;
    }).join('');
  }


  /* ======================================================================
     2. 인트로 — 최초 1회(브라우저 탭 기준)만 짧게 재생, 클릭/아무 키로 건너뛰기
     ====================================================================== */
  function runIntro(onDone) {
    const intro = $('#intro');
    let seen = false;
    try { seen = sessionStorage.getItem('bf-intro') === '1'; } catch (e) { /* 저장소 사용 불가 시 무시 */ }

    const finish = () => {
      if (finish.done) return;
      finish.done = true;
      try { sessionStorage.setItem('bf-intro', '1'); } catch (e) { }
      intro.classList.add('is-done');
      body.classList.remove('is-intro');
      window.removeEventListener('keydown', onKey);
      setTimeout(() => intro.remove(), 1100);
      onDone();
    };
    const onKey = () => finish();

    if (seen || reduced()) { intro.remove(); body.classList.remove('is-intro'); onDone(); return; }

    const bar = $('#introBar');
    const DUR = 1100;   // 인트로 길이(ms)
    const t0 = performance.now();
    const frame = (t) => {
      if (finish.done) return;
      const p = clamp((t - t0) / DUR, 0, 1);
      bar.style.transform = `scaleX(${(1 - Math.pow(1 - p, 3)).toFixed(4)})`;
      if (p < 1) requestAnimationFrame(frame);
      else setTimeout(finish, 220);
    };
    requestAnimationFrame(frame);

    $('#introSkip').addEventListener('click', finish);
    intro.addEventListener('click', finish);
    window.addEventListener('keydown', onKey);
  }


  /* ======================================================================
     3. 하단 무한 캐러셀
     ----------------------------------------------------------------------
     원리: 작품 카드를 화면 너비보다 넉넉하게 "복제"한 뒤, 각 카드의 위치를
     (순서 × 칸 너비 + 이동량)을 전체 길이로 나눈 "나머지"로 계산합니다.
     · 작품이 6개뿐이어도 화면을 채울 만큼 복제해서 끊기거나 비지 않아요.
       (복제본은 화면 표시용일 뿐, 실제 작품 수·번호는 그대로 6개)
     · HOME에서는 크게, 상세 화면에서는 작게 — 카드 크기가 바뀌는 동안에도
       매 프레임 크기를 다시 재서 위치가 튀지 않게 이어져요.
     · 필터 결과가 1~2개처럼 아주 적으면 같은 그림이 반복되지 않도록
       반복 없이 왼쪽부터 정렬해서 보여줘요.
     ====================================================================== */
  const Carousel = (() => {
    const strip = $('#strip');
    const track = $('#track');
    const curEl = $('#cur');
    const galFoot = $('#galFoot');
    const mark1 = $('#galMark'), mark2 = $('#galMark2');
    const LOOP_MIN = 3;   // 이 개수 이상일 때 무한 반복

    let list = [];        // 현재 필터에 해당하는 작품
    let els = [];         // 화면에 만든 카드(복제 포함)
    let xs = [];          // 각 카드의 현재 x 위치
    let unit = 0;         // 카드 1칸 너비(카드 + 간격)
    let cardW = 0;
    let gap = 24;
    let span = 0;         // 전체 길이
    let pos = 0;          // 이동량
    let vel = 0;          // 관성 속도(px/ms)
    let auto = 0;         // 자동 이동 현재 속도
    let glide = 0;        // 키보드 이동 시 남은 거리
    let loop = true;      // 무한 반복 여부
    let lastRendered = NaN;
    let down = false, dragging = false, pointerId = null;
    let sx = 0, lx = 0, samples = [];
    let suppressClick = false;
    let hover = false, focusIn = false, holdUntil = 0, paused = false, hidden = false;
    let onRelease = () => { };
    let hoverId = null, activeId = null, shownId = '';
    let onOpen = () => { };

    // 카드 1개 만들기 (clone = 복제본: 스크린리더/탭 이동에서 제외)
    function makeItem(p, clone) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'c-item';
      b.dataset.id = p.id;
      if (clone) { b.tabIndex = -1; b.setAttribute('aria-hidden', 'true'); }
      else b.setAttribute('aria-label', `${p.id} ${label(p.category)} — ${p.title} 열기`);
      const t = thumbOf(p);
      const r = Media.get(t);
      const missing = !t || (r && r.missing);
      // 작품별 썸네일 맞춤: cover(꽉 차게, 기본) / contain(잘리지 않게)
      const fit = p.thumbFit === 'contain' ? 'contain' : 'cover';
      const imgStyle = `object-fit:${fit};object-position:${esc(p.thumbPos || '50% 50%')}`;
      const boxStyle = p.thumbBg ? ` style="background:${esc(p.thumbBg)}"` : '';
      b.innerHTML =
        `<span class="c-media${missing ? ' is-missing' : ''}" data-label="${esc(p.title)}"${boxStyle}><img src="${esc(r && !r.missing ? r.src : t)}" data-orig="${esc(t)}" alt="" width="640" height="360" style="${imgStyle}" loading="lazy" decoding="async" draggable="false"></span>` +
        `<span class="c-label"><span class="c-title">${esc(p.title)}</span><span class="c-meta"><span class="c-id">${esc(p.id)}</span><span>${esc(label(p.category))}</span></span></span>`;
      return b;
    }

    // 썸네일 파일을 못 찾으면: 다른 확장자를 찾아보고, 없으면 제목만 표시
    track.addEventListener('error', (e) => {
      const img = e.target;
      if (img.tagName !== 'IMG' || img.dataset.tried) return;
      img.dataset.tried = '1';
      Media.preload(img.dataset.orig).then((x) => {
        if (x.missing) img.parentElement.classList.add('is-missing');
        else {
          $$(`img[data-orig="${CSS.escape(img.dataset.orig)}"]`, track).forEach((el) => { el.dataset.tried = '1'; el.src = x.src; });
        }
      });
    }, true);

    function build(items) {
      list = items;
      track.innerHTML = '';
      els = []; xs = [];
      if (!items.length) {
        track.innerHTML = '<p class="empty">No projects in this category yet.</p>';
        return;
      }
      const frag = document.createDocumentFragment();
      items.forEach((p) => { const b = makeItem(p, false); frag.appendChild(b); els.push(b); });
      track.appendChild(frag);
      measure();
      loop = items.length >= LOOP_MIN;
      strip.classList.toggle('is-static', !loop);
      galFoot.classList.toggle('is-static', !loop);
      if (loop) {
        // 화면 너비 + 여유 2칸을 채울 만큼 복제 — 가장 작은 카드(상세 화면) 기준으로 넉넉하게
        const sw = strip.clientWidth || innerWidth;
        const mu = Math.min(unit, minUnit());
        const copies = Math.max(2, Math.ceil((sw + mu * 2) / (items.length * mu)));
        const frag2 = document.createDocumentFragment();
        for (let c = 1; c < copies; c++) items.forEach((p) => { const b = makeItem(p, true); frag2.appendChild(b); els.push(b); });
        track.appendChild(frag2);
      } else { pos = 0; vel = 0; glide = 0; auto = 0; }
      span = els.length * unit;
      lastRendered = NaN;
      markActive(activeId);
      render();
    }

    function measure() {
      cardW = els[0] ? els[0].getBoundingClientRect().width : 160;
      gap = parseFloat(getComputedStyle(strip).columnGap) || parseFloat(getComputedStyle(root).getPropertyValue('--gap-thumb')) || 24;
      unit = cardW + gap;
    }
    // 작품이 "보인다"고 판단하는 폭 = 좌우 여백선 사이 (갤러리는 화면 끝까지 이어져요)
    const viewW = () => track.clientWidth || strip.clientWidth;
    // 상세 화면용 작은 카드 너비 (CSS의 --tw-sm)
    function minUnit() {
      const pr = document.createElement('div');
      pr.style.cssText = 'position:absolute;visibility:hidden;width:var(--tw-sm)';
      strip.appendChild(pr);
      const w = pr.getBoundingClientRect().width;
      pr.remove();
      return (w || cardW) + gap;
    }
    // 카드 크기가 바뀌면(HOME ↔ 상세) 이동량을 같은 비율로 맞춰 위치가 튀지 않게
    function remeasure() {
      if (!els.length) return;
      const w = els[0].getBoundingClientRect().width;
      if (!w || Math.abs(w - cardW) < 0.01) return;
      const old = unit;
      cardW = w; unit = w + gap;
      const r = unit / old;
      pos *= r; glide *= r; vel *= r;
      span = els.length * unit;
      lastRendered = NaN;
    }

    function render() {
      if (!els.length || pos === lastRendered) return;
      lastRendered = pos;
      for (let k = 0; k < els.length; k++) {
        const x = loop ? (((k * unit + pos + unit) % span) + span) % span - unit : k * unit;
        xs[k] = x;
        els[k].style.transform = `translate3d(${x.toFixed(2)}px,0,0)`;
      }
    }

    const isPaused = () =>
      paused || hidden || hover || focusIn || down || reduced() || document.hidden ||
      body.classList.contains('is-intro') || body.classList.contains('lb-open') || performance.now() < holdUntil;

    // 매 프레임 실행되는 움직임 계산
    let lastT = performance.now();
    let snapAt = 0, nextAuto = 0;
    function tick(t) {
      const dt = Math.min(64, t - lastT);
      lastT = t;
      remeasure();
      if (els.length && !down && loop) {
        // 키보드 이동
        if (glide) {
          const s = glide * Math.min(1, dt * 0.012);
          pos += s; glide -= s;
          if (Math.abs(glide) < 0.3) { pos += glide; glide = 0; }
        }
        // 드래그 후 관성 (점점 느려짐)
        if (Math.abs(vel) > 0.003) {
          pos += vel * dt;
          vel *= Math.pow(0.945, dt / 16.67);
        } else vel = 0;
        // 멈추면 가장 가까운 칸으로 부드럽게 맞춤 → 작품이 항상 그리드 세로선에서 시작 (왼쪽이 잘리지 않음)
        const now = performance.now();
        const settled = !glide && vel === 0;
        if (settled && unit && now > snapAt) {
          const off = ((pos % unit) + unit) % unit;
          if (off > 0.5 && off < unit - 0.5) glide = off < unit / 2 ? -off : unit - off;
        }
        // 자동 넘김: 일정 간격마다 한 칸씩 (마우스를 올리거나 조작 중이면 멈춤)
        const every = cssNum('--autoplay', 4200);
        if (settled && !glide && every > 0 && !isPaused()) {
          if (!nextAuto) nextAuto = now + every;
          else if (now >= nextAuto) { glide -= unit; nextAuto = 0; }
        } else if (!settled || isPaused()) nextAuto = 0;
        if (span) pos = ((pos % span) + span) % span;   // 숫자가 무한히 커지지 않게
      }
      render();
      updateCount();
      requestAnimationFrame(tick);
    }

    // 하단 "INDEX 003 / 005" 표시
    function updateCount() {
      let id = activeId || hoverId;
      if (!id && els.length) {
        let best = Infinity;
        for (let k = 0; k < els.length; k++) {
          if (xs[k] > -cardW * 0.5 && xs[k] < best) { best = xs[k]; id = els[k].dataset.id; }
        }
      }
      if (id && id !== shownId) { shownId = id; curEl.textContent = id; }
      // 탐색 진행선: 한 바퀴(작품 전체) 중 지금 어디쯤인지
      if (loop && list.length && unit) {
        const setLen = list.length * unit;
        const pr = (((-pos) % setLen) + setLen) % setLen / setLen;
        const w = 100 / list.length;
        mark1.style.cssText = `width:${w}%;transform:translateX(${(pr * list.length * 100).toFixed(2)}%)`;
        mark2.style.cssText = `width:${w}%;transform:translateX(${((pr - 1) * list.length * 100).toFixed(2)}%)`;
      }
    }

    // 좌우 이동 버튼: 작품 한 칸씩 부드럽게
    function step(d) {
      if (!loop || !els.length) return;
      glide -= d * unit;
      vel = 0;
      holdUntil = performance.now() + 2600;
    }
    $('#galPrev').addEventListener('click', () => step(-1));
    $('#galNext').addEventListener('click', () => step(1));

    /* ----- 마우스/터치 드래그 ----- */
    strip.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || !els.length || !loop) return;
      down = true; dragging = false; suppressClick = false;
      pointerId = e.pointerId;
      sx = lx = e.clientX;
      vel = 0; glide = 0; samples = [];
    });
    window.addEventListener('pointermove', (e) => {
      if (!down || e.pointerId !== pointerId) return;
      if (!dragging && Math.abs(e.clientX - sx) > 6) {   // 6px 이상 움직여야 드래그로 인정
        dragging = true;
        strip.classList.add('is-dragging');
        try { strip.setPointerCapture(e.pointerId); } catch (err) { }
        pos += e.clientX - sx;
        lx = e.clientX;
        Cursor.mode('drag');
        return;
      }
      if (dragging) {
        const dx = e.clientX - lx;
        pos += dx;
        samples.push({ dx, t: e.timeStamp });
        while (samples.length && e.timeStamp - samples[0].t > 100) samples.shift();
      }
      lx = e.clientX;
    });
    const endDrag = (e) => {
      if (!down || e.pointerId !== pointerId) return;
      down = false;
      if (dragging) {
        suppressClick = true;    // 드래그 직후 클릭(작품 열기)이 실행되지 않게
        const recent = samples.filter((s) => e.timeStamp - s.t < 100);
        if (recent.length > 1 && e.type !== 'pointercancel') {
          const dist = recent.reduce((a, s) => a + s.dx, 0);
          const time = Math.max(16, e.timeStamp - recent[0].t);
          vel = clamp(dist / time, -4, 4);
        }
        strip.classList.remove('is-dragging');
        Cursor.mode(null);
      }
      dragging = false;
      holdUntil = performance.now() + 1500;
      onRelease(e);
    };
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);

    // 클릭 → 작품 열기 (드래그였다면 무시, 키보드 Enter는 항상 허용)
    track.addEventListener('click', (e) => {
      const b = e.target.closest('.c-item');
      if (!b) return;
      if (suppressClick && e.detail !== 0) { suppressClick = false; return; }
      onOpen(b.dataset.id, b);
    });

    /* ----- 트랙패드 / 마우스 휠 ----- */
    strip.addEventListener('wheel', (e) => {
      if (!loop) return;
      const m = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? strip.clientWidth : 1;
      const dx = e.deltaX * m, dy = e.deltaY * m;
      const d = Math.abs(dx) > Math.abs(dy) ? dx : dy;
      if (!d || !els.length) return;
      e.preventDefault();
      pos -= d; vel = 0; glide = 0;
      holdUntil = performance.now() + 1500;
      snapAt = performance.now() + 220;      // 휠을 멈추면 칸에 맞춤
    }, { passive: false });

    /* ----- 마우스 올림 / 키보드 포커스 시 자동 이동 정지 ----- */
    strip.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') hover = true; });
    strip.addEventListener('pointerleave', () => { hover = false; hoverId = null; });
    strip.addEventListener('pointerover', (e) => {
      const b = e.target.closest('.c-item');
      hoverId = b ? b.dataset.id : null;
    });
    strip.addEventListener('focusin', (e) => {
      focusIn = true;
      const b = e.target.closest('.c-item');
      if (b) ensureVisible(b);
    });
    strip.addEventListener('focusout', () => { focusIn = false; });
    // 포커스 때문에 브라우저가 몰래 스크롤하는 것 방지
    strip.addEventListener('scroll', () => { strip.scrollLeft = 0; });

    /* ----- 키보드: ← → 로 작품 이동, Home/End ----- */
    strip.addEventListener('keydown', (e) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key) || !list.length) return;
      e.preventDefault();
      const originals = els.slice(0, list.length);
      let i = originals.indexOf(document.activeElement);
      if (i < 0) i = 0;
      else if (e.key === 'ArrowRight') i = (i + 1) % list.length;
      else if (e.key === 'ArrowLeft') i = (i - 1 + list.length) % list.length;
      else if (e.key === 'Home') i = 0;
      else i = list.length - 1;
      originals[i].focus({ preventScroll: true });
      ensureVisible(originals[i]);
    });

    // 카드가 화면 밖에 있으면 보이는 곳까지 부드럽게 이동
    function ensureVisible(el) {
      if (!loop) return;
      const k = els.indexOf(el);
      if (k < 0) return;
      const x = xs[k] + glide, sw = viewW();
      if (x >= 0 && x + cardW <= sw) return;
      const target = x < 0 ? 0 : sw - cardW;
      let d = target - x;
      d = (((d + span / 2) % span) + span) % span - span / 2;   // 가장 가까운 방향으로
      glide += d;
      vel = 0;
      holdUntil = performance.now() + 2000;
    }

    function markActive(id) {
      activeId = id;
      els.forEach((el) => {
        const on = el.dataset.id === id;
        el.classList.toggle('is-active', on);
        if (el.tabIndex !== -1) on ? el.setAttribute('aria-current', 'true') : el.removeAttribute('aria-current');
      });
      if (!id) shownId = '';
    }

    // 상세 전환 애니메이션의 출발점이 될, 화면에 보이는 썸네일 찾기
    function findThumb(id, preferred) {
      const sw = viewW();
      const visible = (k) => xs[k] > -cardW * 0.3 && xs[k] < sw - cardW * 0.7;
      if (preferred && preferred.dataset.id === id) {
        const k = els.indexOf(preferred);
        if (k >= 0 && visible(k)) return preferred;
      }
      let best = null, bd = Infinity;
      els.forEach((el, k) => {
        if (el.dataset.id !== id || !visible(k)) return;
        const d = Math.abs(xs[k] + cardW / 2 - sw / 2);
        if (d < bd) { bd = d; best = el; }
      });
      return best;
    }

    // 화면 크기가 바뀌면 다시 계산
    let lastW = 0;
    new ResizeObserver(() => {
      const w = strip.clientWidth;
      if (!w || w === lastW) return;
      lastW = w;
      if (list.length) build(list);
    }).observe(strip);

    requestAnimationFrame(tick);

    return {
      build,
      list: () => list,
      markActive,
      findThumb,
      ensureVisibleId(id) { const el = els.slice(0, list.length).find((e) => e.dataset.id === id); if (el) ensureVisible(el); },
      setPaused(v) { paused = v; },
      setHidden(v) { hidden = v; },                 // 접혀 있는 동안 자동 이동 정지
      isBusy: () => down,                           // 드래그(누르고 있는) 중인지
      onRelease(fn) { onRelease = fn; },
      hold(ms) { holdUntil = Math.max(holdUntil, performance.now() + ms); },
      onOpen(fn) { onOpen = fn; },
      swap(fn) {   // 필터 변경 시 살짝 사라졌다가 다시 등장
        strip.classList.add('is-swapping');
        setTimeout(() => { fn(); pos = 0; lastRendered = NaN; render(); strip.classList.remove('is-swapping'); }, reduced() ? 0 : 280);
      },
    };
  })();


  /* ----- 카테고리 필터 ----- */
  const Filters = (() => {
    const wrap = $('#filters');
    const cats = [{ id: 'ALL' }, ...D.categories];
    let current = 'ALL';
    const count = (id) => (id === 'ALL' ? TOTAL : projects.filter((p) => p.category === id).length);

    wrap.innerHTML = cats.map((c) =>
      `<button type="button" data-cat="${esc(c.id)}" aria-pressed="${c.id === current}" aria-label="${esc(label(c.label || c.id))} (${count(c.id)})">${esc(label(c.label || c.id))}</button>`).join('');
    $('#tot').textContent = pad(TOTAL);
    $('#selWorks').textContent = `Selected works (${pad(TOTAL, 2)})`;

    wrap.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-cat]');
      if (!b || b.dataset.cat === current) return;
      current = b.dataset.cat;
      $$('button', wrap).forEach((x) => x.setAttribute('aria-pressed', x === b));
      Carousel.swap(() => Carousel.build(filtered()));
    });

    function filtered() {
      return current === 'ALL' ? projects : projects.filter((p) => p.category === current);
    }
    return { filtered };
  })();


  /* ======================================================================
     4. 작품 상세 화면
     ----------------------------------------------------------------------
     · HOME에서 처음 열 때   : 썸네일이 큰 이미지로 확대 (FLIP)
     · 상세에서 다른 작품으로 : 기존 이미지 위로 새 이미지가 마스크로 덮이며 등장
     · 텍스트               : 번호 → 제목 → 부제 → 메타 → 설명 순서로 등장
     · 빠르게 연속 클릭해도   : token(번호표)으로 마지막 요청만 반영
     ====================================================================== */
  const Detail = (() => {
    const view = $('#view-home');
    const det = $('#detail');
    const stage = $('#gStage');
    const ctrl = $('#gCtrl');
    const expandBtn = $('#gExpand');
    const flyer = $('#flyer');
    const fimg = flyer.querySelector('img');
    const titleEl = $('#dTitle');

    let cur = null;          // 현재 작품
    let gi = 0;              // 갤러리 번호
    let isOpen = false;
    let source = null;       // 클릭한 썸네일
    let token = 0;           // 마지막 요청 번호 (연속 클릭 대비)
    let gtoken = 0;          // 갤러리 넘김 번호
    let nextDir = null;      // PREV/NEXT 버튼이 알려주는 방향
    let textTimer = 0;
    let front = null;        // 지금 보이는 이미지 레이어
    let pending = null;      // 진행 중인 마스크 전환

    det.inert = true;
    const FLIP_DUR = () => (reduced() ? 0 : cssNum('--flip-dur', 820));
    const IMG_DUR = () => (reduced() ? 0 : cssNum('--img-dur', 900));
    // 큰 이미지 정렬 기준: 가로 가운데(.5), 위쪽(0) — style.css의 object-position: 50% 0 과 같아야 해요
    const AX = .5, AY = 0;

    // 현재 작품의 모든 이미지 + 앞뒤 작품의 첫 이미지를 미리 받아 두기
    function warm(p) {
      p.media.forEach((m) => Media.preload(visualOf(m)));
      const l = Carousel.list().length ? Carousel.list() : projects;
      const i = l.findIndex((x) => x.id === p.id);
      if (i >= 0) [l[(i + 1) % l.length], l[(i - 1 + l.length) % l.length]].forEach((q) => q && q.media[0] && Media.preload(visualOf(q.media[0])));
    }

    /* ---------- 위치 계산 ---------- */
    const lerpRect = (a, b, e) => ({
      left: a.left + (b.left - a.left) * e, top: a.top + (b.top - a.top) * e,
      width: a.width + (b.width - a.width) * e, height: a.height + (b.height - a.height) * e,
    });
    const setBox = (r) => {
      flyer.style.left = r.left + 'px'; flyer.style.top = r.top + 'px';
      flyer.style.width = r.width + 'px'; flyer.style.height = r.height + 'px';
    };

    /* ---------- FLIP: 썸네일 ↔ 큰 이미지 ---------- */
    let flyStop = null, flyRect = null;
    function abortFly() {
      if (flyStop) { flyStop(); flyStop = null; }
      flyer.getAnimations().forEach((a) => a.cancel());
      flyer.style.display = 'none';
      flyRect = null;
    }
    function fly(src, from, toFn, dur) {
      abortFly();
      fimg.src = src;
      flyer.style.opacity = '1';
      setBox(from);
      flyRect = from;
      flyer.style.display = 'block';
      return new Promise((res) => {
        let t0 = null, done = false;
        const stopJob = Ticker.add((dt, t) => {
          if (t0 === null) t0 = t;
          const p = clamp((t - t0) / dur, 0, 1);
          flyRect = lerpRect(from, toFn(), easeIO(p));
          setBox(flyRect);
          if (p >= 1 && !done) { done = true; res(true); }
        }, 1);
        flyStop = () => { stopJob(); if (!done) { done = true; res(false); } };
      });
    }
    function hideFlyer(delay = 0) {
      const mine = flyStop;
      setTimeout(() => {
        if (mine !== flyStop || !mine) return;
        const a = flyer.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, fill: 'forwards' });
        a.onfinish = () => { if (mine === flyStop) abortFly(); };
      }, delay);
    }

    /* ---------- 이미지 레이어 & 마스크 전환 ---------- */
    // 레이어 만들기. el(이미 있는 영상 요소)을 주면 그 요소를 옮겨 와서 재생 위치를 유지해요
    function makeLayer(m, el) {
      const layer = document.createElement('div');
      layer.className = 'layer';
      stage.appendChild(layer);
      if (m.type === 'video') {
        const vp = el || makeVideo(m);
        moveMedia(vp, layer);
        videoOf(vp).addEventListener('loadedmetadata', placeExpand);
      } else {
        layer.appendChild(makeImage(m, layer));
      }
      return layer;
    }
    // 진행 중인 전환을 즉시 끝난 상태로 정리 (연속 클릭 시 충돌 방지)
    function settle() {
      if (!pending) return;
      pending.anims.forEach((a) => a.cancel());
      pending.old.remove();
      pending = null;
    }
    // 새 레이어를 기존 레이어 위에 올리고, clip-path 마스크로 드러내기
    function present(m, dir, dur, el) {
      settle();
      const old = front;
      const layer = makeLayer(m, el);
      front = layer;
      // 다른 영상은 멈춤 (자동재생은 하지 않아요)
      $$('video', stage).forEach((v) => { if (!layer.contains(v)) v.pause(); });
      updateCount();
      placeExpand();
      if (!old) return;
      if (!dur) { old.remove(); return; }
      const s = dir < 0 ? -1 : 1;
      const anims = [
        layer.animate([{ clipPath: s > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0%)' }],
          { duration: dur, easing: EASE_IO }),
        layer.firstElementChild.animate([{ transform: `translate3d(${s * 5}%,0,0)`, opacity: .7 }, { transform: 'none', opacity: 1 }],
          { duration: dur * 1.15, easing: EASE }),
        old.animate([{ transform: 'none', opacity: 1 }, { transform: `translate3d(${-s * 2}%,0,0)`, opacity: .55 }],
          { duration: dur, easing: EASE_IO, fill: 'forwards' }),
      ];
      const mine = { anims, old };
      pending = mine;
      anims[0].finished.then(() => { if (pending === mine) { old.remove(); pending = null; } }, () => { });
    }

    /* ---------- 확대 아이콘: 작품 우측 하단에 위치 (영상은 우측 상단 — 영상 컨트롤과 겹치지 않게) ---------- */
    function placeExpand() {
      const m = cur && cur.media[gi];
      if (!m || !front || front.querySelector('.is-missing') || front.classList.contains('is-missing')) { expandBtn.classList.remove('is-ready'); return; }
      const b = stage.getBoundingClientRect();
      let w = 0, h = 0;
      if (m.type === 'video') {
        // 영상: 큰 재생 화면 오른쪽 위 (아래쪽 컨트롤과 겹치지 않게)
        const vp = $('.vp', front);
        if (vp && vp.offsetWidth) { w = vp.offsetWidth; h = vp.offsetHeight; }
      } else {
        const r = Media.get(m.src);
        if (r) { w = r.w; h = r.h; }
      }
      const c = containRect(b, w, h, AX, AY);
      const size = expandBtn.offsetWidth || 34, gap = 10;
      const left = c.left - b.left + c.width - size - gap;
      const top = m.type === 'video' ? c.top - b.top + gap : c.top - b.top + c.height - size - gap;
      expandBtn.classList.toggle('is-video', m.type === 'video');
      expandBtn.style.transform = `translate3d(${Math.max(0, left).toFixed(1)}px,${Math.max(0, top).toFixed(1)}px,0)`;
      expandBtn.classList.add('is-ready');
    }
    new ResizeObserver(placeExpand).observe(stage);
    stage.addEventListener('vplayout', placeExpand);

    /* ---------- 텍스트 ---------- */
    function writeBar(p) {
      const l = Carousel.list().length ? Carousel.list() : projects;
      const i = l.findIndex((x) => x.id === p.id);
      $('#dFileName').textContent = `${i < 0 ? p.index + 1 : i + 1} / ${i < 0 ? TOTAL : l.length}`;
    }
    // 오른쪽 설명 영역 — 정보가 있는 항목만 순서대로 만들어요
    function writeText(p) {
      $('#dId').innerHTML = `<span>${esc(p.id)}</span><span>${esc(label(p.category))}</span>`;
      titleEl.textContent = p.title;
      $('#dSub').textContent = p.subtitle || '';
      $('#dSub').hidden = !p.subtitle;

      let s = 4;
      const seq = (cls, html, tag = 'div') => `<${tag} class="${cls} seq" style="--s:${s++}">${html}</${tag}>`;
      const parts = [];

      // 메타데이터
      const meta = [
        ['Category', esc(label(p.category))],
        ['Format', esc(p.format)],
        p.type ? ['Project type', esc(p.type), 'wide'] : null,
        p.role ? ['Role', esc(p.role), 'wide'] : null,
        p.ai && p.ai.label ? ['AI usage', `<span class="ai-tag">${esc(p.ai.label)}</span>${p.ai.note ? `<small>${esc(p.ai.note)}</small>` : ''}`, 'wide'] : null,
      ].filter(Boolean);
      parts.push(seq('info__meta', meta.map(([k, v, c]) =>
        `<div${c ? ` class="${c}"` : ''}><dt>${k}</dt><dd>${v}</dd></div>`).join(''), 'dl'));

      // 작품 소개
      if (p.concept) parts.push(seq('info__block',
        `<h3>Concept</h3><p>${esc(p.concept)}</p>${p.note ? `<p class="info__note">${esc(p.note)}</p>` : ''}`));

      // 개인 기여도
      if (p.credits && p.credits.length) parts.push(seq('info__block',
        `<h3>Contribution</h3><dl class="credits">${p.credits.map(([k, v]) =>
          `<div class="${/^my work$/i.test(k) ? 'is-mine' : ''}"><dt>${esc(label(k))}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`));

      // 제작 과정 (있을 때만)
      if (p.process && p.process.length) parts.push(seq('info__block',
        `<h3>Process</h3><ol>${p.process.map((t) => `<li>${esc(t)}</li>`).join('')}</ol>`));

      // 외부 링크 (새 탭)
      if (p.links && p.links.length) parts.push(seq('info__block',
        `<h3>${p.links.some((l) => /\.pdf$/i.test(l.href)) ? 'Document' : 'Live project'}</h3><div class="ext-list">${p.links.map((l) =>
          `<div><a class="ext" href="${esc(l.href)}" target="_blank" rel="noopener">${esc(l.label)}<span aria-hidden="true">↗</span></a>${l.note ? `<p class="info__note">${esc(l.note)}</p>` : ''}</div>`).join('')}</div>`));

      // 연계 프로젝트 (같은 세계관)
      const rel = p.universe ? projects.filter((q) => q.universe === p.universe && q.id !== p.id) : [];
      if (rel.length) {
        const u = (D.universes || {})[p.universe] || {};
        parts.push(seq('info__block',
          `<h3>Related projects${u.label ? `<span class="h3-sub">${esc(u.label)}</span>` : ''}</h3>${u.note ? `<p class="universe-note">${esc(u.note)}</p>` : ''}<div class="rel-list">${rel.map((q) => {
            const t = thumbOf(q), r = Media.get(t);
            return `<button type="button" class="rel" data-goto="${esc(q.id)}" aria-label="${esc(q.id)} ${esc(q.title)} 보기">
              <span class="rel__thumb${r && r.missing ? ' is-missing' : ''}"><img src="${esc(r && !r.missing ? r.src : t)}" alt="" loading="lazy" decoding="async"></span>
              <span class="rel__txt"><span class="rel__id">${esc(q.id)}</span><b>${esc(q.title)}</b><span>${esc(q.relatedLabel || q.subtitle || '')}</span></span>
              </button>`;
          }).join('')}</div>`));
      }

      $('#dBody').innerHTML = parts.join('');
      // 연계 썸네일도 확장자 자동 찾기
      $$('.rel__thumb img', det).forEach((img, k) => {
        img.onerror = () => { img.onerror = null; Media.preload(thumbOf(rel[k])).then((x) => x.missing ? img.parentElement.classList.add('is-missing') : (img.src = x.src)); };
      });
      $('#info').scrollTop = 0;
      det.scrollTop = 0;
      updateCount(p);
    }
    function updateCount(p = cur) {
      if (!p) return;
      const n = p.media.length;
      $('#gCount').textContent = `${gi + 1} / ${n}`;
      ctrl.classList.toggle('is-single', n < 2);
      ctrl.classList.toggle('is-video', (p.media[gi] || {}).type === 'video');
    }
    // 새 텍스트를 아래(+10px)에서 시간차로 등장
    function showText(p, base) {
      clearTimeout(textTimer);
      writeText(p);
      det.style.setProperty('--seq-base', base + 's');
      det.classList.add('is-reset');
      det.classList.remove('is-out', 'is-in');
      void det.offsetWidth;                  // 시작 위치 확정
      det.classList.remove('is-reset');
      det.classList.add('is-in');
    }
    // 기존 텍스트를 위로 살짝 사라지게 한 뒤 새 텍스트로 교체
    function swapText(p, my) {
      clearTimeout(textTimer);
      if (reduced()) { showText(p, 0); return; }
      det.classList.remove('is-in');
      det.classList.add('is-out');
      textTimer = setTimeout(() => { if (my === token) showText(p, .08); }, 200);
    }

    // 리스트 안에서 두 작품의 방향 (가까운 쪽)
    function dirBetween(a, b) {
      const l = Carousel.list().length ? Carousel.list() : projects;
      const i = l.findIndex((x) => x.id === a.id), j = l.findIndex((x) => x.id === b.id);
      if (i < 0 || j < 0) return b.index >= a.index ? 1 : -1;
      let d = j - i;
      if (Math.abs(d) > l.length / 2) d -= Math.sign(d) * l.length;
      return d >= 0 ? 1 : -1;
    }

    /* ---------- 열기 ---------- */
    async function open(id) {
      const p = byId.get(id);
      if (!p || (isOpen && cur && cur.id === id)) return;
      const my = ++token;
      const first = !isOpen;
      const prev = cur;
      const dir = nextDir != null ? nextDir : prev ? dirBetween(prev, p) : 1;
      nextDir = null;
      const thumb = first && !Dock.collapsed ? Carousel.findThumb(id, source) : null;
      source = null;

      cur = p; gi = 0; gtoken++;
      isOpen = true;
      det.inert = false;
      det.setAttribute('aria-hidden', 'false');
      body.classList.add('detail-open');
      Carousel.markActive(id);
      Carousel.hold(900);
      writeBar(p);
      warm(p);
      const m = p.media[0] || {};
      const src = visualOf(m) || thumbOf(p);

      // ① 상세 화면에서 다른 작품으로 이동 — 절제된 마스크 전환
      if (!first) {
        if (flyStop) { abortFly(); stage.classList.remove('is-hidden'); }
        swapText(p, my);
        Dock.onSwitch();
        await Media.preload(src);
        if (my !== token) return;
        present(m, dir, IMG_DUR());
        return;
      }

      // ② HOME에서 처음 열기 — 썸네일 확대(FLIP) + 캐러셀 접힘이 동시에
      Dock.enterDetail();
      view.classList.add('is-detail');
      const r = await Media.preload(src);
      if (my !== token) return;
      settle();
      stage.textContent = '';
      front = null;
      present(m, 0, 0);
      showText(p, thumb && FLIP_DUR() ? .3 : .12);

      if (thumb && r.w && FLIP_DUR()) {
        stage.classList.add('is-hidden');
        const tb = $('.c-media', thumb).getBoundingClientRect();
        const ok = await fly(r.src, containRect(tb, r.w, r.h), () => containRect(stage.getBoundingClientRect(), r.w, r.h, AX, AY), FLIP_DUR());
        if (!ok || my !== token) return;
        stage.classList.remove('is-hidden');
        hideFlyer(180);
      } else {
        stage.classList.remove('is-hidden');
        if (!reduced()) stage.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, easing: EASE });
      }
      setTimeout(() => { if (my === token) titleEl.focus({ preventScroll: true }); }, 80);
    }

    /* ---------- 닫기 ---------- */
    async function close(instant = false) {
      if (!isOpen) return;
      const my = ++token;
      isOpen = false;
      const p = cur;
      clearTimeout(textTimer);
      const midFlight = flyRect;              // 확대 도중 닫으면 현재 위치에서 되돌아감
      Dock.leaveDetail();
      det.classList.remove('is-in');
      det.classList.add('is-out');
      det.setAttribute('aria-hidden', 'true');
      det.inert = true;
      body.classList.remove('detail-open');
      Carousel.markActive(null);
      $$('video', stage).forEach((v) => v.pause());
      expandBtn.classList.remove('is-ready');

      const m = p && p.media[gi];
      const r = m ? Media.get(visualOf(m)) : null;
      const thumb = !instant && !reduced() && p ? Carousel.findThumb(p.id) : null;

      if (thumb && r && r.w && (front || midFlight)) {
        const from = midFlight || containRect(stage.getBoundingClientRect(), r.w, r.h, AX, AY);
        settle();
        stage.classList.add('is-hidden');
        setTimeout(() => { if (my === token) view.classList.remove('is-detail'); }, 100);
        // 올라오는 캐러셀 속 썸네일 위치를 매 프레임 따라감
        const ok = await fly(r.src, from, () => containRect($('.c-media', thumb).getBoundingClientRect(), r.w, r.h), FLIP_DUR() * .95);
        if (ok && my === token) hideFlyer(0);
      } else {
        abortFly();
        view.classList.remove('is-detail');
      }
      // 화면이 완전히 사라진 뒤 정리
      setTimeout(() => {
        if (my !== token || isOpen) return;
        settle();
        stage.textContent = '';
        front = null;
        stage.classList.remove('is-hidden');
        det.classList.remove('is-out');
        cur = null;
      }, 450);
    }

    /* ---------- 갤러리 (한 작품 안의 여러 이미지/영상) ---------- */
    async function show(i, dir) {
      if (!cur || !isOpen) return;
      const n = cur.media.length;
      const ni = ((i % n) + n) % n;
      if (n < 2 || ni === gi) return;
      const d = dir != null ? dir : i > gi ? 1 : -1;
      gi = ni;
      updateCount();
      const my = ++gtoken, m = cur.media[gi];
      await Media.preload(visualOf(m));
      if (my !== gtoken || !isOpen) return;
      present(m, d, IMG_DUR() * .8);
    }
    // 전환 없이 바로 특정 이미지로 (전체화면 종료 후 위치 맞추기). el: 옮겨 올 영상 요소
    function setIndex(i, el) {
      if (!cur) return;
      gi = i; gtoken++;
      settle();
      const old = front;
      front = null;
      present(cur.media[i], 0, 0, el);
      if (old && old.isConnected) old.remove();
    }
    // 현재 보이는 작품 이미지의 화면상 위치 (전체화면 확대 출발점)
    function mediaRect() {
      const m = cur && cur.media[gi];
      if (!m || m.type !== 'image') return null;
      const r = Media.get(m.src);
      if (!r || !r.w) return null;
      return containRect(stage.getBoundingClientRect(), r.w, r.h, AX, AY);
    }

    // 버튼 & 제스처
    $('#dClose').addEventListener('click', () => Router.go('home'));
    $('#gPrev').addEventListener('click', () => show(gi - 1, -1));
    $('#gNext').addEventListener('click', () => show(gi + 1, 1));
    expandBtn.addEventListener('click', () => Lightbox.open());
    const step = (d) => {
      if (!cur) return;
      const l = Carousel.list().length ? Carousel.list() : projects;
      let i = l.findIndex((p) => p.id === cur.id);
      i = i < 0 ? 0 : (i + d + l.length) % l.length;
      nextDir = d;
      Carousel.ensureVisibleId(l[i].id);
      Router.go('work-' + l[i].id);
    };
    $('#dPrevWork').addEventListener('click', () => step(-1));
    $('#dNextWork').addEventListener('click', () => step(1));

    // 연계 프로젝트 클릭 → 포트폴리오 안의 해당 작품으로 전환
    $('#info').addEventListener('click', (e) => {
      const b = e.target.closest('[data-goto]');
      if (!b || !cur) return;
      const target = byId.get(b.dataset.goto);
      if (!target) return;
      nextDir = dirBetween(cur, target);
      Carousel.ensureVisibleId(target.id);
      Router.go('work-' + target.id);
    });

    // 갤러리 스와이프 (터치/마우스) + 이미지 클릭 시 전체화면
    let gx = null, gy = null;
    stage.addEventListener('pointerdown', (e) => { if (!e.target.closest('.vp')) { gx = e.clientX; gy = e.clientY; } else gx = null; });
    stage.addEventListener('pointerup', (e) => {
      if (gx === null) return;
      const dx = e.clientX - gx, dy = e.clientY - gy; gx = null;
      if (Math.abs(dx) > 40) show(gi + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
      else if (Math.abs(dx) < 6 && Math.abs(dy) < 6 && e.target.tagName === 'IMG' && e.button === 0) Lightbox.open();
    });
    stage.addEventListener('pointercancel', () => { gx = null; });

    return {
      open, close, setIndex, mediaRect,
      setSource(el) { source = el; },
      get isOpen() { return isOpen; },
      get current() { return cur; },
      get index() { return gi; },
      frontVideo: () => (front ? $('.vp', front) : null),
      hideStage(v) { stage.classList.toggle('is-hidden', v); if (!v) placeExpand(); },
      next: () => show(gi + 1, 1),
      prev: () => show(gi - 1, -1),
    };
  })();

  Carousel.onOpen((id, el) => {
    Detail.setSource(el);
    Router.go('work-' + id);
  });


  /* ======================================================================
     4-1. 전체화면 감상 모드 (Lightbox)
     ----------------------------------------------------------------------
     · 이미지가 지금 자리에서 화면 가득 자연스럽게 확대 → 닫으면 제자리로 복귀
     · 상단 메뉴, 설명, 하단 캐러셀은 어두운 배경 뒤로 숨겨요
     · 영상은 같은 영상 요소를 그대로 옮겨 와서 처음부터 다시 재생되지 않아요
     · ← → / 스와이프로 이동, ESC / CLOSE 로 닫기
     · 닫을 때 상세 화면 갤러리도 마지막으로 본 이미지로 맞춰져요
     ====================================================================== */
  const Lightbox = (() => {
    const lb = $('#lb');
    const stageEl = $('#lbStage');
    const countEl = $('#lbCount');
    const capEl = $('#lbCaption');
    const titleEl = $('#lbTitle');
    const closeBtn = $('#lbClose');
    const DUR = () => (reduced() ? 0 : cssNum('--lb-dur', 640));

    let isOpen = false, p = null, i = 0, current = null, token = 0, navToken = 0;
    let lastFocus = null, navAnims = [], oldLayers = [];
    const videoEls = new Map();   // 작품 내 번호 → 영상 요소 (왔다 갔다 해도 재생 위치 유지)
    const inertSaved = new Map();

    function setInert(on) {
      [$('#main'), $('#hdr'), $('#dock')].forEach((el) => {
        if (on) { inertSaved.set(el, el.inert); el.inert = true; }
        else { el.inert = inertSaved.has(el) ? inertSaved.get(el) : false; }
      });
      if (!on) inertSaved.clear();
    }
    function writeChrome() {
      const n = p.media.length;
      titleEl.innerHTML = `<span class="lb__id">${esc(p.id)}</span>${esc(p.title)}`;
      countEl.textContent = `${i + 1} / ${n}`;
      capEl.textContent = p.media[i].alt || '';
      lb.classList.toggle('is-single', n < 2);
    }
    // 이미지를 원본 비율 그대로 화면 가운데에 배치하고, 화면상 위치를 돌려줌
    function placeImg(img, r) {
      const b = stageEl.getBoundingClientRect();
      const c = containRect(b, r.w, r.h);
      Object.assign(img.style, {
        left: (c.left - b.left) + 'px', top: (c.top - b.top) + 'px',
        width: c.width + 'px', height: c.height + 'px', right: 'auto', bottom: 'auto',
      });
      return c;
    }
    function build(idx, el) {
      const m = p.media[idx];
      const layer = document.createElement('div');
      layer.className = 'lb__layer';
      stageEl.appendChild(layer);
      if (m.type === 'video') {
        const vp = el || videoEls.get(idx) || makeVideo(m);
        moveMedia(vp, layer);
        videoEls.set(idx, vp);
      } else {
        const img = makeImage(m, layer);
        layer.appendChild(img);
        const r = Media.get(m.src);
        if (r && r.w) placeImg(img, r);
        else Media.preload(m.src).then((x) => { if (layer.isConnected && x.w) placeImg(img, x); });
      }
      return layer;
    }
    // 위치 a → b 로 움직이는 transform 키프레임 (같은 비율이라 균일 확대)
    const rectFrame = (from, to) =>
      `translate3d(${(from.left - to.left).toFixed(2)}px,${(from.top - to.top).toFixed(2)}px,0) scale(${(from.width / to.width).toFixed(5)})`;

    function open() {
      if (isOpen || !Detail.isOpen || !Detail.current) return;
      p = Detail.current; i = Detail.index;
      const m = p.media[i];
      if (!m) return;
      isOpen = true;
      const my = ++token;
      lastFocus = document.activeElement;
      stageEl.textContent = '';
      videoEls.clear();

      const from = Detail.mediaRect();      // 지금 상세 화면에서의 위치
      lb.classList.add('is-on');
      lb.setAttribute('aria-hidden', 'false');
      body.classList.add('lb-open');
      setInert(true);
      writeChrome();

      current = build(i, m.type === 'video' ? Detail.frontVideo() : null);
      Detail.hideStage(true);
      void lb.offsetWidth;
      lb.classList.add('is-open');

      const dur = DUR();
      const img = m.type === 'image' ? $('img', current) : null;
      const r = img ? Media.get(m.src) : null;
      if (img && r && r.w && from && dur) {
        const to = placeImg(img, r);
        img.animate([{ transform: rectFrame(from, to) }, { transform: 'none' }], { duration: dur, easing: EASE_IO });
      } else if (dur) {
        current.animate([{ opacity: 0, transform: 'scale(.985)' }, { opacity: 1, transform: 'none' }], { duration: dur * .8, easing: EASE });
      }
      setTimeout(() => { if (my === token && isOpen) closeBtn.focus({ preventScroll: true }); }, 60);
    }

    function clearNav() {
      navAnims.forEach((a) => a.cancel());
      navAnims = [];
      oldLayers.forEach((l) => l.remove());
      oldLayers = [];
    }

    function close(instant = false) {
      if (!isOpen) return;
      isOpen = false;
      const my = ++token;
      clearNav();
      const m = p.media[i];
      const isVideo = m.type === 'video';
      const img = !isVideo && current ? $('img', current) : null;
      const r = img ? Media.get(m.src) : null;

      // 상세 화면 갤러리를 마지막으로 본 이미지로 맞춤 (영상은 요소째 돌려줘서 재생 위치 유지)
      if (Detail.isOpen) Detail.setIndex(i, isVideo ? videoEls.get(i) : null);
      videoEls.forEach((vp) => { if (vp.isConnected && vp.closest('#lb')) pauseAll(vp); });

      lb.classList.remove('is-open');
      const dur = instant ? 0 : DUR();
      if (isVideo) Detail.hideStage(false);

      const finish = () => {
        if (my !== token) return;
        stageEl.textContent = '';
        videoEls.clear();
        current = null;
        lb.classList.remove('is-on');
        lb.setAttribute('aria-hidden', 'true');
        body.classList.remove('lb-open');
        Detail.hideStage(false);
        setInert(false);
        if (lastFocus && lastFocus.isConnected && !instant) lastFocus.focus({ preventScroll: true });
      };

      const to = Detail.isOpen ? Detail.mediaRect() : null;
      if (img && r && r.w && to && dur) {
        const fromRect = img.getBoundingClientRect();
        const base = placeImg(img, r);   // transform 없는 기준 위치
        const a = img.animate([
          { transform: rectFrame(fromRect, base) },
          { transform: rectFrame(to, base) },
        ], { duration: dur * .92, easing: EASE_IO, fill: 'forwards' });
        a.finished.then(finish, finish);
        return;
      }
      if (dur && current) {
        current.animate([{ opacity: 1 }, { opacity: 0 }], { duration: dur * .6, easing: EASE, fill: 'forwards' }).finished.then(finish, finish);
      } else finish();
    }

    // 전체화면 안에서 이미지 이동
    function go(d) {
      if (!isOpen) return;
      const n = p.media.length;
      if (n < 2) return;
      show((i + d + n) % n, d);
    }
    function show(ni, d) {
      clearNav();
      ++navToken;
      const old = current;
      i = ni;
      const layer = build(i);
      current = layer;
      writeChrome();
      if (old) $$('video', old).forEach((v) => v.pause());
      const dur = reduced() ? 0 : cssNum('--img-dur', 900) * .75;
      if (!old) return;
      if (!dur) { old.remove(); return; }
      const s = d < 0 ? -1 : 1;
      oldLayers.push(old);
      const a1 = layer.animate([{ opacity: 0, transform: `translate3d(${s * 4}%,0,0)` }, { opacity: 1, transform: 'none' }], { duration: dur, easing: EASE });
      const a2 = old.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: `translate3d(${-s * 3}%,0,0)` }], { duration: dur * .7, easing: EASE_IO, fill: 'forwards' });
      navAnims = [a1, a2];
      const mine = navToken;
      a2.finished.then(() => { if (mine === navToken) { old.remove(); oldLayers = oldLayers.filter((l) => l !== old); } }, () => { });
    }

    // 키보드: ESC 닫기, ← → 이동, Tab은 전체화면 안에서만 순환
    function onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      const onVideo = e.target && e.target.closest && e.target.closest('.vp');
      if (!onVideo && e.key === 'ArrowRight') { e.preventDefault(); go(1); return; }
      if (!onVideo && e.key === 'ArrowLeft') { e.preventDefault(); go(-1); return; }
      if (e.key === 'Tab') {
        const f = $$('button, video, [href]', lb).filter((el) => el.offsetParent !== null && !el.closest('[inert]'));
        if (!f.length) return;
        const k = f.indexOf(document.activeElement);
        e.preventDefault();
        const nk = e.shiftKey ? (k <= 0 ? f.length - 1 : k - 1) : (k === -1 || k === f.length - 1 ? 0 : k + 1);
        f[nk].focus();
      }
    }

    closeBtn.addEventListener('click', () => close());
    $('#lbPrev').addEventListener('click', () => go(-1));
    $('#lbNext').addEventListener('click', () => go(1));

    // 스와이프 / 빈 곳 클릭으로 닫기
    let sx = null, sy = null;
    stageEl.addEventListener('pointerdown', (e) => { if (!e.target.closest('.vp')) { sx = e.clientX; sy = e.clientY; } else sx = null; });
    stageEl.addEventListener('pointerup', (e) => {
      if (sx === null) return;
      const dx = e.clientX - sx, dy = e.clientY - sy; sx = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
      else if (Math.abs(dx) < 6 && Math.abs(dy) < 6 && e.target.tagName !== 'IMG') close();
    });
    stageEl.addEventListener('pointercancel', () => { sx = null; });

    // 화면 크기가 바뀌면 이미지 위치 다시 계산
    window.addEventListener('resize', () => {
      if (!isOpen || !current) return;
      const img = $('img', current);
      const r = img && Media.get(p.media[i].src);
      if (img && r && r.w) placeImg(img, r);
    });

    return { open, close, onKey, get isOpen() { return isOpen; } };
  })();


  /* ======================================================================
     5. 페이지 전환 & 주소 관리
     ----------------------------------------------------------------------
     주소 끝의 #about, #contact, #work-003 으로 화면을 바꿔요.
     ====================================================================== */
  const Router = (() => {
    const views = $$('.view');
    const navLinks = $$('[data-nav]');
    const ind = $('#navInd');
    const dock = $('#dock');
    let current = null;
    let first = true;

    function parse() {
      const h = decodeURIComponent(location.hash.slice(1));
      if (h.startsWith('work-') && byId.has(h.slice(5))) return { view: 'home', work: h.slice(5) };
      if (h === 'about' || h === 'contact') return { view: h };
      return { view: 'home' };
    }

    function moveIndicator() {
      const a = navLinks.find((l) => l.dataset.nav === current);
      if (!a) return;
      ind.style.width = a.offsetWidth + 'px';
      ind.style.transform = `translateX(${a.offsetLeft}px)`;
    }

    function setView(v) {
      if (v === current) return;
      const leavingHome = current === 'home';
      current = v;
      body.dataset.view = v;
      views.forEach((el) => {
        const on = el.dataset.view === v;
        if (on && !el.classList.contains('is-active')) { el.classList.add('is-pre'); void el.offsetWidth; el.classList.remove('is-pre'); }
        el.classList.toggle('is-active', on);
        el.inert = !on;
        el.setAttribute('aria-hidden', String(!on));
        if (on) el.scrollTop = 0;
      });
      dock.inert = v !== 'home';
      navLinks.forEach((a) => (a.dataset.nav === v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
      moveIndicator();
      Carousel.setPaused(v !== 'home');
      if (leavingHome) {
        pauseAll($('#view-home'));
        if (fsElement()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
      }
      if (leavingHome && Detail.isOpen) setTimeout(() => { if (current !== 'home') Detail.close(true); }, cssNum('--t-page', .7) * 1000);
      if (!first) {
        const h = $('.view.is-active [tabindex="-1"]');
        if (h) setTimeout(() => h.focus({ preventScroll: true }), 30);
      }
      first = false;
    }

    function route() {
      if (Lightbox.isOpen) Lightbox.close(true);   // 뒤로 가기 등으로 주소가 바뀌면 전체화면은 바로 닫기
      const r = parse();
      setView(r.view);
      if (r.view === 'home') {
        if (r.work) Detail.open(r.work);
        else Detail.close();
      }
    }

    function go(hash) {
      if (location.hash === '#' + hash) route();
      else location.hash = hash;
    }

    window.addEventListener('hashchange', route);
    window.addEventListener('resize', moveIndicator);
    return { route, go, moveIndicator, get view() { return current; } };
  })();


  /* ======================================================================
     6. 작은 디테일들
     ====================================================================== */

  // 커서 라벨 (View project / Drag / Enlarge)
  const Cursor = (() => {
    const el = $('#cursor');
    const txt = $('#cursorText');
    let x = -200, y = -200, cx = x, cy = y, forced = null, running = false;

    function label(text) {
      if (text) { txt.textContent = text; el.classList.add('is-on'); }
      else el.classList.remove('is-on');
      el.classList.toggle('is-drag', forced === 'drag');
    }
    function loop() {
      cx += (x - cx) * (reduced() ? 1 : 0.28);
      cy += (y - cy) * (reduced() ? 1 : 0.28);
      el.style.transform = `translate3d(${cx.toFixed(1)}px,${cy.toFixed(1)}px,0)`;
      if (Math.abs(x - cx) + Math.abs(y - cy) > 0.2) requestAnimationFrame(loop);
      else running = false;
    }
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      x = e.clientX; y = e.clientY;
      if (!running) { running = true; requestAnimationFrame(loop); }
      if (forced === 'drag') return;
      const t = e.target.closest ? e.target : null;
      const item = t && t.closest('.c-item');
      const onImg = t && t.matches('#gStage .layer img');
      label(item ? 'View project' : onImg ? 'Enlarge' : null);
    }, { passive: true });
    document.addEventListener('pointerleave', () => label(null));

    return {
      mode(m) {
        forced = m;
        if (!finePointer) return;
        label(m === 'drag' ? 'Drag' : null);
      },
    };
  })();

  // 큰 글자가 화면보다 넓으면 자동으로 글자 크기를 줄여서 맞추기 (data-fit)
  // 큰 제목이 화면보다 넓으면 글자 크기를 줄여서 맞추기 (data-fit)
  // · 줄마다 들여쓰기(비대칭 배치)까지 포함한 오른쪽 끝을 기준으로 재요
  // · 화면에 보이지 않는 페이지는 크기를 잴 수 없어서, 보일 때 다시 계산해요
  function fitText() {
    $$('[data-fit]').forEach((el) => {
      const box = el.closest('.hero, .about__head, .contact__head') || el.parentElement;
      if (!box.offsetWidth) return;
      el.style.fontSize = '';
      const avail = box.getBoundingClientRect().right;
      const parts = $$('.line, .contact__line', el);
      const right = Math.max(...(parts.length ? parts : [el]).map((p) => {
        const r = p.getBoundingClientRect();
        return r.left + p.scrollWidth;
      }));
      if (avail > 0 && right > avail) {
        const left = el.getBoundingClientRect().left;
        el.style.fontSize = (parseFloat(getComputedStyle(el).fontSize) * ((avail - left) / (right - left)) * 0.98).toFixed(1) + 'px';
      }
    });
  }
  let fitTimer;
  window.addEventListener('resize', () => { clearTimeout(fitTimer); fitTimer = setTimeout(fitText, 120); });

  // CONTACT 서울 시계
  (() => {
    const el = $('#clock');
    let fmt;
    try { fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit', hour12: false }); }
    catch (e) { fmt = { format: (d) => d.toTimeString().slice(0, 5) }; }
    const tickClock = () => { if (Router.view === 'contact') el.textContent = fmt.format(new Date()); };
    tickClock();
    setInterval(tickClock, 1000);
  })();

  // 이메일 복사 버튼
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-copy]');
    if (!b) return;
    try {
      await navigator.clipboard.writeText(b.dataset.copy);
      b.textContent = 'Copied';
    } catch (err) {
      b.textContent = 'Select';
    }
    b.classList.add('is-done');
    setTimeout(() => { b.textContent = 'Copy'; b.classList.remove('is-done'); }, 1600);
  });

  // 전역 키보드: 전체화면 우선 → ESC 닫기, 상세 화면에서 ← → 로 갤러리 넘기기
  window.addEventListener('keydown', (e) => {
    if (body.classList.contains('is-intro')) return;
    if (Lightbox.isOpen) { Lightbox.onKey(e); return; }
    if (e.key === 'Escape' && Detail.isOpen) { e.preventDefault(); Router.go('home'); return; }
    if (!Detail.isOpen || Router.view !== 'home') return;
    const inStrip = e.target.closest && e.target.closest('#strip, #filters, input, textarea, video, .vp');
    if (inStrip) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); Detail.next(); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); Detail.prev(); }
  });


  /* ======================================================================
     6-1. 상세 화면 하단 캐러셀: 서랍(Drawer)처럼 접히고 펼쳐짐
     ----------------------------------------------------------------------
     · 하나의 스프링 값(d: 0=펼침, 1=접힘)으로 "캐러셀 위치"와 "작품 영역 높이"를
       같은 프레임에 함께 바꿔요 → 따로 움직이거나 어긋나지 않음
     · 마우스 감지는 "고정된 화면 영역"으로 판단
         - 여는 영역: 화면 맨 아래 약 30px
         - 유지 영역: 캐러셀 전체 높이 (벗어나면 400ms 후 접힘)
     ====================================================================== */
  const Dock = (() => {
    const inner = $('#dockInner');
    const peek = $('#peek');
    const view = $('#view-home');
    const canHover = matchMedia('(hover: hover) and (pointer: fine)').matches;
    const OPEN_DELAY = 500;    // 상세 진입 후 접히기까지(ms)
    const LEAVE_DELAY = 400;   // 마우스가 벗어난 뒤 접히기까지(ms)
    let dockH = inner.offsetHeight || 220;
    let peekH = cssNum('--peek-h', 25);
    let collapsed = false, timer = 0, timerForce = false, wasHot = false;

    function apply() {
      const d = dS.value, p = pS.value;
      inner.style.transform = d > 0.0005 ? `translate3d(0,${(d * dockH).toFixed(2)}px,0)` : '';
      view.style.bottom = (dockH * (1 - d) + peekH * p).toFixed(2) + 'px';
      peek.style.opacity = p.toFixed(3);
      peek.style.visibility = p < 0.01 ? 'hidden' : 'visible';
    }
    const omega = 5.2 / Math.max(.2, cssNum('--t-dock', .65));
    const dS = spring(0, apply, omega);   // 접힘 정도
    const pS = spring(0, apply, omega);   // PROJECT INDEX 트리거 표시 정도
    apply();

    new ResizeObserver(() => {
      dockH = inner.offsetHeight;
      peekH = cssNum('--peek-h', 25);
      root.style.setProperty('--dock-h', dockH + 'px');
      apply();
    }).observe(inner);

    const active = () => Detail.isOpen && Router.view === 'home' && !Lightbox.isOpen;
    const keyFocusInside = () => {
      const a = document.activeElement;
      return inner.contains(a) && a.matches(':focus-visible');
    };

    function setCollapsed(c) {
      if (c === collapsed) return;
      collapsed = c;
      dS.to(c ? 1 : 0);
      body.classList.toggle('dock-collapsed', c);
      peek.setAttribute('aria-expanded', String(!c));
      Carousel.setHidden(c);
      if (c) Cursor.mode(null);
    }
    function cancel() { clearTimeout(timer); timer = 0; timerForce = false; }
    function schedule(ms, force = false) {
      if (timer && (timerForce || !force)) return;
      clearTimeout(timer);
      timerForce = force;
      const run = () => {
        timer = 0;
        if (!Detail.isOpen || Router.view !== 'home' || collapsed) { timerForce = false; return; }
        if (Carousel.isBusy()) { timer = setTimeout(run, 250); return; }
        if (!force && keyFocusInside()) { timerForce = false; return; }
        timerForce = false;
        setCollapsed(true);
      };
      timer = setTimeout(run, ms);
    }
    function open() { cancel(); if (active()) setCollapsed(false); }

    /* 마우스: 고정된 화면 영역으로 판단 */
    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || !active()) return;
      const H = innerHeight;
      const hot = e.clientY >= H - peekH - 6;
      const stay = e.clientY >= H - dockH - peekH;
      if (collapsed) { if (hot && !wasHot) open(); }
      else if (stay) { if (timer && !timerForce) cancel(); }
      else if (!Carousel.isBusy()) schedule(LEAVE_DELAY);
      wasHot = hot;
    }, { passive: true });
    document.documentElement.addEventListener('mouseleave', () => {
      wasHot = false;
      if (active() && !collapsed) schedule(LEAVE_DELAY);
    });
    Carousel.onRelease((e) => {
      if (!active() || e.pointerType !== 'mouse') return;
      if (e.clientY < innerHeight - dockH - peekH) schedule(LEAVE_DELAY);
    });

    /* 터치·키보드: PROJECT INDEX를 눌러서 열고 닫기 */
    peek.addEventListener('click', (e) => {
      if (!active()) return;
      if (collapsed) open();
      else if (!canHover || e.detail === 0) { cancel(); setCollapsed(true); }
    });
    // 모바일: 캐러셀 바깥을 터치하면 접기
    document.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' || !active() || collapsed) return;
      if (!inner.contains(e.target)) { cancel(); setCollapsed(true); }
    }, true);
    inner.addEventListener('focusin', (e) => { if (active() && e.target.matches(':focus-visible')) open(); });
    inner.addEventListener('focusout', (e) => {
      if (active() && !inner.contains(e.relatedTarget)) schedule(LEAVE_DELAY);
    });

    return {
      get collapsed() { return collapsed; },
      enterDetail() { cancel(); pS.to(1); schedule(OPEN_DELAY, true); },
      onSwitch() { if (!collapsed) { cancel(); schedule(OPEN_DELAY, true); } },
      leaveDetail() { cancel(); pS.to(0); setCollapsed(false); },
    };
  })();


  /* ======================================================================
     7. 시작!
     ====================================================================== */
  fillContent();
  fitText();
  Carousel.build(Filters.filtered());
  Router.route();
  runIntro(() => { Router.moveIndicator(); });
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => { fitText(); Router.moveIndicator(); Carousel.build(Carousel.list()); });
  }
  // 썸네일 확장자 자동 찾기 결과를 미리 준비
  projects.forEach((p) => Media.preload(thumbOf(p)));
}
