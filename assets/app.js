/* TOPIK AI 시범 검증 시연 — 화면 동작
   서버 없이 file:// 로 열어도 돈다. 진행 상태는 브라우저 저장소(localStorage)에 둔다. */
(function () {
  const D = window.DATA, C = window.CONFIG, SPECS = window.SPECS;
  const KEY = 'topik-ai-demo-v1';
  const $ = (s, r = document) => r.querySelector(s);
  const blank = (h) => h.replace(/\(\s+\)/g, '(<span class="blank"></span>)');
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const NUM = ['①', '②', '③', '④'];
  const ICON = {
    play: '<svg viewBox="0 0 16 16"><path d="M4 3l9 5-9 5z" fill="currentColor"/></svg>',
    pause: '<svg viewBox="0 0 16 16"><path d="M4 3h3v10H4zM9 3h3v10H9z" fill="currentColor"/></svg>',
    arrow: '<svg viewBox="0 0 16 16"><path d="M6 3l5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    back: '<svg viewBox="0 0 16 16"><path d="M10 3L5 8l5 5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    check: '<svg viewBox="0 0 16 16"><path d="M3 8.5l3 3 7-7" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    x: '<svg viewBox="0 0 16 16"><path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    edit: '<svg viewBox="0 0 16 16"><path d="M3 13l1-3 7-7 2 2-7 7z" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>',
    lock: '<svg viewBox="0 0 16 16"><rect x="3.5" y="7" width="9" height="6.5" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M5.5 7V5a2.5 2.5 0 015 0v2" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>',
    copy: '<svg viewBox="0 0 16 16"><rect x="5.5" y="5.5" width="8" height="8" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M10.5 3.5v-.5a1 1 0 00-1-1h-6a1 1 0 00-1 1v6a1 1 0 001 1h.5" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>',
    reset: '<svg viewBox="0 0 16 16"><path d="M3 8a5 5 0 105-5H5M5 1v2.5H7.5" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>',
    swap: '<svg viewBox="0 0 16 16"><path d="M3 5h9l-2.5-2.5M13 11H4l2.5 2.5" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>',
    bars: '<svg viewBox="0 0 16 16"><path d="M3 13V8M6.5 13V4M10 13V7M13.5 13V5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    cal: '<svg viewBox="0 0 16 16"><rect x="2.5" y="3.5" width="11" height="10" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M2.5 6.5h11M5.5 2v3M10.5 2v3" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>',
    doc: '<svg viewBox="0 0 16 16"><path d="M10 2l3 3-3 3" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>',
  };

  /* 받침 따라 조사 고르기: j('Q2', '을') → 'Q2를' */
  function batchim(w) {
    const c = String(w).trim().slice(-1);
    const d = { '0': 'ㅇ', '1': 'ㄹ', '2': '', '3': 'ㅁ', '4': '', '5': '', '6': 'ㄱ', '7': 'ㄹ', '8': 'ㄹ', '9': '' };
    if (c in d) return d[c];
    const code = c.charCodeAt(0) - 0xac00;
    if (code < 0 || code > 11171) return '';
    const jong = code % 28; return jong ? ' ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ'[jong] : '';
  }
  function j(w, p) {
    const b = batchim(w);
    if (p === '을') return w + (b ? '을' : '를');
    if (p === '이') return w + (b ? '이' : '가');
    if (p === '로') return w + (b && b !== 'ㄹ' ? '으로' : '로');
    return w + p;
  }

  /* ───────── 색 팔레트(정의) ─────────
     기준 색 여섯 가지만 바꿀 수 있다. 진한 주색·옅은 바탕·선 같은 파생 색은 스타일의 color-mix 가 만든다.
     바꾼 값은 상태(S.theme)에 담아 저장소에 남기고, 바탕(html) 요소의 변수로 덮어 쓴다 */
  const PAL_BASE = {
    main: { name: '주색', use: '버튼 · 선택 · 강조', def: '#0054A3', presets: ['#0054A3', '#0B6E8A', '#1B7F5C', '#5B3FB0', '#A02A64', '#B4540A'] },
    sub: { name: '보조색', use: '진행 · 보조 버튼 · 줄', def: '#5A9FD9', presets: ['#5A9FD9', '#4FB3AE', '#6FBF8A', '#9B86E0', '#E082B0', '#E0A15A'] },
    ink: { name: '글자색', use: '제목 · 본문', def: '#13294B', presets: ['#13294B', '#102A2E', '#1E2B1F', '#241C47', '#3A1730', '#33210F'] },
    alert: { name: '위반 표시', use: '규칙 위반·반려에만', def: '#C2303F', presets: ['#C2303F', '#D6452B', '#B3261E', '#A61E4D', '#8C2F39', '#B4540A'] },
    'off-bg': { name: '비활성', use: '못 누를 때만 회색', def: '#EEF1F5', presets: ['#EEF1F5', '#EDF1F1', '#F0F1EC', '#F0EEF4', '#F3EFF1', '#F2F0EC'] },
    bg: { name: '바탕', use: '화면 바닥', def: '#F4F8FC', presets: ['#F4F8FC', '#F3F8F7', '#F5F9F4', '#F6F4FB', '#FBF4F8', '#FBF6F1'] },
    accent: { name: '강조', use: '최근 회차 등 핵심 강조', def: '#C2570C', presets: ['#C2570C', '#B4540A', '#A84A08', '#C2410C', '#B45309', '#9A3F06'] },
  };
  const PAL_AUTO = [
    { v: 'navy', name: '남색(버튼)', use: '주 버튼 · 카드 숫자', from: '주색·글자색' },
    { v: 'main-deep', name: '진한 주색', use: '눌렀을 때 버튼', from: '주색' },
    { v: 'tint', name: '옅은 바탕', use: '고른 줄 · 보조 버튼', from: '주색' },
    { v: 'tint-2', name: '더 옅은 바탕', use: '보조 버튼 테두리 · 점선', from: '주색' },
    { v: 'line', name: '선', use: '표 · 패널 테두리', from: '주색' },
    { v: 'ink-2', name: '글자 2단계', use: '보조 글자', from: '글자색' },
    { v: 'ink-3', name: '글자 3단계', use: '설명 · 안내', from: '글자색' },
    { v: 'alert-tint', name: '위반 옅은 바탕', use: '위반 표시 바탕', from: '위반색' },
    { v: 'accent-tint', name: '강조 옅은 바탕', use: '최근 줄 바탕', from: '강조색' },
  ];
  const normHex = (h) => { if (typeof h !== 'string') return null; const m = h.trim().replace(/^#/, ''); if (/^[0-9a-f]{3}$/i.test(m)) return '#' + m.split('').map((c) => c + c).join('').toUpperCase(); return /^[0-9a-f]{6}$/i.test(m) ? '#' + m.toUpperCase() : null; };
  const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const rgbHex = (r, g, b) => '#' + [r, g, b].map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('').toUpperCase();
  function hexHsv(h) {
    const [r, g, b] = hexRgb(h).map((x) => x / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    let hh = 0; if (d) hh = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return { h: hh * 60, s: mx ? d / mx : 0, v: mx };
  }
  function hsvHex(h, s, v) { const f = (n) => { const k = (n + h / 60) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); }; return rgbHex(f(5) * 255, f(3) * 255, f(1) * 255); }
  function contrast(a, b) {
    const L = (h) => { const [r, g, bl] = hexRgb(h).map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * bl; };
    const x = L(a), y = L(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  }
  const PAL_PROBE = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  /* 지금 화면에 적용된 변수 값을 #RRGGBB 로 읽는다(color-mix 로 만든 파생 색 포함) */
  function readVar(name) {
    const e = document.createElement('i'); e.style.cssText = `position:absolute;visibility:hidden;background:var(--${name})`;
    document.body.appendChild(e); const c = getComputedStyle(e).backgroundColor; e.remove();
    PAL_PROBE.clearRect(0, 0, 1, 1); PAL_PROBE.fillStyle = '#000'; PAL_PROBE.fillStyle = c; PAL_PROBE.fillRect(0, 0, 1, 1);
    const d = PAL_PROBE.getImageData(0, 0, 1, 1).data; return rgbHex(d[0], d[1], d[2]);
  }

  /* ───────── 상태 ───────── */
  function now() { return Date.now(); }
  function fresh() {
    const s = {
      role: '출제위원', cond: null, genAt: null,
      items: {}, answers: {}, log: [], expired: false,
      sel: { item: 'Q3', w: 'W02', s: 'S02', mcq: 5, lin: 'Q3', wtab: 'wait', ftab: 'json', exam: D.EXAMS[D.EXAMS.length - 1].key }, dash: 'round',
      hideAi: C.hideAiScoreByDefault, view: C.writingDefaultView, corr: !C.speakingCorrectionCollapsed,
      tags: C.showProductTags, caption: C.showSceneCaption, showIds: false, tour: { on: false, step: 0 }, meta: {}, sampled: {}, theme: {},
    };
    D.WRITING.concat(D.SPEAKING).forEach((a) => { s.answers[a.id] = { stage: 'ai', e1: null, e3: null, fin: null }; });
    const t0 = now() - 60 * 60 * 1000;
    pushLog(s, 'prep', '운영자 F', '기출·지침 스냅샷 반입, 개인정보 점검 통과', '연계 도구', t0);
    pushLog(s, 'prep', 'AI', '출제지침 규칙 124개 · 메타 규칙 21건 불러옴', '규칙 검증', t0 + 60000);
    D.WRITING.concat(D.SPEAKING).forEach((a, i) => {
      const sp = a.id[0] === 'S';
      pushLog(s, a.id, '시스템', a.conf === 'except' ? '답안 접수, 무응답으로 구분' : '답안 접수', '예외 처리', t0 + 120000 + i * 1000);
      if (sp) pushLog(s, a.id, 'AI', '음성 전사(들리는 대로) · 교정문 생성', '음성 전사', t0 + 150000 + i * 1000);
      if (a.ai) pushLog(s, a.id, 'AI', `AI 채점 합계 ${sumAi(a)}점 · 확신도 ${D.CONF_LABEL[a.conf]}`, 'AI 채점', t0 + 180000 + i * 1000);
      pushLog(s, a.id, 'AI', `확신도 판정: ${D.CONF_LABEL[a.conf]}`, '확신도 판정', t0 + 190000 + i * 1000);
    });
    return s;
  }
  function pushLog(s, ref, who, act, fn, t) { s.log.push({ t: t || now(), ref, who, act, fn }); }
  /* 저장된 상태 보정 — 예전 판의 역할 이름·선택 값처럼 지금 목록에 없는 값은 기본값으로 되돌린다.
     (옛 역할 이름이 남아 있으면 로그인 뒤 역할 첫 화면을 찾다 멈추던 문제) */
  const DEFAULT_ROLE = '출제위원';
  const validRole = (r) => (D.ROLES[r] ? r : DEFAULT_ROLE);
  function sanitize(v) {
    const f = fresh();
    const out = { ...f, ...v, sel: { ...f.sel, ...(v.sel || {}) } };
    out.role = validRole(out.role);
    const ids = (arr) => arr.map((x) => x.id);
    const pick = (val, list, dflt) => (list.includes(val) ? val : dflt);
    out.sel.item = pick(out.sel.item, ids(D.ITEMS), f.sel.item);
    out.sel.w = pick(out.sel.w, ids(D.WRITING), f.sel.w);
    out.sel.s = pick(out.sel.s, ids(D.SPEAKING), f.sel.s);
    out.sel.lin = pick(out.sel.lin, ids(D.ITEMS).concat(ids(D.WRITING), ids(D.SPEAKING)), f.sel.lin);
    out.sel.mcq = Number.isInteger(out.sel.mcq) && out.sel.mcq >= 1 && out.sel.mcq <= D.MCQ.length ? out.sel.mcq : f.sel.mcq;
    out.sel.wtab = pick(out.sel.wtab, ['wait', 'done'], 'wait');
    out.sel.ftab = pick(out.sel.ftab, ['json', 'csv'], 'json');
    out.view = pick(out.view, ['raw', 'norm'], f.view);
    out.sel.exam = pick(out.sel.exam, D.EXAMS.map((e) => e.key), f.sel.exam);
    out.dash = pick(out.dash, ['round', 'year'], f.dash);
    const STAGES = ['gen', 'review', 'revise', 'judge', 'approve', 'transfer', 'done', 'discarded'];
    out.items = {}; Object.entries(v.items || {}).forEach(([k, it]) => { if (ids(D.ITEMS).includes(k) && it && STAGES.includes(it.stage)) out.items[k] = { applied: [], ...it, applied: Array.isArray(it.applied) ? it.applied : [] }; });
    out.answers = { ...f.answers }; Object.entries(v.answers || {}).forEach(([k, a]) => { if (out.answers[k] && a && ['ai', 'assigned', 'third', 'final'].includes(a.stage)) out.answers[k] = { ...f.answers[k], ...a }; });
    if (!Array.isArray(out.log)) out.log = f.log;
    if (out.auth && typeof out.auth.id !== 'string') out.auth = null;
    if (out.cond && !out.cond.area) out.cond = null;
    out.showIds = out.showIds === true;
    out.theme = {}; Object.keys(PAL_BASE).forEach((k) => { const h = v.theme && normHex(v.theme[k]); if (h && h !== PAL_BASE[k].def) out.theme[k] = h; });
    const tn = (window.TOUR || []).length;
    out.tour = { on: !!(out.tour && out.tour.on), step: Math.max(0, Math.min(tn - 1, Number(out.tour && out.tour.step) || 0)) };
    return out;
  }
  function load() { try { const v = JSON.parse(localStorage.getItem(KEY)); if (v && v.items) return sanitize(v); } catch (e) { /* 새로 시작 */ } return fresh(); }
  let S = load();
  applyTheme(true);
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* 저장소 막힘 */ } }
  function log(ref, act, fn, who) { pushLog(S, ref, who || D.ROLES[S.role].who, act, fn); }

  const ITEM = Object.fromEntries(D.ITEMS.map((x) => [x.id, x]));
  const ANS = Object.fromEntries(D.WRITING.concat(D.SPEAKING).map((x) => [x.id, x]));
  function sumAi(a) { return a.ai ? Object.values(a.ai).reduce((x, y) => x + y, 0) : 0; }
  function sumObj(o) { return o ? Object.values(o).reduce((x, y) => x + y, 0) : null; }
  const fmtT = (t) => { const d = new Date(t); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };

  /* 문항 보기: 적용한 수정 제안을 반영 */
  function itemView(id) {
    const base = ITEM[id], st = S.items[id] || {};
    let stem = blank(esc(base.stem)), opts = base.opts.map(esc);
    const applied = st.applied || [];
    base.suggestions.forEach((sg, i) => {
      if (applied.includes(i)) {
        if (sg.where === 'stem') stem = stem.replace(esc(sg.from), `<mark class="fixed">${esc(sg.to)}</mark>`);
        else opts[sg.idx] = `<mark class="fixed">${esc(sg.to)}</mark>`;
      } else if (st.stage !== 'gen') {
        if (sg.where === 'stem' && base.marks && base.marks.stem) base.marks.stem.forEach((w) => { if (sg.from === w) stem = stem.replace(esc(w), `<mark class="hl" title="${esc(sg.why)}">${esc(w)}</mark>`); });
        if (sg.where === 'opt') opts[sg.idx] = `<mark class="hl" title="${esc(sg.why)}">${opts[sg.idx]}</mark>`;
      }
    });
    return { stem, opts };
  }
  function allApplied(id) { const b = ITEM[id], st = S.items[id] || {}; return b.suggestions.every((_, i) => (st.applied || []).includes(i)); }
  function rulesOf(id) {
    const b = ITEM[id], st = S.items[id] || {};
    const r = JSON.parse(JSON.stringify(b.rules));
    if (st.verified) {
      b.suggestions.forEach((sg, i) => { if ((st.applied || []).includes(i) && r[sg.rule]) r[sg.rule] = { v: 'pass', why: '수정 뒤 다시 검증해 통과', ref: r[sg.rule].ref }; });
    }
    return r;
  }
  function simOf(id) {
    const b = ITEM[id], st = S.items[id] || {};
    if (st.verified && b.suggestions.some((sg, i) => sg.rule === 'sim' && (st.applied || []).includes(i))) return { ...b.sim, sem: 0.52, surf: 0.27, struct: { type: true, ansPos: true, topic: false }, verdict: 'new' };
    return b.sim;
  }
  function worst(id) {
    const r = rulesOf(id); const vs = Object.values(r).map((x) => x.v);
    let w = vs.includes('fail') ? 'fail' : vs.includes('check') ? 'check' : 'pass';
    const sv = simOf(id).verdict; if (w === 'pass' && sv !== 'new') w = 'check';
    return w;
  }
  const chipV = (v) => `<span class="chip ${v}">${C.verdictLabels[v]}</span>`;
  const SIMV = { dup: ['fail', '중복'], similar: ['check', '유사'], new: ['pass', '신규'] };
  const STAGE = {
    gen: ['wait', '생성 중'], review: ['check', '출제위원 검토'], revise: ['fail', '수정 중'], judge: ['check', '심사위원 검토'],
    approve: ['check', '승인 대기'], transfer: ['pass', '이관 검수'], done: ['done', '등록 완료'], discarded: ['off', '폐기'],
  };
  const stageChip = (st) => { const [k, l] = STAGE[st] || ['wait', '–']; return `<span class="chip ${k}">${l}</span>`; };
  const ASTAGE = { ai: ['wait', '배정 대기'], assigned: ['check', '전문가 채점'], third: ['fail', '제3 채점'], final: ['done', '확정'] };
  const aChip = (st) => { const [k, l] = ASTAGE[st]; return `<span class="chip ${k}">${l}</span>`; };
  const confChip = (c) => `<span class="chip ${c === 'high' ? 'pass' : c === 'except' ? 'fail' : 'check'}">확신도 ${D.CONF_LABEL[c]}</span>`;
  const tag = (t) => `<span class="tag">${esc(t)}</span>`;
  const mock = (t = '예시') => `<span class="mock">${t}</span>`;
  // 작은 도움말 — 마우스를 올리거나 키보드로 고르면 한 줄 설명이 뜬다(자리 차지 없음)
  const help = (t, end) => `<span class="help${end ? ' end' : ''}" tabindex="0" role="img" aria-label="${esc(t)}" data-tip="${esc(t)}">?</span>`;
  const METRIC_TIP = { '가중 일치도': 'AI와 전문가 점수가 얼마나 같은지예요. 1에 가까울수록 좋아요', '인접 일치율': '두 점수가 같거나 한 칸 차이 안인 비율이에요', '평균 점수 차이': 'AI가 전체적으로 후하거나 짠 정도예요. 0에 가까울수록 좋아요' };
  const MCQ_TIP = { '정답률': '문항을 맞힌 응시자 비율이에요. 높을수록 쉬운 문항이에요', '난이도': '문항반응이론으로 잰 어려운 정도예요. 0이 보통이고 클수록 어려워요', '변별도': '잘하는 응시자와 못하는 응시자를 가르는 정도예요. 0.2보다 낮으면 점검해요', '추측도': '모르고 찍어서 맞힐 가능성이에요. 낮을수록 좋아요', '적합도': '통계 모형과 맞는 정도예요. 1에 가까울수록 좋고 1.2를 넘으면 점검해요' };
  // 같은 원 모양을 쓰는 이력 목록 위의 범례 — layers 를 주면 처리 층 꼬리표도 함께
  const lineageLegend = (layers) => `<div class="legend"><span class="lgi"><i class="lg-dot hum" aria-hidden="true"></i>사람 결정</span><span class="lgi"><i class="lg-dot" aria-hidden="true"></i>AI·시스템 자동 처리</span>${layers ? `<span class="lg-sep" aria-hidden="true"></span><span class="lgi"><span class="layer l1">${D.LAYERS[1]}</span>위원·운영자 화면</span><span class="lgi"><span class="layer l2">${D.LAYERS[2]}</span>제품 연결·기록</span><span class="lgi"><span class="layer l3">${D.LAYERS[3]}</span>AI 제품</span>` : ''}</div>`;

  /* ───────── 진행 시계 (생성·재검증) ───────── */
  const GEN_STEPS = [
    { t: '지식 검색', s: '출제지침·어휘 목록·비교 문항 검색', fn: '지식 검색' },
    { t: '문항 생성', s: '조건에 맞는 문항 5개 생성', fn: '문항 생성' },
    { t: '규칙 검증', s: '규칙 5종 + 정답 유일성 · 편향 점검', fn: '규칙 검증' },
    { t: '유사도 계산', s: '의미·표면 점수, 구조 일치 비교', fn: '유사도 계산' },
  ];
  function genProgress() { if (!S.genAt) return null; return Math.min(1, (now() - S.genAt) / (C.genStepMs * GEN_STEPS.length)); }
  function tick() {
    let changed = false;
    if (S.genAt && genProgress() >= 1) {
      const t = S.genAt;
      S.genAt = null;
      pushLog(S, 'batch', 'AI', '출제지침·어휘·비교 문항 검색', '지식 검색', t + C.genStepMs * 0.5);
      D.ITEMS.forEach((it, i) => {
        S.items[it.id].stage = 'review';
        pushLog(S, it.id, 'AI', '문항 생성', '문항 생성', t + C.genStepMs * 1.5 + i * 50);
        const w = worst(it.id);
        pushLog(S, it.id, 'AI', `규칙 검증 · 정답 다중 풀이: ${C.verdictLabels[w]}`, '규칙 검증', t + C.genStepMs * 2.5 + i * 50);
        pushLog(S, it.id, 'AI', `유사도 의미 ${it.sim.sem.toFixed(2)} · 표면 ${it.sim.surf.toFixed(2)} → ${SIMV[it.sim.verdict][1]}`, '유사도 계산', t + C.genStepMs * 3.5 + i * 50);
      });
      changed = true;
      toast('문항 5개를 만들고 사전검토까지 마쳤어요');
    }
    Object.keys(S.items).forEach((id) => {
      const st = S.items[id];
      if (st.verifyAt && now() - st.verifyAt > 1600) {
        st.verifyAt = null; st.verified = true; changed = true;
        pushLog(S, id, 'AI', `다시 검증: ${C.verdictLabels[worst(id)]}`, '규칙 검증');
        toast(`${id} 다시 검증을 마쳤어요`);
      }
    });
    if (changed) save();
    return changed;
  }
  setInterval(() => {
    const busy = S.genAt || Object.values(S.items).some((x) => x.verifyAt);
    if (busy) { tick(); render(); }
  }, 250);

  /* ───────── 라우팅 ───────── */
  function route() { const h = location.hash.replace(/^#\/?/, ''); if (!S.auth) return 'login'; return h === 'DS' ? 'DS' : D.PAGES.find((p) => p.id === h) ? h : 'home'; }
  function go(id) { location.hash = id === 'home' ? '#/' : '#/' + id; }
  const page = (id) => D.PAGES.find((p) => p.id === id);
  const can = (pid) => page(pid).roles.includes(S.role);

  /* ───────── 작은 DOM 맞추기: 바뀐 곳만 고쳐 전환이 살아 있게 ───────── */
  function same(a, b) {
    if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName) return false;
    if (a.nodeType === 1) return (a.getAttribute('data-key') || '') === (b.getAttribute('data-key') || '');
    return true;
  }
  /* 상태 전환 — 다시 그릴 때 클래스·글자가 바뀐 상태 표시는 짧게 튀어 바뀐 걸 알린다(아틀라스 65 마이크로인터랙션).
     잠깐 붙는 움직임 클래스는 다음 그리기에서 지우지 않아 같은 움직임이 되풀이되지 않는다 */
  const TRANSIENT = ['bump', 'm-in', 'st-in', 'gooing', 'back'];
  const BUMP_SEL = '.chip, .step, .stepper output, .pager button'; // 숫자 칸은 카운트업(countAll)이 맡는다
  const bareClass = (c) => (c || '').split(/\s+/).filter((x) => x && !TRANSIENT.includes(x)).sort().join(' ');
  let bumped = new Set(); // 한 번 그릴 때 같은 요소는 한 번만 튄다(클래스·글자가 같이 바뀌어도)
  function bump(el) {
    if (!el || el.nodeType !== 1 || bumped.has(el) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    bumped.add(el);
    el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump');
  }
  function syncAttrs(o, n) {
    // 구이 표시(막대·물방울)의 인라인 스타일은 위치·크기·투명도를 들고 있다 — 다시 그릴 때 지우면 0 자리·투명으로 돌아가 깜빡이고 출발점을 잃는다
    const goo = o.classList && (o.classList.contains('seg-bar') || o.classList.contains('seg-drop'));
    for (const a of [...o.attributes]) if (!n.hasAttribute(a.name) && !(o.tagName === 'DETAILS' && a.name === 'open') && a.name !== 'class' && !(goo && a.name === 'style')) o.removeAttribute(a.name);
    for (const a of [...n.attributes]) {
      if (a.name === 'class') {
        const before = bareClass(o.getAttribute('class')); const after = bareClass(a.value);
        if (before !== after) {
          const keep = TRANSIENT.filter((t) => o.classList.contains(t) && t !== 'bump');
          o.setAttribute('class', [a.value, ...keep].join(' ').trim());
          if (o.matches && o.matches(BUMP_SEL)) bump(o);
        }
        continue;
      }
      if (o.getAttribute(a.name) !== a.value) o.setAttribute(a.name, a.value);
    }
    if (!n.hasAttribute('class') && o.hasAttribute('class') && bareClass(o.getAttribute('class'))) o.removeAttribute('class');
    if (o.tagName === 'INPUT') {
      if (o.type === 'checkbox' || o.type === 'radio') o.checked = n.hasAttribute('checked');
      else if (document.activeElement !== o && o.value !== (n.getAttribute('value') || '')) o.value = n.getAttribute('value') || '';
    }
  }
  /* 다시 그릴 때 새로 끼어드는 요소는 툭 나타나지 않게 살짝 떠오른다 */
  const fadeIn = (el) => { if (el.nodeType === 1 && !el.classList.contains('st-in')) el.classList.add('m-in'); return el; };
  function morph(o, n) {
    syncAttrs(o, n);
    if (o.tagName === 'TEXTAREA') return;
    const nc = [...n.childNodes];
    nc.forEach((c, i) => {
      const oc = o.childNodes[i];
      if (!oc) o.appendChild(fadeIn(c.cloneNode(true)));
      else if (same(oc, c)) { if (c.nodeType === 1) morph(oc, c); else if (oc.data !== c.data) { oc.data = c.data; const pe = oc.parentElement; if (pe && pe.matches && pe.matches(BUMP_SEL)) bump(pe); } }
      else o.replaceChild(fadeIn(c.cloneNode(true)), oc);
    });
    while (o.childNodes.length > nc.length) o.removeChild(o.lastChild);
    if (o.tagName === 'SELECT') { const sel = o.querySelector('option[selected]'); if (sel) o.value = sel.value; }
  }
  function patch(el, html) {
    bumped = new Set(); const t = document.createElement(el.tagName); t.innerHTML = html; [...el.attributes].forEach((a) => t.setAttribute(a.name, a.value)); morph(el, t); }


  /* 커스텀 선택 상자 — 위로그 Select 를 바닐라로 옮김. 목록은 body 에 띄워 다시 그리기와 떼어 둔다 */
  const CHEV = '<svg class="sel-chevron" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  function selHTML({ id, name, value, options, change, label, disabled, cls = '' }) {
    const opts = options.map((o) => (typeof o === 'object' ? o : { value: String(o), label: String(o) }));
    const cur = opts.find((o) => String(o.value) === String(value)) || opts[0];
    return `<button type="button" class="sel ${cls}"${id ? ` id="${id}"` : ''} role="combobox" aria-haspopup="listbox" aria-expanded="false" aria-label="${esc(label)}" data-opts="${esc(JSON.stringify(opts))}" data-value="${esc(cur.value)}"${name ? ` data-name="${name}"` : ''}${change ? ` data-selchange="${change}"` : ''}${disabled ? ' disabled' : ''}><span class="sel-value">${esc(cur.label)}</span>${CHEV}</button>`;
  }
  const selBox = { trig: null, el: null, opts: [], active: -1, typed: { t: '', at: 0 } };
  function selClose(focus) {
    const { el, trig } = selBox; if (!el) return;
    el.removeAttribute('data-shown'); trig && trig.setAttribute('aria-expanded', 'false'); trig && trig.removeAttribute('data-open');
    setTimeout(() => el.remove(), 300);
    if (focus && trig) trig.focus();
    selBox.el = null; selBox.trig = null;
  }
  function selPaint() {
    const { el, active } = selBox; if (!el) return;
    el.querySelectorAll('.sel-option').forEach((o, i) => { if (i === active) o.setAttribute('data-active', ''); else o.removeAttribute('data-active'); });
    const a = el.querySelector(`[data-index="${active}"]`); if (a) a.scrollIntoView({ block: 'nearest' });
    selBox.trig && selBox.trig.setAttribute('aria-activedescendant', `selopt-${active}`);
  }
  function selOpen(trig) {
    if (selBox.trig === trig) { selClose(); return; }
    selClose();
    const opts = JSON.parse(trig.getAttribute('data-opts')); const val = trig.getAttribute('data-value');
    const el = document.createElement('div'); el.className = 'sel-float';
    el.innerHTML = `<ul role="listbox" id="sel-list" class="sel-list" aria-label="${esc(trig.getAttribute('aria-label') || '')}">${opts.map((o, i) => `<li role="option" id="selopt-${i}" class="sel-option" data-index="${i}" aria-selected="${String(o.value) === val}"><span class="sel-text">${esc(o.label)}</span><svg class="sel-check" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg></li>`).join('')}</ul>`;
    const r = trig.getBoundingClientRect(); const below = innerHeight - r.bottom; const top = below < 240 && r.top > below;
    Object.assign(el.style, { position: 'fixed', zIndex: 70, left: Math.max(8, r.left) + 'px', minWidth: r.width + 'px', maxHeight: Math.max(160, Math.min(340, (top ? r.top : below) - 16)) + 'px', transformOrigin: top ? 'bottom left' : 'top left' });
    if (top) { el.style.bottom = innerHeight - r.top + 6 + 'px'; el.dataset.side = 'top'; } else el.style.top = r.bottom + 6 + 'px';
    document.body.appendChild(el);
    Object.assign(selBox, { trig, el, opts, active: Math.max(0, opts.findIndex((o) => String(o.value) === val)) });
    trig.setAttribute('aria-expanded', 'true'); trig.setAttribute('data-open', ''); trig.setAttribute('aria-controls', 'sel-list');
    el.addEventListener('pointermove', (e) => { const o = e.target.closest('.sel-option'); if (o) { selBox.active = Number(o.dataset.index); selPaint(); } });
    el.addEventListener('click', (e) => { const o = e.target.closest('.sel-option'); if (o) selPick(Number(o.dataset.index)); });
    selPaint();
    requestAnimationFrame(() => requestAnimationFrame(() => el.setAttribute('data-shown', '')));
  }
  function selPick(i, byKey) {
    const { trig, opts } = selBox; const o = opts[i]; if (!trig || !o) return;
    trig.setAttribute('data-value', o.value); trig.querySelector('.sel-value').textContent = o.label;
    selClose(byKey);
    if (!byKey) trig.blur();
    const ch = trig.getAttribute('data-selchange');
    if (ch && CH[ch]) CH[ch]({ value: String(o.value), name: trig.getAttribute('data-name') });
  }
  document.addEventListener('pointerdown', (e) => { if (selBox.el && !selBox.el.contains(e.target) && !selBox.trig.contains(e.target)) selClose(); }, true);
  addEventListener('resize', () => selClose()); document.addEventListener('scroll', (e) => { if (selBox.el && !selBox.el.contains(e.target)) selClose(); }, true);
  document.addEventListener('keydown', (e) => {
    const trig = e.target.closest && e.target.closest('.sel'); if (!trig || trig.disabled) return;
    const open = selBox.trig === trig; const n = open ? selBox.opts.length : 0;
    if (!open) { if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); e.stopPropagation(); selOpen(trig); } return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); selBox.active = (selBox.active + (e.key === 'ArrowDown' ? 1 : -1) + n) % n; selPaint(); }
    else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); selBox.active = e.key === 'Home' ? 0 : n - 1; selPaint(); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); selPick(selBox.active, true); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); selClose(true); }
    else if (e.key === 'Tab') selClose();
    else if (e.key.length === 1) { const t = Date.now(); selBox.typed = { t: (t - selBox.typed.at < 700 ? selBox.typed.t : '') + e.key, at: t }; const hit = selBox.opts.findIndex((o) => o.label.includes(selBox.typed.t)); if (hit >= 0) { selBox.active = hit; selPaint(); } }
  }, true);

  /* 화면 ID 표시(W-03·A-02 등) — 글자 부분에서만 찾아 감싸고, 끄면 CSS 로 완전히 숨긴다. 앞의 ' · ' 도 같이 숨긴다.
     속성(href·data-to 등)은 건드리지 않는다 */
  const ID_RE = /(\s?·\s)?\b([WA]-\d{2})\b/g;
  const wrapIds = (h) => h.replace(/>([^<]+)</g, (m, t) => '>' + t.replace(ID_RE, (x, sep, id) => `<span class="pid">${sep || ''}${id}</span>`) + '<');

  /* ───────── 공통 틀 ───────── */
  function headHTML(r) {
    if (r === 'login') return `<span class="brand"><span class="brand-mark">T</span><span><span class="brand-name">한국어능력시험 AI 시범 검증</span><br><span class="brand-sub">시연 화면 · 모의 값</span></span></span><span class="head-gap"></span><span class="badge-sec">보안등급 내부 · 2차 인증 대상</span>`;
    const entry = r === 'home' || r === 'DS' ? null : page(r).entry;
    const roleOpts = Object.keys(D.ROLES).map((k) => `<option value="${k}"${k === S.role ? ' selected' : ''}>${D.ENTRIES[D.ROLES[k].entry].name} · ${k}</option>`).join('');
    return `
      <a class="brand" href="#/" style="text-decoration:none;color:inherit" aria-label="시연 입구로">
        <span class="brand-mark">T</span>
        <span><span class="brand-name">한국어능력시험 AI 시범 검증</span><br><span class="brand-sub">시연 화면 · 모의 값</span></span>
      </a>
      <nav class="seg entry-switch" aria-label="입구">
        <a href="#/" data-act="entry" data-entry="portal" class="${entry === 'portal' ? 'on' : ''}">위원 포털</a>
        <a href="#/" data-act="entry" data-entry="platform" class="${entry === 'platform' ? 'on' : ''}">통합 업무 플랫폼</a>
      </nav>
      <span class="head-gap"></span>
      <button type="button" class="btn btn-quiet btn-sm tour-open" data-act="tourStart" aria-label="사용법 안내 처음부터 보기"><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.2" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M6.4 6.3a1.7 1.7 0 113 1c-.6.4-1.4.8-1.4 1.7M8 11.2v.2" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>사용법 안내</button>
      <a class="btn ${r === 'DS' ? 'btn-on' : 'btn-quiet'} btn-sm ds-open" href="#/DS" aria-label="디자인시스템 열기, 색 팔레트로 색 바꿔 보기"${r === 'DS' ? ' aria-current="page"' : ''}><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 2a6 6 0 100 12c.9 0 1.4-.6 1.2-1.3-.3-.8.2-1.7 1.1-1.7H12a2 2 0 002-2C14 4.7 11.3 2 8 2z" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><circle cx="5" cy="7.4" r=".9" fill="currentColor"/><circle cx="7.6" cy="5" r=".9" fill="currentColor"/><circle cx="10.6" cy="6" r=".9" fill="currentColor"/></svg>디자인시스템</a>
      <span class="badge-sec" title="실제 업무에서는 역할별 권한과 2차 인증으로 들어옵니다">보안등급 내부 · 2차 인증 대상</span>
      <span class="who small muted">${esc(S.auth.id)}님</span><button type="button" class="btn btn-quiet btn-sm" data-act="logout">로그아웃</button>
      <label class="switch id-switch" title="화면마다 붙은 기획 ID(W-03 같은 것)를 보여 줘요"><input type="checkbox" data-change="showIds"${S.showIds ? ' checked' : ''}><span class="track"></span>화면 ID</label>
      ${C.roleSwitcher ? `<div class="role-pick"><span class="small muted">역할 바꾸기(시연용)</span>${selHTML({ id: 'rolesel', value: S.role, label: '역할 바꾸기', change: 'role', options: Object.keys(D.ROLES).map((k) => ({ value: k, label: `${D.ENTRIES[D.ROLES[k].entry].name} · ${k}` })) })}</div>` : ''}`;
  }
  function sideHTML(r) {
    const entry = r === 'home' ? D.ROLES[S.role].entry : page(r).entry;
    const links = D.PAGES.filter((p) => p.entry === entry && (!p.adminOnly || p.roles.includes(S.role))).map((p) =>
      `<a class="navlink ${p.id === r ? 'on' : ''} ${p.roles.includes(S.role) ? 'mine' : ''}" href="#/${p.id}" title="${p.roles.includes(S.role) ? '지금 역할의 화면' : p.roles.join('·') + ' 화면'}"><span class="nid">${p.id}</span>${p.title}<span class="dot"></span></a>`).join('');
    return `
      <div class="side-title">${D.ENTRIES[entry].name}</div>
      <div class="side-links" data-sig="${entry}:${D.PAGES.filter((p) => p.entry === entry && (!p.adminOnly || p.roles.includes(S.role))).map((p) => p.id).join(',')}">${SEG_LAYER}${links}</div>
      <div class="side-foot">
        <p class="side-note">점이 붙은 화면이 지금 역할(${esc(S.role)})의 화면이에요.</p>
        <label class="switch"><input type="checkbox" data-change="tags"${S.tags ? ' checked' : ''}><span class="track"></span>제품 꼬리표</label>
        <label class="switch"><input type="checkbox" data-change="caption"${S.caption ? ' checked' : ''}><span class="track"></span>장면 자막</label>
        <button class="btn btn-quiet btn-sm" data-act="reset">${ICON.reset}처음부터 다시</button>
      </div>`;
  }
  function pageHead(p, desc, actions = '') {
    return `<div class="page-head">
      <div><div class="eyebrow">${D.ENTRIES[p.entry].name} · ${p.id}${S.caption && p.scene != null ? `<span class="scene">장면 ${p.scene}</span>` : ''}${mock('화면 예시 · 모의 값')}</div>
      <h1>${p.title}</h1>${desc ? `<p class="desc">${desc}</p>` : ''}</div>
      <div class="actions">${actions}</div></div>`;
  }
  function viewOnly(p) {
    if (can(p.id)) return '';
    const r = p.roles[0];
    return `<div class="view-only anim">${ICON.lock}<span>${p.roles.join('·')} 화면이에요. 지금 역할(${esc(S.role)})로는 볼 수만 있어요.</span><button class="btn btn-sub btn-sm" data-act="role" data-role="${r}">${ICON.swap}${j(r, '로')} 바꾸기</button></div>`;
  }
  function itemStepIndex(id) {
    if (!S.cond && !S.genAt) return { now: 0, meta: '출제조건을 기다려요' };
    if (S.genAt) { const p = genProgress(); return { now: p < 0.5 ? 1 : 2, meta: `생성·검증 ${Math.round(p * 100)}%` }; }
    const st = (S.items[id] || {}).stage;
    const m = { review: 3, revise: 3, judge: 3, approve: 4, transfer: 5, done: 6, discarded: 3 }[st] ?? 3;
    return { now: m, meta: `${id} · ${STAGE[st] ? STAGE[st][1] : ''}` };
  }
  function scoreStepIndex(id) {
    const st = S.answers[id].stage; return { now: { ai: 2, assigned: 3, third: 3, final: 5 }[st], meta: `${id} · ${ASTAGE[st][1]}` };
  }
  /* 단계 표시 — 아틀라스 352 단계 카운터(지금 숫자는 크게, 전체 수는 작고 흐리게, 아래 얇은 진행 바)와
     36 단계 표시(이름 붙은 단계, 끝낸 단계는 체크, 지금 단계는 빛 테두리)를 순수 JS로 옮김.
     숫자는 바뀔 때 굴러가고(rollNums), 막대·연결선은 지금 길이에서 이어서 차오르거나 줄어든다 */
  const CHECK = '<svg class="stp-check" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-6.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function stepsHTML(labels, info) {
    const n = labels.length; const now = Math.max(0, Math.min(n, info.now)); const all = now >= n;
    const cur = Math.min(now + 1, n);
    return `<div class="stepbox${all ? ' all' : ''}" data-key="stepbox-${n}">
      <div class="sc">
        <div class="sc-top"><span class="sc-wrap"><span class="sc-num" data-n="${cur}">${cur}</span></span><span class="sc-total">/ ${n}</span>
          <span class="sc-name">${esc(all ? '모든 단계를 마쳤어요' : labels[now])}</span><span class="sc-done">완료</span></div>
        <div class="sc-bar" role="progressbar" aria-valuenow="${all ? n : cur}" aria-valuemin="1" aria-valuemax="${n}" aria-label="진행 단계 ${all ? n : cur} / ${n}">${labels.map((_, i) => `<span><i class="${i <= now ? 'on' : ''}"></i></span>`).join('')}</div>
      </div>
      <ol class="stp" aria-label="단계">${labels.map((l, i) => {
        const cls = i < now ? 'done' : i === now ? 'now' : '';
        return `<li class="${cls}"${i === now ? ' aria-current="step"' : ''}>${i ? `<span class="stp-line" aria-hidden="true"><i></i></span>` : ''}<span class="stp-dot">${CHECK}<span class="stp-n">${i + 1}</span></span><span class="stp-label">${l}</span></li>`;
      }).join('')}</ol>
      <span class="step-meta">${esc(info.meta)}</span>
    </div>`;
  }
  /* 단계 숫자 굴리기 — 앞으로 가면 아래에서 올라오고, 뒤로 가면(반려 등) 위에서 내려온다 */
  const numPrev = new WeakMap();
  function rollNums() {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.querySelectorAll('.sc-num').forEach((el) => {
      const v = Number(el.dataset.n); const p = numPrev.get(el); numPrev.set(el, v);
      if (p == null || p === v || reduced) return;
      const up = v > p;
      const box = el.closest('.stepbox'); if (box && !up) { box.classList.add('back'); clearTimeout(box._bt); box._bt = setTimeout(() => box.classList.remove('back'), 800); }
      el.animate([{ transform: `translateY(${up ? 70 : -70}%)`, opacity: 0, filter: 'blur(2px)' }, { transform: 'none', opacity: 1, filter: 'blur(0)' }], { duration: 420, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
    });
  }
  function historyHTML(refs, title = '처리 이력') {
    const rows = S.log.filter((l) => refs.includes(l.ref)).slice().sort((a, b) => b.t - a.t);
    // 기본 접기 태그(details)는 닫는 순간 내용을 바로 숨겨 전환이 돌지 않는다 — 상태를 따로 두고 클래스로 접고 편다
    const key = 'hist-' + refs.join('-'); const open = !!(S.histOpen && S.histOpen[key]);
    return `<section class="history panel${open ? ' open' : ''}" data-key="${key}">
      <button type="button" class="hsum" data-act="hist" data-k="${key}" aria-expanded="${open}"><span class="arr" aria-hidden="true"></span>${title}<span class="muted small" style="font-weight:400">${rows.length}건 · 사람과 AI가 한 일, 처리한 층</span></button>
      <div class="hbody"${open ? '' : ' inert'}><div>${logList(rows)}</div></div></section>`;
  }
  function logList(rows) {
    if (!rows.length) return `<div class="empty"><p class="es">아직 기록이 없어요</p></div>`;
    return `<ul class="log">${rows.map((l) => {
      const f = D.FUNCS[l.fn] || { layer: 1, tag: '' }; const ai = l.who === 'AI' || l.who === '시스템';
      return `<li><span class="lt">${fmtT(l.t)}</span><span class="lw ${ai ? 'ai' : ''}">${esc(l.who)}</span><span>${esc(l.act)}</span>
        <span class="lf"><span class="fn">${esc(l.fn)}</span><span class="layer l${f.layer}">${D.LAYERS[f.layer]}</span>${f.tag ? tag(f.tag) : ''}</span></li>`;
    }).join('')}</ul>`;
  }

  /* ───────── 화면들 ───────── */
  const V = {};

  V.home = () => `
    <div class="landing"><div class="landing-in page-enter">
      <div class="eyebrow muted small" style="display:flex;gap:8px;align-items:center">시연 입구 ${mock('화면 예시 · 모의 값')}</div>
      <h1 style="margin-top:6px">출제부터 채점까지, 업무 화면 하나로</h1>
      <p class="lead">입구를 고르고 역할을 바꿔 가며 문항 하나·답안 하나가 끝까지 넘어가는 모습을 직접 눌러 보세요. 로그인은 없고, 진행 상태는 이 브라우저에만 남아요.</p>
      <div class="entries">
        ${['portal', 'platform'].map((e) => {
          const roles = Object.keys(D.ROLES).filter((k) => D.ROLES[k].entry === e);
          return `<div class="entry panel"><h2>${D.ENTRIES[e].name}</h2><p>${D.ENTRIES[e].desc}</p>
            <div class="role-list">${roles.map((k) => `<button class="btn ${k === S.role ? 'btn-on' : 'btn-sub'} btn-sm" data-act="role" data-role="${k}">${k}</button>`).join('')}</div>
            <div><button class="btn btn-quiet" data-act="role" data-role="${roles[0]}">${D.ENTRIES[e].name} 들어가기${ICON.arrow}</button></div></div>`;
        }).join('')}
      </div>
      <div class="flow-strip panel">
        <div class="sec-title" style="margin:0">출제 흐름</div>
        <ol>${['출제위원 · 조건 입력', 'AI 생성·사전검토', '출제위원 · 채택/수정 요청', '출제참가자 · 수정', '심사위원 · 검토', '출제위원장 · 승인', '운영자 · 이관 검수'].map((x) => `<li>${x}</li>`).join('')}</ol>
        <div class="sec-title" style="margin:6px 0 0">채점 흐름</div>
        <ol>${['AI 채점', '채점 책임자 · 확신도 배정', '채점위원 · 점수 입력', '점수 차이 2점 이상이면 제3 채점', '확정·표본 점검'].map((x) => `<li>${x}</li>`).join('')}</ol>
      </div>
      <div style="display:flex;gap:8px;margin-top:16px;align-items:center">
        <button class="btn btn-quiet btn-sm" data-act="reset">${ICON.reset}처음부터 다시</button>
        <span class="hint">오른쪽 ‘기획’ 버튼이나 스페이스바로 화면마다 기획 내용을 열고 닫아요</span>
      </div>
    </div></div>`;


  /* 가상 로그인 — 실제 인증 없이 흐름만. 아이디만 기억하고 비밀번호는 어디에도 남기지 않는다 */
  V.login = () => `
    <div class="landing login"><div class="login-card panel">
      <div class="eyebrow muted small" style="display:flex;gap:8px;align-items:center">시연용 로그인 ${mock('화면 예시 · 모의 값')}</div>
      <h1>시연 화면에 들어가기</h1>
      <p class="lead">실제 인증은 하지 않아요. 아무 값이나 넣으면 들어가요</p>
      <form id="loginForm" class="login-form" novalidate autocomplete="off">
        <label class="field"><span>아이디</span><input class="input" id="loginId" value="${esc(S.loginId || '')}" placeholder="예: topik01" autocomplete="off"></label>
        <label class="field"><span>비밀번호</span><input class="input" id="loginPw" type="password" placeholder="아무 값이나 넣어 주세요" autocomplete="new-password"></label>
        <div class="field"><span>들어갈 역할</span>${selHTML({ id: 'loginRole', value: S.role, label: '들어갈 역할', change: 'loginRole', options: Object.keys(D.ROLES).map((k) => ({ value: k, label: `${D.ENTRIES[D.ROLES[k].entry].name} · ${k}` })) })}</div>
        <p class="login-msg" id="loginMsg" role="alert" aria-live="polite"></p>
        <button type="submit" class="btn btn-main btn-lg login-btn">로그인</button>
      </form>
      <p class="hint">실제 업무에서는 역할별 권한과 2차 인증으로 들어와요. 비밀번호는 저장하지 않아요</p>
    </div></div>`;

  /* W-00 내 할 일 */
  V['W-00'] = (p) => {
    const todo = [];
    const items = (st) => D.ITEMS.filter((x) => (S.items[x.id] || {}).stage === st);
    const due = (d, late) => `<span class="due ${late ? 'late' : ''}">${late ? '기한 지남' : '기한 ' + d}</span>`;
    const R = S.role;
    if (R === '출제위원') {
      if (!S.cond && !S.genAt) todo.push({ t: '토픽기초 읽기 문항 출제조건 입력', s: '1차 출제 묶음 · 생성 수 5개', go: 'W-01', d: '12-27' });
      if (S.genAt) todo.push({ t: 'AI가 문항을 만드는 중', s: '생성 → 규칙 검증 → 유사도 순으로 진행', go: 'W-02', d: '진행 중' });
      const rv = items('review'); if (rv.length) todo.push({ t: `AI 생성 문항 검토 ${rv.length}건`, s: rv.map((x) => x.id).join(' · '), go: 'W-03', d: '12-28' });
    }
    if (R === '출제참가자') { const rv = items('revise'); if (rv.length) todo.push({ t: `수정 요청 문항 ${rv.length}건`, s: rv.map((x) => x.id + (S.items[x.id].rejected ? '(반려)' : '')).join(' · '), go: 'W-05', d: '12-29' }); }
    if (R === '심사위원') { const rv = items('judge'); if (rv.length) todo.push({ t: `심사 대기 문항 ${rv.length}건`, s: rv.map((x) => x.id).join(' · '), go: 'W-03', d: '12-30' }); }
    if (R === '출제위원장') { const rv = items('approve'); if (rv.length) todo.push({ t: `위원회 승인 대기 ${rv.length}건`, s: rv.map((x) => x.id).join(' · '), go: 'W-06', d: '12-31', late: S.expired }); }
    if (R === '채점위원') {
      const w = D.WRITING.filter((a) => ['assigned', 'third'].includes(S.answers[a.id].stage));
      const sp = D.SPEAKING.filter((a) => ['assigned', 'third'].includes(S.answers[a.id].stage));
      if (w.length) todo.push({ t: `쓰기 1번 배정 답안 ${w.length}건`, s: w.map((a) => a.id + (S.answers[a.id].stage === 'third' ? '(제3 채점)' : '')).join(' · '), go: 'W-11', d: '01-03' });
      if (sp.length) todo.push({ t: `말하기 1번 배정 답안 ${sp.length}건`, s: sp.map((a) => a.id + (S.answers[a.id].stage === 'third' ? '(제3 채점)' : '')).join(' · '), go: 'W-12', d: '01-03' });
    }
    const emptyMsg = {
      '출제위원': ['지금은 할 일이 없어요', '맡긴 문항이 다음 단계로 넘어갔어요. 처리 이력에서 흐름을 볼 수 있어요.'],
      '출제참가자': ['수정 요청이 없어요', '출제위원이 ‘수정 요청’을 누르면 여기에 떠요.'],
      '심사위원': ['심사할 문항이 없어요', '출제위원이 채택하거나 수정을 마친 문항이 여기에 떠요.'],
      '출제위원장': ['승인할 문항이 없어요', '심사위원이 ‘적합’으로 넘긴 문항이 여기에 떠요.'],
      '채점위원': ['배정된 답안이 없어요', '채점 책임자가 확신도 낮음·경계 답안을 배정하면 여기에 떠요.'],
    }[R] || ['이 역할은 위원 포털을 쓰지 않아요', '통합 업무 플랫폼에서 일해요.'];
    return `${pageHead(p, `${esc(D.ROLES[R] ? D.ROLES[R].who : '')}님의 할 일이에요. 누르면 바로 그 업무 화면으로 가요.`)}
      ${viewOnly(p)}
      ${S.expired && R === '출제위원장' ? `<div class="note-line anim" style="margin-bottom:12px;background:var(--alert-tint);color:var(--alert)">승인 기한이 지난 문항이 있어요. 기한이 지나면 운영자에게도 알림이 가요.</div>` : ''}
      <div class="panel">${todo.length ? `<ul class="todo">${todo.map((t, i) => `<li class="anim" data-key="todo-${i}-${t.go}"><div><div class="tt">${esc(t.t)}</div><div class="ts">${esc(t.s)}</div></div>${due(t.d, t.late)}<button class="btn btn-main btn-sm" data-act="nav" data-to="${t.go}">열기${ICON.arrow}</button></li>`).join('')}</ul>`
        : `<div class="empty"><p class="et">${emptyMsg[0]}</p><p class="es">${emptyMsg[1]}</p><button class="btn btn-quiet btn-sm" data-act="nav" data-to="${R === '채점위원' ? 'A-03' : 'A-08'}">${R === '채점위원' ? '채점 배정 현황 보기' : '처리 이력 보기'}${ICON.arrow}</button></div>`}</div>
      <p class="hint" style="margin-top:12px">실제 업무에서는 역할별 권한과 2차 인증으로 들어와요. 시연에서는 머리의 ‘역할 바꾸기’로 바꿔요.</p>`;
  };

  /* W-01 출제조건 입력 */
  V['W-01'] = (p) => {
    const c = S.cond || { ...{ area: '읽기', type: '빈칸 채우기(장소)', level: '하', element: '어휘(장소)', topic: '일상(장소)', vocab: D.COND.vocab[0], count: 5 }, ...(S.condDraft || {}) };
    const sel = (k, label) => `<div class="field"><span>${label}</span>${selHTML({ name: k, value: c[k], label, change: 'cond', options: D.COND[k], disabled: !!(S.cond || S.genAt) })}</div>`;
    const locked = !!(S.cond || S.genAt);
    return `${pageHead(p, '조건을 정하고 생성을 맡기면 AI가 문항을 만들고 사전검토까지 해요.')}
      ${stepsHTML(D.ITEM_STEPS, itemStepIndex(S.sel.item))}${viewOnly(p)}
      <div class="cols cols-2-1">
        <div class="panel panel-pad" id="condform">
          <div class="sec-title">출제조건 <span class="aside">선택지는 모의 값</span></div>
          <div class="form-grid">${sel('area', '영역')}${sel('type', '유형')}${sel('level', '난이도')}${sel('element', '평가요소')}${sel('topic', '소재')}${sel('vocab', '어휘 범위')}${sel('count', '생성 수')}</div>
          <div class="note-line" style="margin-top:14px">듣기 영역과 그림 보고 고르기 유형은 음성·그림을 사람이 만들어야 해서 ‘사람 작업 필요’로 표시돼요.</div>
          <div style="display:flex;gap:8px;margin-top:16px;justify-content:flex-end">
            ${locked ? `<button class="btn btn-main" data-act="nav" data-to="${S.genAt ? 'W-02' : 'W-03'}">${S.genAt ? '생성 진행 보기' : '생성 문항 검토하기'}${ICON.arrow}</button>`
              : `<button class="btn btn-main btn-lg" data-act="startGen" ${can(p.id) ? '' : 'disabled'}>이 조건으로 생성 시작${ICON.arrow}</button>`}
          </div>
        </div>
        <div class="panel panel-pad">
          <div class="sec-title">생성을 맡기면</div>
          <ul class="prog prog-steps">${GEN_STEPS.map((g, i) => `<li><span class="pi pn" aria-hidden="true">${i + 1}</span><div><div class="pt">${g.t}</div><div class="ps">${g.s}</div></div>${tag(D.FUNCS[g.fn].tag)}</li>`).join('')}</ul>
          <p class="hint" style="margin-top:8px">위원은 이 화면만 봐요. 뒤의 기능은 업무 화면이 차례로 불러요.</p>
        </div>
      </div>${historyHTML(['batch', 'prep'])}`;
  };

  /* W-02 생성 진행 */
  V['W-02'] = (p) => {
    const pr = S.genAt ? genProgress() : (S.cond ? 1 : 0);
    const cur = pr * GEN_STEPS.length;
    const made = cur < 1 ? 0 : cur < 2 ? Math.floor((cur - 1) * 5) : 5;
    if (!S.cond && !S.genAt) return `${pageHead(p)}${stepsHTML(D.ITEM_STEPS, itemStepIndex(S.sel.item))}<div class="panel"><div class="empty"><p class="et">아직 생성을 맡기지 않았어요</p><p class="es">출제조건을 정하면 여기에서 진행 상태를 볼 수 있어요.</p><button class="btn btn-main btn-sm" data-act="nav" data-to="W-01">출제조건 입력하기${ICON.arrow}</button></div></div>`;
    return `${pageHead(p, '화면을 떠나도 뒤에서 계속 돌아요. 끝나면 알림이 떠요.')}
      ${stepsHTML(D.ITEM_STEPS, itemStepIndex(S.sel.item))}
      <div class="cols cols-2-1">
        <div class="panel panel-pad">
          <div class="sec-title">진행 상태 <span class="aside">${Math.round(pr * 100)}%</span></div>
          <div class="bar" style="margin-bottom:8px"><i style="width:${pr * 100}%"></i></div>
          <ul class="prog">${GEN_STEPS.map((g, i) => { const cls = cur >= i + 1 ? 'done' : cur >= i ? 'run' : ''; return `<li class="${cls}" aria-label="${g.t} ${cls === 'done' ? '완료' : cls === 'run' ? '진행 중' : '대기'}"><span class="pi" aria-hidden="true"><span class="pnum">${i + 1}</span><span class="sparks" aria-hidden="true"><i style="--a:0deg"></i><i style="--a:72deg"></i><i style="--a:144deg"></i><i style="--a:216deg"></i><i style="--a:288deg"></i></span></span><div><div class="pt">${g.t}</div><div class="ps">${g.s}</div></div><span style="display:flex;gap:6px;align-items:center">${tag(D.FUNCS[g.fn].tag)}<span class="chip ${cls === 'done' ? 'pass' : cls === 'run' ? 'check' : 'wait'}">${cls === 'done' ? '완료' : cls === 'run' ? '진행 중' : '대기'}</span></span></li>`; }).join('')}</ul>
        </div>
        <div class="panel panel-pad">
          <div class="sec-title">완료 건수</div>
          <div class="stat" style="border:0;padding:0"><div class="val">${S.genAt ? made : 5}<small>/ 5개</small></div></div>
          <hr class="divider">
          <dl class="kv"><dt>영역</dt><dd>${esc(S.cond.area)}</dd><dt>유형</dt><dd>${esc(S.cond.type)}</dd><dt>난이도</dt><dd>${esc(S.cond.level)}</dd><dt>어휘 범위</dt><dd>${esc(S.cond.vocab)}</dd></dl>
          <div style="margin-top:16px"><button class="btn btn-main" data-act="nav" data-to="W-03" ${S.genAt ? 'disabled' : ''}>생성 문항 검토하기${ICON.arrow}</button></div>
        </div>
      </div>${historyHTML(['batch'])}`;
  };

  /* W-03 문항 검토 */
  function itemPanel(id) {
    const v = itemView(id), b = ITEM[id];
    return `<div class="qbox"><div class="q-inst">${blank(D.INST)}</div><div class="q-stem">${v.stem}</div>
      <div class="q-opts">${v.opts.map((o, i) => `<div class="q-opt ${i === b.ans ? 'ans' : ''}">${NUM[i]} ${o}</div>`).join('')}</div>
      <p class="hint" style="margin-top:10px">정답 ${NUM[b.ans]} · 빨간 밑줄은 규칙에 걸린 낱말이에요. 수정을 적용하면 고친 낱말이 파란 밑줄로 바뀌어요</p></div>`;
  }
  function rulesPanel(id) {
    const r = rulesOf(id), sm = simOf(id);
    return `<div class="sec-title">AI 사전검토 ${tag('규칙 검증 · WEA Ont')}</div>
      <ul class="rules">${Object.keys(D.RULE_NAMES).map((k) => `<li data-key="r-${k}"><span class="rn">${D.RULE_NAMES[k]}</span>${chipV(r[k].v)}<span class="rw">${esc(r[k].why)} <span class="rref">· 근거 ${esc(r[k].ref)}</span></span></li>`).join('')}
      <li data-key="r-sim"><span class="rn">유사도</span><span class="chip ${SIMV[sm.verdict][0]}">${SIMV[sm.verdict][1]}</span><span class="rw">의미 ${sm.sem.toFixed(2)} · 표면 ${sm.surf.toFixed(2)}</span></li></ul>
      <hr class="divider"><dl class="kv"><dt>예측 난이도</dt><dd>${ITEM[id].diff} <span class="muted small">(조건: ${esc((S.cond || {}).level || '하')})</span></dd></dl>`;
  }
  V['W-03'] = (p) => {
    if (!D.ITEMS.some((x) => S.items[x.id] && S.items[x.id].stage !== 'gen')) return `${pageHead(p)}${stepsHTML(D.ITEM_STEPS, itemStepIndex(S.sel.item))}<div class="panel"><div class="empty"><p class="et">검토할 문항이 아직 없어요</p><p class="es">${S.genAt ? 'AI가 문항을 만드는 중이에요.' : '출제조건을 입력하고 생성을 맡기면 문항이 여기에 떠요.'}</p><button class="btn btn-main btn-sm" data-act="nav" data-to="${S.genAt ? 'W-02' : 'W-01'}">${S.genAt ? '생성 진행 보기' : '출제조건 입력하기'}${ICON.arrow}</button></div></div>`;
    const id = S.sel.item, st = S.items[id], judge = S.role === '심사위원';
    const mine = (judge && st.stage === 'judge') || (S.role === '출제위원' && st.stage === 'review');
    const idx = D.ITEMS.findIndex((x) => x.id === id);
    let decide;
    if (judge) decide = `<button class="btn btn-main" data-act="judge" data-ok="1" ${mine ? '' : 'disabled'}>${ICON.check}적합 · 승인 요청</button><button class="btn btn-alert" data-act="judge" data-ok="0" ${mine ? '' : 'disabled'}>부적합 · 수정 요청</button>`;
    else decide = `<button class="btn btn-main" data-act="decide" data-d="adopt" ${mine ? '' : 'disabled'}>${ICON.check}채택</button><button class="btn btn-sub" data-act="decide" data-d="revise" ${mine ? '' : 'disabled'}>${ICON.edit}수정 요청</button><button class="btn btn-alert" data-act="decide" data-d="discard" ${mine ? '' : 'disabled'}>${ICON.x}폐기</button>`;
    const note = mine ? (judge ? '심사 의견을 남겨 주세요' : '채택·수정 요청·폐기 중 하나를 골라 주세요') : `지금 ${STAGE[st.stage][1]} 단계라 ${esc(S.role)} 결정은 필요 없어요`;
    return `${pageHead(p, judge ? 'AI 판정과 출제위원 결정을 함께 보고 심사 의견을 남겨요.' : '규칙 단위 판정과 근거를 보고 문항마다 결정해요.', `<button class="btn btn-quiet btn-sm" data-act="nav" data-to="W-04">유사 문항 비교${ICON.arrow}</button>`)}
      ${stepsHTML(D.ITEM_STEPS, itemStepIndex(id))}${viewOnly(p)}
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:12px"><span class="small muted">생성 문항 ${idx + 1} / ${D.ITEMS.length}</span>
        <div class="pager">${D.ITEMS.map((x) => { const s2 = S.items[x.id]; const w = s2.stage === 'gen' ? 'pass' : worst(x.id); return `<button class="${x.id === id ? 'on' : ''} st-${w}" data-act="pickItem" data-id="${x.id}" title="${STAGE[s2.stage][1]}"><span class="pd"></span>${x.id}</button>`; }).join('')}</div>
        <span style="margin-left:auto">${stageChip(st.stage)}</span></div>
      <div class="panel">
        <div class="cols cols-3" style="gap:0">
          <div class="panel-pad" style="border-right:1px solid var(--line)"><div class="sec-title">출제조건</div>
            <dl class="kv" style="grid-template-columns:58px 1fr">${S.cond ? Object.entries({ 영역: S.cond.area, 유형: S.cond.type, 난이도: S.cond.level, 평가요소: S.cond.element, 소재: S.cond.topic, 어휘: S.cond.vocab }).map(([k, v]) => `<dt>${k}</dt><dd>${esc(v)}</dd>`).join('') : ''}</dl>
            ${st.dec1 ? `<hr class="divider"><div class="small muted">출제위원 결정</div><div style="margin-top:4px">${esc(st.dec1)}</div>` : ''}
            ${st.rejected ? `<hr class="divider"><div class="small" style="color:var(--alert)">위원장 반려 ${st.rejected}회 · ${esc(st.rejectNote || '')}</div>` : ''}
          </div>
          <div style="border-right:1px solid var(--line)">${itemPanel(id)}</div>
          <div class="panel-pad">${rulesPanel(id)}</div>
        </div>
        <div class="decide"><span class="state">${note}</span><span class="gap"></span>
          <button class="btn btn-quiet btn-sm" data-act="stepItem" data-dir="-1" aria-label="이전 문항">${ICON.back}</button><button class="btn btn-quiet btn-sm" data-act="stepItem" data-dir="1" aria-label="다음 문항">${ICON.arrow}</button>
          ${decide}</div>
      </div>${historyHTML([id])}`;
  };

  /* W-04 유사 문항 비교 */
  V['W-04'] = (p) => {
    if (!D.ITEMS.some((x) => S.items[x.id] && S.items[x.id].stage !== 'gen')) return `${pageHead(p)}<div class="panel"><div class="empty"><p class="et">비교할 문항이 아직 없어요</p><p class="es">생성이 끝나면 유사도를 함께 보여 줘요.</p><button class="btn btn-main btn-sm" data-act="nav" data-to="W-01">출제조건 입력하기${ICON.arrow}</button></div></div>`;
    const id = S.sel.item, b = ITEM[id], sm = simOf(id), st = S.items[id];
    const mine = S.role === '출제위원' && st.stage === 'review';
    const row = (lab, v, th) => `<div class="score-row"><span class="muted">${lab}</span><div class="bar"><i style="width:${v * 100}%"></i></div><b>${v.toFixed(2)}</b></div>`;
    const sv = (k, l) => `<span class="chip ${sm.struct[k] ? 'check' : 'pass'}">${l} ${sm.struct[k] ? '같음' : '다름'}</span>`;
    const past = b.sim.past;
    return `${pageHead(p, '생성 문항과 비교 문항을 나란히 보고 겹치는 정도를 판단해요.', `<button class="btn btn-quiet btn-sm" data-act="nav" data-to="W-03">${ICON.back}문항 검토로</button>`)}
      ${stepsHTML(D.ITEM_STEPS, itemStepIndex(id))}${viewOnly(p)}
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:12px"><span class="small muted">유사도가 높은 순</span>
        <div class="pager">${D.ITEMS.slice().sort((x, y) => simOf(y.id).sem - simOf(x.id).sem).map((x) => `<button class="${x.id === id ? 'on' : ''} st-${SIMV[simOf(x.id).verdict][0]}" data-act="pickItem" data-id="${x.id}"><span class="pd"></span>${x.id} ${SIMV[simOf(x.id).verdict][1]}</button>`).join('')}</div></div>
      <div class="panel">
        <div class="cmp">
          <div><div class="cmp-h">생성 문항 ${id} ${stageChip(st.stage)}</div>${itemPanel(id).replace('class="qbox"', 'class="qbox" style="padding:0"')}</div>
          <div><div class="cmp-h">${esc(past.label)}</div><div class="qbox" style="padding:0"><div class="q-inst">${blank(D.INST)}</div><div class="q-stem">${blank(esc(past.stem))}</div><div class="q-opts">${past.opts.map((o, i) => `<div class="q-opt ${i === past.ans ? 'ans' : ''}">${NUM[i]} ${esc(o)}</div>`).join('')}</div><p class="hint" style="margin-top:10px">비교용으로 새로 쓴 모의 문항이에요.</p></div></div>
        </div>
        <div class="panel-pad" style="border-top:1px solid var(--line)">
          <div class="cols cols-2">
            <div><div class="sec-title">점수 ${tag('유사도 계산 · WEA Flow 검색')}</div>${row('의미', sm.sem)}${row('표면', sm.surf)}
              ${C.similarity.structureAsScore ? row('구조', [sm.struct.type, sm.struct.ansPos, sm.struct.topic].filter(Boolean).length / 3) : ''}
              <p class="hint">중복 ${C.similarity.dupAt} 이상 · 유사 ${C.similarity.similarAt} 이상(가정)</p></div>
            <div><div class="sec-title">구조 일치</div><div style="display:flex;gap:6px;flex-wrap:wrap">${sv('type', '유형')}${sv('ansPos', '정답 위치')}${sv('topic', '소재')}</div>
              <div class="sec-title" style="margin-top:16px">판정</div><span class="chip ${SIMV[sm.verdict][0]}" style="font-size:13px;padding:3px 12px">${SIMV[sm.verdict][1]}</span>
              <span class="hint" style="margin-left:8px">${sm.verdict === 'dup' ? '폐기를 권해요' : sm.verdict === 'similar' ? '문장 틀을 바꾸는 수정을 권해요' : '그대로 검토를 이어가도 돼요'}</span></div>
          </div>
        </div>
        <div class="decide"><span class="state">${mine ? '판정을 보고 결정해 주세요' : `지금 ${STAGE[st.stage][1]} 단계예요`}</span><span class="gap"></span>
          <button class="btn btn-quiet" data-act="nav" data-to="W-03" ${mine ? '' : 'disabled'}>신규로 두고 검토 계속</button>
          <button class="btn btn-sub" data-act="decide" data-d="revise" ${mine ? '' : 'disabled'}>${ICON.edit}수정 요청</button>
          <button class="btn btn-alert" data-act="decide" data-d="discard" ${mine ? '' : 'disabled'}>${ICON.x}폐기</button></div>
      </div>${historyHTML([id])}`;
  };

  /* W-05 문항 수정 */
  V['W-05'] = (p) => {
    const list = D.ITEMS.filter((x) => (S.items[x.id] || {}).stage === 'revise');
    if (!list.length) return `${pageHead(p)}${stepsHTML(D.ITEM_STEPS, itemStepIndex(S.sel.item))}${viewOnly(p)}<div class="panel"><div class="empty"><p class="et">수정 요청받은 문항이 없어요</p><p class="es">출제위원이 문항 검토에서 ‘수정 요청’을 누르면 여기에 떠요.</p><button class="btn btn-quiet btn-sm" data-act="nav" data-to="W-03">문항 검토 보기${ICON.arrow}</button></div></div>`;
    const id = list.some((x) => x.id === S.sel.item) ? S.sel.item : list[0].id;
    const b = ITEM[id], st = S.items[id], mine = can(p.id);
    const running = !!st.verifyAt;
    const ready = st.verified && !running;
    return `${pageHead(p, '수정 제안을 적용하고 다시 검증해요. 통과하면 심사위원에게 넘어가요.')}
      ${stepsHTML(D.ITEM_STEPS, itemStepIndex(id))}${viewOnly(p)}
      <div class="cols cols-1-2">
        <div class="panel"><div class="panel-pad" style="padding-bottom:6px"><div class="sec-title">수정 요청 문항</div></div>
          <table class="table"><tbody>${list.map((x) => `<tr tabindex="0" class="click ${x.id === id ? 'pick' : ''}" data-act="pickItem" data-id="${x.id}"><td><b>${x.id}</b></td><td>${S.items[x.id].rejected ? '<span class="chip fail">반려됨</span>' : chipV(worst(x.id))}</td><td class="muted small">${esc(S.items[x.id].reqBy || '출제위원')}</td></tr>`).join('')}</tbody></table>
          ${st.rejected ? `<div class="panel-pad"><div class="note-line" style="background:var(--alert-tint);color:var(--alert)">위원장 반려 사유: ${esc(st.rejectNote)}</div></div>` : ''}
        </div>
        <div class="panel">
          <div class="panel-pad">
            <div class="sec-title">수정 제안 ${tag('규칙 검증 · WEA Ont / 재생성 · WEA Agent')}</div>
            ${b.suggestions.length ? `<ul class="rules">${b.suggestions.map((sg, i) => { const on = (st.applied || []).includes(i); return `<li data-key="sg-${id}-${i}"><span class="rn">${D.RULE_NAMES[sg.rule] || '유사도'} · ‘${esc(sg.from)}’ → ‘${esc(sg.to)}’</span><button class="btn ${on ? 'btn-sub' : 'btn-main'} btn-sm" data-act="apply" data-i="${i}" ${mine && !running ? '' : 'disabled'}>${on ? '되돌리기' : '적용'}</button><span class="rw">${esc(sg.why)}</span></li>`; }).join('')}</ul>`
              : `<label class="field"><span>AI 수정 제안이 없는 문항이에요. 고친 내용을 적어 주세요</span><textarea class="input" id="freeNote" rows="2" placeholder="예: 선택지 ②를 다른 장소로 바꿈" ${mine ? '' : 'disabled'}>${esc(st.note || '')}</textarea></label>`}
          </div>
          <div style="border-top:1px solid var(--line)">${itemPanel(id)}</div>
          ${running || st.verified ? `<div class="panel-pad" style="border-top:1px solid var(--line)"><div class="sec-title">다시 검증 ${running ? '<span class="chip check">검증 중</span>' : chipV(worst(id))}</div>${running ? `<div class="bar"><i style="width:${Math.min(100, (now() - st.verifyAt) / 16)}%"></i></div>` : `<ul class="rules">${Object.keys(D.RULE_NAMES).map((k) => { const r = rulesOf(id)[k]; return `<li><span class="rn">${D.RULE_NAMES[k]}</span>${chipV(r.v)}</li>`; }).join('')}</ul>`}</div>` : ''}
          <div class="decide"><span class="state">${ready ? (worst(id) === 'fail' ? '아직 위반이 남았어요. 제안을 더 적용해 보세요' : '검토를 다시 요청할 수 있어요') : b.suggestions.length && !allApplied(id) ? '제안을 적용한 뒤 다시 검증해 주세요' : '다시 검증해 주세요'}</span><span class="gap"></span>
            <button class="btn btn-sub" data-act="verify" ${mine && !running ? '' : 'disabled'}>다시 검증</button>
            <button class="btn btn-main" data-act="resubmit" ${mine && ready && worst(id) !== 'fail' ? '' : 'disabled'}>검토 다시 요청${ICON.arrow}</button></div>
        </div>
      </div>${historyHTML([id])}`;
  };

  /* W-06 위원회 승인 */
  V['W-06'] = (p) => {
    const list = D.ITEMS.filter((x) => (S.items[x.id] || {}).stage === 'approve');
    const mine = can(p.id);
    const head = pageHead(p, '심사를 마친 문항을 묶음으로 승인하거나 반려해요.', `<button class="btn btn-quiet btn-sm" data-act="expire" ${mine ? '' : 'disabled'}>${S.expired ? '기한 되돌리기' : '기한이 지난 경우 보기'}</button>`);
    if (!list.length) return `${head}${stepsHTML(D.ITEM_STEPS, itemStepIndex(S.sel.item))}${viewOnly(p)}<div class="panel"><div class="empty"><p class="et">승인할 문항이 없어요</p><p class="es">심사위원이 ‘적합’으로 넘긴 문항이 여기에 모여요.</p><button class="btn btn-quiet btn-sm" data-act="nav" data-to="A-02">이관 검수 보기${ICON.arrow}</button></div></div>`;
    const id = list.some((x) => x.id === S.sel.item) ? S.sel.item : list[0].id;
    const st = S.items[id];
    return `${head}${stepsHTML(D.ITEM_STEPS, itemStepIndex(id))}${viewOnly(p)}
      ${S.expired ? `<div class="note-line anim" style="margin-bottom:12px;background:var(--alert-tint);color:var(--alert)">승인 기한(12-31)이 지났어요. 승인하지 않으면 이 묶음은 다음 회차로 넘어가요.</div>` : ''}
      <div class="cols cols-2-1">
        <div class="panel">
          <div class="panel-pad" style="padding-bottom:6px"><div class="sec-title">승인 대상 묶음 <span class="aside">${list.length}건</span></div></div>
          <table class="table"><thead><tr><th>문항</th><th>AI 판정</th><th>출제위원</th><th>심사위원</th><th>수정</th></tr></thead>
          <tbody>${list.map((x) => { const s2 = S.items[x.id]; return `<tr tabindex="0" class="click ${x.id === id ? 'pick' : ''}" data-act="pickItem" data-id="${x.id}"><td><b>${x.id}</b></td><td>${chipV(worst(x.id))}</td><td>${esc(s2.dec1 || '–')}</td><td>${esc(s2.dec2 || '–')}</td><td class="small muted">${(s2.applied || []).length ? `제안 ${(s2.applied || []).length}건 적용` : '없음'}</td></tr>`; }).join('')}</tbody></table>
          <div class="decide"><span class="state">${S.role === '출제위원장' ? '문항을 고르고 승인하거나 반려해 주세요' : '출제위원장만 승인할 수 있어요'}</span><span class="gap"></span>
            <button class="btn btn-alert" data-act="reject" ${mine ? '' : 'disabled'}>${ICON.x}${id} 반려</button>
            <button class="btn btn-sub" data-act="approve" data-all="0" ${mine ? '' : 'disabled'}>${ICON.check}${id} 승인</button>
            <button class="btn btn-main" data-act="approve" data-all="1" ${mine ? '' : 'disabled'}>${ICON.check}묶음 모두 승인</button></div>
        </div>
        <div class="panel">${itemPanel(id)}<div class="panel-pad" style="border-top:1px solid var(--line)"><div class="sec-title">검토 이력</div>
          ${lineageLegend(false)}<ul class="lineage">${S.log.filter((l) => l.ref === id).slice(-5).map((l) => `<li class="${l.who === 'AI' || l.who === '시스템' ? '' : 'hum'}"><span class="ld"></span><div><div class="lt1">${esc(l.act)}</div><div class="lt2">${fmtT(l.t)} · ${esc(l.who)}</div></div></li>`).join('')}</ul></div></div>
      </div>${historyHTML([id])}`;
  };

  /* W-11 쓰기 채점 검토 */
  function scorer(a, kind) {
    const isW = kind === 'w';
    const cats = isW ? [['content', '내용 및 과제수행'], ['lang', '언어사용']] : [['task', '내용 및 과제수행'], ['flu', '발화전달력'], ['lang', '언어사용']] /* 말하기 평가요소: 제안요청서 명칭(배점 0~5는 모의, 확인 필요) */;
    const st = S.answers[a.id];
    const third = st.stage === 'third';
    const mine = can(isW ? 'W-11' : 'W-12') && ['assigned', 'third'].includes(st.stage);
    const draft = (S.draft && S.draft[a.id]) || {};
    const hide = S.hideAi && st.stage !== 'final' && !third;
    const exp = third ? st.e1 : st.stage === 'final' ? (st.e3 || st.e1) : null;
    const rows = cats.map(([k, l]) => {
      const ai = a.ai ? a.ai[k] : null;
      const val = st.stage === 'final' ? (st.fin || {})[k] : draft[k];
      const diff = val != null && ai != null ? val - ai : null;
      return `<tr><td>${l}</td><td>${hide ? '<span class="hidden-ai">●●</span>' : ai ?? '–'}</td>
        ${third ? `<td>${exp ? exp[k] : '–'}</td>` : ''}
        <td>${mine ? `<span class="stepper"><button data-act="score" data-id="${a.id}" data-k="${k}" data-d="-1" aria-label="${l} 내리기" ${val != null && val <= 0 ? 'disabled' : ''}>−</button><output>${val ?? '–'}</output><button data-act="score" data-id="${a.id}" data-k="${k}" data-d="1" aria-label="${l} 올리기" ${val != null && val >= 5 ? 'disabled' : ''}>+</button></span>` : `<b>${val ?? '–'}</b>`}</td>
        <td class="${diff != null && Math.abs(diff) >= C.rescore.thirdAt ? 'diff-hi' : ''}">${hide || diff == null ? '–' : (diff > 0 ? '+' : '') + diff}</td></tr>`;
    }).join('');
    const filled = cats.every(([k]) => draft[k] != null);
    return `<table class="score-grid"><thead><tr><th>평가범주</th><th>AI</th>${third ? '<th>1차 전문가</th>' : ''}<th>${third ? '제3 채점' : '전문가'}</th><th>차이</th></tr></thead><tbody>${rows}
      <tr><td><b>합계</b></td><td>${hide ? '<span class="hidden-ai">●●</span>' : sumAi(a)}</td>${third ? `<td>${sumObj(exp)}</td>` : ''}<td><b>${st.stage === 'final' ? sumObj(st.fin) : filled ? sumObj(draft) : '–'}</b></td><td></td></tr></tbody></table>
      <div style="display:flex;gap:8px;align-items:center;margin-top:12px;flex-wrap:wrap">
        ${mine ? `<button class="btn btn-main" data-act="submitScore" data-id="${a.id}" data-kind="${kind}" ${filled ? '' : 'disabled'}>${third ? '제3 채점 확정' : '점수 제출'}</button>` : ''}
        <span class="hint">차이가 ${C.rescore.confirmWithin}점 이내면 확정, ${C.rescore.thirdAt}점 이상이면 제3 채점자에게 가요.</span></div>`;
  }
  function answerList(list, kind) {
    return `<table class="table"><tbody>${list.map((a) => `<tr tabindex="0" class="click ${a.id === (kind === 'w' ? S.sel.w : S.sel.s) ? 'pick' : ''}" data-act="pickAns" data-id="${a.id}" data-kind="${kind}"><td><b>${a.id}</b><div class="small muted" style="white-space:nowrap">${a.cand}</div></td><td><div style="display:flex;flex-direction:column;gap:4px;align-items:flex-end">${confChip(a.conf)}${aChip(S.answers[a.id].stage)}</div></td></tr>`).join('')}</tbody></table>`;
  }
  V['W-11'] = (p) => {
    const tab = S.sel.wtab;
    const pool = D.WRITING.filter((a) => a.conf !== 'except');
    const list = pool.filter((a) => (tab === 'wait' ? ['assigned', 'third'] : ['final']).includes(S.answers[a.id].stage));
    const a = ANS[S.sel.w] && S.sel.w[0] === 'W' ? ANS[S.sel.w] : D.WRITING[1];
    const st = S.answers[a.id];
    const view = S.view;
    let text = esc(view === 'norm' && a.norm ? a.norm : a.text);
    a.errs.forEach((e) => { text = view === 'norm' && a.norm ? text.replace(esc(e.fix), `<mark class="fixed">${esc(e.fix)}</mark>`) : text.replace(esc(e.w), `<mark class="hl" title="${esc(e.kind)}: ${esc(e.fix)}">${esc(e.w)}</mark>`); });
    const listHTML = list.length ? answerList(list, 'w') : `<div class="empty"><p class="es">${tab === 'wait' ? '배정된 답안이 없어요. 채점 책임자가 배정하면 떠요.' : '확정한 답안이 아직 없어요.'}</p>${tab === 'wait' ? `<button class="btn btn-quiet btn-sm" data-act="nav" data-to="A-03">채점 배정 현황${ICON.arrow}</button>` : ''}</div>`;
    return `${pageHead(p, '원문을 그대로 읽고, AI 근거를 참고해 점수를 매겨요.', `<label class="switch"><input type="checkbox" data-change="hideAi"${S.hideAi ? ' checked' : ''}><span class="track"></span>AI 점수 숨김</label>`)}
      ${stepsHTML(D.SCORE_STEPS, scoreStepIndex(a.id))}${viewOnly(p)}
      <div class="cols cols-1-2">
        <div class="panel"><div class="panel-pad" style="padding-bottom:8px"><div class="seg"><button class="${tab === 'wait' ? 'on' : ''}" data-act="wtab" data-t="wait">채점 대기</button><button class="${tab === 'done' ? 'on' : ''}" data-act="wtab" data-t="done">확정</button></div></div>${listHTML}</div>
        <div class="panel">
          <div class="panel-pad">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px"><b>${a.id}</b><span class="small muted">응시자 ${a.cand}</span>${confChip(a.conf)}${aChip(st.stage)}
              <span style="margin-left:auto" class="seg"><button class="${view === 'raw' ? 'on' : ''}" data-act="view" data-v="raw">원문</button><button class="${view === 'norm' ? 'on' : ''}" data-act="view" data-v="norm" ${a.norm ? '' : 'disabled'}>정규화본 보기</button></span></div>
            <div class="answer">${text || '<span class="muted">무응답</span>'}</div>
            <p class="hint" style="margin-top:6px">${a.errs.length ? (view === 'norm' && a.norm ? `고친 낱말 ${a.errs.length}건은 파란 밑줄로 보여요 · ` : `오류 ${a.errs.length}건은 빨간 밑줄로 보여요 · `) : ''}화면 구성을 보여 주려고 새로 쓴 예시 답안이에요.${a.edgeNote ? ' ' + a.edgeNote + '.' : ''}</p>
          </div>
          <div class="cols cols-2" style="gap:0;border-top:1px solid var(--line)">
            <div class="panel-pad" style="border-right:1px solid var(--line)"><div class="sec-title">${st.stage === 'third' ? '제3 채점' : '점수 입력'} ${tag('AI 채점 · Model Studio 반입 모델')}</div>${scorer(a, 'w')}</div>
            <div class="panel-pad"><div class="sec-title">AI 근거</div>
              ${S.hideAi && st.stage === 'assigned' ? `<p class="hint">AI 점수 숨김 모드예요. 점수를 낸 뒤에 근거가 보여요.</p>` : `<div class="reason">내용: ${esc(a.why.content)}<br>언어: ${esc(a.why.lang)}</div>
              <div class="sec-title" style="margin-top:14px">모형별 점수 <span class="aside">확신도 근거</span></div>
              <table class="score-grid"><thead><tr><th>모형</th><th>내용</th><th>언어</th></tr></thead><tbody>${C.writingModels.map((m) => `<tr><td>${m}</td><td>${a.models[m][0]}</td><td>${a.models[m][1]}</td></tr>`).join('')}</tbody></table>`}
            </div>
          </div>
        </div>
      </div>${historyHTML([a.id])}`;
  };

  /* W-12 말하기 채점 검토 */
  const play = { on: false, pos: 0, last: 0, id: null };
  /* 말하기 파형 — 막대 모양은 부드러운 포락선, 재생 중에는 막대 높이가 흐르고 색이 시간에 맞춰 차오른다(소리 없음) */
  const WAVE_N = 96;
  const segAt = (a, t) => a.segs.findIndex((g) => t >= g.t[0] && t < g.t[1]);
  const waveCache = {};
  function waveBars(a) {
    if (waveCache[a.id]) return waveCache[a.id];
    const k = a.dur * 0.37;
    const out = Array.from({ length: WAVE_N }, (_, i) => {
      const x = i / (WAVE_N - 1); const tt = x * a.dur;
      const inSpeech = a.segs.some((g) => tt >= g.t[0] + 0.4 && tt <= g.t[1] - 0.4);
      const env = 0.55 + 0.25 * Math.sin(x * 9.3 + k) + 0.2 * Math.sin(x * 23.1 + k * 2);
      const h = inSpeech ? 26 + 66 * Math.max(0.15, env) : 14 + 8 * Math.abs(Math.sin(x * 40 + k));
      return `<i style="height:${Math.min(96, h).toFixed(1)}%"></i>`;
    }).join('');
    return (waveCache[a.id] = out);
  }
  function waveClips(a, t) {
    const p = Math.max(0, Math.min(100, (t / a.dur) * 100));
    const si = segAt(a, t); let seg = 'inset(0 100% 0 0)';
    if (si >= 0) { const g = a.segs[si]; const s0 = (g.t[0] / a.dur) * 100; seg = `inset(0 ${(100 - p).toFixed(3)}% 0 ${s0.toFixed(3)}%)`; }
    return { fill: `inset(0 ${(100 - p).toFixed(3)}% 0 0)`, seg, head: p.toFixed(3) };
  }
  function playFrame(ts) {
    if (!play.on) return;
    if (route() !== 'W-12') { play.on = false; return; }
    const a = ANS[play.id]; const wave = document.querySelector('.wave'); if (!a || !wave) { play.on = false; return; }
    const t = now(); const prevSeg = segAt(a, play.pos);
    play.pos = Math.min(a.dur, play.pos + (t - play.last) / 1000); play.last = t;
    const cl = waveClips(a, play.pos);
    wave.querySelector('.fill').style.clipPath = cl.fill;
    wave.querySelector('.segfill').style.clipPath = cl.seg;
    wave.querySelector('.wave-head').style.left = cl.head + '%';
    const tm = document.querySelector('.wave-time'); if (tm) tm.textContent = `${Math.floor(play.pos)}초 / ${a.dur}초`;
    // 막대 높이가 끊김 없이 흐르는 물결 — 재생 위치 근처는 조금 더 크게
    const ph = play.pos / a.dur; const sec = ts / 1000;
    wave.querySelectorAll('.wave-row').forEach((row) => {
      const bs = row.children;
      for (let i = 0; i < bs.length; i++) {
        const x = i / (bs.length - 1); const d = (x - ph) / 0.05;
        const sc = 0.86 + 0.14 * Math.sin(sec * 5.2 - i * 0.42) + 0.22 * Math.exp(-d * d);
        bs[i].style.transform = `scaleY(${sc.toFixed(3)})`;
      }
    });
    if (play.pos >= a.dur) { play.on = false; render(); return; }
    if (segAt(a, play.pos) !== prevSeg) render();
    requestAnimationFrame(playFrame);
  }
  function startPlay() { play.on = true; play.last = now(); render(); requestAnimationFrame(playFrame); }

  V['W-12'] = (p) => {
    const a = ANS[S.sel.s] && S.sel.s[0] === 'S' ? ANS[S.sel.s] : D.SPEAKING[1];
    const st = S.answers[a.id];
    if (play.id !== a.id) { play.id = a.id; play.pos = 0; play.on = false; }
    const segNow = segAt(a, play.pos);
    const bars = waveBars(a);
    const cl = waveClips(a, play.pos);
    const list = D.SPEAKING;
    const pts = a.feat.map((v, i) => `${30 + i * 52},${90 - v * 22}`).join(' ');
    return `${pageHead(p, '구간을 골라 들으며 원전사와 AI 근거를 보고 점수를 확정해요.', `<label class="switch"><input type="checkbox" data-change="hideAi"${S.hideAi ? ' checked' : ''}><span class="track"></span>AI 점수 숨김</label>`)}
      ${stepsHTML(D.SCORE_STEPS, scoreStepIndex(a.id))}${viewOnly(p)}
      <div class="cols cols-1-2">
        <div class="panel"><div class="panel-pad" style="padding-bottom:6px"><div class="sec-title">말하기 1번 답안</div></div>${answerList(list, 's')}</div>
        <div class="panel">
          <div class="panel-pad">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:10px"><b>${a.id}</b><span class="small muted">응시자 ${a.cand}</span>${confChip(a.conf)}${aChip(st.stage)}${tag('음성 전사 · 오픈소스 STT')}</div>
            <div class="player">
              <button class="btn btn-main" data-act="play" aria-label="${play.on ? '멈춤' : '재생'}">${play.on ? ICON.pause : ICON.play}${play.on ? '멈춤' : '재생'}</button>
              <div class="wave${play.on ? ' playing' : ''}${play.pos > 0 ? ' started' : ''}" data-act="seek" data-key="wave-${a.id}" title="누르면 그 자리로 가요"><div class="wave-row base">${bars}</div><div class="wave-row fill" style="clip-path:${cl.fill}">${bars}</div><div class="wave-row segfill" style="clip-path:${cl.seg}">${bars}</div><span class="wave-head" style="left:${cl.head}%"></span></div>
              <span class="small muted wave-time" style="width:72px;text-align:right">${Math.floor(play.pos)}초 / ${a.dur}초</span></div>
            <p class="hint" style="margin-top:4px">시연 화면이라 소리는 나지 않고 재생 위치만 움직여요.</p>
            <div class="sec-title" style="margin-top:14px">원전사 <span class="aside">들리는 대로 적은 글</span></div>
            <div class="seglist">${a.segs.map((g, i) => `<button class="${i === segNow ? 'on' : ''}" data-act="seg" data-t="${g.t[0]}"><span class="st">${g.t[0]}~${g.t[1]}초</span><span>${esc(g.raw)}</span></button>`).join('')}</div>
            <button class="btn btn-quiet btn-sm" style="margin-top:8px" data-act="corr">${S.corr ? '교정문 접기' : '교정문 펼치기'}</button>
            <div class="collapse ${S.corr ? 'open' : ''}"><div><div class="reason" style="margin-top:8px">${a.segs.map((g) => esc(g.fix)).join(' ')}</div></div></div>
          </div>
          <div class="cols cols-2" style="gap:0;border-top:1px solid var(--line)">
            <div class="panel-pad" style="border-right:1px solid var(--line)"><div class="sec-title">${st.stage === 'third' ? '제3 채점' : '점수 입력'} ${tag('AI 채점 · Model Studio 반입 모델')}</div>${scorer(a, 's')}</div>
            <div class="panel-pad"><div class="sec-title">AI 근거</div>
              ${S.hideAi && st.stage === 'assigned' ? `<p class="hint">AI 점수 숨김 모드예요. 점수를 낸 뒤에 근거가 보여요.</p>` : `<div class="reason">내용 및 과제수행: ${esc(a.why.task)}<br>발화전달력: ${esc(a.why.flu)}<br>언어사용: ${esc(a.why.lang)}</div>`}
              <div class="sec-title" style="margin-top:14px">발화 특징 <span class="aside">말 속도(음절/초) ${mock()}</span></div>
              <svg class="chart" viewBox="0 0 320 110" width="100%" role="img" aria-label="구간별 말 속도" data-key="feat-${a.id}">
                <line class="axis" x1="24" y1="90" x2="310" y2="90"/><line class="axis" x1="24" y1="10" x2="24" y2="90"/>
                <text x="0" y="93">0</text><text x="0" y="27">3</text>
                <polyline class="curve draw" pathLength="1" points="${pts}"/>${a.feat.map((v, i) => `<circle class="draw-dot" style="animation-delay:${280 + i * 140}ms" cx="${30 + i * 52}" cy="${90 - v * 22}" r="3" style="fill:var(--main)"/>`).join('')}
                ${a.feat.map((_, i) => `<text x="${24 + i * 52}" y="106">${i + 1}구간</text>`).join('')}</svg>
            </div>
          </div>
        </div>
      </div>${historyHTML([a.id])}`;
  };

  /* A-00 현황판 */
  V['A-00'] = (p) => {
    const ist = D.ITEMS.map((x) => (S.items[x.id] || {}).stage);
    const started = !!S.cond;
    const done = ist.filter((x) => x === 'done').length, disc = ist.filter((x) => x === 'discarded').length;
    const ans = Object.values(S.answers); const fin = ans.filter((a) => a.stage === 'final').length;
    const attn = [];
    const cnt = (s) => ist.filter((x) => x === s).length;
    if (!started) attn.push(['출제조건 입력 전', '1차 출제 묶음', 'W-01', '출제위원']);
    if (cnt('review')) attn.push([`AI 생성 문항 검토 대기 ${cnt('review')}건`, '출제위원 검토', 'W-03', '출제위원']);
    if (cnt('revise')) attn.push([`수정 중 문항 ${cnt('revise')}건`, '출제참가자 수정', 'W-05', '출제참가자']);
    if (cnt('judge')) attn.push([`심사 대기 ${cnt('judge')}건`, '심사위원 검토', 'W-03', '심사위원']);
    if (cnt('approve')) attn.push([`위원회 승인 대기 ${cnt('approve')}건${S.expired ? ' · 기한 지남' : ''}`, '출제위원장 승인', 'W-06', '출제위원장']);
    if (cnt('transfer')) attn.push([`이관 검수 대기 ${cnt('transfer')}건`, '메타 21건 점검', 'A-02', '운영자']);
    const waitA = ans.filter((a) => a.stage === 'ai').length;
    if (waitA) attn.push([`확신도 배정 대기 답안 ${waitA}건`, '저확신·경계는 전문가에게', 'A-03', '채점 책임자']);
    const asg = ans.filter((a) => ['assigned', 'third'].includes(a.stage)).length;
    if (asg) attn.push([`전문가 채점 중 ${asg}건`, '채점위원 배정 답안', 'W-11', '채점위원']);
    const pct = (a, b) => Math.round((a / b) * 100);
    return `${pageHead(p, '분야별 진행과 점검이 필요한 항목을 보고 바로 들어가요.')}${viewOnly(p)}
      <div class="stats">
        <div class="stat"><div class="lab">문항 출제 진행</div><div class="val">${done}<small>/ ${5 - disc}건 등록</small></div><div class="meter"><i style="width:${pct(done, Math.max(1, 5 - disc))}%"></i></div></div>
        <div class="stat"><div class="lab">채점 확정</div><div class="val">${fin}<small>/ ${ans.length}건</small></div><div class="meter"><i style="width:${pct(fin, ans.length)}%"></i></div></div>
        <div class="stat hot"><div class="lab">점검 필요</div><div class="val">${attn.length}<small>건</small></div><div class="meter"><i style="width:${Math.min(100, attn.length * 14)}%"></i></div></div>
        <div class="stat"><div class="lab">전체 규모 ${mock()}</div><div class="val">1,240<small>건 답안</small></div><div class="meter"><i style="width:64%"></i></div></div>
      </div>
      <div class="cols cols-2-1">
        <div class="panel"><div class="panel-pad" style="padding-bottom:4px"><div class="sec-title">점검이 필요한 항목 <span class="aside">누르면 그 역할로 바꿔 열어요</span></div></div>
          ${attn.length ? `<ul class="todo">${attn.map((x, xi) => `<li class="anim" data-key="attn-${x[2]}-${x[0].slice(0, 6)}"><div><div class="tt">${esc(x[0])}</div><div class="ts">${esc(x[1])} · ${x[2]}</div></div><button class="btn ${xi === 0 ? 'btn-main' : 'btn-sub'} btn-sm" style="margin-left:auto" data-act="role" data-role="${x[3]}" data-to="${x[2]}">${j(x[3], '로')} 열기${ICON.arrow}</button></li>`).join('')}</ul>` : `<div class="empty"><p class="et">점검할 항목이 없어요</p><p class="es">출제·채점 흐름을 모두 마쳤어요. 성능 현황판과 처리 이력을 보세요.</p></div>`}
        </div>
        <div class="panel panel-pad"><div class="sec-title">준비 상태 ${mock()}</div>
          <dl class="kv" style="grid-template-columns:96px 1fr"><dt>지침 규칙</dt><dd>124개 ${tag('WEA Ont')}</dd><dt>메타 규칙</dt><dd>21건 ${tag('WEA Ont')}</dd><dt>어휘 목록</dt><dd>기초 v1.2 (모의)</dd><dt>데이터셋</dt><dd>스냅샷 2026-12-20 ${tag('WEA Tools')}</dd><dt>채점 모델</dt><dd>쓰기 LoRA r3 · 말하기 r2 ${tag('Model Studio')}</dd><dt>개인정보 점검</dt><dd><span class="chip pass">통과</span></dd></dl>
          <hr class="divider"><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-sub btn-sm" data-act="nav" data-to="A-07">성능 현황판${ICON.arrow}</button><button class="btn btn-sub btn-sm" data-act="nav" data-to="A-08">처리 이력${ICON.arrow}</button></div>
        </div>
      </div>`;
  };

  /* A-02 이관 검수 */
  function metaOk(id) { return !!S.meta[id]; }
  function exportJSON(id) {
    const b = ITEM[id], v = itemView(id); const strip = (h) => h.replace(/<span class="blank"><\/span>/g, '   ').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&');
    return JSON.stringify({ item_id: `TB-R-2027-${id}`, level: '토픽기초', area: S.cond ? S.cond.area : '읽기', type_code: 'R-BL-01', difficulty: b.diff, instruction: D.INST, stem: strip(v.stem), options: v.opts.map(strip), answer: b.ans + 1, vocab_list: 'v1.2', source: 'AI 생성 + 위원 수정', model_version: 'gen-r4 (모의)', copyright: metaOk(id) ? S.meta[id] : null, security: '내부' }, null, 2);
  }
  V['A-02'] = (p) => {
    const list = D.ITEMS.filter((x) => ['transfer', 'done'].includes((S.items[x.id] || {}).stage));
    const head = pageHead(p, '승인된 문항을 메타 21건으로 점검하고 표준 형식으로 문제은행에 넘겨요.', C.bankLink === 'export' ? `<span class="tag" style="font-size:11px">직접 연계는 목표모델</span>` : '');
    if (!list.length) return `${head}${stepsHTML(D.ITEM_STEPS, itemStepIndex(S.sel.item))}${viewOnly(p)}<div class="panel"><div class="empty"><p class="et">이관할 문항이 없어요</p><p class="es">위원회가 승인한 문항이 여기에 떠요.</p><button class="btn btn-quiet btn-sm" data-act="role" data-role="출제위원장" data-to="W-06">위원회 승인 보기${ICON.arrow}</button></div></div>`;
    const id = list.some((x) => x.id === S.sel.item) ? S.sel.item : list[0].id;
    const st = S.items[id], mine = can(p.id) && st.stage === 'transfer';
    const ok = metaOk(id);
    const csv = (() => { const j = JSON.parse(exportJSON(id)); return Object.keys(j).join(',') + '\n' + Object.values(j).map((v) => Array.isArray(v) ? `"${v.join('|')}"` : `"${v ?? ''}"`).join(','); })();
    return `${head}${stepsHTML(D.ITEM_STEPS, itemStepIndex(id))}${viewOnly(p)}
      <div class="cols cols-1-2">
        <div class="panel"><div class="panel-pad" style="padding-bottom:6px"><div class="sec-title">승인 문항</div></div>
          <table class="table"><tbody>${list.map((x) => `<tr tabindex="0" class="click ${x.id === id ? 'pick' : ''}" data-act="pickItem" data-id="${x.id}"><td><b>${x.id}</b></td><td>${stageChip(S.items[x.id].stage)}</td><td class="small muted">${metaOk(x.id) ? '21/21' : '20/21'}</td></tr>`).join('')}</tbody></table></div>
        <div class="panel">
          <div class="panel-pad"><div class="sec-title">메타 21건 점검 ${tag('연계 도구 · WEA Tools')}<span class="aside">항목명은 임시(확인 필요)</span></div>
            <ul class="meta-grid">${D.META.map((m) => { const bad = m === '저작권 구분' && !ok; return `<li class="${bad ? 'bad' : ''}" data-key="m-${m}"><span class="mk"></span>${m}${bad ? ' · 빠짐' : ''}</li>`; }).join('')}</ul>
            ${!ok ? `<div class="note-line" style="margin-top:12px;background:var(--alert-tint);color:var(--alert)">저작권 구분이 비어 있어요. 채워야 등록할 수 있어요. <button class="btn btn-alert btn-sm" style="margin-left:auto" data-act="fillMeta" ${mine ? '' : 'disabled'}>빠진 항목 채우기</button></div>` : ''}
          </div>
          <div class="panel-pad" style="border-top:1px solid var(--line)">
            <div class="sec-title">반출 파일 미리 보기 <span class="seg" style="margin-left:8px"><button class="${S.sel.ftab === 'json' ? 'on' : ''}" data-act="ftab" data-t="json">JSON</button><button class="${S.sel.ftab === 'csv' ? 'on' : ''}" data-act="ftab" data-t="csv">CSV</button></span>
              <span class="aside">민감 항목은 가려서 반출</span></div>
            <div class="json">${esc(S.sel.ftab === 'json' ? exportJSON(id) : csv)}</div>
          </div>
          <div class="decide"><span class="state">${st.stage === 'done' ? '문제은행에 등록했어요' : ok ? '점검을 마쳤어요. 등록할 수 있어요' : '빠진 메타를 먼저 채워 주세요'}</span><span class="gap"></span>
            <button class="btn btn-quiet" disabled title="반출 승인이 있어야 내려받을 수 있어요">${ICON.lock}내려받기 · 반출 승인 필요</button>
            <button class="btn btn-main" data-act="register" ${mine && ok ? '' : 'disabled'}>${ICON.check}문제은행 등록</button></div>
        </div>
      </div>${historyHTML([id])}`;
  };

  /* A-03 채점 배정 현황 */
  V['A-03'] = (p) => {
    const all = D.WRITING.concat(D.SPEAKING);
    const by = (c) => all.filter((a) => a.conf === c);
    const mine = can(p.id);
    const action = (a) => {
      const st = S.answers[a.id];
      if (st.stage !== 'ai') return st.stage === 'final' ? `<span class="small muted">${st.auto ? (S.sampled[a.id] ? '자동 확정 · 표본 점검 완료' : '자동 확정') : st.except ? '책임자 판정' : '전문가 확정'}</span>${st.auto && !S.sampled[a.id] ? ` <button class="btn btn-quiet btn-sm" data-act="sample" data-id="${a.id}" ${mine ? '' : 'disabled'}>표본 점검</button>` : ''}` : '<span class="small muted">채점위원 처리 중</span>';
      if (a.conf === 'high') return `<button class="btn btn-sub btn-sm" data-act="autoFinal" data-id="${a.id}" ${mine ? '' : 'disabled'}>자동 확정</button>`;
      if (a.conf === 'except') return `<button class="btn btn-alert btn-sm" data-act="except" data-id="${a.id}" ${mine ? '' : 'disabled'}>무응답 0점 확정</button>`;
      return `<button class="btn btn-main btn-sm" data-act="assign" data-id="${a.id}" ${mine ? '' : 'disabled'}>전문가 배정</button>`;
    };
    const pending = all.filter((a) => S.answers[a.id].stage === 'ai' && ['low', 'edge'].includes(a.conf)).length;
    return `${pageHead(p, 'AI 채점 결과를 확신도로 나눠 전문가에게 보낼 답안만 골라요.', `<button class="btn btn-main" data-act="assignAll" ${mine && pending ? '' : 'disabled'}>저확신·경계 ${pending}건 모두 배정</button>`)}
      ${stepsHTML(D.SCORE_STEPS, scoreStepIndex(S.sel.w))}${viewOnly(p)}
      <div class="stats">${[['high', '높음 · 자동 확정 후보'], ['low', '낮음 · 전문가 배정'], ['edge', '경계 · 전문가 배정'], ['except', '예외 · 책임자 판정']].map(([c, l]) => `<div class="stat"><div class="lab">${l}</div><div class="val">${by(c).length}<small>건</small></div><div class="meter"><i style="width:${(by(c).filter((a) => S.answers[a.id].stage === 'final').length / Math.max(1, by(c).length)) * 100}%"></i></div></div>`).join('')}</div>
      <div class="panel">
        <div class="panel-pad" style="padding-bottom:4px"><div class="sec-title">답안별 배정 ${tag('확신도 판정 · WEA Flow')}<span class="aside">막대는 확정 비율 · 확신도 기준은 확인 필요</span></div></div>
        <table class="table"><thead><tr><th>답안</th><th>문항</th><th>응시자</th><th>확신도</th><th class="num">AI 합계</th><th>근거</th><th>상태</th><th>처리</th></tr></thead>
        <tbody>${all.map((a) => { const st = S.answers[a.id]; return `<tr data-key="a-${a.id}"><td><b>${a.id}</b></td><td>${a.id[0] === 'W' ? '쓰기 1번' : '말하기 1번'}</td><td class="small muted">${a.cand}</td><td>${confChip(a.conf)}</td><td class="num">${a.ai ? sumAi(a) : '–'}</td>
          <td class="small muted">${a.conf === 'low' ? '모형 간 차이 큼' : a.conf === 'edge' ? '경계 점수' : a.conf === 'except' ? '무응답' : '모형 일치'}</td><td>${aChip(st.stage)}${st.stage === 'final' ? ` <b>${sumObj(st.fin)}</b>` : ''}</td><td>${action(a)}</td></tr>`; }).join('')}</tbody></table>
      </div>
      <p class="hint" style="margin-top:10px">고확신 답안은 자동 확정 뒤 일부를 표본으로 다시 봐요. 이 시연은 답안 9건이라 표본도 직접 골라요.</p>
      ${historyHTML(all.map((a) => a.id), '채점 처리 이력')}`;
  };

  /* A-04 채점 비교·신뢰도 */
  V['A-04'] = (p) => {
    const max = Math.max(...D.CROSS.flat());
    const lab = ['0~2', '3~4', '5~6', '7~8', '9~10'];
    const fins = D.WRITING.concat(D.SPEAKING).filter((a) => S.answers[a.id].stage === 'final' && a.ai && !S.answers[a.id].auto);
    return `${pageHead(p, 'AI와 전문가 점수가 얼마나 맞는지 보고 운영안을 골라요.')}${viewOnly(p)}
      <div class="stats">${[['가중 일치도', '0.82'], ['인접 일치율', '95%'], ['평균 점수 차이', '0.06'], ['재채점 비율', '18%']].map(([l, v]) => `<div class="stat"><div class="lab">${l}${METRIC_TIP[l] ? help(METRIC_TIP[l]) : ''} ${mock()}</div><div class="val">${v}</div></div>`).join('')}</div>
      <div class="cols cols-2">
        <div class="panel panel-pad"><div class="sec-title">AI · 전문가 교차표 <span class="aside">쓰기 합계 구간 ${mock()}</span></div>
          <table class="heat" style="border-collapse:separate;margin:0 auto"><thead><tr><th>AI ＼ 전문가</th>${lab.map((l) => `<th>${l}</th>`).join('')}</tr></thead>
          <tbody>${D.CROSS.map((r, i) => `<tr><th>${lab[i]}</th>${r.map((v, j) => `<td style="background:color-mix(in srgb, var(--main) ${Math.round((0.06 + (v / max) * 0.8) * 100)}%, transparent);color:${v / max > 0.45 ? '#fff' : 'var(--ink)'}" title="AI ${lab[i]} · 전문가 ${lab[j]}: ${v}건">${v}</td>`).join('')}</tr>`).join('')}</tbody></table>
          <p class="hint" style="margin-top:10px;text-align:center">대각선은 두 점수가 같은 칸이에요. 오른쪽 위는 AI가 짜게, 왼쪽 아래는 후하게 준 경우예요</p></div>
        <div class="panel panel-pad"><div class="sec-title">운영 시나리오 비교 ${mock()} <span class="aside">본격 운영 전에 운영 방식을 정하는 검토용</span></div>
          <table class="table"><thead><tr><th>시나리오</th><th class="num">일치도</th><th class="num">재채점 비율</th><th class="num">소요시간</th></tr></thead>
          <tbody>${D.SCENARIOS.map((s) => `<tr class="${s.k === 'B' ? 'rec' : ''}"><td><b>${s.k}</b> ${s.name}${s.k === 'B' ? '<span class="rec-badge">추천</span>' : ''}</td><td class="num">${s.agree}</td><td class="num">${s.rescore}</td><td class="num">${s.time}</td></tr>`).join('')}</tbody></table>
          <div class="sec-title" style="margin-top:18px">쓰기 모형 비교 ${mock()} <span class="aside">본격 운영 전에 쓸 모형을 정하는 검토용</span></div>
          <table class="table"><thead><tr><th>모형</th><th class="num">가중 일치도${help(METRIC_TIP['가중 일치도'], 1)}</th><th class="num">인접 일치율${help(METRIC_TIP['인접 일치율'], 1)}</th><th class="num">평균 점수 차이${help(METRIC_TIP['평균 점수 차이'], 1)}</th></tr></thead>
          <tbody>${(() => { const ms = D.MODEL_CMP.filter((m) => C.writingModels.includes(m.m)); const top = ms.reduce((b, m) => (+m.qwk > +b.qwk ? m : b), ms[0]); return ms.map((m) => { const c = m === top ? ' best' : ''; return `<tr><td>${m.m}</td><td class="num${c}">${m.qwk}</td><td class="num${c}">${m.adj}</td><td class="num${c}">${m.smd}</td></tr>`; }).join(''); })()}</tbody></table></div>
      </div>
      <div class="panel panel-pad" style="margin-top:16px"><div class="sec-title">이번 시연에서 전문가가 확정한 답안</div>
        ${fins.length ? `<table class="table"><thead><tr><th>답안</th><th class="num">AI 합계</th><th class="num">1차 전문가</th><th class="num">제3 채점</th><th class="num">확정</th><th>처리</th></tr></thead><tbody>${fins.map((a) => { const st = S.answers[a.id]; return `<tr><td><b>${a.id}</b></td><td class="num">${sumAi(a)}</td><td class="num">${sumObj(st.e1) ?? '–'}</td><td class="num">${sumObj(st.e3) ?? '–'}</td><td class="num"><b>${sumObj(st.fin)}</b></td><td>${st.e3 ? '<span class="chip check">점수 차이로 제3 채점</span>' : '<span class="chip pass">1점 이내 확정</span>'}</td></tr>`; }).join('')}</tbody></table>`
          : `<div class="empty"><p class="es">아직 전문가가 확정한 답안이 없어요. 채점위원 화면에서 점수를 내 보세요.</p></div>`}</div>`;
  };

  /* A-05 객관식 분석표 */
  function icc(it) {
    const P = (t) => it.c + (1 - it.c) / (1 + Math.exp(-1.7 * it.a * (t - it.b)));
    const pts = []; for (let t = -3; t <= 3.001; t += 0.25) pts.push(`${40 + (t + 3) * 45},${150 - P(t) * 130}`);
    const endY = 150 - P(3) * 130;
    return `<svg class="chart" viewBox="0 0 320 170" width="100%" role="img" aria-label="문항특성곡선" data-key="icc-${it.no}">
      <line class="axis" x1="40" y1="150" x2="310" y2="150"/><line class="axis" x1="40" y1="20" x2="40" y2="150"/>
      <text x="14" y="153">0</text><text x="14" y="88">0.5</text><text x="14" y="24">1</text>
      ${[-3, -2, -1, 0, 1, 2, 3].map((t) => `<text x="${36 + (t + 3) * 45}" y="166">${t}</text>`).join('')}
      <line x1="${40 + (it.b + 3) * 45}" y1="20" x2="${40 + (it.b + 3) * 45}" y2="150" style="stroke:var(--sub)" stroke-dasharray="3 3"/>
      <polyline class="curve draw" pathLength="1" points="${pts.join(' ')}"/><circle class="draw-end" cx="310" cy="${endY.toFixed(1)}" r="3.5" style="fill:var(--main)"/></svg>`;
  }
  V['A-05'] = (p) => {
    const ex = D.EXAMS.find((e) => e.key === S.sel.exam) || D.EXAMS[D.EXAMS.length - 1];
    const list = D.mcqOf(ex.key); const it = list[S.sel.mcq - 1];
    const avg = list.reduce((a, x) => a + x.p, 0) / list.length; const flagged = list.filter((x) => x.flags.length).length;
    const pick = selHTML({ value: ex.key, label: '분석할 회차', change: 'exam', options: D.EXAMS.slice().reverse().map((e) => ({ value: e.key, label: `${e.year}년 ${e.round}회차` })) });
    const th = (n, end) => `<th class="num">${n}${help(MCQ_TIP[n], end)}</th>`;
    return `${pageHead({ ...p, title: `${ex.year}년 ${ex.round}회차 시험 분석` }, '회차를 고르면 요약과 문항 통계가 바뀌어요. 문항을 누르면 오른쪽에서 곡선을 볼 수 있어요.', `${pick}<button class="btn btn-quiet btn-sm" data-act="nav" data-to="A-06">척도 변환표${ICON.arrow}</button>`)}${viewOnly(p)}
      <div class="stats" data-key="mcq-sum-${ex.key}">
        <div class="stat"><div class="lab">응시자 수 ${mock()}</div><div class="val">${ex.takers.toLocaleString('ko-KR')}<small>명</small></div></div>
        <div class="stat"><div class="lab">문항 수 ${mock()}</div><div class="val">${list.length}<small>문항</small></div></div>
        <div class="stat"><div class="lab">평균 정답률${help(MCQ_TIP['정답률'])} ${mock()}</div><div class="val">${(avg * 100).toFixed(1)}%</div></div>
        <div class="stat"><div class="lab">점검할 문항 ${mock()}</div><div class="val">${flagged}<small>문항</small></div></div>
      </div>
      <div class="cols cols-2-1">
        <div class="panel"><div class="panel-pad" style="padding-bottom:4px"><div class="sec-title">문항별 통계 ${mock()} <span class="aside">${tag('통계 분석 · 오픈소스 R·Python')}</span></div>
          <p class="hint" style="margin:0">변별도가 0.2보다 낮거나 적합도가 1.2를 넘거나 정답률이 0.9를 넘으면 점검할 문항으로 표시해요</p></div>
          <table class="table mcq-table"><thead><tr><th>번호</th>${th('정답률')}${th('난이도')}${th('변별도')}${th('추측도')}${th('적합도', 1)}<th>판단</th></tr></thead>
          <tbody>${list.map((x) => `<tr tabindex="0" class="click ${x.no === S.sel.mcq ? 'pick' : ''}" data-act="pickMcq" data-no="${x.no}"><td>${x.no}</td><td class="num">${x.p.toFixed(2)}</td><td class="num">${x.b.toFixed(2)}</td><td class="num">${x.disc.toFixed(2)}</td><td class="num">${x.c.toFixed(2)}</td><td class="num">${x.fit.toFixed(2)}</td><td>${x.flags.length ? x.flags.map((f) => `<span class="chip check">${f}</span>`).join(' ') : '<span class="chip pass">양호</span>'}</td></tr>`).join('')}</tbody></table></div>
        <div class="panel panel-pad" style="align-self:start;position:sticky;top:0"><div class="sec-title">${it.no}번 문항특성곡선 ${mock()}</div>${icc(it).replace('data-key="icc-', `data-key="icc-${ex.key}-`)}
          <p class="hint">점선은 난이도 ${it.b.toFixed(2)} 자리예요.</p>
          <div class="sec-title" style="margin-top:14px">선택지 반응 비율</div>
          ${it.opts.map((v, i) => `<div class="score-row" data-key="opt-${it.no}-${i}"><span class="muted">${NUM[i]}${i === 0 ? ' 정답' : ''}</span><div class="bar"><i style="width:${v * 100}%;${i ? 'background:var(--sub)' : ''}"></i></div><b>${Math.round(v * 100)}%</b></div>`).join('')}
        </div>
      </div>`;
  };

  /* 변환 곡선 — 기존·생성 척도를 원점수 따라 선으로, 처음 그릴 때 선이 그려지며 나타난다 */
  function convChart() {
    const X = (r) => 40 + ((r - 40) / 160) * 560, Y = (v) => 150 - ((v - 30) / 180) * 130;
    const line = (k) => D.CONVERT.map((r) => `${X(r.raw).toFixed(1)},${Y(r[k]).toFixed(1)}`).join(' ');
    const last = D.CONVERT[D.CONVERT.length - 1];
    return `<svg class="chart" viewBox="0 0 620 170" width="100%" role="img" aria-label="기존·생성 척도 변환 곡선">
      <line class="axis" x1="40" y1="150" x2="610" y2="150"/><line class="axis" x1="40" y1="14" x2="40" y2="150"/>
      ${[80, 140].map((g) => `<line x1="40" x2="610" y1="${Y(g)}" y2="${Y(g)}" style="stroke:var(--tint-2)" stroke-dasharray="4 4"/><text x="4" y="${Y(g) + 3}">${g}</text>`).join('')}
      ${D.CONVERT.map((r) => `<text x="${X(r.raw) - 8}" y="166">${r.raw}</text>`).join('')}
      <polyline class="curve draw" pathLength="1" points="${line('old')}"/>
      <polyline class="curve draw sub" pathLength="1" points="${line('gen')}" style="animation-delay:340ms"/>
      <circle class="draw-end" cx="${X(last.raw)}" cy="${Y(last.gen)}" r="3.5" style="fill:var(--sub)"/></svg>`;
  }

  /* A-06 척도 변환표 */
  V['A-06'] = (p) => {
    const changed = D.CONVERT.filter((r) => r.gOld !== r.gNew);
    return `${pageHead(p, '새 변환표를 기존 변환표와 비교해 등급이 바뀌는 구간을 확인해요.', `<button class="btn btn-quiet btn-sm" data-act="nav" data-to="A-05">${ICON.back}객관식 분석표</button>`)}${viewOnly(p)}
      <div class="stats" style="grid-template-columns:repeat(3,minmax(0,1fr))">
        <div class="stat"><div class="lab">비교 구간 ${mock()}</div><div class="val">${D.CONVERT.length}<small>구간</small></div></div>
        <div class="stat"><div class="lab">등급이 바뀐 구간 ${mock()}</div><div class="val">${changed.length}<small>구간</small></div></div>
        <div class="stat"><div class="lab">등급이 바뀐 응시자 ${mock()}</div><div class="val">1*<small>명 (일부 가림)</small></div></div>
      </div>
      <div class="panel panel-pad" style="margin-bottom:16px"><div class="sec-title">변환 곡선 ${mock()} <span class="aside"><span class="lg lg1"></span>기존 <span class="lg lg2"></span>생성</span></div>${convChart()}</div>
      <div class="panel"><div class="panel-pad" style="padding-bottom:4px"><div class="sec-title">변환표 비교 ${tag('분석 · WEA Flow')} <span class="aside">원점수 200점 만점 가정 · 예시</span></div></div>
        <table class="table"><thead><tr><th class="num">원점수</th><th class="num">기존 척도</th><th class="num">생성 척도</th><th class="num">차이</th><th>기존 등급</th><th>생성 등급</th></tr></thead>
        <tbody>${D.CONVERT.map((r) => `<tr class="${r.gOld !== r.gNew ? 'pick' : ''}"><td class="num">${r.raw}</td><td class="num">${r.old}</td><td class="num">${r.gen}</td><td class="num ${Math.abs(r.diff) >= 3 ? 'diff-hi' : ''}">${r.diff > 0 ? '+' : ''}${r.diff}</td><td>${r.gOld}</td><td>${r.gNew}${r.gOld !== r.gNew ? ' <span class="chip check">바뀜</span>' : ''}</td></tr>`).join('')}</tbody></table></div>`;
  };

  /* A-07 성능 현황판 */
  V['A-07'] = (p) => {
    const vc = (v) => v === '적용 가능' ? 'pass' : v === '조건부' ? 'check' : 'fail';
    return `${pageHead(p, '분야 6개의 목표·하한·실측을 보고 시범 검증 결과를 판단해요.', `<button class="btn btn-quiet btn-sm" data-act="nav" data-to="A-08">처리 이력·계보${ICON.arrow}</button>`)}${viewOnly(p)}
      <div class="stats" style="grid-template-columns:repeat(3,minmax(0,1fr))">${['적용 가능', '조건부', '보완 필요'].map((v) => `<div class="stat"><div class="lab">${v} ${mock()}</div><div class="val">${D.PERF.filter((r) => r.verdict === v).length}<small>분야</small></div></div>`).join('')}</div>
      <div class="panel"><div class="panel-pad" style="padding-bottom:4px"><div class="sec-title">분야별 성능 ${mock()} <span class="aside">목표·하한 값은 예시 · 제안서 최종 지표 확인 필요</span></div></div>
        <table class="table"><thead><tr><th>분야</th><th>지표</th><th class="num">목표</th><th class="num">하한</th><th class="num">실측</th><th style="width:140px">목표 대비</th><th>판정</th><th class="num">처리시간</th></tr></thead>
        <tbody>${D.PERF.map((r) => `<tr><td><b>${r.area}</b></td><td>${r.kpi}${r.kpi.includes('가중 일치도') ? help(METRIC_TIP['가중 일치도']) : ''}</td><td class="num">${r.goal}</td><td class="num">${r.low}</td><td class="num"><b>${r.real}</b></td><td><div class="bar mini"><i style="width:${Math.min(100, (parseFloat(r.real) / parseFloat(r.goal)) * 100).toFixed(1)}%"></i></div></td><td><span class="chip ${vc(r.verdict)}">${r.verdict}</span></td><td class="num">${r.time}</td></tr>`).join('')}</tbody></table></div>
      <p class="hint" style="margin-top:10px">‘오류 0건’ 같은 목표는 화면에서 단정하지 않고 이 현황판에서만 목표로 보여 줘요.</p>`;
  };

  /* A-08 처리 이력·계보 */
  V['A-08'] = (p) => {
    const ref = S.sel.lin;
    const opts = D.ITEMS.map((x) => [x.id, `문항 ${x.id}`]).concat(D.WRITING.concat(D.SPEAKING).map((a) => [a.id, `답안 ${a.id}`]));
    const rows = S.log.filter((l) => l.ref === ref).slice().sort((a, b) => a.t - b.t);
    const pre = ref[0] === 'Q' && S.cond ? [{ t: rows[0] ? rows[0].t - 1 : now(), who: '출제위원 A', act: `출제조건: ${S.cond.area} · ${S.cond.type} · 난이도 ${S.cond.level}`, fn: '절차 실행' }] : [];
    const chain = pre.concat(rows);
    const access = [
      { t: now() - 3000000, who: '운영자 F', act: '반출 파일 미리 보기', fn: '접근 기록' },
      { t: now() - 2400000, who: '채점 책임자 G', act: '답안 원문 열람(응시자 번호 가림)', fn: '접근 기록' },
      { t: now() - 600000, who: '운영자 F', act: '반출 내려받기 시도, 반출 승인이 없어 막힘', fn: '접근 기록' },
    ].concat(S.log.filter((l) => l.fn === '연계 도구' && l.act.includes('문제은행 등록')).map((l) => ({ ...l, act: `${l.ref} 반출 파일 생성 · 문제은행 전송` })));
    return `${pageHead(p, '문항 하나·답안 하나가 거쳐 온 길과 누가 무엇을 열어 봤는지 확인해요.', selHTML({ value: ref, label: '대상 고르기', change: 'lin', options: opts.map(([v, l]) => ({ value: v, label: l })) }))}${viewOnly(p)}
      <div class="cols cols-2-1">
        <div class="panel panel-pad"><div class="sec-title">${ref[0] === 'Q' ? '문항' : '답안'} ${ref} 계보 <span class="aside">${chain.length}단계</span></div>
          ${chain.length ? `${lineageLegend(true)}<ul class="lineage">${chain.map((l) => { const f = D.FUNCS[l.fn] || { layer: 1, tag: '' }; const hum = !(l.who === 'AI' || l.who === '시스템'); return `<li class="${hum ? 'hum' : ''} anim"><span class="ld"></span><div><div class="lt1">${esc(l.act)}<span class="layer l${f.layer}">${D.LAYERS[f.layer]}</span>${f.tag ? tag(f.tag) : ''}</div><div class="lt2">${fmtT(l.t)} · ${esc(l.who)} · ${esc(l.fn)}</div></div></li>`; }).join('')}</ul>`
            : `<div class="empty"><p class="et">아직 거쳐 온 단계가 없어요</p><p class="es">${ref[0] === 'Q' ? '출제조건을 입력하고 생성을 맡기면 계보가 쌓여요.' : '답안 접수 기록이 없어요.'}</p></div>`}
        </div>
        <div class="panel panel-pad" style="align-self:start"><div class="sec-title">처리 층 <span class="aside">5.0 세 겹 구성</span></div>
          <ul class="lineage" style="margin-bottom:6px">${[[1, '위원 포털 · 통합 업무 플랫폼. 우리가 만듦'], [2, '제품 API 조립 · 역할 구분 · 접근·반출 기록 · 가림. 우리가 만듦'], [3, '설치형 제품 엔진. API로 호출']].map(([k, d]) => `<li><span class="ld ln" aria-hidden="true">${k}</span><div><div class="lt1"><span class="layer l${k}">${D.LAYERS[k]}</span></div><div class="lt2">${d}</div></div></li>`).join('')}</ul>
          <hr class="divider"><div class="sec-title">접근·반출 기록 ${tag('연결 계층')}</div>
          <ul class="log" style="padding:0">${access.sort((a, b) => b.t - a.t).map((l) => `<li style="grid-template-columns:44px 1fr"><span class="lt">${fmtT(l.t)}</span><span>${esc(l.who)} · ${esc(l.act)}</span></li>`).join('')}</ul>
        </div>
      </div>`;
  };


  /* A-09 관리자 대시보드 — 운영자만. 회차별·연도별 응시자 수와 합격률(모의 값) */
  const fmtN = (n) => n.toLocaleString('ko-KR');
  const passRate = (r) => r.passed / r.takers; // 합격자 합 ÷ 응시자 합(회차 합격률을 평균 내지 않는다)
  function examRows(view) {
    if (view === 'round') return D.EXAMS.map((e) => ({ k: e.key, lab: `${e.round}회`, grp: e.round === 1 ? `${e.year}년` : '', full: `${e.year}년 ${e.round}회차`, takers: e.takers, passed: e.passed, n: 1 }));
    return [...new Set(D.EXAMS.map((e) => e.year))].map((y) => {
      const list = D.EXAMS.filter((e) => e.year === y);
      return { k: String(y), lab: `${y}년`, grp: '', full: `${y}년 회차 ${list.length}개 합계`, takers: list.reduce((a, e) => a + e.takers, 0), passed: list.reduce((a, e) => a + e.passed, 0), n: list.length };
    });
  }
  // 눈금 4칸이 딱 떨어지는 맨 위 값 — 한 칸 크기를 1·2·2.5·3·4·5·10 × 10ⁿ 중에서 고른다
  function niceTop(v) { const raw = v / 4, m = Math.pow(10, Math.floor(Math.log10(raw))); const st = [1, 2, 2.5, 3, 4, 5, 10].find((k) => k * m >= raw) * m; return st * 4; }
  function takersChart(rows, view) {
    const W = 560, H = 200, L = 52, R = 8, T = 18, B = view === 'round' ? 36 : 22, ph = H - T - B;
    const top = niceTop(Math.max(...rows.map((r) => r.takers)) * 1.08), bw = (W - L - R) / rows.length, w = Math.min(34, bw * 0.6);
    const Y = (v) => T + (1 - v / top) * ph;
    return `<svg class="chart dash-chart" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${view === 'round' ? '회차별' : '연도별'} 응시자 수 막대 차트" data-key="takers-${view}">
      ${[0, 1, 2, 3, 4].map((i) => { const v = (top / 4) * i; return `<line class="${i ? 'grid' : 'axis'}" x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${L - 6}" y="${Y(v) + 3}" text-anchor="end">${fmtN(v)}</text>`; }).join('')}
      ${rows.map((r, i) => { const x = L + bw * i + (bw - w) / 2, y = Y(r.takers); const last = i === rows.length - 1;
        return `<g class="bar-g" data-ctip="${r.full} · 응시자 ${fmtN(r.takers)}명"><rect class="hit" x="${L + bw * i}" y="${T}" width="${bw}" height="${ph}"/><rect class="vbar${last ? ' cur' : ''}" x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${(T + ph - y).toFixed(1)}" rx="3" style="animation-delay:${i * 35}ms"/>
          ${view === 'year' || last ? `<text class="vlab${last ? ' cur' : ''}" x="${(x + w / 2).toFixed(1)}" y="${(y - 5).toFixed(1)}" text-anchor="middle">${fmtN(r.takers)}</text>` : ''}
          <text x="${(x + w / 2).toFixed(1)}" y="${H - B + 13}" text-anchor="middle">${r.lab}</text>${r.grp ? `<text class="grp" x="${(L + bw * i + 2).toFixed(1)}" y="${H - 4}">${r.grp}</text>` : ''}</g>`; }).join('')}
    </svg>`;
  }
  function rateChart(rows, view) {
    const W = 560, H = 200, L = 52, R = 8, T = 18, B = view === 'round' ? 36 : 22, ph = H - T - B;
    const rs = rows.map(passRate), lo = Math.floor(Math.min(...rs) * 20) / 20 - 0.05, hi = Math.ceil(Math.max(...rs) * 20) / 20 + 0.05;
    const bw = (W - L - R) / rows.length, X = (i) => L + bw * i + bw / 2, Y = (v) => T + (1 - (v - lo) / (hi - lo)) * ph;
    const ticks = []; for (let v = lo; v <= hi + 1e-9; v += 0.05) ticks.push(+v.toFixed(2));
    const lastI = rows.length - 1;
    return `<svg class="chart dash-chart" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="${view === 'round' ? '회차별' : '연도별'} 합격률 선 차트" data-key="rate-${view}">
      ${ticks.map((v, i) => `<line class="${i ? 'grid' : 'axis'}" x1="${L}" x2="${W - R}" y1="${Y(v)}" y2="${Y(v)}"/><text x="${L - 6}" y="${Y(v) + 3}" text-anchor="end">${Math.round(v * 100)}%</text>`).join('')}
      <polyline class="curve draw" pathLength="1" points="${rows.map((r, i) => `${X(i).toFixed(1)},${Y(rs[i]).toFixed(1)}`).join(' ')}"/>
      ${rows.map((r, i) => `<g class="pt-g" data-ctip="${r.full} · 합격률 ${(rs[i] * 100).toFixed(1)}% (합격 ${fmtN(r.passed)}명 ÷ 응시 ${fmtN(r.takers)}명)"><rect class="hit" x="${L + bw * i}" y="${T}" width="${bw}" height="${ph}"/><circle class="draw-dot" cx="${X(i).toFixed(1)}" cy="${Y(rs[i]).toFixed(1)}" r="4" style="animation-delay:${300 + i * (700 / rows.length)}ms"/>
        ${view === 'year' || i === lastI ? `<text class="vlab" x="${X(i).toFixed(1)}" y="${(Y(rs[i]) - 9).toFixed(1)}" text-anchor="middle">${(rs[i] * 100).toFixed(1)}%</text>` : ''}
        <text x="${X(i).toFixed(1)}" y="${H - B + 13}" text-anchor="middle">${r.lab}</text>${r.grp ? `<text class="grp" x="${(L + bw * i + 2).toFixed(1)}" y="${H - 4}">${r.grp}</text>` : ''}</g>`).join('')}
    </svg>`;
  }
  V['A-09'] = (p) => {
    if (!can(p.id)) {
      const home = D.ROLES[S.role].home;
      return `${pageHead(p, '운영자만 들어올 수 있는 화면이에요.')}
        <div class="panel"><div class="empty denied anim"><span class="denied-ic">${ICON.lock}</span><p class="et">이 화면을 볼 권한이 없어요</p>
          <p class="es">관리자 대시보드는 운영자 역할로만 열려요. 지금 역할(${esc(S.role)})로는 들어올 수 없어요</p>
          <button class="btn btn-main btn-sm" data-act="nav" data-to="${home}">${ICON.back}내 첫 화면으로 돌아가기</button></div></div>`;
    }
    const view = S.dash, rows = examRows(view), all = examRows('year');
    const tT = all.reduce((a, r) => a + r.takers, 0), tP = all.reduce((a, r) => a + r.passed, 0);
    const lastR = D.EXAMS[D.EXAMS.length - 1], prevR = D.EXAMS[D.EXAMS.length - 2], diff = lastR.takers - prevR.takers;
    const lastV = rows[rows.length - 1], prevV = rows[rows.length - 2], pct = (lastV.takers / prevV.takers - 1) * 100;
    const seg = `<span class="seg dash-seg" role="group" aria-label="보기 단위"><button type="button" class="${view === 'round' ? 'on' : ''}" data-act="dashView" data-v="round" aria-pressed="${view === 'round'}">${ICON.bars}회차별</button><button type="button" class="${view === 'year' ? 'on' : ''}" data-act="dashView" data-v="year" aria-pressed="${view === 'year'}">${ICON.cal}연도별</button></span>`;
    const span = `${D.EXAMS[0].year}~${lastR.year}년 ${D.EXAMS.length}개 회차`;
    return `${pageHead(p, '회차별·연도별 응시자 수와 합격률을 한눈에 봐요. 값은 모두 예시예요.', seg)}
      <div class="stats">
        <div class="stat"><div class="lab">누적 응시자 ${mock()}</div><div class="val">${fmtN(tT)}<small>명</small></div></div>
        <div class="stat"><div class="lab">누적 합격자 ${mock()}</div><div class="val">${fmtN(tP)}<small>명</small></div></div>
        <div class="stat"><div class="lab">전체 합격률${help('전체 합격자 수를 전체 응시자 수로 나눈 값이에요. 회차 합격률의 평균이 아니에요')} ${mock()}</div><div class="val">${(tP / tT * 100).toFixed(1)}%</div></div>
        <div class="stat"><div class="lab">${view === 'year' ? '최근 연도' : '최근 회차'} 응시자${help(view === 'year' ? `${lastV.full.replace(/ 회차 \d+개 합계$/, '')} 응시자 합계예요. 앞 연도보다 ${lastV.takers - prevV.takers >= 0 ? '+' : ''}${fmtN(lastV.takers - prevV.takers)}명` : `${lastR.year}년 ${lastR.round}회차 값이에요. 앞 회차보다 ${diff >= 0 ? '+' : ''}${fmtN(diff)}명`, 1)} ${mock()}</div><div class="val">${fmtN(lastV.takers)}<small>명</small></div><div class="delta">${view === 'year' ? '직전 연도' : '직전 회차'} 대비 ${pct >= 0 ? '+' : ''}${pct.toFixed(1)}%</div></div>
      </div>
      <div class="cols cols-2 dash-cols">
        <div class="panel panel-pad"><div class="sec-title">${view === 'round' ? '회차별' : '연도별'} 응시자 수 ${mock()} <span class="aside">${span}</span></div>${takersChart(rows, view)}</div>
        <div class="panel panel-pad"><div class="sec-title">${view === 'round' ? '회차별' : '연도별'} 합격률 ${mock()} <span class="aside">합격자 ÷ 응시자</span></div>${rateChart(rows, view)}</div>
      </div>
      <div class="panel" style="margin-top:16px"><div class="panel-pad" style="padding-bottom:4px"><div class="sec-title">${view === 'round' ? '회차별' : '연도별'} 수치 ${mock()} <span class="aside">${view === 'year' ? '연도 값은 그해 회차를 더한 값이고, 합격률은 합격자 합을 응시자 합으로 나눠요' : '차트에 마우스를 올려도 같은 값이 보여요'}</span></div></div>
        <table class="table dash-table" data-key="dash-table-${view}"><thead><tr><th>${view === 'round' ? '회차' : '연도'}</th>${view === 'year' ? '<th class="num">회차 수</th>' : ''}<th class="num">응시자</th><th class="num">합격자</th><th class="num">합격률</th></tr></thead>
        <tbody>${(() => { const maxT = Math.max(...rows.map((r) => r.takers)), avg = tP / tT, yr = (r) => parseInt(r.full, 10); const rev = rows.slice().reverse();
          return rev.map((r, i) => `<tr class="${view === 'round' && i > 0 && yr(rev[i - 1]) !== yr(r) ? 'yr-start' : ''}"><td>${r.full.replace(/ 회차 \d+개 합계$/, '')}${i === 0 ? '<span class="rec-badge">최근</span>' : ''}</td>${view === 'year' ? `<td class="num">${r.n}</td>` : ''}<td class="num"><span class="tk"><b>${fmtN(r.takers)}</b><i style="width:${(r.takers / maxT * 100).toFixed(1)}%"></i></span></td><td class="num">${fmtN(r.passed)}</td><td class="num rate ${passRate(r) >= avg ? 'hi' : 'lo'}">${(passRate(r) * 100).toFixed(1)}%</td></tr>`).join(''); })()}</tbody></table></div>`;
  };

  /* 차트 말풍선 — 막대·점 위에 마우스를 올리면 값이 뜬다(표에도 같은 값) */
  const ctip = document.createElement('div'); ctip.className = 'chart-tip'; ctip.setAttribute('role', 'tooltip'); document.body.appendChild(ctip);
  document.addEventListener('pointerover', (e) => {
    const g = e.target.closest && e.target.closest('[data-ctip]'); if (!g) { ctip.classList.remove('show'); return; }
    const mark = g.querySelector('.vbar, .draw-dot') || g; const r = mark.getBoundingClientRect();
    ctip.textContent = g.dataset.ctip; ctip.style.left = (r.left + r.width / 2) + 'px'; ctip.style.top = r.top + 'px'; ctip.classList.add('show');
  });
  document.addEventListener('scroll', () => ctip.classList.remove('show'), true);

  /* 디자인시스템 — 외형만 보여 준다 */
  const dsRow = (title, desc, body) => `<section class="ds-row"><div class="ds-head"><h2>${title}</h2><p>${desc}</p></div><div class="ds-body">${body}</div></section>`;
  V.DS = () => {
    const ds = S.ds || (S.ds = { seg: 'a', sw: true, num: 3, sel: '하' });
    const palCell = (k) => { const b = PAL_BASE[k]; return `<div class="ds-cell"><button type="button" class="ds-sw ds-sw-btn" data-act="dsColor" data-k="${k}" aria-haspopup="dialog" aria-expanded="${pal.trig && pal.k === k ? 'true' : 'false'}" aria-label="${b.name} 바꾸기"><span class="ds-chip" style="background:var(--${k})"></span><b>${b.name}</b><span class="small muted">${b.use}</span><span class="small muted" data-hex="${k}">${palCur(k)}</span></button><span class="ds-warn" data-warn="${k}" role="status"></span></div>`; };
    const palAuto = (a) => `<div class="ds-cell"><div class="ds-sw"><span class="ds-chip" style="background:var(--${a.v})"></span><b>${a.name}</b><span class="small muted">${a.use}</span><span class="small muted"><span data-hex="${a.v}">${readVar(a.v)}</span><span class="ds-auto">${a.from}에서 자동</span></span></div></div>`;
    return `<div class="page-head"><div><div class="eyebrow">시연 화면 공통${mock('화면 예시')}</div><h1>디자인시스템</h1>
      <p class="desc">시연 화면에서 쓰는 색·글자·부품을 모아 둔 곳이에요. 눌러 보면 실제로 움직여요.</p></div></div>
      <div class="panel ds">
      ${dsRow('색', '주색·보조색·글자색 세 가지가 기준이고, 강조색은 최근·추천·주목 데이터 표시용이에요. 칸을 누르면 팔레트가 열리고, 고른 색이 화면 전체에 바로 반영돼요', `<div class="ds-line"><button class="btn btn-quiet" data-act="palReset">${ICON.reset}원래대로</button><button class="btn btn-sub" data-act="palCopy">${ICON.copy}색 값 복사</button></div>
        <div class="ds-grid" style="margin-top:14px">${palCell('main')}${palCell('sub')}${palCell('ink')}</div>
        <div class="ds-grid" style="margin-top:12px">${palCell('alert')}${palCell('off-bg')}${palCell('bg')}</div>
        <div class="ds-grid" style="margin-top:12px">${palCell('accent')}</div>
        <div class="ds-sub-title">자동으로 만들어지는 색</div>
        <div class="ds-grid">${PAL_AUTO.map(palAuto).join('')}</div>
        <p class="hint" style="margin-top:12px">위반 표시는 주색을 따라 바뀌지 않아요. 글자 대비가 너무 낮아지면 칸 옆에 알려 드려요</p>`)}
      ${dsRow('글자', '프리텐다드 하나로 써요. 크기는 네 단계', `<div class="ds-type">
        <div><span class="small muted">페이지 제목</span><p style="font-size:20px;font-weight:700">출제부터 채점까지</p></div>
        <div><span class="small muted">구획 제목</span><p style="font-size:13px;font-weight:600">AI 사전검토</p></div>
        <div><span class="small muted">본문</span><p style="font-size:13px">규칙 단위 판정과 근거를 보고 문항마다 결정해요.</p></div>
        <div><span class="small muted">보조 설명</span><p style="font-size:11px;color:var(--ink-3)">화면 구성을 보여 주려고 새로 쓴 예시예요.</p></div></div>`)}
      ${dsRow('버튼', '모든 버튼은 면이나 테두리가 있어요. 메인은 화면마다 하나, 회색은 못 누를 때만', `<div class="ds-line">
        <button class="btn btn-main">${ICON.check}채택</button><button class="btn btn-sub">${ICON.edit}수정 요청</button><button class="btn btn-quiet">다음 화면${ICON.arrow}</button><button class="btn btn-alert">${ICON.x}폐기</button><button class="btn btn-main" disabled>못 누름</button></div>
        <div class="ds-line"><button class="btn btn-main btn-lg">크게</button><button class="btn btn-main">보통</button><button class="btn btn-main btn-sm">작게</button></div>`)}
      ${dsRow('상태 표시', '판정은 세 단계, 진행 상태는 같은 모양으로', `<div class="ds-line">${chipV('pass')}${chipV('check')}${chipV('fail')}<span class="chip wait">대기</span><span class="chip done">확정</span><span class="chip off">폐기</span>${confChip('high')}${confChip('low')}</div>
        <div class="ds-line"><span class="mock">예시</span><span class="tag">제품 꼬리표</span><span class="layer l1">업무 화면</span><span class="layer l2">연결 계층</span><span class="layer l3">제품 엔진</span></div>`)}
      ${dsRow('입력', '선택 상자·스위치·세그먼트·숫자 조절', `<div class="ds-line">
        ${selHTML({ value: ds.sel, label: '난이도', change: 'dsSel', options: ['하', '중', '상'] })}
        <label class="switch"><input type="checkbox" data-change="dsSw"${ds.sw ? ' checked' : ''}><span class="track"></span>AI 점수 숨김</label>
        <span class="seg"><button class="${ds.seg === 'a' ? 'on' : ''}" data-act="dsSeg" data-v="a">원문</button><button class="${ds.seg === 'b' ? 'on' : ''}" data-act="dsSeg" data-v="b">정규화본</button></span>
        <span class="stepper"><button data-act="dsNum" data-d="-1" aria-label="내리기" ${ds.num <= 0 ? 'disabled' : ''}>−</button><output>${ds.num}</output><button data-act="dsNum" data-d="1" aria-label="올리기" ${ds.num >= 5 ? 'disabled' : ''}>+</button></span></div>
        <div class="ds-line" style="max-width:420px"><input class="input" placeholder="고친 내용을 적어 주세요" aria-label="입력 예시"></div>`)}
      ${dsRow('단계 띠', '화면 위에 늘 지금 단계를 보여 줘요', stepsHTML(D.ITEM_STEPS, { now: 3, meta: 'Q3 · 출제위원 검토' }))}
      ${dsRow('표', '선을 얇게, 고른 줄은 옅은 주색 바탕', `<table class="table" style="max-width:560px"><thead><tr><th>문항</th><th>AI 판정</th><th>상태</th></tr></thead><tbody>
        <tr><td><b>Q1</b></td><td>${chipV('pass')}</td><td>${stageChip('approve')}</td></tr><tr class="pick"><td><b>Q3</b></td><td>${chipV('fail')}</td><td>${stageChip('revise')}</td></tr><tr><td><b>Q5</b></td><td>${chipV('check')}</td><td>${stageChip('done')}</td></tr></tbody></table>`)}
      ${dsRow('문항 표시', '규칙에 걸린 낱말은 빨간 밑줄, 수정을 적용해 고친 낱말은 파란 밑줄', `<div style="max-width:560px">${itemPanel('Q3').replace('class="qbox"', 'class="qbox" style="padding:0"')}</div>`)}
      ${dsRow('알림과 창', '결과 알림은 가운데 아래 토스트, 되돌리기 어려운 결정은 확인 창, 기획 내용은 오른쪽 서랍(스페이스바로도 열고 닫음)', `<div class="ds-line">
        <button class="btn btn-sub" data-act="dsToast">토스트 띄우기</button><button class="btn btn-alert" data-act="dsToast" data-k="alert">경고 토스트</button>
        <button class="btn btn-quiet" data-act="dsModal">확인 창 열기</button><button class="btn btn-quiet" data-act="dsDrawer">기획 서랍 열기</button></div>`)}
      ${dsRow('움직임', '화면 전환은 블러 디졸브, 목록은 순차 등장, 버튼은 누른 자리에서 물결이 퍼져요', `<div class="ds-line"><button class="btn btn-main" data-act="dsAnim">다시 보기</button><div class="ds-anim" data-key="anim-${ds.anim || 0}"><span class="anim" style="animation-delay:0ms">카드</span><span class="anim" style="animation-delay:60ms">카드</span><span class="anim" style="animation-delay:120ms">카드</span></div></div>
        <p class="hint">움직임 줄이기 설정이면 이동 없이 투명도만 바뀌어요.</p>`)}
      </div>`;
  };


  /* ───────── 색 팔레트(동작) ───────── */
  const pal = { el: null, trig: null, k: null, hsv: null, drag: false };
  const palCur = (k) => (S.theme && S.theme[k]) || PAL_BASE[k].def;
  const palReduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* 기준 색을 바탕 요소에 덮어 쓴다. instant 이거나 움직임 줄이기 설정이면 이 순간만 모든 요소의 전환을 꺼서 색이 한 번에 바뀐다.
     (처음 불러올 때도 instant — 기본 색에서 저장된 색으로 번지는 전환이 걸려 첫 렌더가 옛 색을 읽는 일을 막는다) */
  function applyTheme(instant) {
    const root = document.documentElement; const st = root.style;
    const now = instant || matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (now) root.classList.add('pal-instant');
    Object.keys(PAL_BASE).forEach((k) => { const v = S.theme && S.theme[k]; if (v) st.setProperty('--' + k, v); else st.removeProperty('--' + k); });
    if (now) { void getComputedStyle(root).backgroundColor; void document.body.offsetWidth; requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('pal-instant'))); }
  }
  /* 대비 경고 — 막지는 않고 칸 옆에 작게 알린다 */
  const PAL_CHECK = {
    main: { txt: '흰 글자', min: 4.5, ratio: () => contrast(palCur('main'), '#FFFFFF') },
    sub: { txt: '흰 글자', min: 2.5, ratio: () => contrast(palCur('sub'), '#FFFFFF') },
    alert: { txt: '흰 글자', min: 4.5, ratio: () => contrast(palCur('alert'), '#FFFFFF') },
    ink: { txt: '글자와 바탕', min: 4.5, ratio: () => contrast(palCur('ink'), palCur('bg')) },
    bg: { txt: '글자와 바탕', min: 4.5, ratio: () => contrast(palCur('ink'), palCur('bg')) },
    accent: { txt: '흰 바탕 글자', min: 4.5, ratio: () => contrast(palCur('accent'), '#FFFFFF') },
  };
  function palWarn() {
    document.querySelectorAll('[data-warn]').forEach((el) => {
      const c = PAL_CHECK[el.dataset.warn]; const r = c ? c.ratio() : 99; const low = r < c?.min;
      if (low) el.textContent = `${c.txt} 대비 낮음 ${r.toFixed(1)} : 1`;
      el.classList.toggle('show', !!low);
    });
  }
  function palText() { document.querySelectorAll('[data-hex]').forEach((el) => { const k = el.dataset.hex; const t = PAL_BASE[k] ? palCur(k) : readVar(k); if (el.textContent !== t) el.textContent = t; }); }
  let palTimer = 0;
  /* 바뀐 값을 화면에 맞춘다. 파생 색 글자는 색이 다 바뀐 뒤에 읽는다(끌 때나 움직임 줄이기면 바로) */
  function palSync(now) {
    palWarn(); clearTimeout(palTimer);
    document.querySelectorAll('[data-hex]').forEach((el) => { if (PAL_BASE[el.dataset.hex] && el.textContent !== palCur(el.dataset.hex)) el.textContent = palCur(el.dataset.hex); });
    if (now || palReduced()) palText();
    if (!palReduced()) palTimer = setTimeout(palText, 380); // 전환이 끝난 뒤 한 번 더 읽어 파생 색 글자를 맞춘다
  }
  function palSet(k, hex, drag) {
    const root = document.documentElement;
    root.classList.toggle('pal-drag', !!drag);
    if (hex === PAL_BASE[k].def) delete S.theme[k]; else S.theme[k] = hex;
    applyTheme(); save(); palSync(!!drag);
  }
  function palClose(focus) {
    const { el, trig } = pal; if (!el) return;
    document.documentElement.classList.remove('pal-drag');
    el.removeAttribute('data-shown'); trig && trig.setAttribute('aria-expanded', 'false'); trig && trig.removeAttribute('data-open');
    setTimeout(() => el.remove(), 300);
    if (focus && trig) trig.focus();
    pal.el = null; pal.trig = null; pal.k = null;
  }
  function palPaint() {
    const { el, k, hsv } = pal; if (!el) return;
    const cur = palCur(k);
    el.querySelector('.pal-sv').style.setProperty('--hue', hsvHex(hsv.h, 1, 1));
    const sv = el.querySelector('.pal-sv .pal-thumb'); sv.style.left = hsv.s * 100 + '%'; sv.style.top = (1 - hsv.v) * 100 + '%';
    el.querySelector('.pal-hue .pal-thumb').style.left = hsv.h / 360 * 100 + '%';
    el.querySelector('.pal-sv').setAttribute('aria-valuetext', `채도 ${Math.round(hsv.s * 100)}%, 밝기 ${Math.round(hsv.v * 100)}%`);
    el.querySelector('.pal-hue').setAttribute('aria-valuenow', Math.round(hsv.h));
    el.querySelector('.pal-now').style.background = cur;
    const inp = el.querySelector('.pal-hex'); if (document.activeElement !== inp) inp.value = cur;
    el.querySelectorAll('.pal-dot').forEach((d) => d.setAttribute('aria-pressed', String(d.dataset.c === cur)));
  }
  function palFromHex(hex, drag) {
    const h = hexHsv(hex); if (h.s === 0 || h.v === 0) h.h = pal.hsv.h; pal.hsv = h;
    palSet(pal.k, hex, drag); palPaint();
  }
  function palFromHsv(drag) { const { h, s, v } = pal.hsv; palSet(pal.k, hsvHex(h, s, v), drag); palPaint(); }
  function palOpen(trig) {
    if (pal.trig === trig) { palClose(); return; }
    palClose(); selClose();
    const k = trig.dataset.k; const b = PAL_BASE[k];
    const el = document.createElement('div'); el.className = 'pal-float'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', `${b.name} 고르기`);
    el.innerHTML = `<div class="pal-sv" tabindex="0" role="slider" aria-label="채도와 밝기" aria-valuemin="0" aria-valuemax="100"><span class="pal-thumb"></span></div>
      <div class="pal-hue" tabindex="0" role="slider" aria-label="색상" aria-valuemin="0" aria-valuemax="360"><span class="pal-thumb"></span></div>
      <div class="pal-row"><span class="pal-now" aria-hidden="true"></span><input class="input pal-hex" maxlength="7" spellcheck="false" autocomplete="off" aria-label="${b.name} 색 값"></div>
      <div class="pal-presets" role="group" aria-label="추천 색">${b.presets.map((c) => `<button type="button" class="pal-dot" data-c="${c}" style="background:${c}" aria-label="${c}"></button>`).join('')}</div>`;
    const r = trig.getBoundingClientRect(); const W = 236;
    const below = innerHeight - r.bottom; const top = below < 300 && r.top > below;
    Object.assign(el.style, { position: 'fixed', zIndex: 70, width: W + 'px', left: Math.max(8, Math.min(r.left, innerWidth - W - 8)) + 'px', transformOrigin: top ? 'bottom left' : 'top left' });
    if (top) { el.style.bottom = innerHeight - r.top + 6 + 'px'; el.dataset.side = 'top'; } else el.style.top = r.bottom + 6 + 'px';
    document.body.appendChild(el);
    Object.assign(pal, { el, trig, k, hsv: hexHsv(palCur(k)) });
    trig.setAttribute('aria-expanded', 'true'); trig.setAttribute('data-open', '');
    palPaint();
    // 끌기: 눌러 잡은 동안은 색 전환을 끄고 손을 따라가게 한다
    const grab = (box, move) => box.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return; e.preventDefault(); box.focus({ preventScroll: true }); box.setPointerCapture(e.pointerId);
      const run = (ev) => { const rc = box.getBoundingClientRect(); move(Math.min(1, Math.max(0, (ev.clientX - rc.left) / rc.width)), Math.min(1, Math.max(0, (ev.clientY - rc.top) / rc.height))); palFromHsv(true); };
      run(e);
      const up = () => { box.removeEventListener('pointermove', run); box.removeEventListener('pointerup', up); box.removeEventListener('pointercancel', up); document.documentElement.classList.remove('pal-drag'); palSync(); };
      box.addEventListener('pointermove', run); box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
    });
    grab(el.querySelector('.pal-sv'), (x, y) => { pal.hsv.s = x; pal.hsv.v = 1 - y; });
    grab(el.querySelector('.pal-hue'), (x) => { pal.hsv.h = x * 360; });
    const step = (e, fn) => { if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return; e.preventDefault(); e.stopPropagation(); const d = e.shiftKey ? 5 : 1; fn(e.key === 'ArrowRight' ? d : e.key === 'ArrowLeft' ? -d : 0, e.key === 'ArrowUp' ? d : e.key === 'ArrowDown' ? -d : 0); palFromHsv(false); };
    el.querySelector('.pal-sv').addEventListener('keydown', (e) => step(e, (dx, dy) => { pal.hsv.s = Math.min(1, Math.max(0, pal.hsv.s + dx * 0.02)); pal.hsv.v = Math.min(1, Math.max(0, pal.hsv.v + dy * 0.02)); }));
    el.querySelector('.pal-hue').addEventListener('keydown', (e) => step(e, (dx, dy) => { pal.hsv.h = Math.min(360, Math.max(0, pal.hsv.h + (dx + dy) * 3)); }));
    const inp = el.querySelector('.pal-hex');
    inp.addEventListener('input', () => { const m = inp.value.trim().replace(/^#/, ''); if (/^[0-9a-f]{6}$/i.test(m)) palFromHex(normHex(m), false); });
    inp.addEventListener('change', () => { const h = normHex(inp.value); if (h) palFromHex(h, false); inp.value = palCur(pal.k); });
    el.addEventListener('click', (e) => { const d = e.target.closest('.pal-dot'); if (d) palFromHex(d.dataset.c, false); });
    el.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); palClose(true); } else if (e.key === 'Tab') { const f = [...el.querySelectorAll('[tabindex="0"], input, button')]; const i = f.indexOf(document.activeElement); const n = e.shiftKey ? i - 1 : i + 1; if (n < 0 || n >= f.length) { e.preventDefault(); palClose(true); } } });
    requestAnimationFrame(() => requestAnimationFrame(() => el.setAttribute('data-shown', '')));
    setTimeout(() => { if (pal.el === el) el.querySelector('.pal-sv').focus({ preventScroll: true }); }, 60);
  }
  document.addEventListener('pointerdown', (e) => { if (pal.el && !pal.el.contains(e.target) && !pal.trig.contains(e.target)) palClose(); }, true);
  addEventListener('resize', () => palClose()); document.addEventListener('scroll', (e) => { if (pal.el && !pal.el.contains(e.target)) palClose(); }, true);
  async function palCopy() {
    const rows = Object.keys(PAL_BASE).map((k) => `--${k}: ${palCur(k)}; /* ${PAL_BASE[k].name} */`).concat(PAL_AUTO.map((a) => `--${a.v}: ${readVar(a.v)}; /* ${a.name} · ${a.from}에서 자동 */`));
    const text = rows.join('\n');
    try { await navigator.clipboard.writeText(text); } catch (e) {
      const t = document.createElement('textarea'); t.value = text; t.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(t); t.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (e2) { /* 막힘 */ } t.remove();
      if (!ok) { toast('복사하지 못했어요. 브라우저의 복사 권한을 확인해 주세요', 'alert'); return; }
    }
    toast('색 값을 복사했어요');
  }
  function palReset() {
    if (!Object.keys(S.theme).length) { toast('이미 기본 색이에요'); return; }
    S.theme = {}; applyTheme(); save(); palClose(); palSync(); toast('기본 색으로 되돌렸어요');
  }

  /* 본문 관성 스크롤 — 아틀라스 432 '관성 스크롤'(마에스트로 gesture.tsx MomentumScroll)을 순수 JS 로 옮김.
     위치 y·속도 v 하나를 두 방식이 같이 쓴다: 끌다 놓으면 v 가 감속하며 남고(관성), 휠·키는 목표 target 으로
     임계 감쇠 스프링이 끌고 간다(부드럽게). 스프링은 지금 v 를 이어받아 튕기는 중에 휠을 굴려도 끊기지 않는다.
     시연 화면은 앵커·스티키·화면 전환 뒤 맨 위로를 지키려고 transform 대신 본문의 실제 스크롤 위치를 움직인다.
     잡으면 멈추고, 움직임 줄이기 설정이면 브라우저 기본 스크롤로 둔다 */
  const scroller = (() => {
    const DECAY = 3, SEEK = 16, LINE = 40;
    const main = document.getElementById('main');
    const m = { y: 0, v: 0, target: null, raf: 0, last: 0, held: false, drag: false, py: 0, pt: 0, sx: 0, sy: 0, ours: -1 };
    const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
    const max = () => Math.max(0, main.scrollHeight - main.clientHeight);
    const paint = () => {
      const top = max();
      if (m.y < 0 || m.y > top) { m.y = Math.max(0, Math.min(top, m.y)); if (!m.held && m.target === null) m.v = 0; }
      m.ours = Math.round(m.y);
      main.scrollTop = m.y;
    };
    const frame = (now) => {
      const dt = Math.min(0.05, (now - m.last) / 1000); m.last = now;
      if (m.held) m.v = 0;
      else if (m.target !== null) {
        for (let left = dt; left > 0; left -= 1 / 120) {
          const h = Math.min(left, 1 / 120);
          m.v += (SEEK * SEEK * (m.target - m.y) - 2 * SEEK * m.v) * h;
          m.y += m.v * h;
        }
        if (Math.abs(m.target - m.y) < 0.5 && Math.abs(m.v) < 8) { m.y = m.target; m.target = null; m.v = 0; }
      } else if (Math.abs(m.v) > 4) { m.y += m.v * dt; m.v *= Math.exp(-dt * DECAY); }
      else m.v = 0;
      paint();
      m.raf = !m.held && (m.v !== 0 || m.target !== null) ? requestAnimationFrame(frame) : 0;
    };
    const kick = () => { if (m.raf) return; m.last = performance.now(); m.raf = requestAnimationFrame(frame); };
    const stop = () => { cancelAnimationFrame(m.raf); m.raf = 0; m.v = 0; m.target = null; m.held = false; m.drag = false; };
    const sync = () => { m.y = main.scrollTop; m.ours = Math.round(m.y); };
    const by = (dy, absolute) => {
      if (m.held) return;
      const base = m.target ?? m.y;
      const to = Math.max(0, Math.min(max(), absolute ? dy : base + dy));
      m.target = to; kick();
    };
    // 스크롤바 끌기·scrollIntoView 처럼 바깥에서 움직인 위치는 받아들이고 진행 중인 움직임을 멈춘다
    main.addEventListener('scroll', () => {
      if (Math.abs(main.scrollTop - m.ours) > 1) { cancelAnimationFrame(m.raf); m.raf = 0; m.v = 0; m.target = null; sync(); }
    }, { passive: true });
    // 안쪽에 따로 스크롤되는 칸이 그 방향으로 더 갈 수 있으면 그 칸에 맡긴다(이중 스크롤 방지)
    const innerScrolls = (el, dy) => {
      for (; el && el !== main; el = el.parentElement) {
        const cs = getComputedStyle(el);
        if (/(auto|scroll)/.test(cs.overflowY) && el.scrollHeight > el.clientHeight + 1) {
          if ((dy > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 1) || (dy < 0 && el.scrollTop > 0)) return true;
        }
      }
      return false;
    };
    main.addEventListener('wheel', (e) => {
      if (reduced() || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || innerScrolls(e.target, e.deltaY)) return;
      e.preventDefault();
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? main.clientHeight : 1;
      by(e.deltaY * unit);
    }, { passive: false });
    // 키보드 — 글 입력·선택 상자·확인 창이 아니면 본문을 부드럽게. 스페이스바는 기획 서랍 몫이라 쓰지 않는다
    document.addEventListener('keydown', (e) => {
      if (reduced() || e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return;
      const t = e.target;
      if (t.closest && t.closest('input, textarea, [contenteditable="true"], .sel, .sel-float, .pal-float, .drawer, .modal-back')) return;
      if (document.querySelector('.modal-back') || document.querySelector('.sel-float') || document.querySelector('.pal-float')) return;
      const page = main.clientHeight * 0.85;
      const keys = { ArrowDown: () => by(LINE), ArrowUp: () => by(-LINE), PageDown: () => by(page), PageUp: () => by(-page), Home: () => by(0, true), End: () => by(max(), true) };
      if (!keys[e.key]) return;
      e.preventDefault(); keys[e.key]();
    });
    // 끌기 — 마우스로 빈 곳을 6px 넘게 끌면 잡는다. 단추·입력·파형 같은 조작 부품 위에서는 시작하지 않는다
    const NO_DRAG = 'a, button, input, textarea, select, label, summary, .sel, [data-act], .wave, .json, [contenteditable="true"], .switch';
    main.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.pointerType === 'touch' || reduced() || e.target.closest(NO_DRAG)) return;
      cancelAnimationFrame(m.raf); m.raf = 0; m.v = 0; m.target = null; sync(); // 잡으면 관성·부드러운 이동 모두 그 자리에서 멈춘다
      m.held = true; m.drag = false; m.sx = e.clientX; m.sy = m.py = e.clientY; m.pt = performance.now(); m.pid = e.pointerId;
    });
    main.addEventListener('pointermove', (e) => {
      if (!m.held || e.pointerId !== m.pid) return;
      if (!m.drag) {
        if (Math.hypot(e.clientX - m.sx, e.clientY - m.sy) < 6) return;
        m.drag = true; try { main.setPointerCapture(e.pointerId); } catch (err) { /* 합성 포인터 등 */ } main.classList.add('dragging');
        const sel = getSelection(); if (sel) sel.removeAllRanges();
      }
      const now = performance.now(); const dy = e.clientY - m.py; const dt = Math.max(0.001, (now - m.pt) / 1000);
      m.y -= dy; m.v = m.v * 0.5 + (-dy / dt) * 0.5; m.py = e.clientY; m.pt = now;
      paint();
    });
    const release = (e, cancel) => {
      if (!m.held) return;
      const dragged = m.drag;
      m.held = false; m.drag = false; main.classList.remove('dragging');
      if (main.hasPointerCapture && main.hasPointerCapture(e.pointerId)) main.releasePointerCapture(e.pointerId);
      if (!dragged || cancel || performance.now() - m.pt > 90) m.v = 0;
      if (dragged) { const eat = (ev) => { ev.stopPropagation(); ev.preventDefault(); }; addEventListener('click', eat, { capture: true, once: true }); setTimeout(() => removeEventListener('click', eat, true), 0); }
      kick();
    };
    main.addEventListener('pointerup', (e) => release(e));
    main.addEventListener('pointercancel', (e) => release(e, true));
    return { stop, sync, by, state: m };
  })();


  /* 숫자 카운트업 — 아틀라스 364(마에스트로 fx.tsx TaCount)를 순수 JS로 옮김. 끝으로 갈수록 느려지는 감속
     v = 목표 × (1 − (1 − t)³), 0.9초. 처음 뜰 때 0→값, 값이 바뀌면 이전 값→새 값, 끝나면 원래 글자 그대로
     (천 단위 쉼표·소수 자리·앞뒤 글자 유지). 숫자 폭은 tabular-nums 로 고정. 단계 카운터 숫자는 rollNums 가 따로 맡는다 */
  const COUNT_MS = 900;
  const COUNT_SEL = '.stat .val, td.num, td.num > b, .score-row > b, .score-grid td, .score-grid td > b, .heat td, .todo .tt';
  const NUM_RE = /^([\s\S]*?)([+\-]?)(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?([\s\S]*)$/;
  const countState = new WeakMap();
  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
  function numText(el) { for (const n of el.childNodes) if (n.nodeType === 3 && /\d/.test(n.data)) return n; return null; }
  function parseNum(str) {
    const m = str.match(NUM_RE); if (!m) return null;
    const comma = m[3].includes(','); const dec = m[4] ? m[4].length - 1 : 0;
    const val = parseFloat((m[2] === '-' ? '-' : '') + m[3].replace(/,/g, '') + (m[4] || ''));
    return { pre: m[1], sign: m[2], val, comma, dec, post: m[5], raw: str };
  }
  function fmtNum(p, v) {
    const abs = Math.abs(v); let body = abs.toFixed(p.dec);
    if (p.comma) { const [i, d] = body.split('.'); body = Number(i).toLocaleString('en-US') + (d ? '.' + d : ''); }
    const sign = v < 0 ? '-' : p.sign === '+' ? '+' : '';
    return p.pre + sign + body + p.post;
  }
  function countAll(entering) {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.querySelectorAll('#page ' + COUNT_SEL.split(', ').join(', #page ')).forEach((el) => {
      const tn = numText(el); if (!tn) return;
      const st = countState.get(el);
      // 카운트 중에 다시 그려져 글자가 최종 값으로 돌아왔으면, 진행 중인 카운트를 그대로 이어 간다
      const target = parseNum(st && st.running && tn.data === st.finalText ? st.finalText : tn.data); if (!target) return;
      if (st && st.finalText === target.raw) { if (st.running) { st.node = tn; tn.data = fmtNum(st.fmt, st.current); } return; }
      const from = st ? st.current : 0;
      if (reduced || from === target.val) { countState.set(el, { finalText: target.raw, current: target.val, running: false, node: tn }); tn.data = target.raw; return; }
      const run = { finalText: target.raw, current: from, running: true, node: tn, from, to: target.val, fmt: target, start: 0, delay: entering ? 300 : 0 };
      countState.set(el, run);
      tn.data = fmtNum(target, from);
      const t0 = performance.now();
      const step = (now) => {
        if (countState.get(el) !== run) return; // 새 값으로 다시 시작됨
        const t = Math.min(1, Math.max(0, (now - t0 - run.delay) / COUNT_MS));
        run.current = run.from + (run.to - run.from) * easeOutCubic(t);
        run.node.data = t >= 1 ? run.finalText : fmtNum(run.fmt, run.current);
        if (t < 1) requestAnimationFrame(step); else { run.running = false; run.current = run.to; }
      };
      requestAnimationFrame(step);
    });
  }


  /* 사용법 안내(가이드 투어) — 실제 화면 요소를 강조하고 옆에 말풍선. 단계는 assets/tour.js.
     act 단계는 그 버튼만 누를 수 있고, 눌러서 결과가 생기면 다음으로 넘어간다. '다음'은 버튼을 대신 눌러 준다.
     지금 단계는 저장소(S.tour)에 두어 새로고침 뒤에도 이어 보고, '처음부터 다시'로 초기화된다 */

  // 투어가 건너뛰거나 중간 단계로 바로 갈 때 필요한 진행 상태를 갖춰 주는 도우미(실제 동작과 같은 결과)
  const demo = (() => {
    const ORDER = ['review', 'revise', 'judge', 'approve', 'transfer', 'done'];
    const q3i = () => ORDER.indexOf((S.items.Q3 || {}).stage);
    function genStart() {
      if (S.cond) return;
      S.cond = { area: '읽기', type: '빈칸 채우기(장소)', level: '하', element: '어휘(장소)', topic: '일상(장소)', vocab: D.COND.vocab[0], count: 5 };
      S.genAt = now(); D.ITEMS.forEach((x) => { S.items[x.id] = { stage: 'gen', applied: [] }; });
      log('batch', '출제조건 접수 · 생성 5개 맡김', '절차 실행', '출제위원 A');
    }
    function gen() { genStart(); if (S.genAt) { S.genAt = now() - C.genStepMs * GEN_STEPS.length - 10; tick(); } }
    function q3(stage) {
      gen(); const st = S.items.Q3; let i = q3i(); const t = ORDER.indexOf(stage);
      if (i < 0 || i >= t) return;
      while (i < t) {
        i++; const sx = ORDER[i];
        if (sx === 'revise') { st.dec1 = '수정 요청'; st.reqBy = '출제위원 A'; st.verified = false; log('Q3', '수정 요청: AI 사전검토에서 걸린 항목 수정', '사람 승인', '출제위원 A'); }
        if (sx === 'judge') { if (!(st.applied || []).length) { st.applied = [0]; log('Q3', `수정 제안 적용: ‘${ITEM.Q3.suggestions[0].from}’ → ‘${ITEM.Q3.suggestions[0].to}’`, '사람 승인', '출제참가자 B'); } st.verified = true; st.verifyAt = null; log('Q3', '수정 완료 → 심사위원 검토 다시 요청', '예외 처리', '출제참가자 B'); }
        if (sx === 'approve') { st.dec2 = '적합'; log('Q3', '심사 의견 적합 → 위원회 승인 요청', '사람 승인', '심사위원 C'); }
        if (sx === 'transfer') log('Q3', '위원회 승인 → 이관 검수로', '사람 승인', '출제위원장 D');
        if (sx === 'done') { if (!S.meta.Q3) { S.meta.Q3 = '기관 저작물'; log('Q3', '메타 보완: 저작권 구분 = 기관 저작물', '연계 도구', '운영자 F'); } log('Q3', '표준 형식(JSON·CSV) 변환 · 문제은행 등록', '연계 도구', '운영자 F'); }
        st.stage = sx;
      }
    }
    function assign() { D.WRITING.concat(D.SPEAKING).forEach((a) => { if (S.answers[a.id].stage === 'ai' && ['low', 'edge'].includes(a.conf)) { S.answers[a.id].stage = 'assigned'; log(a.id, `확신도 ${D.CONF_LABEL[a.conf]} → 채점위원 E 배정`, '확신도 판정', '채점 책임자 G'); } }); }
    const need = { genStart, gen, assign, 'q3:revise': () => q3('revise'), 'q3:judge': () => q3('judge'), 'q3:approve': () => q3('approve'), 'q3:transfer': () => q3('transfer') };
    const atLeast = (stage) => q3i() >= ORDER.indexOf(stage);
    // done: 결과가 생겼는지, fallback: 버튼을 눌러도 결과가 안 생길 때 같은 결과를 만든다
    const acts = {
      startGen: { done: () => !!S.cond, fallback: () => { genStart(); go('W-02'); } },
      toW03: { done: () => route() === 'W-03', fallback: () => { gen(); go('W-03'); } },
      q3revise: { done: () => atLeast('revise'), fallback: () => q3('revise') },
      apply: { done: () => atLeast('judge') || ((S.items.Q3 || {}).applied || []).length > 0, fallback: () => { q3('revise'); const st = S.items.Q3; if (!(st.applied || []).length) { st.applied = [0]; st.verified = false; log('Q3', `수정 제안 적용: ‘${ITEM.Q3.suggestions[0].from}’ → ‘${ITEM.Q3.suggestions[0].to}’`, '사람 승인', '출제참가자 B'); } } },
      verify: { done: () => atLeast('judge') || !!(S.items.Q3 || {}).verified, fallback: () => { acts.apply.fallback(); const st = S.items.Q3; if (!st.verified) { st.verifyAt = null; st.verified = true; log('Q3', '다시 검증: 통과', '규칙 검증', 'AI'); } } },
      resubmit: { done: () => atLeast('judge'), fallback: () => q3('judge') },
      judge: { done: () => atLeast('approve'), fallback: () => q3('approve') },
      approve: { done: () => atLeast('transfer'), fallback: () => q3('transfer') },
      fillMeta: { done: () => atLeast('done') || !!S.meta.Q3, fallback: () => { q3('transfer'); if (!S.meta.Q3) { S.meta.Q3 = '기관 저작물'; log('Q3', '메타 보완: 저작권 구분 = 기관 저작물', '연계 도구', '운영자 F'); } } },
      register: { done: () => atLeast('done'), fallback: () => q3('done') },
      assignAll: { done: () => S.answers.W02.stage !== 'ai', fallback: () => assign() },
      play: { done: () => play.on || play.pos > 0, fallback: () => { if (!play.on && ANS[play.id]) { play.on = true; play.last = now(); requestAnimationFrame(playFrame); } } },
    };
    return { need, acts };
  })();

  const tour = (() => {
    const STEPS = window.TOUR || [];
    let spot = null, pop = null, wantStep = -1, raf = 0, settleUntil = 0, mode = 'info', allowOnce = false, poll = 0, advancing = false;
    const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
    const on = () => !!(S.tour && S.tour.on) && S.auth && route() !== 'login';
    const cur = () => STEPS[S.tour.step];
    function groupOf(i) {
      const g = STEPS[i].g; let a = i, b = i;
      while (a > 0 && STEPS[a - 1].g === g) a--;
      while (b < STEPS.length - 1 && STEPS[b + 1].g === g) b++;
      return { g, a, b };
    }
    function ensure() {
      if (spot) return;
      spot = document.createElement('div'); spot.className = 'tour-spot'; spot.setAttribute('aria-hidden', 'true');
      pop = document.createElement('div'); pop.className = 'tour-pop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-modal', 'false'); pop.setAttribute('aria-labelledby', 'tourTitle');
      document.body.append(spot, pop);
      pop.addEventListener('click', (e) => {
        const b = e.target.closest('[data-tour]'); if (!b) return;
        const k = b.dataset.tour;
        if (k === 'next') next(); else if (k === 'prev') go2(S.tour.step - 1);
        else if (k === 'close') stop(); else if (k === 'dot') go2(Number(b.dataset.i));
      });
    }
    function target(st) { for (const sel of st.sel) { const el = document.querySelector(sel); if (el && el.getClientRects().length) return el; } return null; }
    function paintPop(i) {
      const st = STEPS[i]; const n = STEPS.length; const last = i === n - 1; const grp = groupOf(i);
      const act = !!st.act; const el = act ? target(st) : null;
      const actNote = !act ? '' : mode === 'already' ? '<p class="tour-act done">이미 진행한 단계예요. 다음으로 넘어가요.</p>'
        : mode === 'skipping' ? '<p class="tour-act">대신 눌러 진행하는 중이에요…</p>'
        : `<p class="tour-act">${el && el.disabled ? '버튼이 눌리게 바뀌면 눌러 주세요.' : '강조한 버튼을 직접 눌러 보세요.'} 다음을 누르면 대신 눌러 드려요.</p>`;
      pop.innerHTML = `
        <div class="tour-top"><span class="tour-count"><span class="tour-g">${esc(grp.g)}</span> <b>${i - grp.a + 1}</b> / ${grp.b - grp.a + 1}<span class="tour-all">전체 ${i + 1} / ${n}</span></span>
          <button type="button" class="btn btn-quiet btn-sm tour-x" data-tour="close" aria-label="사용법 안내 끄기">${ICON.x}안내 끄기</button></div>
        <h3 id="tourTitle">${esc(st.title)}</h3><p>${esc(st.body)}</p>${actNote}
        <div class="tour-dots" role="group" aria-label="${esc(grp.g)} 단계로 바로 가기">${STEPS.slice(grp.a, grp.b + 1).map((_, k0) => { const k = grp.a + k0; return `<button type="button" class="${k === i ? 'on' : k < i ? 'seen' : ''}" data-tour="dot" data-i="${k}" aria-label="${esc(grp.g)} ${k0 + 1}단계${k === i ? ', 지금 단계' : ''}"${k === i ? ' aria-current="step"' : ''}></button>`; }).join('')}</div>
        <div class="tour-nav"><button type="button" class="btn btn-sub btn-sm" data-tour="prev" ${i === 0 ? 'disabled' : ''}>${ICON.back}이전</button>
          <button type="button" class="btn btn-main btn-sm" data-tour="next" ${mode === 'skipping' ? 'disabled' : ''}>${last ? `${ICON.check}안내 마치기` : `다음${ICON.arrow}`}</button></div>`;
    }
    function place() {
      if (!on()) return;
      const st = cur(); const el = target(st);
      spot.classList.toggle('act', !!st.act && mode === 'wait');
      if (!el) { spot.classList.remove('show'); pop.classList.add('show', 'center'); pop.style.left = ''; pop.style.top = ''; return; }
      pop.classList.remove('center');
      const r = el.getBoundingClientRect(); const pad = 6;
      Object.assign(spot.style, { left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.width + pad * 2 + 'px', height: r.height + pad * 2 + 'px' });
      spot.classList.add('show');
      const W = innerWidth, H = innerHeight, m = 12, pw = pop.offsetWidth, ph = pop.offsetHeight, gap = 14;
      const cands = { bottom: [r.left, r.bottom + gap], top: [r.left, r.top - gap - ph], right: [r.right + gap, r.top], left: [r.left - gap - pw, r.top] };
      const fits = ([x, y]) => x >= m && y >= m + 56 && x + pw <= W - m && y + ph <= H - m;
      const order = [st.place, 'bottom', 'right', 'left', 'top'];
      let pos = null; for (const k of order) { if (cands[k] && fits(cands[k])) { pos = cands[k]; pop.dataset.side = k; break; } }
      if (!pos) { pos = cands[st.place] || cands.bottom; pop.dataset.side = st.place; }
      pop.style.left = Math.max(m, Math.min(W - pw - m, pos[0])) + 'px';
      pop.style.top = Math.max(m + 56, Math.min(H - ph - m, pos[1])) + 'px';
      pop.classList.add('show');
    }
    function loop() { place(); if (performance.now() < settleUntil) raf = requestAnimationFrame(loop); else raf = 0; }
    function settle(ms) { settleUntil = Math.max(settleUntil, performance.now() + ms); if (!raf) raf = requestAnimationFrame(loop); }
    // 직접 누르는 단계: 결과가 생겼는지 살피다가 생기면 보여 준 뒤 다음으로
    function watch() {
      clearInterval(poll); poll = 0;
      const st = cur(); if (!st || !st.act) return;
      const a = demo.acts[st.act];
      poll = setInterval(() => {
        if (!on() || cur() !== st) { clearInterval(poll); poll = 0; return; }
        if ((mode === 'wait' || mode === 'skipping') && a.done() && !advancing) {
          advancing = true; clearInterval(poll); poll = 0;
          toast('잘했어요. 결과를 이어서 볼게요');
          setTimeout(() => { advancing = false; if (on() && cur() === st) go2(S.tour.step + 1); }, 900);
        } else if (mode === 'wait') { const el = target(st); const hint = pop.querySelector('.tour-act'); if (hint && el) { const want = el.disabled ? '버튼이 눌리게 바뀌면 눌러 주세요.' : '강조한 버튼을 직접 눌러 보세요.'; if (!hint.textContent.startsWith(want)) paintPop(S.tour.step); } }
      }, 200);
    }
    function show(i) {
      ensure(); const st = STEPS[i];
      if (st.need && demo.need[st.need]) demo.need[st.need]();
      if (st.prep) { const [k, v] = st.prep.split(':'); if (k === 'item') { S.sel.item = v; S.sel.lin = v; } if (k === 'w') S.sel.w = v; if (k === 's') S.sel.s = v; }
      S.tour = { on: true, step: i }; save();
      document.body.classList.add('touring');
      mode = st.act ? (demo.acts[st.act].done() ? 'already' : 'wait') : 'info';
      const needRole = st.role && S.role !== st.role; const needRoute = route() !== st.route;
      if (needRole) S.role = validRole(st.role);
      paintPop(i); pop.classList.remove('show');
      save(); if (needRoute) go(st.route); else render();
      wantStep = i;
      setTimeout(() => {
        if (wantStep !== i) return;
        const el = target(st);
        if (el && !el.closest('.head') && el.id !== 'drawerTab') el.scrollIntoView({ block: 'center', behavior: reduced() ? 'auto' : 'smooth' });
        settle(900);
      }, needRoute ? 720 : 40);
      settle(needRoute ? 1700 : 600);
      setTimeout(() => { const f = pop.querySelector('[data-tour="next"]'); if (f && on() && !st.act) f.focus({ preventScroll: true }); }, needRoute ? 760 : 60);
      watch();
    }
    // '다음' — 직접 누르는 단계에서 아직 안 눌렀으면 버튼을 대신 눌러 준다
    function next() {
      const st = cur();
      if (st.act && mode === 'wait') {
        const a = demo.acts[st.act]; const el = target(st);
        mode = 'skipping'; paintPop(S.tour.step); place();
        if (el && !el.disabled) { allowOnce = true; el.click(); allowOnce = false; }
        setTimeout(() => { const ok = document.querySelector('.modal-back [data-m="ok"]'); if (ok && on()) { allowOnce = true; ok.click(); allowOnce = false; } }, 380);
        setTimeout(() => { if (on() && cur() === st && !a.done()) { a.fallback(); save(); render(); } }, 900);
        return;
      }
      go2(S.tour.step + 1);
    }
    function go2(i) { if (i >= STEPS.length) { stop(true); return; } if (i < 0) return; show(i); }
    function stop(done) {
      clearInterval(poll); poll = 0;
      S.tour = { on: false, step: done ? 0 : (S.tour ? S.tour.step : 0) }; save();
      document.body.classList.remove('touring');
      if (spot) { spot.classList.remove('show', 'act'); pop.classList.remove('show'); }
      toast(done ? '사용법 안내를 마쳤어요. 머리의 사용법 안내로 다시 볼 수 있어요' : '사용법 안내를 껐어요');
    }
    function start() { show(0); }
    function sync(routeChanged) {
      if (!on()) { if (spot) { spot.classList.remove('show'); pop.classList.remove('show'); } document.body.classList.remove('touring'); return; }
      ensure(); document.body.classList.add('touring');
      // 새로고침 뒤 이어 보는 단계는 그 단계에 필요한 진행 상태·역할·화면부터 다시 갖춘다
      if (!pop.innerHTML) { pop.innerHTML = ' '; const i = S.tour.step; setTimeout(() => { if (on()) show(i); }, 0); return; }
      if (wantStep !== S.tour.step) { const st = cur(); mode = st.act ? (demo.acts[st.act].done() ? 'already' : 'wait') : 'info'; paintPop(S.tour.step); wantStep = S.tour.step; watch(); }
      settle(routeChanged ? 1500 : 300);
    }
    // 직접 누르는 단계에서는 강조한 버튼(과 그 버튼이 연 확인 창)만 누를 수 있다
    const allowedTarget = (t) => {
      if (allowOnce || !on()) return true;
      const st = cur(); if (!st || !st.act || mode !== 'wait') return true;
      if (t.closest('.tour-pop, .modal-back, .toasts')) return true;
      const el = target(st); return !!(el && el.contains(t));
    };
    ['pointerdown', 'click'].forEach((type) => document.addEventListener(type, (e) => {
      if (allowedTarget(e.target)) return;
      e.preventDefault(); e.stopPropagation();
      if (type === 'click' && spot) { spot.classList.remove('nudge'); void spot.offsetWidth; spot.classList.add('nudge'); }
    }, true));
    document.addEventListener('keydown', (e) => {
      if (!on() || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.target.closest && e.target.closest('input, textarea, .sel, .sel-float, .pal-float')) return;
      if (document.querySelector('.modal-back')) return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); stop(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); if (mode !== 'skipping') next(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); go2(S.tour.step - 1); }
    }, true);
    addEventListener('resize', () => on() && place());
    document.getElementById('main').addEventListener('scroll', () => on() && place(), { passive: true });
    return { start, stop, sync, place };
  })();

  /* ───────── 그리기 ───────── */
  let lastRoute = null;
  function render() {
    const r = route();
    document.body.classList.toggle('no-tags', !S.tags);
    document.body.classList.toggle('route-login', route() === 'login');
    document.body.classList.toggle('show-ids', !!S.showIds);
    patch($('#head'), segLayer(wrapIds(headHTML(r))));
    const side = $('#side'), main = $('#main');
    if (r === 'home' || r === 'DS' || r === 'login') { side.hidden = true; main.classList.add('no-side'); } else { side.hidden = false; main.classList.remove('no-side'); patch(side, wrapIds(sideHTML(r))); }
    const html = r === 'login' ? V.login() : r === 'home' ? V.home() : r === 'DS' ? V.DS() : V[r](page(r));
    const pg = $('#page');
    const routeChanged = r !== lastRoute;
    if (r !== lastRoute) {
      selClose(); ctip.classList.remove('show');
      if (lastRoute !== null) dissolveOut(pg, main);
      // 같은 클래스를 다시 넣으면 애니메이션이 다시 돌지 않아, 한 번 떼고 다시 붙인다
      pg.className = r === 'home' ? '' : 'page'; void pg.offsetWidth;
      pg.classList.add('page-enter');
      pg.innerHTML = segLayer(wrapIds(html)); scroller.stop(); main.scrollTop = 0; scroller.sync(); lastRoute = r;
      stagger(pg);
      renderDrawer(r);
      document.title = (r === 'login' ? '로그인' : r === 'home' ? '시연 입구' : r === 'DS' ? '디자인시스템' : `${S.showIds ? r + ' ' : ''}${page(r).title}`) + ' · TOPIK AI 시범 검증';
    } else patch(pg, segLayer(wrapIds(html)));
    placeSegs();
    rollNums();
    countAll(routeChanged);
    tour.sync(routeChanged);
    if (r === 'DS') palSync(true);
  }

  /* 화면 전환: 블러 디졸브 — 옛 화면은 흐려지며 사라지고, 새 화면은 흐림에서 또렷해진다 */
  function dissolveOut(pg, main) {
    const g = pg.cloneNode(true);
    g.removeAttribute('id'); g.querySelectorAll('[id]').forEach((x) => x.removeAttribute('id'));
    g.classList.remove('page-enter'); g.classList.add('page-ghost'); g.setAttribute('aria-hidden', 'true');
    Object.assign(g.style, { top: pg.offsetTop - main.scrollTop + 'px', left: pg.offsetLeft + 'px', width: pg.offsetWidth + 'px' });
    main.appendChild(g);
    setTimeout(() => g.remove(), 420);
  }

  /* 목록 순차 등장 — 화면이 바뀔 때 목록 줄이 차례로 떠오른다 */
  const STAGGER = 'tbody, ul.todo, ul.rules, ul.prog, ul.log, ul.lineage, .stats, .pager, .meta-grid, .seglist, .entries, .q-opts, .ds';
  function stagger(root) {
    root.querySelectorAll(STAGGER).forEach((list) => {
      [...list.children].forEach((el, i) => { el.classList.add('st-in'); el.style.animationDelay = `${300 + Math.min(i, 12) * 45}ms`; });
    });
  }

  /* 세그먼트: 유리 표시가 고른 칸으로 끈적하게 옮겨 간다(구이) — 위로그 Segmented 를 옮김 */
  const SEG_LAYER = '<span class="seg-goo" aria-hidden="true"><span class="seg-bar"></span><span class="seg-drop"></span></span>';
  const segLayer = (h) => h.replace(/(<(?:span|div|nav)\b[^>]*\bclass="seg(?:\s[^"]*)?"[^>]*>)/g, `$1${SEG_LAYER}`);
  const segPrev = new WeakMap();
  function ensureGoo() {
    if (document.getElementById('seg-goo-f')) return;
    const d = document.createElement('div');
    d.innerHTML = '<svg aria-hidden="true" width="0" height="0" style="position:absolute"><filter id="seg-goo-f" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur in="SourceGraphic" stdDeviation="3.5" result="b"/><feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -8" result="g"/><feComposite in="SourceGraphic" in2="g" operator="atop"/></filter></svg>';
    document.body.appendChild(d.firstChild);
  }
  /* 구이 이동 한 번 — 가로 세그먼트와 왼쪽 메뉴(세로)가 같이 쓴다. 표시가 이전 자리에서 새 자리로 늘어났다 붙는다.
     keep 이 false 면(목록이 바뀌었거나 숨겨졌다 돌아온 뒤) 옛 자리가 의미 없으니 날아오지 않고 바로 놓는다 */
  function gooPlace(host, vertical, keep = true) {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const on = host.querySelector(vertical ? 'a.on' : 'button.on, a.on'); const bar = host.querySelector('.seg-bar'); const layer = host.querySelector('.seg-goo'); const dot = host.querySelector('.seg-drop');
    if (!bar) return;
    if (!on || !on.offsetHeight) { bar.style.opacity = '0'; segPrev.delete(host); return; }
    const hr = host.getBoundingClientRect(), or = on.getBoundingClientRect(); // 세로는 소수 높이라 좌표로 재서 어긋남을 막는다
    const b = vertical ? { x: or.top - hr.top, w: or.height } : { x: on.offsetLeft, w: on.offsetWidth };
    let a = keep ? segPrev.get(host) : null;
    const live = bar.getAnimations().filter((x) => !(x instanceof CSSTransition)); // 투명도 전환은 이동이 아니다 // 이동 중에 또 누르면 지금 보이는 자리에서 이어 간다(옛 도착점으로 튀지 않게)
    if (a && live.length) { const br = bar.getBoundingClientRect(); a = vertical ? { x: br.top - hr.top, w: br.height } : { x: br.left - hr.left, w: br.width }; }
    live.forEach((x) => x.cancel());
    const T = vertical ? 'translateY' : 'translateX'; const SZ = vertical ? 'height' : 'width';
    bar.style.transform = `${T}(${b.x}px)`; bar.style[SZ] = b.w + 'px'; bar.style.opacity = '1';
    segPrev.set(host, b);
    if (!a || (a.x === b.x && a.w === b.w) || reduced) return;
    ensureGoo();
    const fwd = b.x > a.x;
    const span = fwd ? { x: a.x, w: b.x + b.w - a.x } : { x: b.x, w: a.x + a.w - b.x };
    const at = (p, sy = 1) => ({ transform: `${T}(${p.x}px) ${vertical ? 'scaleX' : 'scaleY'}(${sy})`, [SZ]: `${p.w}px` });
    layer.classList.add('gooing');
    const run = bar.animate([
      { ...at(a), offset: 0 },
      { ...at(span, 0.8), offset: 0.42, easing: 'cubic-bezier(0.5, 0, 0.2, 1)' },
      { ...at(b, 1.1), offset: 0.7, easing: 'cubic-bezier(0.3, 0, 0.3, 1)' },
      { ...at(b, 0.95), offset: 0.86 },
      { ...at(b), offset: 1 },
    ], { duration: 620, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' });
    const c0 = a.x + a.w / 2, c1 = b.x + b.w / 2;
    dot.animate([
      { transform: `${T}(${c0}px) scale(1)`, opacity: 1 },
      { transform: `${T}(${c0 + (c1 - c0) * 0.15}px) scale(0.9)`, opacity: 1, offset: 0.3 },
      { transform: `${T}(${c1}px) scale(0.5)`, opacity: 1, offset: 0.92 },
      { transform: `${T}(${c1}px) scale(0.4)`, opacity: 0 },
    ], { duration: 560, delay: 60, easing: 'cubic-bezier(0.55, 0, 0.25, 1)', fill: 'backwards' });
    const n = (layer._run = (layer._run || 0) + 1);
    run.onfinish = () => { if (layer._run === n) layer.classList.remove('gooing'); };
  }
  const sideSig = new WeakMap();
  function placeSegs() {
    document.querySelectorAll('.seg').forEach((seg) => gooPlace(seg, false));
    document.querySelectorAll('.side-links').forEach((box) => {
      const sig = box.dataset.sig; const keep = sideSig.get(box) === sig; sideSig.set(box, sig);
      gooPlace(box, true, keep);
    });
  }

  /* 버튼 리플 — 누른 자리에서 물결이 퍼진다. 다시 그리기와 떼려고 버튼 위에 따로 띄운다 */
  document.addEventListener('pointerdown', (e) => {
    const btn = e.target.closest('.btn, .seg button, .pager button, .stepper button');
    if (!btn || btn.disabled || e.button !== 0 || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = btn.getBoundingClientRect(); const cs = getComputedStyle(btn);
    const host = document.createElement('span'); host.className = 'ripple-host';
    Object.assign(host.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', borderRadius: cs.borderRadius });
    const d = Math.hypot(Math.max(e.clientX - r.left, r.right - e.clientX), Math.max(e.clientY - r.top, r.bottom - e.clientY)) * 2;
    const dark = btn.classList.contains('btn-main') || btn.classList.contains('btn-on') || btn.classList.contains('on');
    host.innerHTML = `<span class="ripple${dark ? ' light' : ''}" style="width:${d}px;height:${d}px;left:${e.clientX - r.left - d / 2}px;top:${e.clientY - r.top - d / 2}px"></span>`;
    document.body.appendChild(host);
    setTimeout(() => host.remove(), 620);
  }, true);

  /* ───────── 기획 서랍 ───────── */
  function renderDrawer(r) {
    const sp = SPECS[r]; if (!sp) return;
    $('#drawerKey').innerHTML = r === 'login' ? '기획 · 로그인' : r === 'home' ? '기획 · 시연 입구' : r === 'DS' ? '기획 · 디자인시스템' : `기획<span class="pid"> · ${r}</span>`;
    $('#drawerTitle').textContent = sp.title;
    $('#drawerBody').innerHTML = wrapIds(`
      <section class="dsec"><h3>목적</h3><p>${esc(sp.purpose)}</p></section>
      <section class="dsec"><h3>사용자</h3><p>${esc(sp.users)}</p></section>
      <section class="dsec"><h3>화면 구성</h3><ul>${sp.layout.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>
      <section class="dsec"><h3>처리 순서 · 뒤에서 도는 기능</h3><ol>${sp.steps.map(([f, d]) => { const fx = D.FUNCS[f]; return `<li><span><b>${esc(f)}</b></span><span class="meta">${fx ? `<span class="layer l${fx.layer}">${D.LAYERS[fx.layer]}</span>` : ''}<span class="small muted">${esc(d)}</span></span></li>`; }).join('')}</ol></section>
      <section class="dsec"><h3>관련 기획서 절</h3><div class="refs">${sp.refs.map((x) => `<span>${esc(x)}</span>`).join('')}</div></section>
      <section class="dsec"><h3>확정 필요</h3><ul class="confirm">${sp.confirm.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>
      <p class="hint" style="padding-top:12px">기준: 기획서 ‘TOPIK AI 시범 검증 화면기획’ (2026-12-24, 기획 중). 추천안은 아직 확정 전이에요.</p>`);
    $('#drawerBody').scrollTop = 0;
  }
  function setDrawer(open) {
    document.body.classList.toggle('drawer-open', open);
    $('#drawerTab').setAttribute('aria-expanded', String(open));
    $('#drawer').setAttribute('aria-hidden', String(!open));
    try { sessionStorage.setItem('topik-drawer', open ? '1' : ''); } catch (e) { /* 무시 */ }
  }

  /* ───────── 토스트 ───────── */
  function toast(msg, kind) {
    const wrap = document.createElement('div'); wrap.className = 'toast-wrap';
    wrap.innerHTML = `<div><div class="toast ${kind || ''}" role="status"><span class="ti"></span>${esc(msg)}</div></div>`;
    const box = $('#toasts'); box.appendChild(wrap);
    const live = [...box.children].filter((x) => !x.classList.contains('out'));
    if (live.length > 3) { live[0].classList.add('out'); setTimeout(() => live[0].remove(), 320); }
    let left = 3200, start = now(), timer;
    const close = () => { wrap.classList.add('out'); setTimeout(() => wrap.remove(), 320); };
    const run = () => { start = now(); timer = setTimeout(close, left); };
    wrap.addEventListener('mouseenter', () => { clearTimeout(timer); left -= now() - start; });
    wrap.addEventListener('mouseleave', run);
    run();
  }

  /* ───────── 확인 창 ───────── */
  function modal({ title, body, ok, okClass = 'btn-main', onOk }) {
    const back = document.createElement('div'); back.className = 'modal-back';
    back.innerHTML = `<div class="modal" role="dialog" aria-modal="true" aria-label="${esc(title)}"><h3>${esc(title)}</h3>${body}<div class="row"><button class="btn btn-quiet" data-m="cancel">닫기</button><button class="btn ${okClass}" data-m="ok">${esc(ok)}</button></div></div>`;
    $('#modalRoot').appendChild(back);
    requestAnimationFrame(() => back.classList.add('show'));
    const close = () => { back.classList.remove('show'); setTimeout(() => back.remove(), 300); document.removeEventListener('keydown', onKey); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    back.addEventListener('click', (e) => {
      if (e.target === back || e.target.dataset.m === 'cancel') close();
      if (e.target.closest('[data-m="ok"]')) { onOk(back); close(); }
    });
    setTimeout(() => { const f = back.querySelector('input,[data-m="ok"]'); if (f) f.focus(); }, 50);
  }
  const radios = (name, list) => `<div class="reason-opts">${list.map((x, i) => `<label><input type="radio" name="${name}" value="${esc(x)}"${i === 0 ? ' checked' : ''}>${esc(x)}</label>`).join('')}</div>`;
  const picked = (root, name) => (root.querySelector(`input[name="${name}"]:checked`) || {}).value;

  /* ───────── 동작 ───────── */
  function setRole(role, to) {
    role = validRole(role);
    S.role = role; save();
    const cur = route(); // 'DS' 같은 공통 화면은 역할 화면 목록에 없어서 그대로 둔다
    const target = to || (cur === 'DS' ? 'DS' : cur !== 'home' && cur !== 'login' && can(cur) ? cur : D.ROLES[role].home);
    toast(`${j(role, '로')} 바꿨어요`);
    if (target === route()) render(); else go(target);
  }
  const A = {
    nav: (d) => go(d.to),
    tourStart: () => tour.start(),
    logout: () => { S.auth = null; play.on = false; save(); toast('로그아웃했어요'); go('login'); render(); },

    hist: (d) => { S.histOpen = { ...(S.histOpen || {}), [d.k]: !(S.histOpen && S.histOpen[d.k]) }; save(); render(); },
    dsSeg: (d) => { S.ds.seg = d.v; save(); render(); },
    dsNum: (d) => { S.ds.num = Math.max(0, Math.min(5, S.ds.num + Number(d.d))); save(); render(); },
    dsToast: (d) => toast(d.k === 'alert' ? '점수 차이가 커서 제3 채점자에게 보냈어요' : '문항을 채택했어요', d.k),
    dsModal: () => modal({ title: '이 문항을 폐기할까요?', body: `<p>폐기 사유는 생성 개선에 쓰여요.</p>${radios('why', ['비교 문항과 중복', '정답 오류'])}`, ok: '폐기', okClass: 'btn-alert', onOk: () => toast('예시라 실제로 폐기하지는 않았어요') }),
    dsDrawer: () => setDrawer(true),
    dsColor: (d, el) => palOpen(el),
    palReset: () => palReset(),
    palCopy: () => palCopy(),
    dsAnim: () => { S.ds.anim = (S.ds.anim || 0) + 1; render(); },

    role: (d) => setRole(d.role, d.to),
    entry: (d, el, e) => { e.preventDefault(); const r = Object.keys(D.ROLES).find((k) => D.ROLES[k].entry === d.entry); if (D.ROLES[S.role].entry === d.entry) go(D.ROLES[S.role].home); else setRole(r); },
    reset: () => modal({ title: '처음부터 다시 할까요?', body: '<p>이 브라우저에 남은 진행 상태(문항·답안·처리 이력)를 지우고 첫 장면으로 돌아가요.</p>', ok: '처음부터 다시', onOk: () => { const auth = S.auth, lid = S.loginId; localStorage.removeItem(KEY); S = fresh(); S.auth = auth; S.loginId = lid; save(); applyTheme(); palSync(true); palClose(); play.on = false; toast('처음 상태로 되돌렸어요'); lastRoute = null; go('home'); render(); } }),
    startGen: () => {
      const f = $('#condform'); const c = {};
      f.querySelectorAll('.sel[data-name]').forEach((s) => { c[s.dataset.name] = s.dataset.name === 'count' ? Number(s.dataset.value) : s.dataset.value; });
      if (c.area === '듣기' || c.type === '그림 보고 고르기') { toast('듣기·그림형은 사람 작업이 필요해요. 시연은 읽기·빈칸형으로 해요', 'alert'); return; }
      c.count = 5; S.cond = c; S.genAt = now();
      D.ITEMS.forEach((x) => { S.items[x.id] = { stage: 'gen', applied: [] }; });
      log('batch', `출제조건 접수 · 생성 ${c.count}개 맡김`, '절차 실행');
      save(); toast('생성을 맡겼어요. 진행 상태를 보여 드릴게요'); go('W-02');
    },
    pickItem: (d) => { S.sel.item = d.id; S.sel.lin = d.id; save(); render(); },
    stepItem: (d) => { const i = D.ITEMS.findIndex((x) => x.id === S.sel.item); const n = D.ITEMS[(i + Number(d.dir) + D.ITEMS.length) % D.ITEMS.length]; S.sel.item = n.id; save(); render(); },
    decide: (d) => {
      const id = S.sel.item, st = S.items[id];
      if (d.d === 'adopt') { st.stage = 'judge'; st.dec1 = '채택'; log(id, '채택 → 심사위원 검토로', '사람 승인'); save(); toast(`${j(id, '을')} 채택했어요. 심사위원에게 넘어가요`); nextReview(); }
      if (d.d === 'revise') modal({ title: `${id} 수정을 요청할까요?`, body: `<p>출제참가자에게 수정 제안과 함께 넘어가요.</p>${radios('why', ['AI 사전검토에서 걸린 항목 수정', '비교 문항과 겹침 줄이기', '정답이 하나만 되도록 고치기'])}`, ok: '수정 요청', onOk: (m) => { st.stage = 'revise'; st.dec1 = '수정 요청'; st.reqBy = '출제위원 A'; st.verified = false; log(id, `수정 요청: ${picked(m, 'why')}`, '사람 승인'); save(); toast(`${id} 수정을 요청했어요`); nextReview(); } });
      if (d.d === 'discard') modal({ title: `${j(id, '을')} 폐기할까요?`, body: `<p>폐기 사유는 생성 개선에 쓰여요. 폐기한 문항은 이 묶음에서 빠져요.</p>${radios('why', ['비교 문항과 중복', '정답 오류', '지침 위반'])}`, ok: '폐기', okClass: 'btn-alert', onOk: (m) => { st.stage = 'discarded'; st.dec1 = '폐기'; log(id, `폐기: ${picked(m, 'why')}`, '사람 승인'); save(); toast(`${j(id, '을')} 폐기했어요`); nextReview(); } });
    },
    judge: (d) => {
      const id = S.sel.item, st = S.items[id];
      if (d.ok === '1') { st.stage = 'approve'; st.dec2 = '적합'; log(id, '심사 의견 적합 → 위원회 승인 요청', '사람 승인'); save(); toast(`${id} 승인을 요청했어요`); nextJudge(); }
      else modal({ title: `${j(id, '을')} 부적합으로 돌려보낼까요?`, body: radios('why', ['표현이 수준에 맞지 않음', '선택지 매력도 부족']), ok: '수정 요청', onOk: (m) => { st.stage = 'revise'; st.dec2 = '부적합'; st.reqBy = '심사위원 C'; st.verified = false; log(id, `심사 부적합: ${picked(m, 'why')}`, '사람 승인'); save(); toast(`${j(id, '을')} 출제참가자에게 돌려보냈어요`); nextJudge(); } });
    },
    apply: (d) => {
      const id = curRevise(), st = S.items[id], i = Number(d.i), sg = ITEM[id].suggestions[i];
      st.applied = st.applied || [];
      if (st.applied.includes(i)) { st.applied = st.applied.filter((x) => x !== i); log(id, `제안 되돌림: ‘${sg.to}’ → ‘${sg.from}’`, '사람 승인'); }
      else { st.applied.push(i); log(id, `수정 제안 적용: ‘${sg.from}’ → ‘${sg.to}’`, '사람 승인'); }
      st.verified = false; save(); render();
    },
    verify: () => { const id = curRevise(), st = S.items[id]; const n = $('#freeNote'); if (n) st.note = n.value; st.verifyAt = now(); st.verified = false; log(id, '다시 검증 요청', '규칙 검증'); save(); render(); },
    resubmit: () => { const id = curRevise(), st = S.items[id]; st.stage = 'judge'; log(id, '수정 완료 → 심사위원 검토 다시 요청', '예외 처리'); save(); toast(`${id} 검토를 다시 요청했어요`); render(); },
    approve: (d) => {
      const list = D.ITEMS.filter((x) => S.items[x.id].stage === 'approve').map((x) => x.id);
      const ids = d.all === '1' ? list : [list.includes(S.sel.item) ? S.sel.item : list[0]];
      ids.forEach((id) => { S.items[id].stage = 'transfer'; log(id, '위원회 승인 → 이관 검수로', '사람 승인'); });
      save(); toast(`${ids.join('·')} 승인했어요. 운영자 이관 검수로 넘어가요`); render();
    },
    reject: () => {
      const list = D.ITEMS.filter((x) => S.items[x.id].stage === 'approve').map((x) => x.id);
      const id = list.includes(S.sel.item) ? S.sel.item : list[0];
      modal({ title: `${j(id, '을')} 반려할까요?`, body: `<p>출제참가자에게 돌아가 다시 고친 뒤 심사부터 다시 거쳐요.</p>${radios('why', ['소재가 다른 문항과 겹침', '난이도가 조건보다 높음', '선택지 길이가 고르지 않음'])}`, ok: '반려', okClass: 'btn-alert', onOk: (m) => { const st = S.items[id]; st.stage = 'revise'; st.rejected = (st.rejected || 0) + 1; st.rejectNote = picked(m, 'why'); st.reqBy = '출제위원장 D'; st.verified = false; log(id, `위원회 반려: ${st.rejectNote}`, '사람 승인'); save(); toast(`${j(id, '을')} 반려했어요`); render(); } });
    },
    expire: () => { S.expired = !S.expired; if (S.expired) log('batch', '승인 기한 지남, 위원장·운영자에게 알림', '예외 처리', '시스템'); save(); toast(S.expired ? '승인 기한이 지난 상황으로 바꿨어요' : '기한을 되돌렸어요', S.expired ? 'alert' : ''); render(); },
    fillMeta: () => { const id = curTransfer(); modal({ title: '저작권 구분을 채워 주세요', body: radios('cr', ['기관 저작물', '위원 저작물(양도 완료)']), ok: '채우기', onOk: (m) => { S.meta[id] = picked(m, 'cr'); log(id, `메타 보완: 저작권 구분 = ${S.meta[id]}`, '연계 도구'); save(); toast('빠진 메타를 채웠어요'); render(); } }); },
    register: () => { const id = curTransfer(); S.items[id].stage = 'done'; log(id, '표준 형식(JSON·CSV) 변환 · 문제은행 등록', '연계 도구'); log(id, '등록 이력 기록', '결과 이력', '시스템'); save(); toast(`${j(id, '을')} 문제은행에 등록했어요`); render(); },
    ftab: (d) => { S.sel.ftab = d.t; save(); render(); },
    assign: (d) => { assign(d.id); save(); toast(`${j(d.id, '을')} 채점위원에게 배정했어요`); render(); },
    assignAll: () => { const ids = D.WRITING.concat(D.SPEAKING).filter((a) => S.answers[a.id].stage === 'ai' && ['low', 'edge'].includes(a.conf)).map((a) => a.id); ids.forEach(assign); save(); toast(`${ids.length}건을 채점위원에게 배정했어요`); render(); },
    autoFinal: (d) => { const a = ANS[d.id], st = S.answers[d.id]; st.stage = 'final'; st.auto = true; st.fin = { ...a.ai }; log(d.id, `고확신 자동 확정 ${sumAi(a)}점`, '확신도 판정', '채점 책임자 G'); save(); toast(`${j(d.id, '을')} 자동 확정했어요`); render(); },
    sample: (d) => { S.sampled[d.id] = true; log(d.id, '고확신 표본 사후 점검: 점수 유지', '사람 승인', '채점 책임자 G'); save(); toast(`${d.id} 표본 점검을 마쳤어요`); render(); },
    except: (d) => { const st = S.answers[d.id]; st.stage = 'final'; st.except = true; st.fin = { content: 0, lang: 0 }; log(d.id, '예외 답안 판정: 무응답 0점', '예외 처리', '채점 책임자 G'); save(); toast(`${j(d.id, '을')} 0점으로 확정했어요`); render(); },
    pickAns: (d) => { if (d.kind === 'w') S.sel.w = d.id; else S.sel.s = d.id; S.sel.lin = d.id; save(); render(); },
    wtab: (d) => { S.sel.wtab = d.t; save(); render(); },
    view: (d) => { S.view = d.v; save(); render(); },
    score: (d) => { S.draft = S.draft || {}; const dr = S.draft[d.id] = S.draft[d.id] || {}; const v = dr[d.k]; dr[d.k] = v == null ? (Number(d.d) > 0 ? 3 : 2) : Math.max(0, Math.min(5, v + Number(d.d))); save(); render(); },
    submitScore: (d) => {
      const a = ANS[d.id], st = S.answers[d.id], dr = S.draft[d.id];
      if (st.stage === 'third') {
        st.e3 = { ...dr }; st.fin = { ...dr }; st.stage = 'final'; delete S.draft[d.id];
        log(d.id, `제3 채점 확정 ${sumObj(st.fin)}점`, '사람 승인', '제3 채점자 I'); save(); toast(`${j(d.id, '을')} ${sumObj(st.fin)}점으로 확정했어요`); render(); return;
      }
      const maxDiff = Math.max(...Object.keys(dr).map((k) => Math.abs(dr[k] - a.ai[k])));
      st.e1 = { ...dr }; delete S.draft[d.id];
      if (maxDiff >= C.rescore.thirdAt) { st.stage = 'third'; log(d.id, `전문가 점수 ${sumObj(st.e1)}점 · AI와 ${maxDiff}점 차이 → 제3 채점자 배정`, '사람 승인'); save(); toast(`AI와 ${maxDiff}점 차이가 나서 제3 채점자에게 보냈어요`, 'alert'); }
      else { st.stage = 'final'; st.fin = { ...st.e1 }; log(d.id, `전문가 점수 ${sumObj(st.e1)}점 · 차이 ${maxDiff}점 이내 → 확정`, '사람 승인'); save(); toast(`${j(d.id, '을')} ${sumObj(st.fin)}점으로 확정했어요`); }
      render();
    },
    play: () => { const a = ANS[play.id] || D.SPEAKING[1]; if (play.on) { play.on = false; render(); return; } if (play.pos >= a.dur) play.pos = 0; startPlay(); },
    seek: (d, el, e) => { const a = ANS[play.id] || D.SPEAKING[1]; const r = el.getBoundingClientRect(); play.pos = Math.max(0, Math.min(a.dur, ((e.clientX - r.left) / r.width) * a.dur)); render(); },
    seg: (d) => { play.pos = Number(d.t); if (play.on) { play.last = now(); render(); } else startPlay(); },
    corr: () => { S.corr = !S.corr; save(); render(); },
    pickMcq: (d) => { S.sel.mcq = Number(d.no); save(); render(); },
    dashView: (d) => { if (S.dash === d.v) return; S.dash = d.v; save(); render(); },
  };
  function assign(id) { S.answers[id].stage = 'assigned'; log(id, `확신도 ${D.CONF_LABEL[ANS[id].conf]} → 채점위원 E 배정`, '확신도 판정', '채점 책임자 G'); }
  function curRevise() { const list = D.ITEMS.filter((x) => S.items[x.id].stage === 'revise').map((x) => x.id); return list.includes(S.sel.item) ? S.sel.item : list[0]; }
  function curTransfer() { const list = D.ITEMS.filter((x) => ['transfer', 'done'].includes(S.items[x.id].stage)).map((x) => x.id); return list.includes(S.sel.item) ? S.sel.item : list[0]; }
  function nextOf(stage) { const n = D.ITEMS.find((x) => S.items[x.id].stage === stage); if (n) S.sel.item = n.id; save(); render(); }
  const nextReview = () => nextOf('review');
  const nextJudge = () => nextOf('judge');

  const CH = {
    role: (el) => setRole(el.value),
    loginRole: (el) => { S.role = validRole(el.value); save(); },
    cond: (el) => { S.condDraft = { ...(S.condDraft || {}), [el.name]: el.name === 'count' ? Number(el.value) : el.value }; save(); },
    dsSel: (el) => { S.ds.sel = el.value; save(); },
    dsSw: (el) => { S.ds.sw = el.checked; save(); render(); },
    showIds: (el) => { S.showIds = el.checked; save(); document.body.classList.toggle('show-ids', S.showIds); render(); const r = route(); if (r !== 'login' && r !== 'home' && r !== 'DS') document.title = `${S.showIds ? r + ' ' : ''}${page(r).title} · TOPIK AI 시범 검증`; toast(S.showIds ? '화면 ID를 보여 줘요' : '화면 ID를 숨겼어요'); },
    tags: (el) => { S.tags = el.checked; save(); render(); toast(S.tags ? '제품 꼬리표를 보여 줘요' : '제품 꼬리표를 숨겼어요'); },
    caption: (el) => { S.caption = el.checked; save(); render(); },
    hideAi: (el) => { S.hideAi = el.checked; save(); render(); },
    lin: (el) => { S.sel.lin = el.value; save(); render(); },
    exam: (el) => { S.sel.exam = el.value; save(); render(); },
  };

  document.addEventListener('click', (e) => {
    const st = e.target.closest('.sel');
    if (st) { if (!st.disabled) selOpen(st); return; }
    const el = e.target.closest('[data-act]');
    if (!el || el.disabled) return;
    const fn = A[el.dataset.act]; if (fn) fn(el.dataset, el, e);
  });

  // 로그인 제출 — 빈칸이면 그 자리에 안내, 통과하면 고른 역할의 첫 화면으로. 비밀번호 칸은 바로 비운다
  document.addEventListener('submit', (e) => {
    // 폼 안 입력 칸 이름이 form.id 를 가리는 일이 없게 속성으로 확인한다
    if (e.target.getAttribute('id') !== 'loginForm') return;
    e.preventDefault();
    const id = $('#loginId').value.trim(); const pwEl = $('#loginPw'); const pw = pwEl.value;
    const msg = $('#loginMsg');
    const miss = !id && !pw ? '아이디와 비밀번호를 넣어 주세요' : !id ? '아이디를 넣어 주세요' : !pw ? '비밀번호를 넣어 주세요' : '';
    if (miss) { msg.textContent = miss; msg.classList.add('show'); (!id ? $('#loginId') : pwEl).focus(); return; }
    pwEl.value = '';
    msg.classList.remove('show');
    S.auth = { id, at: now() }; S.loginId = id; save();
    toast(`${id}님, 어서 오세요`);
    S.role = validRole(S.role); save();
    const to = D.ROLES[S.role].home;
    if (location.hash === '#/' + to) render(); else go(to);
  });
  document.addEventListener('input', (e) => { if (e.target.id === 'loginId') S.loginId = e.target.value; if (e.target.closest && e.target.closest('#loginForm')) $('#loginMsg') && $('#loginMsg').classList.remove('show'); });

  document.addEventListener('change', (e) => { const el = e.target.closest('[data-change]'); if (el && CH[el.dataset.change]) CH[el.dataset.change](el); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.body.classList.contains('drawer-open') && !$('.modal-back')) setDrawer(false);
    const tr = e.target.closest && e.target.closest('tr[data-act]');
    if (tr && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); tr.click(); }
  });
  /* 스페이스바로 기획 서랍 열고 닫기 — 글 입력 중·선택 상자·확인 창일 때는 넘긴다 */
  const spaceSkip = (t) => t.closest && (t.closest('input, textarea, [contenteditable="true"], .sel, .sel-float, .pal-float') || $('.modal-back'));
  document.addEventListener('keydown', (e) => {
    if (e.key !== ' ' || e.repeat || e.altKey || e.ctrlKey || e.metaKey || spaceSkip(e.target) || selBox.el || pal.el) return;
    if (S.tour && S.tour.on) { e.preventDefault(); return; } // 안내가 켜진 동안 스페이스바는 기획 서랍을 열지 않는다
    e.preventDefault(); e.stopPropagation();
    setDrawer(!document.body.classList.contains('drawer-open'));
  }, true);
  document.addEventListener('keyup', (e) => { if (e.key === ' ' && !spaceSkip(e.target)) e.preventDefault(); }, true);
  $('#drawerTab').addEventListener('click', () => setDrawer(!document.body.classList.contains('drawer-open')));
  $('#drawerClose').addEventListener('click', () => setDrawer(false));
  window.addEventListener('hashchange', render);
  window.addEventListener('storage', (e) => { if (e.key === KEY) { S = load(); applyTheme(); render(); } });

  tick(); render();
  try { if (sessionStorage.getItem('topik-drawer')) setDrawer(true); } catch (e) { /* 무시 */ }
})();
