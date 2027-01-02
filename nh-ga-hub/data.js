/* =====================================================================
   NH 충청GA 통합 현장 허브 — 데이터 어댑터 계층
   ---------------------------------------------------------------------
   · GA_DATA : 샘플 모드용 가짜 데이터 (실제 정보 0건)
   · GA_REAL : Supabase Auth 로그인 + RLS 뒤의 실데이터 어댑터
   · 아래 GA_SUPABASE 의 URL / Publishable(anon) 키는 공개되어도 안전한 값.
     (서버 RLS 가 로그인한 사람의 역할대로 행을 제한한다. secret/service 키는 절대 넣지 않음)
   ===================================================================== */
window.GA_SUPABASE = {
  url: 'https://gvnbfvzuzkckostorusn.supabase.co',
  anonKey: 'sb_publishable_jc_KTTHEcS_OFJ_KTbOsqg_2dHomqw3'
};
(function () {
  'use strict';

  /* ---------- 날짜 헬퍼 (샘플 일정을 오늘 기준 상대 날짜로 생성) ---------- */
  function dateFromOffset(offset) {
    var d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() + offset);
    return d;
  }
  function dateKey(d) {
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + day;
  }
  function clone(v) {
    return JSON.parse(JSON.stringify(v));
  }
  function delay(value) {
    // 실제 네트워크 호출처럼 비동기 인터페이스 유지
    return new Promise(function (resolve) {
      setTimeout(function () { resolve(value); }, 40);
    });
  }

  /* ---------- 역할 (로그인 시뮬레이션용 샘플 계정) ---------- */
  var ROLES = [
    {
      id: 'branch',
      label: '지점장',
      account: '지점장',
      scope: '전체 지점 총괄',
      desc: '천안 전체 일정과 가동 대리점 순위를 한눈에 봅니다.'
    },
    {
      id: 'deputy',
      label: '부지점장',
      account: '부지점장',
      scope: '전체 지점 총괄',
      desc: '전체 일정 공유와 권역별 대리점 현황을 함께 관리합니다.'
    },
    {
      id: 'edu',
      label: '교육매니저',
      account: '교육매니저',
      scope: '교육 기획 · 요청 관리',
      desc: '오늘·이번 주 교육 일정과 대리점 교육 요청을 확인합니다.'
    },
    {
      id: 'sales',
      label: '설계매니저',
      account: '설계매니저',
      scope: '내 담당 대리점 전용',
      desc: '내 담당 대리점 6곳의 실적과 전월 대비 증감을 봅니다.'
    }
  ];

  /* ---------- 대리점 샘플 데이터 (모두 가짜) ----------
     금액 단위: 원. prev(전월 실적), amount(이번 달 실적)는
     사용인 실적 합계로 자동 계산된다. managerId 'm1' = 설계매니저 1 담당. */
  var AGENCIES = [
    {
      id: 'ag01', name: '가나다에셋', region: '천안', manager: '매니저 1', managerId: 'm1',
      eduRequest: { status: '확정', topic: '신규 담보 집중교육', offset: 2 },
      performers: [
        { name: '사용인 A', amount: 820000, prev: 740000 },
        { name: '사용인 B', amount: 610000, prev: 560000 },
        { name: '사용인 C', amount: 410000, prev: 360000 }
      ]
    },
    {
      id: 'ag02', name: '샘플GA 천안', region: '천안', manager: '매니저 1', managerId: 'm1',
      eduRequest: { status: '완료', topic: '12월 교안 피드백', offset: -2 },
      performers: [
        { name: '사용인 A', amount: 700000, prev: 780000 },
        { name: '사용인 B', amount: 480000, prev: 520000 },
        { name: '사용인 C', amount: 340000, prev: 340000 }
      ]
    },
    {
      id: 'ag03', name: '라온에셋', region: '아산', manager: '매니저 2', managerId: 'm2',
      eduRequest: { status: '요청', topic: '실전 상담화법', offset: 1 },
      performers: [
        { name: '사용인 A', amount: 560000, prev: 450000 },
        { name: '사용인 B', amount: 420000, prev: 350000 },
        { name: '사용인 C', amount: 300000, prev: 250000 }
      ]
    },
    {
      id: 'ag04', name: '한빛GA', region: '천안', manager: '매니저 1', managerId: 'm1',
      eduRequest: null,
      performers: [
        { name: '사용인 A', amount: 420000, prev: 460000 },
        { name: '사용인 B', amount: 300000, prev: 320000 },
        { name: '사용인 C', amount: 240000, prev: 230000 }
      ]
    },
    {
      id: 'ag05', name: '다온파트너스', region: '천안', manager: '매니저 1', managerId: 'm1',
      eduRequest: { status: '요청', topic: '질병코드·약관 연계', offset: 4 },
      performers: [
        { name: '사용인 A', amount: 380000, prev: 260000 },
        { name: '사용인 B', amount: 200000, prev: 160000 },
        { name: '사용인 C', amount: 160000, prev: 100000 }
      ]
    },
    {
      id: 'ag06', name: '온새에셋', region: '공주', manager: '매니저 2', managerId: 'm2',
      eduRequest: null,
      performers: [
        { name: '사용인 A', amount: 300000, prev: 330000 },
        { name: '사용인 B', amount: 210000, prev: 230000 }
      ]
    },
    {
      id: 'ag07', name: '모닛GA', region: '천안', manager: '매니저 2', managerId: 'm2',
      eduRequest: { status: '확정', topic: '신담보 핵심 요약', offset: 3 },
      performers: [
        { name: '사용인 A', amount: 260000, prev: 180000 },
        { name: '사용인 B', amount: 160000, prev: 120000 }
      ]
    },
    {
      id: 'ag08', name: '마루에셋', region: '아산', manager: '매니저 1', managerId: 'm1',
      eduRequest: null,
      performers: [
        { name: '사용인 A', amount: 160000, prev: 190000 },
        { name: '사용인 B', amount: 120000, prev: 120000 }
      ]
    },
    {
      id: 'ag09', name: '별하GA', region: '천안', manager: '매니저 3', managerId: 'm3',
      eduRequest: { status: '요청', topic: '신입 사용인 기초교육', offset: 5 },
      performers: [
        { name: '사용인 A', amount: 210000, prev: 140000 }
      ]
    },
    {
      id: 'ag10', name: '소담에셋', region: '천안', manager: '매니저 3', managerId: 'm3',
      eduRequest: null,
      performers: [
        { name: '사용인 A', amount: 150000, prev: 150000 }
      ]
    },
    {
      id: 'ag11', name: '나무GA', region: '아산', manager: '매니저 1', managerId: 'm1',
      eduRequest: null,
      performers: [
        { name: '사용인 A', amount: 0, prev: 90000 },
        { name: '사용인 B', amount: 0, prev: 0 }
      ]
    },
    {
      id: 'ag12', name: '풀잎에셋', region: '천안', manager: '매니저 2', managerId: 'm2',
      eduRequest: null,
      performers: [
        { name: '사용인 A', amount: 0, prev: 0 }
      ]
    }
  ];

  /* ---------- 주간 일정 샘플 (오늘 기준 상대 날짜) ----------
     tag: '지점' | '교육' | '방문'  /  offset: 오늘 기준 일수 */
  var CALENDAR = [
    { id: 'sc01', offset: 0, time: '09:30', title: '천안 전체 주간 미팅', place: '지점 회의실 (샘플)', tag: '지점' },
    { id: 'sc02', offset: 0, time: '10:30', title: '신담보 교안 리뷰', place: '교육팀 (샘플)', tag: '교육' },
    { id: 'sc03', offset: 0, time: '14:00', title: '신규 담보 집중 교육', place: '교육장 A (샘플)', tag: '교육' },
    { id: 'sc04', offset: 0, time: '16:00', title: '가나다에셋 현장 방문', place: '가나다에셋 (샘플)', tag: '방문' },
    { id: 'sc05', offset: 1, time: '10:00', title: '샘플GA 천안 방문', place: '샘플GA 천안', tag: '방문' },
    { id: 'sc06', offset: 1, time: '15:00', title: '라온에셋 교육 요청 상담', place: '라온에셋 (샘플)', tag: '교육' },
    { id: 'sc07', offset: 2, time: '11:00', title: '2027년 1월 교안 배포', place: '온라인 (샘플)', tag: '교육' },
    { id: 'sc08', offset: 3, time: '10:00', title: '질병코드·약관 연계 특강', place: '교육장 B (샘플)', tag: '교육' },
    { id: 'sc09', offset: 3, time: '17:00', title: '주간 실적 마감', place: '지점 (샘플)', tag: '지점' },
    { id: 'sc10', offset: 4, time: '09:30', title: '월간 시상 기준 안내', place: '지점 회의실 (샘플)', tag: '지점' },
    { id: 'sc11', offset: 5, time: '11:00', title: '12월 교육 피드백 미팅', place: '교육팀 (샘플)', tag: '교육' },
    { id: 'sc12', offset: 5, time: '14:00', title: '다온파트너스 현장 방문', place: '다온파트너스 (샘플)', tag: '방문' }
  ];

  /* ---------- 자료실 샘플 (모두 가짜 제목·요약) ---------- */
  var RESOURCES = [
    {
      id: 'r01', category: '약관', title: '상해보험 표준약관 핵심 요약 (샘플)', date: '2026-12-29', pages: 6,
      tags: ['상해', '후유장해', '표준약관'],
      summary: '상해·후유장해 지급 기준과 주요 면책 조항을 한 장으로 정리한 샘플 요약본입니다.',
      body: [
        '상해의 정의와 보험금 지급 기준 (샘플)',
        '후유장해 지급률 및 청구 서류 안내 (샘플)',
        '주요 면책 사유와 계약 전 알릴 의무 (샘플)'
      ]
    },
    {
      id: 'r02', category: '약관', title: '질병보험 표준약관 주요 면책 정리 (샘플)', date: '2026-12-27', pages: 4,
      tags: ['질병', '면책', '알릴의무'],
      summary: '질병보험에서 자주 묻는 면책 사유와 고지 의무 위반 사례를 정리한 샘플 문서입니다.',
      body: [
        '면책 사유 5가지 요약 (샘플)',
        '계약 전 알릴 의무 위반 시 처리 (샘플)',
        '청구 시 필요한 진단서·기록 확인 (샘플)'
      ]
    },
    {
      id: 'r03', category: '교안', title: '2027년 01월 신규담보 핵심 요약 교안', date: '2026-12-30', pages: 24,
      tags: ['2027-01', '신규담보', '핵심요약'],
      summary: '2027년 1월 교육에 사용하는 신규 담보 핵심 요약 교안(샘플)입니다.',
      body: [
        '1장 · 신규 담보 한눈에 보기 (샘플)',
        '2장 · 가입 예시와 상담 포인트 (샘플)',
        '3장 · 질의응답 및 체크리스트 (샘플)'
      ]
    },
    {
      id: 'r04', category: '교안', title: '실전 상담화법 교안 v3.0 (샘플)', date: '2026-12-22', pages: 32,
      tags: ['상담화법', 'v3.0'],
      summary: '고객 상담 흐름을 상황별로 정리한 실전 상담화법 샘플 교안입니다.',
      body: [
        '첫 인사와 신뢰 형성 (샘플)',
        '니즈 확인 질문 12가지 (샘플)',
        '거절 처리와 다음 약속 잡기 (샘플)'
      ]
    },
    {
      id: 'r05', category: '교안', title: '질병코드·약관 연계 특강 교안 (샘플)', date: '2026-12-18', pages: 28,
      tags: ['질병코드', '약관', '특강'],
      summary: 'KCD 질병코드와 약관상 질병 분류를 연결해 설명하는 특강 샘플 교안입니다.',
      body: [
        'KCD 코드 읽는 법 (샘플)',
        '주요 질병코드 30건 살펴보기 (샘플)',
        '약관 면책 조항과 연결하기 (샘플)'
      ]
    },
    {
      id: 'r06', category: '리플렛', title: '2027년 01월 RM 교안 리플렛 (샘플)', date: '2026-12-29', pages: 2,
      tags: ['RM', '2027-01'],
      summary: '1월 RM 교안의 핵심만 추린 2페이지 샘플 리플렛입니다.',
      body: [
        '표지 · 2027년 01월 핵심 포인트 (샘플)',
        '안쪽 · 담보별 요약 표 (샘플)'
      ]
    },
    {
      id: 'r07', category: '리플렛', title: '신담보 3줄 요약 리플렛 (샘플)', date: '2026-12-26', pages: 2,
      tags: ['신담보', '3줄요약'],
      summary: '신규 담보를 세 줄로 소개하는 현장 배포용 샘플 리플렛입니다.',
      body: [
        '한 줄 · 무엇을 보장하나 (샘플)',
        '두 줄 · 누구에게 맞나 (샘플)',
        '세 줄 · 가입 시 확인할 점 (샘플)'
      ]
    },
    {
      id: 'r08', category: '소식지', title: '충청GA 주간 소식지 · 12월 5주차 (샘플)', date: '2026-12-29', pages: 4,
      tags: ['주간', '12월'],
      summary: '12월 마지막 주 공지와 일정을 모은 샘플 주간 소식지입니다.',
      body: [
        '이번 주 주요 공지 (샘플)',
        '다음 주 일정 안내 (샘플)',
        '우수 대리점 소식 (샘플)'
      ]
    },
    {
      id: 'r09', category: '소식지', title: '2027년 1월 교육 일정 안내 소식지 (샘플)', date: '2026-12-24', pages: 3,
      tags: ['교육일정', '2027-01'],
      summary: '2027년 1월 교육 일정과 신청 방법을 안내하는 샘플 소식지입니다.',
      body: [
        '1월 교육 캘린더 (샘플)',
        '교육별 신청 대상 (샘플)',
        '준비물 및 안내 사항 (샘플)'
      ]
    },
    {
      id: 'r10', category: '시상표', title: '2027년 1분기 시상 기준표 (샘플)', date: '2026-12-28', pages: 1,
      tags: ['시상', '1분기'],
      summary: '2027년 1분기 시상 구간과 기준을 정리한 샘플 표입니다.',
      body: [
        '구간별 기준 금액 (샘플)',
        '시상 일정 및 지급 방식 (샘플)'
      ]
    },
    {
      id: 'r11', category: '시상표', title: '12월 우수 대리점 시상표 (샘플)', date: '2026-12-30', pages: 1,
      tags: ['시상', '12월'],
      summary: '12월 우수 대리점 시상 결과를 정리한 샘플 표입니다.',
      body: [
        '대상 · 최우수 · 우수 구분 (샘플)',
        '시상금 및 상패 안내 (샘플)'
      ]
    },
    {
      id: 'r12', category: '교안', title: '2026년 12월 실적 분석 교안 (샘플)', date: '2026-12-15', pages: 18,
      tags: ['실적분석', '12월'],
      summary: '12월 실적 흐름을 정리한 샘플 분석 교안입니다.',
      body: [
        '월간 실적 요약 (샘플)',
        '대리점별 흐름 (샘플)',
        '다음 달 개선 포인트 (샘플)'
      ]
    }
  ];

  /* ---------- 질병코드 샘플 30건 (KCD-9 스타일, 정식 전체 44,846건 아님) ---------- */
  var DISEASE_CODES = [
    { code: 'I10', ko: '본태성(원발성) 고혈압', en: 'Essential (primary) hypertension', cat: '순환계통' },
    { code: 'I11', ko: '고혈압성 심장병', en: 'Hypertensive heart disease', cat: '순환계통' },
    { code: 'I20', ko: '협심증', en: 'Angina pectoris', cat: '순환계통' },
    { code: 'I21', ko: '급성 심근경색증', en: 'Acute myocardial infarction', cat: '순환계통' },
    { code: 'I25', ko: '만성 허혈성 심장질환', en: 'Chronic ischaemic heart disease', cat: '순환계통' },
    { code: 'I50', ko: '심부전', en: 'Heart failure', cat: '순환계통' },
    { code: 'I63', ko: '뇌경색증', en: 'Cerebral infarction', cat: '순환계통' },
    { code: 'I67', ko: '기타 뇌혈관질환', en: 'Other cerebrovascular diseases', cat: '순환계통' },
    { code: 'I69', ko: '뇌혈관질환의 후유증', en: 'Sequelae of cerebrovascular disease', cat: '순환계통' },
    { code: 'C16', ko: '위의 악성 신생물', en: 'Malignant neoplasm of stomach', cat: '신생물' },
    { code: 'C18', ko: '결장의 악성 신생물', en: 'Malignant neoplasm of colon', cat: '신생물' },
    { code: 'C20', ko: '직장의 악성 신생물', en: 'Malignant neoplasm of rectum', cat: '신생물' },
    { code: 'C25', ko: '췌장의 악성 신생물', en: 'Malignant neoplasm of pancreas', cat: '신생물' },
    { code: 'C34', ko: '기관지 및 폐의 악성 신생물', en: 'Malignant neoplasm of bronchus and lung', cat: '신생물' },
    { code: 'C50', ko: '유방의 악성 신생물', en: 'Malignant neoplasm of breast', cat: '신생물' },
    { code: 'C61', ko: '전립선의 악성 신생물', en: 'Malignant neoplasm of prostate', cat: '신생물' },
    { code: 'C73', ko: '갑상선의 악성 신생물', en: 'Malignant neoplasm of thyroid gland', cat: '신생물' },
    { code: 'D50', ko: '철결핍빈혈', en: 'Iron deficiency anaemia', cat: '혈액' },
    { code: 'E10', ko: '1형 당뇨병', en: 'Type 1 diabetes mellitus', cat: '내분비·대사' },
    { code: 'E11', ko: '2형 당뇨병', en: 'Type 2 diabetes mellitus', cat: '내분비·대사' },
    { code: 'E78', ko: '지질단백질대사장애 및 기타 지질증', en: 'Disorders of lipoprotein metabolism and other lipidaemias', cat: '내분비·대사' },
    { code: 'F32', ko: '우울에피소드', en: 'Depressive episode', cat: '정신' },
    { code: 'G40', ko: '뇌전증', en: 'Epilepsy', cat: '신경계통' },
    { code: 'J18', ko: '상세불명 병원체의 폐렴', en: 'Pneumonia, organism unspecified', cat: '호흡계통' },
    { code: 'J44', ko: '기타 만성 폐쇄성 폐질환', en: 'Other chronic obstructive pulmonary disease', cat: '호흡계통' },
    { code: 'K25', ko: '위궤양', en: 'Gastric ulcer', cat: '소화계통' },
    { code: 'K29', ko: '위염 및 십이지장염', en: 'Gastritis and duodenitis', cat: '소화계통' },
    { code: 'M17', ko: '무릎관절증', en: 'Gonarthrosis [arthrosis of knee]', cat: '근골격계통' },
    { code: 'N18', ko: '만성 신장병', en: 'Chronic kidney disease', cat: '비뇨생식계통' },
    { code: 'S02.3', ko: '안와바닥의 골절', en: 'Fracture of orbital floor', cat: '손상·중독' }
  ];

  /* ---------- 내부 계산 헬퍼 ---------- */
  function sum(arr, key) {
    return arr.reduce(function (s, x) { return s + (x[key] || 0); }, 0);
  }

  function buildAgency(raw) {
    var performers = raw.performers.map(function (p) {
      return {
        name: p.name,
        amount: p.amount,
        prev: p.prev,
        delta: p.amount - p.prev,
        active: p.amount > 0
      };
    }).sort(function (a, b) { return b.amount - a.amount; });

    var amount = sum(performers, 'amount');
    var prev = sum(performers, 'prev');
    var activePerformers = performers.filter(function (p) { return p.active; }).length;

    var eduReq = null;
    if (raw.eduRequest) {
      eduReq = {
        status: raw.eduRequest.status,
        topic: raw.eduRequest.topic,
        date: dateKey(dateFromOffset(raw.eduRequest.offset))
      };
    }

    return {
      id: raw.id,
      name: raw.name,
      region: raw.region,
      manager: raw.manager,
      managerId: raw.managerId,
      amount: amount,
      prev: prev,
      delta: amount - prev,
      active: amount > 0,
      activePerformers: activePerformers,
      totalPerformers: performers.length,
      performers: performers,
      eduRequest: eduReq
    };
  }

  function computeCalendar() {
    return CALENDAR.map(function (item) {
      var d = dateFromOffset(item.offset);
      return {
        id: item.id,
        offset: item.offset,
        date: dateKey(d),
        month: d.getMonth() + 1,
        day: d.getDate(),
        dow: d.getDay(),
        time: item.time,
        title: item.title,
        place: item.place,
        tag: item.tag
      };
    });
  }

  function norm(v) {
    return String(v || '').toLowerCase().replace(/[\s.\-]/g, '');
  }

  /* =====================================================================
     공개 어댑터 API (전부 async · 나중에 Supabase 쿼리로 교체)
     ===================================================================== */
  var api = {
    roles: ROLES,

    /**
     * 역할별 대리점 목록 조회
     * TODO: Supabase swap point — RLS 로 역할별 scope 제한
     *   ex) supabase.from('agencies').select('*, performers(*)').eq('role_scope', role)
     * @param {'branch'|'deputy'|'edu'|'sales'} role
     * @returns {Promise<Array>} 대리점 배열 (실적 내림차순)
     */
    getAgencies: function (role) {
      var list = AGENCIES.map(buildAgency);
      if (role === 'sales') {
        // 설계매니저는 내 담당(설계매니저 1 = m1) 6곳만
        list = list.filter(function (a) { return a.managerId === 'm1'; });
      }
      list.sort(function (a, b) {
        if (b.amount !== a.amount) return b.amount - a.amount;
        return a.name.localeCompare(b.name, 'ko');
      });
      return delay(clone(list));
    },

    /**
     * 주간 일정 조회 (오늘 기준 offset 0~5 샘플)
     * TODO: Supabase swap point — supabase.from('calendar').select()
     * @returns {Promise<Array>}
     */
    getCalendar: function () {
      return delay(clone(computeCalendar()));
    },

    /**
     * 자료실 목록 조회
     * TODO: Supabase swap point — supabase.from('resources').select() + Storage signed URL
     * @returns {Promise<Array>}
     */
    getResources: function () {
      var list = clone(RESOURCES).sort(function (a, b) {
        return b.date.localeCompare(a.date);
      });
      return delay(list);
    },

    /**
     * 질병코드 검색 (샘플 30건)
     * TODO: Supabase swap point — 정식 KCD-9 44,846건 테이블 + full text/trigram 검색
     * @param {string} q 코드 · 한글 · 영문 검색어
     * @returns {Promise<{total:number, count:number, items:Array}>}
     */
    searchDiseaseCodes: function (q) {
      var nq = norm(q);
      var items = DISEASE_CODES.filter(function (c) {
        if (!nq) return true;
        return norm(c.code).indexOf(nq) > -1 ||
          norm(c.ko).indexOf(nq) > -1 ||
          norm(c.en).indexOf(nq) > -1 ||
          norm(c.cat).indexOf(nq) > -1;
      });
      return delay({ total: DISEASE_CODES.length, count: items.length, items: clone(items) });
    }
  };

  window.GA_DATA = api;
})();

