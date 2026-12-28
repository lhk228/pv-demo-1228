/* 시연 설정 — 기획서 8.1 추천안(한결 확정 전)을 여기서 바꾼다.
   값만 고치면 화면이 따라 바뀐다. 기본값은 모두 추천안대로다. */
window.CONFIG = {
  // 8.1-4 제품 이름은 꼬리표로만. false 면 처리 이력에서도 제품 꼬리표를 숨긴다(왼쪽 메뉴 아래 '제품 꼬리표' 스위치로도 켜고 끈다)
  showProductTags: true,

  // 시연 자막(장면 번호) 표시
  showSceneCaption: true,

  // 8.1-6 역할 전환기(로그인 없이 역할 바꾸기)
  roleSwitcher: true,

  // 2.3 #2 유사도: 의미·표면은 숫자, 구조는 일치 표시. structureAsScore: true 면 구조도 점수로 보여 준다
  similarity: { structureAsScore: false, dupAt: 0.9, similarAt: 0.8 },

  // 2.3 #3 재채점 기준: 운영 배정은 확신도, 전문가 비교는 점수 차이
  rescore: { confirmWithin: 1, thirdAt: 2 },

  // 2.3 #3 신뢰도 미달 모형이면 'AI 점수 숨김' 모드를 기본으로
  hideAiScoreByDefault: true,

  // 2.3 #4 쓰기 답안 기본 표시: 'raw'(원문) | 'norm'(정규화본)
  writingDefaultView: 'raw',

  // 2.3 #5 말하기 교정문을 접어서 시작
  speakingCorrectionCollapsed: true,

  // 2.3 #6 판정 단계: 통과 · 확인 필요 · 위반
  verdictLabels: { pass: '통과', check: '확인 필요', fail: '위반' },

  // 2.3 #7 쓰기 모형 비교 칸
  writingModels: ['기준선', '루브릭', 'LoRA'],

  // 2.3 #1 문제은행 연계: 'export'(표준 형식 반출 + 이관 검수) | 'direct'(직접 연계 — 목표모델)
  bankLink: 'export',

  // 생성 진행 시연 속도(밀리초, 단계 하나)
  genStepMs: 1100,
};
