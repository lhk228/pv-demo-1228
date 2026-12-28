/* 목업 데이터 — 모두 시연용으로 새로 쓴 값이다.
   실제 기출 문항·응시자 답안·점수·내부 자료는 들어 있지 않다. */
(function () {
  const ROLES = {
    '출제위원':   { entry: 'portal',   home: 'W-00', who: '출제위원 A' },
    '출제참가자': { entry: 'portal',   home: 'W-00', who: '출제참가자 B' },
    '심사위원':   { entry: 'portal',   home: 'W-00', who: '심사위원 C' },
    '출제위원장': { entry: 'portal',   home: 'W-00', who: '출제위원장 D' },
    '채점위원':   { entry: 'portal',   home: 'W-00', who: '채점위원 E' },
    '운영자':     { entry: 'platform', home: 'A-00', who: '운영자 F' },
    '채점 책임자': { entry: 'platform', home: 'A-03', who: '채점 책임자 G' },
    '분석 담당':  { entry: 'platform', home: 'A-05', who: '분석 담당 H' },
  };

  const ENTRIES = {
    portal:   { name: '위원 포털', desc: '출제·심사·채점 위원이 자기 할 일을 열어 처리하는 곳' },
    platform: { name: '통합 업무 플랫폼', desc: '운영자·채점 책임자·분석 담당이 전체 흐름을 관리하는 곳' },
  };

  // 화면 목록 (기획서 4.3·4.4 시연 필수 16개)
  const PAGES = [
    { id: 'W-00', entry: 'portal', title: '내 할 일', roles: ['출제위원','출제참가자','심사위원','출제위원장','채점위원'], flow: null },
    { id: 'W-01', entry: 'portal', title: '출제조건 입력', roles: ['출제위원'], flow: 'item', scene: 1 },
    { id: 'W-02', entry: 'portal', title: '생성 진행', roles: ['출제위원'], flow: 'item', scene: 1 },
    { id: 'W-03', entry: 'portal', title: '문항 검토', roles: ['출제위원','심사위원'], flow: 'item', scene: 2 },
    { id: 'W-04', entry: 'portal', title: '유사 문항 비교', roles: ['출제위원'], flow: 'item', scene: 3 },
    { id: 'W-05', entry: 'portal', title: '문항 수정', roles: ['출제참가자'], flow: 'item', scene: 4 },
    { id: 'W-06', entry: 'portal', title: '위원회 승인', roles: ['출제위원장'], flow: 'item', scene: 5 },
    { id: 'W-11', entry: 'portal', title: '쓰기 채점 검토', roles: ['채점위원'], flow: 'score', scene: 7 },
    { id: 'W-12', entry: 'portal', title: '말하기 채점 검토', roles: ['채점위원'], flow: 'score', scene: 8 },
    { id: 'A-00', entry: 'platform', title: '시범 검증 현황판', roles: ['운영자'], flow: null, scene: 0 },
    { id: 'A-02', entry: 'platform', title: '이관 검수', roles: ['운영자'], flow: 'item', scene: 6 },
    { id: 'A-03', entry: 'platform', title: '채점 배정 현황', roles: ['채점 책임자'], flow: 'score', scene: 9 },
    { id: 'A-04', entry: 'platform', title: '채점 비교·신뢰도', roles: ['채점 책임자'], flow: null, scene: 9 },
    { id: 'A-05', entry: 'platform', title: '객관식 시험 분석', roles: ['분석 담당'], flow: null, scene: 10 },
    { id: 'A-06', entry: 'platform', title: '척도 변환표', roles: ['분석 담당'], flow: null, scene: 10 },
    { id: 'A-07', entry: 'platform', title: '성능 현황판', roles: ['운영자'], flow: null, scene: 11 },
    { id: 'A-08', entry: 'platform', title: '처리 이력·계보', roles: ['운영자','채점 책임자'], flow: null, scene: 11 },
    { id: 'A-09', entry: 'platform', title: '관리자 대시보드', roles: ['운영자'], flow: null, adminOnly: true },
  ];

  const ITEM_STEPS = ['출제조건', 'AI 생성', 'AI 사전검토', '위원 검토', '위원회 승인', '이관'];
  const SCORE_STEPS = ['답안 접수', 'AI 채점', '확신도 판정', '전문가 채점', '확정'];

  // 뒤쪽 기능: 일반 이름 → 처리 층 · 제품 꼬리표 (기획서 5절)
  const FUNCS = {
    '절차 실행': { layer: 3, tag: 'WEA Flow' },
    '지식 검색': { layer: 3, tag: 'WEA Flow 검색' },
    '문항 생성': { layer: 3, tag: 'WEA Agent · 폐쇄망 LLM' },
    '규칙 검증': { layer: 2, tag: 'WEA Ont' },
    '다중 풀이 검증': { layer: 3, tag: 'WEA Agent' },
    '유사도 계산': { layer: 3, tag: 'WEA Flow 검색' },
    '사람 승인': { layer: 1, tag: 'WEA Flow' },
    '예외 처리': { layer: 2, tag: 'WEA Flow' },
    '연계 도구': { layer: 3, tag: 'WEA Tools' },
    '결과 이력': { layer: 2, tag: 'WEA Flow 실행 이력' },
    'AI 채점': { layer: 3, tag: 'Model Studio 반입 모델' },
    '음성 전사': { layer: 3, tag: '오픈소스 STT' },
    '확신도 판정': { layer: 2, tag: 'WEA Flow' },
    '접근 기록': { layer: 2, tag: '연결 계층' },
  };
  const LAYERS = { 1: '업무 화면', 2: '연결 계층', 3: '제품 엔진' };

  const COND = {
    area: ['읽기', '듣기'],
    type: ['빈칸 채우기(장소)', '빈칸 채우기(행동)', '그림 보고 고르기'],
    level: ['하', '중', '상'],
    element: ['어휘(장소)', '어휘(행동)', '문법(시제)'],
    topic: ['일상(장소)', '일상(여가)', '일상(쇼핑)'],
    vocab: ['기초 어휘 목록 v1.2 (모의)', '기초 어휘 목록 v1.1 (모의)'],
    count: [3, 5, 10],
  };

  const R = (v, why, ref) => ({ v, why, ref });
  const RULE_NAMES = {
    required: '필수값', allowed: '허용값', range: '범위', vocab: '어휘 등급', relation: '관계',
    unique: '정답 유일성', bias: '편향·민감 표현',
  };

  const INST = '(   )에 들어갈 말로 알맞은 것을 고르십시오.';
  const ITEMS = [
    {
      id: 'Q1', diff: '하',
      stem: '배가 고파요. (   )에 가서 밥을 먹어요.',
      opts: ['식당', '우체국', '은행', '서점'], ans: 0,
      rules: {
        required: R('pass', '지시문·선택지 4개·정답이 모두 있음', '출제지침(모의) 2.1'),
        allowed: R('pass', '유형 코드 R-BL-01 허용 목록 안', '출제지침(모의) 2.3'),
        range: R('pass', '문장 길이 17자, 기준 30자 이하', '출제지침(모의) 3.1'),
        vocab: R('pass', '모든 낱말이 기초 목록 안', '어휘 목록 v1.2'),
        relation: R('pass', '정답이 소재(장소)와 이어짐', '출제지침(모의) 3.4'),
        unique: R('pass', '다중 풀이 3회 모두 ①', '정답 검증 절차(모의)'),
        bias: R('pass', '금칙어·편향 표현 없음', '편향 점검표(모의)'),
      },
      sim: { sem: 0.41, surf: 0.22, struct: { type: true, ansPos: false, topic: false }, verdict: 'new',
        past: { label: '비교 문항 P-031 (모의)', stem: '목이 말라요. (   )에서 물을 사요.', opts: ['편의점', '병원', '학교', '공항'], ans: 0 } },
      suggestions: [],
    },
    {
      id: 'Q2', diff: '하',
      stem: '모자를 사고 싶어요. (   )에 가요.',
      opts: ['가게', '병원', '학교', '공항'], ans: 0,
      rules: {
        required: R('pass', '지시문·선택지 4개·정답이 모두 있음', '출제지침(모의) 2.1'),
        allowed: R('pass', '유형 코드 R-BL-01 허용 목록 안', '출제지침(모의) 2.3'),
        range: R('pass', '문장 길이 15자', '출제지침(모의) 3.1'),
        vocab: R('pass', '모든 낱말이 기초 목록 안', '어휘 목록 v1.2'),
        relation: R('pass', '정답이 소재와 이어짐', '출제지침(모의) 3.4'),
        unique: R('pass', '다중 풀이 3회 모두 ①', '정답 검증 절차(모의)'),
        bias: R('pass', '금칙어·편향 표현 없음', '편향 점검표(모의)'),
      },
      sim: { sem: 0.93, surf: 0.81, struct: { type: true, ansPos: true, topic: true }, verdict: 'dup',
        past: { label: '비교 문항 P-014 (모의)', stem: '옷을 사고 싶어요. (   )에 가요.', opts: ['가게', '약국', '학교', '역'], ans: 0 } },
      suggestions: [],
    },
    {
      id: 'Q3', diff: '중', main: true,
      stem: '주말에 (   )에서 그림을 감상했어요.',
      opts: ['미술관', '약국', '세탁소', '정류장'], ans: 0,
      marks: { stem: ['감상했어요'], opts: { 2: true } },
      rules: {
        required: R('pass', '지시문·선택지 4개·정답이 모두 있음', '출제지침(모의) 2.1'),
        allowed: R('pass', '유형 코드 R-BL-01 허용 목록 안', '출제지침(모의) 2.3'),
        range: R('pass', '문장 길이 18자', '출제지침(모의) 3.1'),
        vocab: R('fail', '‘감상하다’는 기초 목록 밖, 선택지 ‘세탁소’도 목록 밖', '어휘 목록 v1.2'),
        relation: R('pass', '정답이 소재(장소)와 이어짐', '출제지침(모의) 3.4'),
        unique: R('pass', '다중 풀이 3회 모두 ①', '정답 검증 절차(모의)'),
        bias: R('pass', '금칙어·편향 표현 없음', '편향 점검표(모의)'),
      },
      sim: { sem: 0.62, surf: 0.35, struct: { type: true, ansPos: true, topic: false }, verdict: 'new',
        past: { label: '비교 문항 P-022 (모의)', stem: '내일 (   )에서 영화를 봐요.', opts: ['극장', '은행', '시장', '병원'], ans: 0 } },
      suggestions: [
        { rule: 'vocab', where: 'stem', from: '감상했어요', to: '봤어요', why: '기초 목록 안의 같은 뜻 낱말' },
        { rule: 'vocab', where: 'opt', idx: 2, from: '세탁소', to: '빵집', why: '같은 장소 범주, 기초 목록 안' },
      ],
    },
    {
      id: 'Q4', diff: '하',
      stem: '책을 읽고 싶어요. (   )에 가요.',
      opts: ['도서관', '서점', '공원', '병원'], ans: 0,
      marks: { stem: ['읽고'] },
      rules: {
        required: R('pass', '지시문·선택지 4개·정답이 모두 있음', '출제지침(모의) 2.1'),
        allowed: R('pass', '유형 코드 R-BL-01 허용 목록 안', '출제지침(모의) 2.3'),
        range: R('pass', '문장 길이 15자', '출제지침(모의) 3.1'),
        vocab: R('pass', '모든 낱말이 기초 목록 안', '어휘 목록 v1.2'),
        relation: R('pass', '정답이 소재와 이어짐', '출제지침(모의) 3.4'),
        unique: R('check', '다중 풀이 3회 중 ① 2회, ② 1회. 서점도 답이 될 수 있음', '정답 검증 절차(모의)'),
        bias: R('pass', '금칙어·편향 표현 없음', '편향 점검표(모의)'),
      },
      sim: { sem: 0.55, surf: 0.30, struct: { type: true, ansPos: true, topic: false }, verdict: 'new',
        past: { label: '비교 문항 P-047 (모의)', stem: '운동을 하고 싶어요. (   )에 가요.', opts: ['체육관', '우체국', '식당', '은행'], ans: 0 } },
      suggestions: [
        { rule: 'unique', where: 'stem', from: '읽고', to: '빌리고', why: '도서관만 정답이 되도록 행동을 좁힘' },
      ],
    },
    {
      id: 'Q5', diff: '하',
      stem: '비행기를 타요. (   )에 가요.',
      opts: ['공항', '시장', '은행', '식당'], ans: 0,
      rules: {
        required: R('pass', '지시문·선택지 4개·정답이 모두 있음', '출제지침(모의) 2.1'),
        allowed: R('pass', '유형 코드 R-BL-01 허용 목록 안', '출제지침(모의) 2.3'),
        range: R('pass', '문장 길이 13자', '출제지침(모의) 3.1'),
        vocab: R('pass', '모든 낱말이 기초 목록 안', '어휘 목록 v1.2'),
        relation: R('pass', '정답이 소재와 이어짐', '출제지침(모의) 3.4'),
        unique: R('pass', '다중 풀이 3회 모두 ①', '정답 검증 절차(모의)'),
        bias: R('pass', '금칙어·편향 표현 없음', '편향 점검표(모의)'),
      },
      sim: { sem: 0.84, surf: 0.58, struct: { type: true, ansPos: true, topic: false }, verdict: 'similar',
        past: { label: '비교 문항 P-009 (모의)', stem: '기차를 타요. (   )에 가요.', opts: ['역', '서점', '병원', '공원'], ans: 0 } },
      suggestions: [
        { rule: 'sim', where: 'stem', from: '비행기를 타요. (   )에 가요.', to: '내일 제주도에 가요. (   )에서 비행기를 타요.', why: '문장 틀을 바꿔 비교 문항과 겹침을 줄임(재생성 제안)' },
      ],
    },
  ];

  // 메타 21건 — 항목명은 확인 필요(질문 Q10)라 임시 이름
  const META = ['문항 번호','시험 수준','영역','유형 코드','평가요소 코드','난이도','소재','지시문','발문','선택지','정답','배점','어휘 목록 버전','출처 구분','생성 모델 버전','검증 결과','검토자','승인자','승인 일시','저작권 구분','보안 등급'];

  // 쓰기 1번 답안 (배점은 모의: 범주별 0~5)
  const WRITING = [
    { id: 'W01', cand: 'A-2xxx-xx04', conf: 'high', text: '토요일에 가족과 함께 시장에 갔어요. 과일과 채소를 많이 샀어요. 집에 와서 같이 요리를 했어요.',
      norm: null, errs: [], ai: { content: 5, lang: 4 }, models: { '기준선': [5,4], '루브릭': [5,4], 'LoRA': [5,4] },
      why: { content: '과제 요구(주말에 한 일) 세 문장 모두 충족', lang: '시제 일관, 연결 표현 한 가지만 사용' } },
    { id: 'W02', cand: 'A-2xxx-xx13', conf: 'low', main: true, text: '주말에 친구하고 공원에 갔어요. 날씨가 따뜻해서 자전거를 탔어요. 그리고 같이 김밥을 먹어요. 정말 즐거웠어요.',
      norm: '주말에 친구하고 공원에 갔어요. 날씨가 따뜻해서 자전거를 탔어요. 그리고 같이 김밥을 먹었어요. 정말 즐거웠어요.',
      errs: [{ w: '먹어요', fix: '먹었어요', kind: '시제' }], ai: { content: 4, lang: 3 }, models: { '기준선': [3,2], '루브릭': [4,3], 'LoRA': [4,4] },
      why: { content: '과제 요구 충족, 이유 표현(-아서) 사용', lang: '시제 오류 1건(‘먹어요’ → ‘먹었어요’)' } },
    { id: 'W03', cand: 'A-2xxx-xx27', conf: 'edge', text: '어제 도서관에서 공부했어요. 그런데 사람이 많아서 시꺼러웠어요. 그래서 카페에 갔어요.',
      norm: '어제 도서관에서 공부했어요. 그런데 사람이 많아서 시끄러웠어요. 그래서 카페에 갔어요.',
      errs: [{ w: '시꺼러웠어요', fix: '시끄러웠어요', kind: '철자' }], ai: { content: 3, lang: 3 }, models: { '기준선': [3,3], '루브릭': [3,3], 'LoRA': [4,3] },
      why: { content: '과제 요구 일부 충족(마무리 문장 없음)', lang: '철자 오류 1건' }, edgeNote: '합계 6점이 등급 경계(모의)에 걸림' },
    { id: 'W04', cand: 'A-2xxx-xx31', conf: 'high', text: '저는 아침마다 운동을 해요. 공원에서 30분 동안 걸어요. 운동을 하면 기분이 좋아요.',
      norm: null, errs: [], ai: { content: 5, lang: 5 }, models: { '기준선': [5,5], '루브릭': [5,5], 'LoRA': [5,5] },
      why: { content: '과제 요구 충족', lang: '오류 없음' } },
    { id: 'W05', cand: 'A-2xxx-xx46', conf: 'except', text: '', norm: null, errs: [], ai: null, models: null,
      why: { content: '무응답이라 자동 점수를 내지 않음', lang: '–' } },
    { id: 'W06', cand: 'A-2xxx-xx58', conf: 'low', text: '나는 여름을 좋아해요 왜냐하면 바다에 갈수 있어요 수영도 해요',
      norm: '나는 여름을 좋아해요. 왜냐하면 바다에 갈 수 있어요. 수영도 해요.',
      errs: [{ w: '갈수', fix: '갈 수', kind: '띄어쓰기' }], ai: { content: 3, lang: 2 }, models: { '기준선': [2,2], '루브릭': [3,2], 'LoRA': [4,3] },
      why: { content: '이유를 들었으나 문장 연결이 어색함', lang: '문장 부호 없음, 띄어쓰기 오류 1건' } },
  ];

  // 말하기 1번 답안 — 평가요소는 제안요청서대로 task=내용 및 과제수행, flu=발화전달력, lang=언어사용 (요소별 0~5·합계 15는 모의, 확인 필요)
  const SPEAKING = [
    { id: 'S01', cand: 'A-2xxx-xx08', conf: 'high', dur: 38,
      segs: [{ t: [0, 12], raw: '저는 주말에 보통 집에서 쉬어요.', fix: '저는 주말에 보통 집에서 쉬어요.' }, { t: [12, 26], raw: '가끔 친구를 만나서 영화를 봐요.', fix: '가끔 친구를 만나서 영화를 봐요.' }, { t: [26, 38], raw: '영화 보는 것을 좋아해요.', fix: '영화 보는 것을 좋아해요.' }],
      ai: { task: 4, lang: 4, flu: 4 }, why: { task: '질문에 맞게 세 가지를 말함', lang: '오류 없음', flu: '휴지 짧고 고름' }, feat: [2.9, 3.1, 3.0, 3.2, 3.1, 3.0] },
    { id: 'S02', cand: 'A-2xxx-xx19', conf: 'low', main: true, dur: 44,
      segs: [{ t: [0, 14], raw: '어… 저는 주말에 어… 공원에 가요.', fix: '저는 주말에 공원에 가요.' }, { t: [14, 30], raw: '공원에서 산책 하고 음… 사진을 찍어요.', fix: '공원에서 산책하고 사진을 찍어요.' }, { t: [30, 44], raw: '어제도 가요. 재미있었어요.', fix: '어제도 갔어요. 재미있었어요.' }],
      ai: { task: 3, lang: 2, flu: 2 }, why: { task: '질문에 답했으나 내용이 짧음', lang: '시제 오류 1건(‘가요’ → ‘갔어요’)', flu: '머뭇거림 3회, 휴지 1.2초' }, feat: [1.6, 2.2, 1.4, 2.4, 2.0, 1.8] },
    { id: 'S03', cand: 'A-2xxx-xx33', conf: 'edge', dur: 41,
      segs: [{ t: [0, 15], raw: '주말에는 운동해요. 수영을 해요.', fix: '주말에는 운동해요. 수영을 해요.' }, { t: [15, 41], raw: '수영장이 집에서 가까워서 자주… 가요.', fix: '수영장이 집에서 가까워서 자주 가요.' }],
      ai: { task: 3, lang: 3, flu: 3 }, why: { task: '질문에 답함, 이유 한 가지', lang: '오류 없음', flu: '긴 휴지 1회' }, feat: [2.4, 2.6, 2.0, 2.5, 2.2, 2.6], edgeNote: '합계 9점이 경계(모의)' },
  ];

  const CONF_LABEL = { high: '높음', low: '낮음', edge: '경계', except: '예외' };

  // 객관식 20문항 통계 (예시)
  const MCQ = [];
  const seed = [0.62,0.81,0.45,0.73,0.33,0.88,0.57,0.69,0.21,0.77,0.52,0.64,0.39,0.85,0.48,0.71,0.92,0.58,0.27,0.66];
  seed.forEach((p, i) => {
    const b = +(((0.5 - p) * 4)).toFixed(2);
    const a = +(0.6 + ((i * 37) % 13) / 10).toFixed(2);
    const c = +(0.12 + ((i * 11) % 9) / 100).toFixed(2);
    const fit = +(0.82 + ((i * 29) % 45) / 100).toFixed(2);
    const disc = +(0.12 + ((i * 17) % 40) / 100).toFixed(2);
    const flags = [];
    if (disc < 0.2) flags.push('변별도 낮음');
    if (fit > 1.2) flags.push('적합도 벗어남');
    if (p > 0.9) flags.push('너무 쉬움');
    MCQ.push({ no: i + 1, p, b, a, c, fit, disc, flags,
      opts: (() => { const r = [p]; let rest = 1 - p; const w = [0.45, 0.35, 0.2]; w.forEach(x => r.push(+(rest * x).toFixed(2))); return r; })() });
  });

  // 회차별 응시·합격 (모의 값 — 실제 통계가 아니다. 실제 값은 발주처 시험 운영 시스템에서 받는다, 확인 필요)
  // 구조: 연도 · 그해 회차 · 응시자 수 · 합격자 수. 연도 값은 화면에서 회차를 더해 만든다
  const EXAMS = [
    [2023, 1, 14820, 9310], [2023, 2, 16240, 10050], [2023, 3, 15380, 9870], [2023, 4, 17110, 10420],
    [2024, 1, 18560, 11730], [2024, 2, 19940, 12210], [2024, 3, 18820, 11960], [2024, 4, 21350, 12890],
    [2025, 1, 22780, 14020], [2025, 2, 24410, 14630], [2025, 3, 23590, 14480], [2025, 4, 26120, 15540],
    [2026, 1, 27460, 16870], [2026, 2, 29380, 17420], [2026, 3, 28150, 17090], [2026, 4, 31240, 18330],
  ].map(([year, round, takers, passed], i) => ({ key: `${year}-${round}`, year, round, takers, passed, shift: [0, -0.04, 0.03, -0.02, 0.05, -0.05, 0.02, 0.01][i % 8] }));

  // 회차별 객관식 통계 (예시) — 같은 20문항 틀에서 회차마다 정답률만 조금씩 달리 만든다
  function mcqOf(key) {
    const ex = EXAMS.find((e) => e.key === key) || EXAMS[EXAMS.length - 1];
    return MCQ.map((m, i) => {
      const p = +Math.min(0.95, Math.max(0.15, m.p + ex.shift * (i % 3 === 0 ? 1 : i % 3 === 1 ? 0.6 : -0.4))).toFixed(2);
      const b = +(((0.5 - p) * 4)).toFixed(2);
      const flags = [];
      if (m.disc < 0.2) flags.push('변별도 낮음');
      if (m.fit > 1.2) flags.push('적합도 벗어남');
      if (p > 0.9) flags.push('너무 쉬움');
      const opts = (() => { const r = [p]; const rest = 1 - p; [0.45, 0.35, 0.2].forEach((x) => r.push(+(rest * x).toFixed(2))); return r; })();
      return { ...m, p, b, flags, opts };
    });
  }

  // 척도 변환표 (예시, 원점수 200점 만점 가정)
  const CONVERT = [];
  for (let raw = 40; raw <= 200; raw += 20) {
    const old = Math.round(raw * 0.98 + 2);
    const gen = Math.round(raw * 0.97 + (raw > 120 ? 6 : 3));
    const g = (s) => s >= 140 ? '2급' : s >= 80 ? '1급' : '불합격';
    CONVERT.push({ raw, old, gen, diff: gen - old, gOld: g(old), gNew: g(gen) });
  }

  // 성능 현황판 6행 (예시)
  const PERF = [
    { area: '자동출제', kpi: '지침 준수율', goal: '90%', low: '80%', real: '91%', verdict: '적용 가능', time: '건당 42초' },
    { area: '유사도·검사지', kpi: '중복 탐지 재현율', goal: '0.90', low: '0.80', real: '0.86', verdict: '조건부', time: '건당 3초' },
    { area: '문제은행 연계', kpi: '메타 완전성', goal: '100%', low: '98%', real: '97%', verdict: '보완 필요', time: '묶음당 6분' },
    { area: '객관식', kpi: '등급 일치율', goal: '99%', low: '97%', real: '98.6%', verdict: '조건부', time: '회차당 12분' },
    { area: '쓰기', kpi: 'AI·전문가 가중 일치도', goal: '0.80', low: '0.70', real: '0.82', verdict: '적용 가능', time: '건당 4초' },
    { area: '말하기', kpi: 'AI·전문가 가중 일치도', goal: '0.75', low: '0.65', real: '0.71', verdict: '조건부', time: '건당 9초' },
  ];

  // 채점 비교 교차표 (예시: 합계 0~10을 5구간으로)
  const CROSS = [
    [18, 4, 1, 0, 0],
    [3, 26, 6, 1, 0],
    [1, 5, 41, 7, 1],
    [0, 1, 8, 52, 6],
    [0, 0, 1, 7, 31],
  ];
  const SCENARIOS = [
    { k: 'A', name: 'AI 단독 + 표본 점검', agree: '0.78', rescore: '6%', time: '1.0시간' },
    { k: 'B', name: '확신도 배정(추천)', agree: '0.86', rescore: '18%', time: '3.2시간' },
    { k: 'C', name: '전문가 전수 + AI 참고', agree: '0.91', rescore: '100%', time: '14.5시간' },
  ];
  const MODEL_CMP = [
    { m: '기준선', qwk: '0.71', adj: '88%', smd: '0.14' },
    { m: '루브릭', qwk: '0.79', adj: '93%', smd: '0.09' },
    { m: 'LoRA', qwk: '0.82', adj: '95%', smd: '0.06' },
  ];

  window.DATA = { ROLES, ENTRIES, PAGES, ITEM_STEPS, SCORE_STEPS, FUNCS, LAYERS, COND, RULE_NAMES, INST, ITEMS, META, WRITING, SPEAKING, CONF_LABEL, MCQ, EXAMS, mcqOf, CONVERT, PERF, CROSS, SCENARIOS, MODEL_CMP };
})();