/* =====================================================================
   GA_REAL — Supabase Auth + 실데이터 어댑터 (RLS 뒤에서만 조회)
   ===================================================================== */
(function () {
  'use strict';

  var client = null;
  function sb() {
    if (client) return client;
    if (!window.supabase || !window.GA_SUPABASE) throw new Error('Supabase 라이브러리를 불러오지 못했습니다.');
    client = window.supabase.createClient(window.GA_SUPABASE.url, window.GA_SUPABASE.anonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }
    });
    return client;
  }

  function num(v) { return v == null || v === '' ? 0 : Number(v); }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function dateKey(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function hhmm(d) { return pad2(d.getHours()) + ':' + pad2(d.getMinutes()); }
  function unwrap(res, label) {
    if (res && res.error) {
      var e = res.error;
      throw new Error(label + ': ' + (e.message || e.code || 'query failed'));
    }
    return res ? res.data : null;
  }

  var SCHED_TAG = { education: '교육', holiday: '휴무', visit: '방문', branch: '지점' };

  /* ---------- 매핑 ---------- */
  function mapSchedules(rows, regionNameById) {
    var now = new Date(); now.setHours(0, 0, 0, 0);
    return (rows || []).map(function (s) {
      var d = new Date(s.starts_at);
      var dd = new Date(d); dd.setHours(0, 0, 0, 0);
      var offset = Math.round((dd - now) / 86400000);
      var startK = dateKey(d);
      var endK = s.ends_at ? dateKey(new Date(s.ends_at)) : startK;
      if (endK < startK) endK = startK;
      return {
        id: s.id,
        title: s.title,
        description: s.description || '',
        place: s.location || '',
        calendarType: s.calendar_type,
        source: s.source,
        assignee: s.assignee || '',
        assignees: s.assignees || '',
        externalId: s.external_id || null,
        tag: SCHED_TAG[s.calendar_type] || '일정',
        regionId: s.region_id || null,
        regionName: s.region_id ? (regionNameById[s.region_id] || null) : null,
        isCommon: !!s.is_common,
        allDay: !!s.all_day,
        startsAt: s.starts_at,
        endsAt: s.ends_at || null,
        date: startK,
        endDate: endK,
        time: s.all_day ? '종일' : hhmm(d),
        month: d.getMonth() + 1,
        day: d.getDate(),
        dow: d.getDay(),
        offset: offset
      };
    }).sort(function (a, b) { return String(a.startsAt).localeCompare(String(b.startsAt)); });
  }

  function mapVisits(rows, profile, profileById) {
    return (rows || []).map(function (v) {
      var d = new Date(v.logged_at);
      var pf = profileById && v.author_id ? profileById[v.author_id] : null;
      var authorName = pf ? (pf.display_name || pf.manager_name || '') : (profile && v.author_id === profile.id ? (profile.display_name || profile.manager_name || '나') : '');
      return {
        id: v.id,
        type: v.log_type,
        status: v.status,
        ts: v.logged_at,
        date: dateKey(new Date(v.logged_at)),
        place: v.place || '',
        memo: v.memo || '',
        authorId: v.author_id,
        authorName: authorName,
        agencyId: v.agency_id || null,
        branchId: v.branch_id || null,
        regionId: v.region_id || null,
        nextVisit: !!v.next_visit,
        isCommon: v.is_common !== false,
        /* ----- 요청일지 확장 컬럼 (2027-01-01) ----- */
        eduAttendees: v.edu_attendees == null ? null : Number(v.edu_attendees),
        eduMood: v.edu_mood || '',
        absenceType: v.absence_type || 'none',
        absenceStart: v.absence_start || '',
        absenceEnd: v.absence_end || '',
        supportTypes: v.support_types || [],
        supportNote: v.support_note || '',
        hasNewActivity: !!v.has_new_activity,
        agentNames: v.agent_names || '',
        needsEducation: !!v.needs_education,
        requestStatus: v.request_status || 'received',
        handledBy: v.handled_by || null,
        handledAt: v.handled_at || null
      };
    });
  }

  /* ---------- 모대리점 시상안 (agency_awards → 세트별 1쪽/2쪽 묶음) ---------- */
  function mapAwards(rows) {
    var list = (rows || []).slice();
    var periods = [];
    list.forEach(function (r) { if (r.period_key && periods.indexOf(r.period_key) < 0) periods.push(r.period_key); });
    periods.sort().reverse();
    var periodKey = periods[0] || null;
    var rowsIn = list.filter(function (r) { return r.period_key === periodKey; });
    rowsIn.sort(function (a, b) { return (Number(a.page_no) || 0) - (Number(b.page_no) || 0); });
    var sets = [], byKey = {}, byAgency = {};
    rowsIn.forEach(function (r) {
      var s = byKey[r.award_key];
      if (!s) {
        s = byKey[r.award_key] = {
          key: r.award_key,
          displayName: r.is_common ? (r.display_name || '공통(기본)') : (r.display_name || r.award_key),
          isCommon: !!r.is_common,
          agencyId: r.agency_id || null,
          note: r.note || '',
          periodKey: r.period_key,
          periodLabel: r.period_label || r.period_key,
          pages: []
        };
        sets.push(s);
      }
      if (!s.note && r.note) s.note = r.note;
      s.pages.push({
        pageNo: Number(r.page_no) || (s.pages.length + 1),
        title: r.page_title || (Number(r.page_no) === 1 ? '장기보험 시상표' : '별도시책 · 제외/환수기준'),
        bucket: r.storage_bucket || 'nh-awards',
        path: r.storage_path,
        width: r.width_px || null,
        height: r.height_px || null,
        sizeBytes: r.file_size_bytes == null ? null : Number(r.file_size_bytes)
      });
    });
    sets.forEach(function (s) { if (s.agencyId) byAgency[s.agencyId] = s; });
    var common = sets.filter(function (s) { return s.isCommon; })[0] || null;
    return {
      periodKey: periodKey,
      periodLabel: rowsIn.length ? (rowsIn[0].period_label || periodKey) : '',
      sets: sets,
      byAgencyId: byAgency,
      common: common
    };
  }

  function mapResources(rows) {
    return (rows || []).map(function (r) {
      return {
        id: r.id,
        category: r.category,
        title: r.title,
        summary: r.summary || '',
        body: r.body || null,
        tags: r.tags || [],
        pages: r.pages == null ? null : r.pages,
        fileUrl: r.file_url || '',
        storagePath: r.storage_path || null,
        fileSizeBytes: r.file_size_bytes == null ? null : Number(r.file_size_bytes),
        date: r.published_date || null
      };
    }).sort(function (a, b) {
      if (a.date && b.date) return b.date.localeCompare(a.date);
      if (a.date) return -1;
      if (b.date) return 1;
      return 0;
    });
  }

  function mapDiseases(rows) {
    return (rows || []).map(function (c) {
      return { code: c.code, ko: c.ko, en: c.en || '', cat: c.category || '' };
    });
  }

  function mapSummary(rows) {
    return (rows || []).map(function (s) {
      return {
        month: s.month,
        label: String(s.month).slice(0, 7),
        amount: num(s.amount),
        delta: s.delta == null ? 0 : Number(s.delta),
        deltaRate: s.delta_rate == null ? null : Number(s.delta_rate),
        pf: s.pf == null ? null : Number(s.pf),
        pfDeltaPp: s.pf_delta_pp == null ? null : Number(s.pf_delta_pp),
        active: s.active_performers,
        active10: s.active10_performers,
        branchesPositive: s.branches_positive,
        branches10: s.branches_10,
        newEntrants: s.new_entrants,
        churned: s.churned,
        businessDays: s.business_days,
        asOf: s.as_of_date || null
      };
    }).sort(function (a, b) { return String(a.month).localeCompare(String(b.month)); });
  }

  function buildModel(raw, profile) {
    var profileById = {};
    (raw.profiles || []).forEach(function (p) { profileById[p.id] = p; });
    if (!profileById[profile.id]) profileById[profile.id] = profile;
    var regionNameById = {};
    (raw.regions || []).forEach(function (r) { regionNameById[r.id] = r.name; });

    var addressByCode = {};
    var managerByCode = {};   /* v29 #28194: 지사 카드 담당 매니저 색 배지 — branch_mappings.branch_code 매칭 */
    (raw.mappings || []).forEach(function (m) {
      if (!m.branch_code) return;
      addressByCode[m.branch_code] = m.address || '';
      var mn = String(m.manager_name || '').trim(), an = String(m.aux_manager_name || '').trim();
      if (mn) managerByCode[m.branch_code] = mn;
      else if (an) managerByCode[m.branch_code] = an;
    });

    var branchesByAgency = {};
    (raw.branches || []).forEach(function (b) {
      if (!branchesByAgency[b.agency_id]) branchesByAgency[b.agency_id] = [];
      branchesByAgency[b.agency_id].push(b);
    });

    var agencies = (raw.agencies || []).map(function (a) {
      var bs = (branchesByAgency[a.id] || []).slice().sort(function (x, y) {
        return num(y.amount_202611) - num(x.amount_202611);
      });
      var mgr = a.assigned_manager_id && profileById[a.assigned_manager_id] ?
        (profileById[a.assigned_manager_id].display_name || profileById[a.assigned_manager_id].manager_name || '') : '';
      var amount = 0, prev = 0, activeCount = 0, active10 = 0;
      var regSeen = {};
      var branches = bs.map(function (b) {
        var amt = num(b.amount_202611);
        var pv = num(b.amount_202610);
        amount += amt; prev += pv;
        activeCount += num(b.active_202611);
        active10 += num(b.active10_202611);
        if (b.region_id) regSeen[b.region_id] = 1;
        return {
          id: b.id,
          code: b.branch_code,
          name: b.branch_name,
          address: addressByCode[b.branch_code] || '',
          managerName: managerByCode[b.branch_code] || '',
          agencyId: a.id,
          hqName: a.agency_name,
          hqCode: a.agency_code,
          agencyManager: mgr,
          regionId: b.region_id || null,
          regionName: b.region_id ? (regionNameById[b.region_id] || null) : null,
          amount: amt,
          amount09: num(b.amount_202609),
          prev: pv,
          delta: b.delta_202611 == null ? amt - pv : Number(b.delta_202611),
          deltaRate: b.delta_rate_202611 == null ? null : Number(b.delta_rate_202611),
          deltaNote: b.delta_rate_202611_note || null,
          pf: b.pf_202611 == null ? null : Number(b.pf_202611),
          active: amt > 0,
          activePeople: num(b.active_202611),
          active10: num(b.active10_202611),
          newEntrants: num(b.new_entrants_202611),
          churned: num(b.churned_202611)
        };
      });
      /* 대리점 권역 표기: region_id 가 있으면 그것, 없으면 포함된 지사들의 지역으로 파생 */
      var regNames = (raw.regions || []).filter(function (r) { return regSeen[r.id]; }).map(function (r) { return r.name; });
      if (!regNames.length) regNames = Object.keys(regSeen).sort().map(function (id) { return regionNameById[id] || id; });
      var derivedRegion = null;
      if (regNames.length === 1) derivedRegion = regNames[0];
      else if (regNames.length === 2 && regSeen.chungbuk && regSeen.sejong) derivedRegion = '충북·세종';
      else if (regNames.length > 1) derivedRegion = regNames[0] + ' 외 ' + (regNames.length - 1) + '개 지역';
      return {
        id: a.id,
        code: a.agency_code,
        name: a.agency_name,
        regionId: a.region_id || null,
        regionName: a.region_id ? (regionNameById[a.region_id] || null) : derivedRegion,
        manager: mgr,
        managerId: a.assigned_manager_id || null,
        amount: amount,
        prev: prev,
        delta: amount - prev,
        deltaRate: prev > 0 ? (amount - prev) / prev : null,
        active: amount > 0,
        activePerformers: activeCount,
        active10: active10,
        totalPerformers: bs.length,
        branchCount: bs.length,
        branches: branches
      };
    }).sort(function (a, b) {
      if (b.amount !== a.amount) return b.amount - a.amount;
      return String(a.name).localeCompare(String(b.name), 'ko');
    });

    var allBranches = [];
    agencies.forEach(function (a) {
      a.branches.forEach(function (b) { allBranches.push(b); });
    });
    allBranches.sort(function (x, y) {
      if (y.amount !== x.amount) return y.amount - x.amount;
      return String(x.name).localeCompare(String(y.name), 'ko');
    });

    return {
      summary: mapSummary(raw.summary),
      agencies: agencies,
      branches: allBranches,
      schedules: mapSchedules(raw.schedules, regionNameById),
      visits: mapVisits(raw.visits, profile, profileById),
      resources: mapResources(raw.resources),
      awards: mapAwards(raw.awards),
      diseases: mapDiseases(raw.diseases),
      regions: raw.regions || [],
      profileMap: profileById,
      regionNameById: regionNameById
    };
  }

  /* ---------- Auth ---------- */
  function getSession() {
    return sb().auth.getSession().then(function (r) {
      if (r.error) throw r.error;
      return r.data ? r.data.session : null;
    });
  }
  // 사번 로그인: '@'가 없으면 소문자로 바꿔 '<사번>@nhga.internal' 로 변환, '@'가 있으면 이메일로 그대로 사용
  function toAuthEmail(identifier) {
    var v = String(identifier == null ? '' : identifier).trim();
    if (!v) return '';
    return v.indexOf('@') > -1 ? v : v.toLowerCase() + '@nhga.internal';
  }
  function signIn(identifier, password) {
    var email = toAuthEmail(identifier);
    return sb().auth.signInWithPassword({ email: email, password: password }).then(function (r) {
      if (r.error) throw r.error;
      return r.data;
    });
  }
  function signOut() {
    return sb().auth.signOut().catch(function () { /* 이미 끊긴 세션 무시 */ });
  }
  function fetchProfile(uid) {
    return sb().from('profiles')
      .select('id, role, region_id, manager_name, display_name, view_all, is_admin')
      .eq('id', uid).maybeSingle()
      .then(function (r) {
        var p = unwrap(r, 'profiles');
        if (!p) return null;
        p.isAdmin = !!p.is_admin;
        var regionName = null;
        return sb().from('regions').select('id, name').eq('id', p.region_id || '').maybeSingle().then(function (rr) {
          if (!rr.error && rr.data) regionName = rr.data.name;
          p.regionName = regionName;
          return p;
        });
      });
  }
  function updateViewAll(uid, flag) {
    return sb().from('profiles').update({ view_all: !!flag }).eq('id', uid).select('id, view_all').maybeSingle()
      .then(function (r) { return unwrap(r, 'profiles.update'); });
  }

  /* ---------- 첫 로그인 셀프 비밀번호 설정 (SECURITY DEFINER RPC) ---------- */
  // 초대된 사번이고 아직 비밀번호를 설정하지 않았을 때만 {status:'needs_setup'} 반환 (이름·직급 없음)
  // 그 외에는 항상 {status:'normal'} — 등록 여부를 누설하지 않는다.
  function checkEmpInviteStatus(empId) {
    var v = String(empId == null ? '' : empId).trim();
    if (!v) return Promise.resolve({ status: 'normal' });
    return sb().rpc('check_emp_invite_status', { p_emp_id: v }).then(function (r) {
      if (r.error) throw r.error;
      return r.data || { status: 'normal' };
    });
  }
  // 초대된 사번(activated_at IS NULL)만 계정 생성 가능. 이미 활성화된 계정은 서버가 거부.
  function completeFirstLoginSetup(empId, password) {
    return sb().rpc('complete_first_login_setup', {
      p_emp_id: String(empId == null ? '' : empId).trim(),
      p_password: String(password == null ? '' : password)
    }).then(function (r) {
      if (r.error) throw r.error;
      return r.data || { status: 'created' };
    });
  }
  // 관리자(is_admin) 전용 접속 현황 — 서버가 is_admin() 아니면 오류로 거부
  function adminListLoginActivity() {
    return sb().rpc('admin_list_login_activity').then(function (r) {
      if (r.error) throw r.error;
      return r.data || [];
    });
  }

  /* ---------- Data ---------- */
  function fetchAll() {
    var c = sb();
    return Promise.all([
      c.from('branch_monthly_summary').select('*').order('month', { ascending: true }),
      c.from('agencies').select('id, agency_code, agency_name, region_id, assigned_manager_id'),
      c.from('branches').select('id, branch_code, branch_name, agency_id, region_id, lat, lng, amount_202609, amount_202610, amount_202611, delta_202611, delta_rate_202611, delta_rate_202611_note, pf_202611, active_202611, active10_202611, new_entrants_202611, churned_202611'),
      c.from('schedules').select('*').order('starts_at', { ascending: true }),
      c.from('visit_logs').select('*').order('logged_at', { ascending: false }).limit(100),
      c.from('resources').select('id, category, title, summary, body, tags, pages, file_url, storage_path, file_size_bytes, published_date').order('published_date', { ascending: false, nullsFirst: false }),
      c.from('disease_codes').select('code, ko, en, category').order('code', { ascending: true }).limit(1000),
      c.from('profiles').select('id, role, region_id, manager_name, display_name, is_admin'),
      c.from('regions').select('id, name, sort_order').order('sort_order', { ascending: true }),
      c.from('branch_mappings').select('branch_code, sub_branch_name, hq_name, address, region_id, region_label, employee_code, aux_employee_code, manager_name, aux_manager_name, lat, lng, geocode_status, geocode_source'),
      c.from('agency_awards').select('id, period_key, period_label, award_key, display_name, agency_id, is_common, page_no, page_title, storage_bucket, storage_path, mime_type, file_size_bytes, width_px, height_px, note').order('period_key', { ascending: false }).order('page_no', { ascending: true }),
      c.from('branch_extra_addresses').select('id, branch_code, label, address, rep_name, lat, lng, geocode_status, source, created_by, created_at').order('created_at', { ascending: true })
    ]).then(function (res) {
      return {
        summary: unwrap(res[0], 'branch_monthly_summary'),
        agencies: unwrap(res[1], 'agencies'),
        branches: unwrap(res[2], 'branches'),
        schedules: unwrap(res[3], 'schedules'),
        visits: unwrap(res[4], 'visit_logs'),
        resources: unwrap(res[5], 'resources'),
        diseases: unwrap(res[6], 'disease_codes'),
        profiles: unwrap(res[7], 'profiles'),
        regions: unwrap(res[8], 'regions'),
        mappings: unwrap(res[9], 'branch_mappings'),
        awards: unwrap(res[10], 'agency_awards') || [],
        extraAddresses: unwrap(res[11], 'branch_extra_addresses') || []
      };
    });
  }
  /* ---------- v32 추가 사무실 주소 (branch_extra_addresses) ---------- */
  var EXTRA_COLS = 'id, branch_code, label, address, rep_name, lat, lng, geocode_status, source, created_by, created_at';
  function fetchExtraAddresses() {
    return sb().from('branch_extra_addresses').select(EXTRA_COLS).order('created_at', { ascending: true })
      .then(function (r) { return unwrap(r, 'branch_extra_addresses') || []; });
  }
  function insertExtraAddress(payload) {
    var row = {
      branch_code: payload.branchCode,
      label: payload.label,
      address: payload.address,
      source: 'user'   /* 시트 시드는 source='sheet_2609' — 앱 등록은 항상 user (RLS 가 강제) */
    };
    return sb().from('branch_extra_addresses').insert(row).select(EXTRA_COLS).single()
      .then(function (r) { return unwrap(r, 'branch_extra_addresses.insert'); });
  }
  function deleteExtraAddress(id) {
    return sb().from('branch_extra_addresses').delete().eq('id', id)
      .then(function (r) { return unwrap(r, 'branch_extra_addresses.delete'); });
  }
  function fetchVisitLogs() {
    return sb().from('visit_logs').select('*').order('logged_at', { ascending: false }).limit(100)
      .then(function (r) { return unwrap(r, 'visit_logs') || []; });
  }
  function insertVisit(payload) {
    var row = {
      log_type: payload.type,
      place: payload.place || null,
      memo: payload.memo || null,
      region_id: payload.regionId || null,
      branch_id: payload.branchId || null,
      next_visit: !!payload.nextVisit
    };
    /* 요청일지 확장 필드 (2027-01-01) — 넘어온 것만 저장 */
    /* v28: 시간(tm)을 넣었으면 그 시각으로, 아니면 기존처럼 날짜가 오늘이 아닐 때만 현재 시각으로 logged_at 설정 */
    if (payload.date && (payload.date !== dateKey(new Date()) || payload.time)) {
      var nowT = payload.time || hhmm(new Date());
      var d = new Date(payload.date + 'T' + nowT + ':00');
      if (!isNaN(d.getTime())) row.logged_at = d.toISOString();
    }
    if (payload.eduAttendees != null && payload.eduAttendees !== '') row.edu_attendees = Number(payload.eduAttendees);
    if (payload.eduMood !== undefined) row.edu_mood = payload.eduMood || null;
    if (payload.absenceType !== undefined) row.absence_type = payload.absenceType || 'none';
    if (payload.absenceStart !== undefined) row.absence_start = payload.absenceStart || null;
    if (payload.absenceEnd !== undefined) row.absence_end = payload.absenceEnd || null;
    if (payload.supportTypes !== undefined) row.support_types = payload.supportTypes || [];
    if (payload.supportNote !== undefined) row.support_note = payload.supportNote || null;
    if (payload.hasNewActivity !== undefined) row.has_new_activity = !!payload.hasNewActivity;
    if (payload.agentNames !== undefined) row.agent_names = payload.agentNames || null;
    if (payload.needsEducation !== undefined) row.needs_education = !!payload.needsEducation;
    return sb().from('visit_logs').insert(row).select('id').single().then(function (r) { return unwrap(r, 'visit_logs.insert'); });
  }
  /* 요청일지 수정 (v27 · #27767) — 본인 작성 행(또는 지점장·관리자)만 RLS 로 허용된다 */
  function updateVisit(id, payload) {
    var row = {
      log_type: payload.type,
      place: payload.place || null,
      memo: payload.memo || null,
      region_id: payload.regionId || null,
      branch_id: payload.branchId || null,
      next_visit: !!payload.nextVisit
    };
    /* 날짜 또는 시간을 바꾼 경우에만 logged_at 이동 (같은 날짜·같은 시간 수정은 기록 시각 유지) */
    if (payload.date && (payload.date !== payload.prevDate || (payload.time || '') !== (payload.prevTime || ''))) {
      var nowT = payload.time || hhmm(new Date());
      var d = new Date(payload.date + 'T' + nowT + ':00');
      if (!isNaN(d.getTime())) row.logged_at = d.toISOString();
    }
    if (payload.eduAttendees !== undefined) row.edu_attendees = (payload.eduAttendees == null || payload.eduAttendees === '') ? null : Number(payload.eduAttendees);
    if (payload.eduMood !== undefined) row.edu_mood = payload.eduMood || null;
    if (payload.absenceType !== undefined) row.absence_type = payload.absenceType || 'none';
    if (payload.absenceStart !== undefined) row.absence_start = payload.absenceStart || null;
    if (payload.absenceEnd !== undefined) row.absence_end = payload.absenceEnd || null;
    if (payload.supportTypes !== undefined) row.support_types = payload.supportTypes || [];
    if (payload.supportNote !== undefined) row.support_note = payload.supportNote || null;
    if (payload.hasNewActivity !== undefined) row.has_new_activity = !!payload.hasNewActivity;
    if (payload.agentNames !== undefined) row.agent_names = payload.agentNames || null;
    if (payload.needsEducation !== undefined) row.needs_education = !!payload.needsEducation;
    if (payload.requestStatus && payload.requestStatus !== 'received') row.request_status = payload.requestStatus;
    return sb().from('visit_logs').update(row).eq('id', id).select('id').maybeSingle().then(function (r) {
      var d = unwrap(r, 'visit_logs.update');
      if (!d) throw new Error('수정할 권한이 없어요');
      return d;
    });
  }
  /* 요청일지 처리 상태 변경 (접수→확인→완료). handled_by/handled_at 은 DB 트리거가 자동 기록 */
  function updateVisitStatus(id, status) {
    return sb().from('visit_logs').update({ request_status: status }).eq('id', id)
      .select('id, request_status, handled_by, handled_at').maybeSingle()
      .then(function (r) {
        var d = unwrap(r, 'visit_logs.update');
        if (!d) throw new Error('상태를 바꿀 권한이 없어요');
        return d;
      });
  }

  /* ---------- 비공개 Storage 파일 서명 URL (약관 nh-terms · 시상안 nh-awards) ---------- */
  function signStorage(bucket, path, seconds, download) {
    if (!path) return Promise.reject(new Error('파일 경로가 없습니다.'));
    var opts = download ? { download: download } : undefined;
    return sb().storage.from(bucket).createSignedUrl(path, seconds || 60, opts).then(function (r) {
      if (r.error) throw r.error;
      if (!r.data || !r.data.signedUrl) throw new Error('서명 URL을 받지 못했습니다.');
      return r.data.signedUrl;
    });
  }
  /* seconds 생략 시 60초(기존) · v30 인앱 PDF 뷰어는 300초 서명 링크를 쓴다 */
  function signTerm(path, download, seconds) { return signStorage('nh-terms', path, seconds || 60, download); }
  function signAward(path, download) { return signStorage('nh-awards', path, 120, download); }
  /* v37 — 자료실 일반 파일(약관 외)은 비공개 버킷 nh-resources, 약관은 기존 nh-terms.
     어느 버킷인지는 호출하는 app.js 가 정한다(약관 → nh-terms, 나머지 → nh-resources). */
  function signResource(path, bucket, download, seconds) { return signStorage(bucket || 'nh-resources', path, seconds || 60, download); }
  function deleteVisit(id) {
    return sb().from('visit_logs').delete().eq('id', id).then(function (r) { return unwrap(r, 'visit_logs.delete'); });
  }
  // 보험료계산기 요율 — 로그인(4역할)만 RLS 로 조회 가능. 비로그인은 401.
  function fetchPremiumCalc() {
    var c = sb();
    return Promise.all([
      c.from('premium_riders').select('kidi_code, category, rider_name, base_amount, max_age, fixed_amount, sort_order').order('sort_order', { ascending: true }),
      c.from('premium_rates').select('table_type, policy_type, kidi_code, gender, maturity, payment_term, rates_json')
    ]).then(function (res) {
      return {
        riders: unwrap(res[0], 'premium_riders') || [],
        rates: unwrap(res[1], 'premium_rates') || []
      };
    });
  }

  /* ---------- 🧬 KCD-9 질병코드 검색 (public.kcd_codes · 78,197건 · 제9차 개정) ----------
     · 로그인(4역할)만 RLS 로 조회 가능. 비로그인 anon 은 HTTP 401.
     · search_text(= lower(sick_cd||한글명||영문명||점찍은코드)) 를 ilike 로만 훑고 limit(30).
       order by id / count=exact 는 쓰지 않는다(느림). 정렬은 sick_cd 오름차순.
     · 공식 상병명에 없는 일반 표현('유방암' 등)은 프런트 동의어 맵으로 공식 명칭을 OR 검색한다. */
  var KCD_COLS = 'id, sick_cd, kr_nm, en_nm, wcd, msick, cdd, sex, max_age, min_age, wocd';
  var KCD_LIMIT = 30;
  var KCD_SYNONYMS = {
    '유방암': '유방의 악성 신생물',
    '위암': '위의 악성 신생물',
    '폐암': '기관지 및 폐의 악성 신생물',
    '대장암': '결장의 악성 신생물',
    '갑상선암': '갑상선의 악성 신생물',
    '전립선암': '전립선의 악성 신생물',
    '간암': '간 및 간내 담관의 악성 신생물',
    '자궁경부암': '자궁경부의 악성 신생물',
    '난소암': '난소의 악성 신생물',
    '췌장암': '췌장의 악성 신생물',
    '담낭암': '담낭의 악성 신생물',
    '식도암': '식도의 악성 신생물',
    '방광암': '방광의 악성 신생물',
    '신장암': '신장의 악성 신생물',
    '고혈압': '고혈압',
    '당뇨': '당뇨병',
    '뇌경색': '뇌경색'
  };
  function kcdCleanTerm(q) {
    // PostgREST or=() 구문·ilike 와일드카드에 영향을 주는 문자는 공백으로 치환
    return String(q == null ? '' : q).replace(/[,()*%"\\]/g, ' ').replace(/\s+/g, ' ').trim();
  }
  function kcdTerms(q) {
    var safe = kcdCleanTerm(q);
    if (!safe) return [];
    var out = [safe];
    var syn = KCD_SYNONYMS[safe] || KCD_SYNONYMS[safe.replace(/\s+/g, '')];
    if (syn && out.indexOf(syn) < 0) out.push(syn);
    return out;
  }
  function mapKcd(r) {
    return {
      id: r.id, code: r.sick_cd, kr: r.kr_nm, en: r.en_nm || '',
      wcd: r.wcd || '', msick: r.msick || '', cdd: r.cdd || '', sex: r.sex || '',
      maxAge: r.max_age || '', minAge: r.min_age || '', wocd: r.wocd || ''
    };
  }
  function searchKcd(q, opts) {
    opts = opts || {};
    var terms = kcdTerms(q);
    var wocd = opts.wocd || 'all';
    if (!terms.length) return Promise.resolve({ items: [], terms: [], synonym: null, query: String(q == null ? '' : q), wocd: wocd });
    var orExpr = terms.map(function (t) { return 'search_text.ilike.*' + t + '*'; }).join(',');
    var query = sb().from('kcd_codes').select(KCD_COLS).or(orExpr);
    if (wocd === 'korean') query = query.eq('wocd', '한방');
    else if (wocd === 'western') query = query.neq('wocd', '한방');
    return query.order('sick_cd', { ascending: true }).limit(KCD_LIMIT).then(function (r) {
      var rows = unwrap(r, 'kcd_codes') || [];
      return {
        items: rows.map(mapKcd), terms: terms, synonym: terms.length > 1 ? terms[1] : null,
        query: String(q == null ? '' : q).trim(), wocd: wocd
      };
    });
  }

  /* ---------- 약관 페이지별 전문 검색 (public.term_pages 12,404쪽 · v29) ----------
     search_term_pages(p_query, p_product, p_include_old, p_limit 1..200)
       → { resource_id, product_name, plan_name, doc_title, version_tag, is_current,
           page_no, storage_path, hit_count, snippet, total_pages }[]
     list_term_products() → 문서 9건(상품 8개 · 플랜 9개) 목록 — '전체 상품' 드롭다운용
     (둘 다 로그인 직원 4역할만 · SECURITY DEFINER 안에서 my_role() 검사) */
  function searchTermPages(q, opts) {
    opts = opts || {};
    var lim = Number(opts.limit) || 50;
    if (lim < 1) lim = 1;
    if (lim > 200) lim = 200;
    var args = {
      p_query: String(q == null ? '' : q),
      p_product: opts.product ? String(opts.product) : null,
      p_include_old: !!opts.includeOld,
      p_limit: lim
    };
    return sb().rpc('search_term_pages', args).then(function (r) { return unwrap(r, 'search_term_pages') || []; });
  }
  function listTermProducts() {
    return sb().rpc('list_term_products').then(function (r) { return unwrap(r, 'list_term_products') || []; });
  }
  /* v30 인앱 PDF 뷰어 '📝 원문 글자' 탭 — public.term_pages 에서 그 쪽 원문(content) 1행을 읽는다.
       · 로그인 직원 4역할만 SELECT 가능(RLS) · 없으면 null · 실패는 throw(호출부에서 PDF 글자 레이어로 폴백). */
  function fetchTermPage(path, pageNo) {
    var pg = Math.max(1, Number(pageNo) || 1);
    function once() {
      return sb().from('term_pages')
        .select('page_no, content, char_count, product_name, plan_name, doc_title, version_tag, is_current, storage_path')
        .eq('storage_path', String(path)).eq('page_no', pg)
        .order('is_current', { ascending: false }).limit(1)
        .then(function (r) {
          var rows = unwrap(r, 'term_pages') || [];
          return rows[0] || null;
        });
    }
    /* PostgREST 가 간헐적으로 401(permission denied)을 줄 때가 있어 한 번만 다시 시도한다 */
    return once().catch(function () {
      return new Promise(function (res) { setTimeout(res, 350); }).then(once);
    });
  }

  // 지사·담당 매니저 맵핑 요약 — 로그인(4역할)만 RLS 로 조회 가능. 비로그인은 401.
  //   manager_directory(12) + branch_mappings(995) 머리글만 읽어 권역·매니저별 건수를 센다.
  //   (지사명·주소·매니저 실명 같은 실제 값은 DB 응답으로만 받는다 — 정적 파일에 0건)
  function fetchMappingSummary() {
    var c = sb();
    return Promise.all([
      c.from('manager_directory').select('employee_code, manager_name, primary_region, total_branches, region_counts, notes').order('total_branches', { ascending: false }),
      c.from('branch_mappings').select('hq_name, region_id, region_label, employee_code')
    ]).then(function (res) {
      var managers = unwrap(res[0], 'manager_directory') || [];
      var rows = unwrap(res[1], 'branch_mappings') || [];
      var hqMap = {};
      var regionMap = {};
      var byManager = {};
      var unassigned = 0;
      rows.forEach(function (r) {
        if (r.hq_name) hqMap[r.hq_name] = 1;
        var rid = r.region_id || 'etc';
        if (!regionMap[rid]) regionMap[rid] = { id: rid, label: r.region_label || rid, count: 0 };
        regionMap[rid].count += 1;
        if (r.employee_code) {
          byManager[r.employee_code] = (byManager[r.employee_code] || 0) + 1;
        } else {
          unassigned += 1;
        }
      });
      var regions = Object.keys(regionMap).map(function (k) { return regionMap[k]; })
        .sort(function (a, b) { return b.count - a.count; });
      var mgrRows = managers.map(function (m) {
        return {
          employeeCode: m.employee_code,
          managerName: m.manager_name,
          primaryRegion: m.primary_region,
          totalBranches: m.total_branches != null ? Number(m.total_branches) : (byManager[m.employee_code] || 0),
          regionCounts: m.region_counts || {},
          notes: m.notes || '',
          counted: byManager[m.employee_code] || 0
        };
      });
      return {
        totals: {
          managers: mgrRows.length,
          branches: rows.length,
          hqCount: Object.keys(hqMap).length,
          unassigned: unassigned
        },
        regions: regions,
        managers: mgrRows
      };
    });
  }

  // 지사 맵핑 목록 — 로그인(4역할)만. filter: { regionId, employeeCode, unassigned, q }
  function fetchBranchMappings(filter) {
    var f = filter || {};
    var q = sb().from('branch_mappings')
      .select('branch_code, row_seq, hq_code, hq_name, sub_branch_name, address, region_id, region_label, employee_code, manager_name, aux_manager_name, aux_employee_code')
      .order('row_seq', { ascending: true });
    if (f.regionId) q = q.eq('region_id', f.regionId);
    if (f.employeeCode) q = q.eq('employee_code', f.employeeCode);
    if (f.unassigned) q = q.is('employee_code', null);
    if (f.q) {
      var safe = String(f.q).replace(/[,()*%\\]/g, ' ').trim();
      if (safe) q = q.or('sub_branch_name.ilike.%' + safe + '%,hq_name.ilike.%' + safe + '%,branch_code.ilike.%' + safe + '%');
    }
    return q.then(function (r) { return unwrap(r, 'branch_mappings') || []; });
  }

  /* ---------- 열람 범위(scope)별 모델 재구성 (v27) ----------
     scope = 'all'            : 전체
             'chungnam'/'daejeon'/'chungbuk' : 구역(충북은 세종 포함)
             'mine'           : 본인 담당 맵핑(교육·설계매니저) — branch_mappings.employee_code = 내 사번
     · 내 사번은 profiles.employee_code(있으면) 또는 로그인 이메일 앞부분(예: a0207873@nhga.internal → A0207873).
     · 이메일로 못 찾으면 본인 이름(manager_name)으로 맵핑 주담당/보조담당을 찾는다. */
  function scopeRegionIds(scope) {
    if (!scope || scope === 'all') return null;
    if (scope === 'chungbuk') return ['chungbuk', 'sejong'];
    return [scope];
  }
  function myEmpCode(profile) {
    var p = profile || {};
    var v = String(p.employee_code || '').trim();
    if (!v && p.email) v = String(p.email).split('@')[0];
    if (!v && p.authEmail) v = String(p.authEmail).split('@')[0];
    return v.toUpperCase();
  }
  function ownBranchCodeMap(raw, profile) {
    var code = myEmpCode(profile);
    var name = String((profile && profile.manager_name) || '').trim();
    var byCode = {}, byName = {};
    (raw.mappings || []).forEach(function (m) {
      if (!m || !m.branch_code) return;
      var ec = String(m.employee_code || '').toUpperCase();
      var ac = String(m.aux_employee_code || '').toUpperCase();
      if (code && (ec === code || ac === code)) byCode[m.branch_code] = 1;
      if (name && (String(m.manager_name || '').trim() === name || String(m.aux_manager_name || '').trim() === name)) byName[m.branch_code] = 1;
    });
    return Object.keys(byCode).length ? byCode : byName;
  }
  function buildMineModel(raw, profile) {
    var codes = ownBranchCodeMap(raw, profile);
    if (!Object.keys(codes).length) return buildModel(raw, profile);
    var branches = (raw.branches || []).filter(function (b) { return !!codes[b.branch_code]; });
    var agIds = {};
    branches.forEach(function (b) { agIds[b.agency_id] = 1; });
    var agencies = (raw.agencies || []).filter(function (a) { return !!agIds[a.id]; });
    return buildModel({
      summary: raw.summary, agencies: agencies, branches: branches, schedules: raw.schedules,
      visits: raw.visits, resources: raw.resources, awards: raw.awards, diseases: raw.diseases,
      profiles: raw.profiles, regions: raw.regions, mappings: raw.mappings
    }, profile);
  }
  function buildScopedModel(raw, profile, scope) {
    if (scope === 'mine') return buildMineModel(raw, profile);
    var ids = scopeRegionIds(scope);
    if (!ids) return buildModel(raw, profile);
    var branches = (raw.branches || []).filter(function (b) { return ids.indexOf(b.region_id) > -1; });
    var agIds = {};
    branches.forEach(function (b) { agIds[b.agency_id] = 1; });
    var agencies = (raw.agencies || []).filter(function (a) { return agIds[a.id]; });
    var pmap = {};
    (raw.profiles || []).forEach(function (p) { pmap[p.id] = p; });
    var visits = (raw.visits || []).filter(function (v) {
      var p = pmap[v.author_id];
      return p && ids.indexOf(p.region_id) > -1;
    });
    return buildModel({
      summary: raw.summary, agencies: agencies, branches: branches, schedules: raw.schedules,
      visits: visits, resources: raw.resources, awards: raw.awards, diseases: raw.diseases, profiles: raw.profiles, regions: raw.regions,
      mappings: raw.mappings
    }, profile);
  }

  window.GA_REAL = {
    toAuthEmail: toAuthEmail,
    getSession: getSession,
    signIn: signIn,
    signOut: signOut,
    fetchProfile: fetchProfile,
    myEmpCode: myEmpCode,
    updateViewAll: updateViewAll,
    checkEmpInviteStatus: checkEmpInviteStatus,
    completeFirstLoginSetup: completeFirstLoginSetup,
    adminListLoginActivity: adminListLoginActivity,
    fetchAll: fetchAll,
    buildModel: buildModel,
    buildScopedModel: buildScopedModel,
    fetchVisitLogs: fetchVisitLogs,
    mapVisits: mapVisits,
    insertVisit: insertVisit,
    updateVisit: updateVisit,
    deleteVisit: deleteVisit,
    updateVisitStatus: updateVisitStatus,
    fetchExtraAddresses: fetchExtraAddresses,
    insertExtraAddress: insertExtraAddress,
    deleteExtraAddress: deleteExtraAddress,
    signTerm: signTerm,
    signAward: signAward,
    signResource: signResource,
    fetchPremiumCalc: fetchPremiumCalc,
    searchKcd: searchKcd,
    searchTermPages: searchTermPages,
    listTermProducts: listTermProducts,
    fetchTermPage: fetchTermPage,
    KCD_SYNONYMS: KCD_SYNONYMS,
    fetchMappingSummary: fetchMappingSummary,
    fetchBranchMappings: fetchBranchMappings
  };
})();
