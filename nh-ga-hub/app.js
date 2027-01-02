/* =====================================================================
   NH 충청GA 통합 현장 허브 — app.js
   상태 관리 · 렌더링 · 필터 · 드릴다운 · 방문일지 localStorage 임시 저장
   (데이터는 전부 data.js 어댑터(GA_DATA)를 통해서만 읽는다)
   ===================================================================== */
(function () {
  'use strict';

  var DATA = window.GA_DATA;
  var REAL = window.GA_REAL;
  var ROLE_KEY = 'nh_ga_hub_role_v1';
  var VISIT_KEY = 'nh_ga_hub_visits_v1';
  var EMP_KEY = 'nh_ga_hub_saved_emp_id';
  var IDLE_TIMEOUT_MS = 30 * 60 * 1000;      // v34: 30분 미사용 시 자동 로그아웃
  var LAST_ACTIVE_KEY = 'nh_ga_hub_last_active_at';
  var ACTIVITY_WRITE_MS = 10000;             // 마지막 활동 시각 기록 스로틀(10초)
  var IDLE_CHECK_MS = 30000;                 // 포그라운드 유휴 확인 주기(30초)

  /* ---------- DB 역할 ↔ 샘플 역할 키 ---------- */
  var DB_ROLE_KEY = { branch_manager: 'branch', vice_branch_manager: 'deputy', edu_manager: 'edu', sales_manager: 'sales' };
  var DB_ROLE_LABEL = { branch_manager: '지점장', vice_branch_manager: '부지점장', edu_manager: '교육매니저', sales_manager: '설계매니저' };
  var REAL_ROLE_DESC = {
    branch_manager: '전체 대리점·지사·일정·요청일지를 총괄합니다.',
    vice_branch_manager: '내 구역의 대리점·지사·일정·요청일지를 함께 봅니다.',
    edu_manager: '교육·방문 일정과 자료실·질병코드를 관리합니다.',
    sales_manager: '내 담당 대리점의 실적과 일정·자료를 확인합니다.'
  };

  /* ---------- 구역 표기 (충북 구역은 세종을 함께 묶어 '충북·세종') ---------- */
  var REGION_SCOPE_LABEL = { chungnam: '충남', daejeon: '대전', chungbuk: '충북·세종', sejong: '세종', etc: '기타' };
  function regionScopeLabel(id, fallback) {
    if (id && REGION_SCOPE_LABEL[id]) return REGION_SCOPE_LABEL[id];
    return fallback || '';
  }
  function profileScopeLabel(p) {
    p = p || {};
    return p.region_id ? regionScopeLabel(p.region_id, p.regionName) : (p.regionName || '');
  }
  var ADMIN_SCOPES = [
    { id: 'all', label: '전체' },
    { id: 'chungnam', label: '충남' },
    { id: 'daejeon', label: '대전' },
    { id: 'chungbuk', label: '충북·세종' }
  ];
  function adminScopeLabel(id) {
    for (var i = 0; i < ADMIN_SCOPES.length; i++) if (ADMIN_SCOPES[i].id === id) return ADMIN_SCOPES[i].label;
    return '전체';
  }
  /* ---------- 로그인 직후 기본 구역 (2027-01-01 v22) ----------
     · 지점장(branch_manager) → 'all'
     · 그 외 전 직급(부지점장·교육매니저·설계매니저·is_admin 포함) → profile.region_id(region_code) 본인 구역
     · 'sejong' 은 '충북·세종'(chungbuk) 범위로 묶는다. 값이 없으면 'all'. */
  function defaultScopeForProfile(p) {
    p = p || {};
    if (p.role === 'branch_manager') return 'all';
    if (p.role === 'edu_manager' || p.role === 'sales_manager') return 'mine';
    var rc = String(p.region_id || p.region_code || '').trim();
    if (rc === 'sejong') return 'chungbuk';
    if (rc === 'chungnam' || rc === 'daejeon' || rc === 'chungbuk') return rc;
    return 'all';
  }
  function scopeLabelOf(scope) {
    if (scope === 'mine') return '내 담당';
    if (scope === 'all') return '전체';
    return adminScopeLabel(scope);
  }

  /* 일정 탭 기본 지점 필터 (v23 #26696) — 로그인한 사람의 소속 지점 '전체'로 시작, 지점장은 전체.
     이름 칩은 탭 한 번에 자기 이름으로 좁힐 수 있다. */
  function defaultSchedRegionFor(p) {
    p = p || {};
    if (p.role === 'branch_manager') return 'all';
    var rc = String(p.region_id || p.region_code || '').trim();
    if (rc === 'sejong') return 'chungbuk';
    if (rc === 'chungnam' || rc === 'daejeon' || rc === 'chungbuk') return rc;
    return 'all';
  }

  /* ---------- 프로필 표시명: '{이름} {직급}' (직급 중복·'계정' 접미 제거) ---------- */
  function personName(p) {
    p = p || {};
    var roleLabel = DB_ROLE_LABEL[p.role] || '';
    var raw = String(p.manager_name || p.display_name || '').trim();
    if (!raw) raw = String(p.display_name || '').trim();
    raw = raw.replace(/\s*계정$/, '').replace(/님$/, '').trim();
    if (roleLabel && raw.length > roleLabel.length && raw.slice(-roleLabel.length) === roleLabel) {
      raw = raw.slice(0, -roleLabel.length).trim();
    }
    return raw;
  }
  function personLabel(p) {
    p = p || {};
    var roleLabel = DB_ROLE_LABEL[p.role] || '';
    var name = personName(p);
    if (!name) return roleLabel;
    return roleLabel ? name + ' ' + roleLabel : name;
  }
  function personGreeting(p) {
    var who = personLabel(p);
    return who ? who + '님, 안녕하세요' : '안녕하세요';
  }

  /* ---------- 역할 메타 ---------- */
  var ROLE_META = {};
  (DATA.roles || []).forEach(function (r) { ROLE_META[r.id] = r; });

  /* ---------- SVG 아이콘 ---------- */
  var CHEV = '<svg class="chev" viewBox="0 0 24 24"><polyline points="9 6 15 12 9 18"/></svg>';
  var ICONS = {
    home: '<svg viewBox="0 0 24 24"><path d="M3 10.2 12 3l9 7.2"/><path d="M5.5 9.2v11.3h13V9.2"/><path d="M9.8 20.5v-6h4.4v6"/></svg>',
    store: '<svg viewBox="0 0 24 24"><path d="M4 21V5.5L12 3l8 2.5V21"/><path d="M2.5 21h19"/><path d="M8 8.5h2.2M13.8 8.5H16M8 12.5h2.2M13.8 12.5H16M8 16.5h2.2M13.8 16.5H16"/></svg>',
    clipboard: '<svg viewBox="0 0 24 24"><path d="M9 4H7a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2h-2"/><rect x="9" y="2.5" width="6" height="3.5" rx="1"/><path d="M8.5 11h7M8.5 14.5h7M8.5 18h4"/></svg>',
    folder: '<svg viewBox="0 0 24 24"><path d="M3 7.5a2 2 0 0 1 2-2h4.2l2 2.2H19a2 2 0 0 1 2 2v8.8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></svg>',
    searchPlus: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20.5 20.5 16.2 16.2"/><path d="M8 11h6M11 8v6"/></svg>',
    search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20.5 20.5 16.2 16.2"/></svg>',
    chevDown: '<svg viewBox="0 0 24 24"><polyline points="6 9 12 15 18 9"/></svg>',
    login: '<svg viewBox="0 0 24 24"><path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><polyline points="10 17 15 12 10 7"/><line x1="15" y1="12" x2="3" y2="12"/></svg>',
    logout: '<svg viewBox="0 0 24 24"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>',
    move: '<svg viewBox="0 0 24 24"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg>',
    branch: '<svg viewBox="0 0 24 24"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7"/><path d="M3 12.5h18"/></svg>',
    deputy: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c.4-3.4 2.7-5.4 6-5.4s5.6 2 6 5.4"/><circle cx="17" cy="9" r="2.4"/><path d="M16 14.7c2.7.2 4.5 1.8 5 4.3"/></svg>',
    edu: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="12" rx="1.5"/><path d="M12 16v4M8 20h8M8 10.5l2.5-2.5 2 2L16 7"/></svg>',
    sales: '<svg viewBox="0 0 24 24"><path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3z"/><path d="M13.5 7.5l3 3"/></svg>',
    external: '<svg viewBox="0 0 24 24"><path d="M14 4h6v6"/><path d="M20 4 10.5 13.5"/><path d="M18 14v4.5A1.5 1.5 0 0 1 16.5 20h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10"/></svg>',
    refresh: '<svg viewBox="0 0 24 24"><path d="M20 11a8 8 0 0 0-14.6-4.6L4 8"/><path d="M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.6 4.6L20 16"/><path d="M20 20v-4h-4"/></svg>',
    lock: '<svg viewBox="0 0 24 24"><rect x="4.5" y="10.5" width="15" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/></svg>',
    cal: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
    arrowL: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15.2 4.6 7.4 12l7.8 7.4z" fill="currentColor" stroke="none"/></svg>',
    arrowR: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.8 4.6 16.6 12l-7.8 7.4z" fill="currentColor" stroke="none"/></svg>',
    pin: '<svg viewBox="0 0 24 24"><path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/></svg>',
    chart: '<svg viewBox="0 0 24 24"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>',
    clock: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><polyline points="12 7.3 12 12 15.6 14"/></svg>'
  };
  var ROLE_ICONS = {
    branch: ICONS.branch,
    deputy: ICONS.deputy,
    edu: ICONS.edu,
    sales: ICONS.sales
  };

  /* ---------- 탭 정의 (4역할 모두 공통 5탭) ---------- */
  var TABS = [
    { id: 'home', label: '홈', icon: ICONS.home },
    { id: 'schedule', label: '일정', icon: ICONS.cal },
    { id: 'agencies', label: '대리점', icon: ICONS.store },
    { id: 'visit', label: '요청일지', icon: ICONS.clipboard },
    { id: 'resources', label: '자료실', icon: ICONS.folder },
    { id: 'disease', label: '질병코드', icon: ICONS.searchPlus }
  ];

  var VISIT_TYPES = {
    edu: { label: '교육', badge: 'badge-blue' },
    visit: { label: '방문', badge: 'badge-blue' },
    followup: { label: '팔로업', badge: 'badge-red' }
  };

  /* ---------- 오늘 방문 대리점 원터치 (2027-01-01 v22) — 기존 visit_logs 재사용(마이그레이션 0건) ---------- */
  var VISIT_CHECK_MEMO = '방문 대리점 체크';
  var VISIT_CHECK_TITLE = '오늘 방문 대리점';

  /* ---------- 시상 근접자 예시 10명 (실제 사용인 이름 0명 · 동물 이름 예시 데이터) ---------- */
  var NEAR_AWARDS = [
    { name: '토끼', emoji: '🐰', agency: '예시지사 A', current: 4962000, target: 5000000, tier: '5' },
    { name: '호랑이', emoji: '🐯', agency: '예시지사 B', current: 4971500, target: 5000000, tier: '5' },
    { name: '사자', emoji: '🦁', agency: '예시지사 C', current: 2966000, target: 3000000, tier: '5' },
    { name: '여우', emoji: '🦊', agency: '예시지사 D', current: 4981000, target: 5000000, tier: '5' },
    { name: '곰', emoji: '🐻', agency: '예시지사 E', current: 2951000, target: 3000000, tier: '5' },
    { name: '다람쥐', emoji: '🐿️', agency: '예시지사 F', current: 2928000, target: 3000000, tier: '10' },
    { name: '부엉이', emoji: '🦉', agency: '예시지사 G', current: 4915000, target: 5000000, tier: '10' },
    { name: '펭귄', emoji: '🐧', agency: '예시지사 H', current: 910000, target: 1000000, tier: '10' },
    { name: '수달', emoji: '🦦', agency: '예시지사 I', current: 4906000, target: 5000000, tier: '10' },
    { name: '고양이', emoji: '🐱', agency: '예시지사 J', current: 2902000, target: 3000000, tier: '10' }
  ];
  var NEAR_AWARD_FILTERS = [
    { id: 'all', label: '전체' },
    { id: '5', label: '+5만 이내' },
    { id: '10', label: '+10만 이내' }
  ];

  /* ---------- 요청일지 선택지 (v28 · 2027-01-01 해인님 #27918 슬림·조건부 개편) ---------- */
  var REQ_TYPES = [
    { id: 'edu', label: '교육', badge: 'badge-blue' },
    { id: 'absence', label: '부재', badge: 'badge-yellow' },
    { id: 'support', label: '지원요청', badge: 'badge-on' },
    { id: 'other', label: '기타', badge: 'badge-gray' }
  ];
  /* v27 이하 저장분 표시용 (화면 버튼 아님) */
  var EDU_MOODS = [
    { id: 'good', label: '좋음' },
    { id: 'neutral', label: '보통' },
    { id: 'low', label: '아쉬움' }
  ];
  var ABSENCE_TYPES = [
    { id: 'none', label: '없음' },
    { id: 'travel', label: '해외여행' },
    { id: 'workshop', label: '워크샵' },
    { id: 'other', label: '기타' }
  ];
  var ABSENCE_OPTS = ABSENCE_TYPES.filter(function (a) { return a.id !== 'none'; });
  /* v37 (#29692) — 교육자료·교육요청 칩을 📦 지원요청 → 🎓 교육 블록으로 이동.
     저장은 v28 봉투(env.s 하나의 배열) 그대로 — 옛 행이 지원요청 쪽에 저장해 둔 'material'·'edu_request' 도
     reqIsEduItem 으로 교육 항목으로 읽는다(지원요청 항목 아님 · 비용 항목 아님). */
  var EDU_ITEMS = [
    { id: 'material', label: '교육자료' },
    { id: 'edu_request', label: '교육요청' }
  ];
  var EDU_ITEM_IDS = ['material', 'edu_request'];
  /* 지원요청 5항목 — cost:true(물품·다과·판촉물·A4·회식비)는 지점장·관리자·작성자 본인에게만 보인다 (#27930) */
  var SUPPORT_ITEMS = [
    { id: 'supplies', label: '물품·다과', cost: true },
    { id: 'promo', label: '판촉물', cost: true },
    { id: 'a4', label: 'A4', cost: true },
    { id: 'dinner', label: '회식비', cost: true },
    { id: 'etc', label: '기타', cost: false }
  ];
  /* DB support_types CHECK 허용값 (스키마 무변경) — 나머지 항목은 memo 봉투에만 저장 · material(교육자료)은 지금도 DB 허용값 */
  var SUPPORT_DB_IDS = ['operating_cost', 'material', 'supplies', 'promo'];
  var SUPPORT_COST_IDS = ['supplies', 'promo', 'a4', 'dinner', 'operating_cost'];
  var LEGACY_SUPPORT_LABELS = { operating_cost: '운영비' };
  var REQ_STATUS = [
    { id: 'received', label: '접수' },
    { id: 'reviewing', label: '확인' },
    { id: 'done', label: '완료' }
  ];
  /* v29 #28115/#28124: 요청일지 탭 필터 칩 · 홈 🔔 요청일지 알림 4배지를
     v28 작성 폼의 4유형(교육 · 부재 · 지원요청 · 기타)과 1:1로 통일.
     한 행에 여러 유형이 있으면 그 유형 칩 모두에 포함해 센다(reqProject(v).types 기준 —
     v28 ⟦v28⟧ 봉투 행과 v27 이하 컬럼 행을 reqModel 이 같은 4유형으로 변환). */
  var REQ_FILTERS = [
    { id: 'edu', label: '교육', ic: '🎓' },
    { id: 'absence', label: '부재', ic: '✈️' },
    { id: 'support', label: '지원요청', ic: '📦' },
    { id: 'other', label: '기타', ic: '📝' }
  ];
  /* 요청일지 복붙 안내 (2027-01-01 해인님 문구 그대로 — 줄바꿈·띄어쓰기 유지) */
  var REQ_GUIDE_TEXT = [
    '[NH 충청GA 요청일지] https://haeintime.github.io/nh-ga-hub/ — 사번 로그인 → 요청일지 탭 → 요청일지 작성.',
    '오늘 교육 어땠는지',
    '-참석 인원 : 명',
    '-교육 반응 : ',
    '- 운영비·물품 지원 필요(대리점명) : ',
    '- 신규 사용인 : ',
    '- 교육 요청(대리점명) :',
    '- 해외여행·워크샵 등 자리 비우는 기간(해당될때만) : ',
    '를 남겨주세요.',
    '',
    '* 해당사항만 입력해서 보내주시면 피클이 자동으로 입력해드려요.'
  ].join('\n');

  /* ---------- 27년 1월 NH 주요상품 라인업 (27.1월 농협GA소식지 12쪽 · 약관은 nh-terms 비공개 버킷) ---------- */
  var TERMS_TAG = '~2027.01.03 적용 · 1/4 개정 예정';
  var PRODUCT_GROUPS = [
    {
      id: 'adult', title: '성인/자녀보험',
      items: [
        { name: 'NH아이맘헤아림 어린이보험', badges: [{ t: '인기', c: 'hot' }], meta: '1,2종 태아~15세 / 3종 20~30세', note: '납입면제 8종', terms: [{ label: '약관', path: '04-imom-hearim-child-2604-1-2.pdf' }] },
        { name: 'NH가성비굿 건강보험', badges: [], meta: '갱신형 15~90세 / 세만기형 15~70세 · 1~6종', note: '납입면제 8종', terms: [{ label: '갱신형', path: '01-gasbibigut-2604-renew-1-2.pdf' }, { label: '세만기형', path: '01-gasbibigut-2604-semangi-3-6.pdf' }] },
        { name: 'NH 5.N.5 굿플러스 건강보험(1040)', badges: [], meta: '10~40세 · 1,2종', note: '무사고전환할인 15년 · 납입면제 7종', terms: [{ label: '약관', path: '02-5n5-goodplus-1040-2609-1-2.pdf' }] },
        { name: 'NH 5.N.5 굿플러스 건강보험(4160)', badges: [{ t: '1월 개정', c: 'rev' }], meta: '41~60세 · 3,4종', note: '무사고전환할인 15년 · 납입면제 8종', terms: [], pending: '약관 준비중' }
      ]
    },
    {
      id: 'simple', title: '유병자 간편',
      items: [
        { name: 'NH 3.10.5 고당지 건강', badges: [{ t: '고당지', c: 'plain' }], meta: '20~80세 · 1종', note: '납입면제 5종', terms: [{ label: '약관', path: '05-hearim-3-10-5-godangji-1.pdf' }] },
        { name: 'NH 뉴헤아림 3.10.10 건강', badges: [{ t: '인기', c: 'hot' }, { t: '뇌,허', c: 'plain' }], meta: '20~80세 · 1~2종', note: '납입면제 5종', terms: [{ label: '약관', path: '06-newhearim-3-10-10-1-2.pdf' }] },
        { name: '3N5', badges: [], meta: '3월 출시예정', note: '', terms: [], soon: '3월 출시' },
        { name: 'NH헤아림355 건강보험', badges: [], meta: '20~90세 · 1~4종', note: '', terms: [{ label: '갱신형', path: '07-hearim355-2604-renew-1-2.pdf' }, { label: '세만기형', path: '07-hearim355-2604-semangi-3-4.pdf' }] },
        { name: 'NH올원더풀 백년동행 간병보험(355)', badges: [{ t: '인기', c: 'hot' }], meta: '40~80세 · 1~3종', note: '장기요양진단 납입면제', terms: [{ label: '약관', path: '08-allwell-100year-care-2601-1-3.pdf' }] }
      ]
    }
  ];
  function productAllTerms() {
    var out = [];
    PRODUCT_GROUPS.forEach(function (g) { g.items.forEach(function (it) { (it.terms || []).forEach(function (t) { out.push(t.path); }); }); });
    return out;
  }

  var AMOUNT_FILTERS = [
    { id: 'all', label: '전체' },
    { id: 'lt30', label: '30만 미만' },
    { id: 'gte30', label: '30만↑' },
    { id: 'gte50', label: '50만↑' },
    { id: 'gte100', label: '100만↑' }
  ];

  var SALES_FILTERS = [
    { id: 'all', label: '전체' },
    { id: 'active', label: '유실적 가동' },
    { id: 'inactive', label: '미가동' },
    { id: 'up', label: '전월 대비 +' },
    { id: 'down', label: '전월 대비 -' }
  ];

  var CODE_CHIPS = ['I67', 'I21', 'C16', 'S02.3', '고혈압', '당뇨병'];
  /* ---------- 🧬 KCD-9 질병코드 검색 (78,197건 · 상병마스터 KCD-9) ---------- */
  var KCD_TOTAL_TEXT = '78,197건';
  var KCD_ATTRIB = '출처: 건강보험심사평가원, 상병마스터(KCD-9), 공공데이터포털';
  var KCD_WOCD_FILTERS = [
    { id: 'all', label: '전체' },
    { id: 'western', label: '의과(양방)' },
    { id: 'korean', label: '한방' }
  ];
  var KCD_QUICK_CHIPS = [
    { q: 'I63', label: 'I63 뇌경색' },
    { q: 'C50', label: 'C50 유방암' },
    { q: 'E11', label: 'E11 당뇨' },
    { q: 'M51', label: 'M51 디스크' },
    { q: 'C73', label: 'C73 갑상선암' }
  ];
  var EDU_STATUS_CLS = { '요청': 'badge-yellow', '확정': 'badge-blue', '완료': 'badge-gray' };

  /* ---------- 충청GA 연락망 (v31 #28472·#28484) — 일정 탭 맨 위 연락처 카드 하단 17명 ----------
     지역별 4그룹(지점장·총무 / 대전 / 충북 / 충남) 순서 · 그룹 사이 얇은 1px 구분선.
     번호만 바꾸면 카드·tel: 링크에 바로 반영된다. phone 이 비었거나 010-0000-0000 이면 회색 '미등록'으로 표시하고 전화 연결을 막는다. */
  var CHUNGCHEONG_CONTACTS = [
    { group: 'hq', region: '',   name: '하태인', role: '지점장', phone: '010-3867-5986' },
    { group: 'hq', region: '',   name: '김미림', role: '총무',   phone: '010-0000-0000' },
    { group: 'dj', region: '대전', name: '김정길', role: 'RM', phone: '010-0000-0000' },
    { group: 'dj', region: '대전', name: '김은혜', role: 'HM', phone: '010-0000-0000' },
    { group: 'dj', region: '대전', name: '박지영', role: 'HM', phone: '010-0000-0000' },
    { group: 'dj', region: '대전', name: '이슬기', role: 'HM', phone: '010-0000-0000' },
    { group: 'dj', region: '대전', name: '라미정', role: 'PM', phone: '010-0000-0000' },
    { group: 'dj', region: '대전', name: '이우혜', role: 'PM', phone: '010-0000-0000' },
    { group: 'cb', region: '충북', name: '박병준', role: 'RM', phone: '010-5459-7200' },
    { group: 'cb', region: '충북', name: '박성준', role: 'RM', phone: '010-0000-0000' },
    { group: 'cb', region: '충북', name: '임나희', role: 'PM', phone: '010-0000-0000' },
    { group: 'cb', region: '충북', name: '조혜영', role: 'PM', phone: '010-0000-0000' },
    { group: 'cb', region: '충북', name: '안미화', role: 'PM', phone: '010-0000-0000' },
    { group: 'cn', region: '충남', name: '김해인', role: 'RM', phone: '010-8474-6778' },
    { group: 'cn', region: '충남', name: '김란',   role: 'PM', phone: '010-5198-0317' },
    { group: 'cn', region: '충남', name: '최정임', role: 'PM', phone: '010-3287-7809' },
    { group: 'cn', region: '충남', name: '신예원', role: 'PM', phone: '010-5911-9720' }
  ];

  /* ---------- 상태 ---------- */
  var state = {
    mode: 'boot',          // boot | login | noprofile | real | sample
    profile: null,
    profileMap: {},
    summary: [],
    diseases: [],
    viewAll: false,
    showAllBranchesRank: false,
    homeRankFilter: 'on',   // 홈 지사 순위 필터: all 전체 | on 가동(기본) | off 미가동 (v28 #27943)
    isAdmin: false,
    adminScope: 'all',
    scope: 'all',          // 현재 열람 범위: all | chungnam | daejeon | chungbuk | mine (v27)
    homeSchedView: 'day',  // 홈 오늘 일정 인플레이스 보기: month | week | day (기본 day = 오늘)
    editingId: null,       // 요청일지/방문 대리점 수정 중인 visit_logs id (v27)
    editingIsVisitCheck: false,
    editingPlace: '',
    raw: null,
    branches: [],
    extraAddresses: [],   // v32 추가 사무실 주소 (branch_extra_addresses)
    extraForm: null,      // v32 [📍 주소] 시트 [+ 다른 사무실 주소 추가] 폼 { branchId, label, address, busy }
    addrSheetBranchId: null, // 지금 열려 있는 [📍 주소] 시트의 지사 id (저장·삭제 후 다시 그리기용)
    nearby: { open: false, origin: null, branchFilter: '', limit: 5, geoBusy: false, geoMsg: '', region: 'all' }, // v32 주변 가까운 대리점 추천 · v33 대리점 지역 필터(region) · 기본 5곳(#29042)
    vcQuery: '',           // v35 오늘 방문 대리점 검색어 (사무실 선택에서 뒤로 왔을 때 유지)
    visitSaving: false,    // v35 오늘 방문 대리점 저장 중복 탭 방지
    branchQuery: '',
    sessionNotice: '',
    email: '',
    authError: '',
    authBusy: false,
    invite: null,          // 첫 로그인 비밀번호 설정 패널 (check_emp_invite_status → needs_setup)
    inviteError: '',
    inviteBusy: false,
    role: 'branch',
    tab: 'home',
    agencies: [],
    calendar: [],
    resources: [],
    visits: [],
    branchFilter: 'all',
    salesFilter: 'all',
    agencyTabFilter: 'all',
    schedFilter: 'all',
    schedView: 'month',
    schedType: 'all',
    schedRegion: 'all',
    schedAssignee: 'all',
    schedAnchor: null,
    schedWeekSel: null,
    schedContactsOpen: false,  // 일정 탭 맨 위 연락처 카드 펼침 여부 (v31 #28472 · 기본 접힘)
    integQuery: '',
    integCat: 'all',
    visitForm: { q: '', branchId: '', type: 'visit', memo: '', nextVisit: false },
    reqFilter: 'all',
    reqForm: null,
    awards: null,
    resQuery: '',
    resCat: 'all',
    resMonth: null,        // 자료실 월별 필터 ('all' | 'YYYY.MM' | null=미선택 → 최신 데이터 월 자동)
    naFilter: 'all',       // 시상 근접자 모달 필터
    codeQuery: '',
    codeWocd: 'all',
    codeResult: null,
    codeLoading: false,
    codeError: '',
    loading: true,
    calc: null,
    term: null            // 🔎 최신 약관·담보 찾기 (v29) — resetTermState() 로 초기화
  };
  resetCalcState();
  resetTermState();

  /* =====================================================================
     유틸
     ===================================================================== */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function sum(arr, key) {
    return arr.reduce(function (s, x) { return s + (Number(x[key]) || 0); }, 0);
  }
  function won(n) {
    return Number(n).toLocaleString('ko-KR') + '원';
  }
  function manwon(n) {
    if (!n) return '0원';
    var m = Math.round(n / 10000);
    return m.toLocaleString('ko-KR') + '만원';
  }
  function deltaText(d) {
    if (d === 0) return '변동 없음';
    if (Math.abs(d) < 10000) return (d > 0 ? '+' : '-') + Math.abs(d).toLocaleString('ko-KR') + '원';
    return (d > 0 ? '+' : '-') + Math.round(Math.abs(d) / 10000).toLocaleString('ko-KR') + '만';
  }
  function deltaCls(d) { return d > 0 ? 'up' : d < 0 ? 'down' : 'flat'; }
  function deltaLabel(d) {
    if (d === 0) return '변동 없음';
    return (d > 0 ? '▲ ' : '▼ ') + deltaText(d);
  }

  var DOW = ['일', '월', '화', '수', '목', '금', '토'];
  function pad2(n) { return String(n).padStart(2, '0'); }
  function dateKey(d) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function fmtDateKr(d) {
    return (d.getMonth() + 1) + '월 ' + d.getDate() + '일 (' + DOW[d.getDay()] + ')';
  }
  function hhmm(iso) {
    var d = new Date(iso);
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function weekBounds() {
    var now = new Date();
    now.setHours(0, 0, 0, 0);
    var diffToMon = (now.getDay() + 6) % 7;
    var mon = new Date(now); mon.setDate(now.getDate() - diffToMon);
    var sun = new Date(mon); sun.setDate(mon.getDate() + 6);
    return { start: dateKey(mon), end: dateKey(sun) };
  }
  function dateShort(dateStr) {
    // '2026-12-29' -> '12/29'
    var p = String(dateStr).split('-');
    return p[1] + '/' + p[2];
  }
  function norm(v) {
    return String(v || '').toLowerCase().replace(/[\s.\-]/g, '');
  }
  function fmtRate(rate) {
    if (rate == null || isNaN(rate)) return '–';
    var pct = rate * 100;
    return (pct > 0 ? '+' : pct < 0 ? '−' : '') + Math.abs(pct).toFixed(2) + '%';
  }
  function warnBadgesHtml(tags) {
    if (!tags || !tags.length) return '';
    var out = '';
    if (tags.indexOf('확정 아님') > -1) out += '<span class="warn-badge warn-red">확정 아님</span>';
    if (tags.indexOf('구버전') > -1) out += '<span class="warn-badge warn-gray">구버전</span>';
    if (tags.indexOf('판매인 교육용') > -1) out += '<span class="warn-badge warn-blue">판매인 교육용</span>';
    return out;
  }

  /* =====================================================================
     방문일지 localStorage 임시 저장
     ===================================================================== */
  function loadVisits() {
    try {
      var raw = localStorage.getItem(VISIT_KEY);
      var arr = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(arr)) return [];
      return arr.filter(function (v) { return v && v.id && v.type && v.ts && v.date; });
    } catch (e) { return []; }
  }
  function saveVisits() {
    try { localStorage.setItem(VISIT_KEY, JSON.stringify(state.visits)); } catch (e) { /* 저장 불가 환경 무시 */ }
  }

  /* =====================================================================
     로그인 사번 기억하기 (localStorage · 비밀번호는 절대 저장하지 않음)
     ===================================================================== */
  function loadSavedEmpId() {
    try { return String(localStorage.getItem(EMP_KEY) || '').trim(); } catch (e) { return ''; }
  }
  function saveEmpId(id) {
    try {
      var v = String(id || '').trim();
      if (v) localStorage.setItem(EMP_KEY, v);
      else localStorage.removeItem(EMP_KEY);
    } catch (e) { /* 저장 불가 환경 무시 */ }
  }
  function focusLoginPasswordIfRemembered() {
    if (!loadSavedEmpId()) return;
    var pwEl = document.getElementById('login-password');
    if (pwEl) { try { pwEl.value = ''; pwEl.focus(); } catch (e) { /* 무시 */ } }
  }

  /* =====================================================================
     v34 — 비활동 30분 자동 로그아웃
     마지막 활동 시각만 localStorage(LAST_ACTIVE_KEY)에 기록한다.
     모바일 PWA 는 백그라운드에서 타이머가 멈추므로
     부팅(세션 복원) · visibilitychange(visible) · focus · pageshow · 30초 간격
     모든 시점에서 유휴 만료를 확인한다.
     ===================================================================== */
  var lastActiveWrite = 0;
  var idleLoggingOut = false;
  function loadLastActive() {
    try { return Number(localStorage.getItem(LAST_ACTIVE_KEY) || 0) || 0; } catch (e) { return 0; }
  }
  function writeLastActive(ts) {
    try { localStorage.setItem(LAST_ACTIVE_KEY, String(ts)); } catch (e) { /* 무시 */ }
  }
  function clearLastActive() {
    try { localStorage.removeItem(LAST_ACTIVE_KEY); } catch (e) { /* 무시 */ }
    lastActiveWrite = 0;
  }
  function markActiveNow() {
    var now = Date.now();
    lastActiveWrite = now;
    writeLastActive(now);
  }
  function touchActivity(force) {
    if (state.mode !== 'real') return;
    var now = Date.now();
    if (!force && now - lastActiveWrite < ACTIVITY_WRITE_MS) return;
    lastActiveWrite = now;
    writeLastActive(now);
  }
  function isIdleExpired() {
    var last = loadLastActive();
    return !!last && (Date.now() - last) >= IDLE_TIMEOUT_MS;
  }
  function idleLogoutNow() {
    if (idleLoggingOut) return Promise.resolve();
    idleLoggingOut = true;
    return REAL.signOut().catch(function () { /* 이미 끊긴 세션 무시 */ }).then(function () {
      resetSessionState();   // LAST_ACTIVE_KEY 삭제 포함
      state.sessionNotice = '30분 동안 사용하지 않아 자동 로그아웃되었습니다.';
      render();
      window.scrollTo(0, 0);
      idleLoggingOut = false;
    });
  }
  function checkIdle() {
    if (idleLoggingOut) return;
    if (state.mode !== 'real') return;   // 부팅 중에는 init 의 세션 복원 분기가 확인한다
    if (isIdleExpired()) idleLogoutNow();
  }
  function handleActivity() {
    if (state.mode !== 'real') return;
    if (isIdleExpired()) { idleLogoutNow(); return; }
    touchActivity(false);
  }
  function bindIdleWatch() {
    ['pointerdown', 'touchstart', 'keydown', 'click', 'scroll'].forEach(function (ev) {
      document.addEventListener(ev, function () { handleActivity(); }, { passive: true, capture: true });
    });
    // 백그라운드에서 타이머가 멈췄다가 돌아오는 순간 즉시 확인
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible') checkIdle();
    });
    window.addEventListener('focus', function () { checkIdle(); });
    window.addEventListener('pageshow', function () { checkIdle(); });
    setInterval(function () {
      if (document.visibilityState === 'visible') checkIdle();
    }, IDLE_CHECK_MS);
  }

  /* =====================================================================
     필터 · 순위 헬퍼
     ===================================================================== */
  function matchAmount(a, f) {
    if (f === 'lt30') return a.amount < 300000;
    if (f === 'gte30') return a.amount >= 300000;
    if (f === 'gte50') return a.amount >= 500000;
    if (f === 'gte100') return a.amount >= 1000000;
    return true;
  }
  function matchSales(a, f) {
    if (f === 'active') return a.active;
    if (f === 'inactive') return !a.active;
    if (f === 'up') return a.delta > 0;
    if (f === 'down') return a.delta < 0;
    return true;
  }
  function rankMapOf(ags) {
    var m = {};
    var r = 0;
    ags.filter(function (a) { return a.active; }).forEach(function (a) { m[a.id] = ++r; });
    return m;
  }
  function eduStatusOrder(a, b) {
    var order = { '요청': 0, '확정': 1, '완료': 2 };
    var oa = a.eduRequest ? order[a.eduRequest.status] : 9;
    var ob = b.eduRequest ? order[b.eduRequest.status] : 9;
    if (oa !== ob) return oa - ob;
    return b.amount - a.amount;
  }

  /* =====================================================================
     공통 HTML 조각
     ===================================================================== */
  function scopeCardHtml(meta, title) {
    return '<section class="scope-card">' +
      '<span class="scope-kicker">' + esc(meta.scope) + '</span>' +
      '<h1 class="scope-title">' + esc(title) + '</h1>' +
      '<p class="scope-desc">' + esc(meta.desc) + '</p>' +
    '</section>';
  }

  function pageHead(title, sub) {
    return '<div class="page-head"><h1>' + esc(title) + '</h1><p>' + esc(sub) + '</p></div>';
  }

  function footerHtml() {
    return '<footer class="app-footer">' +
      '<span class="footer-badge">샘플 데이터 · 화면 체험용</span>' +
      '<p class="footer-note">모든 대리점명 · 사용인 · 실적 · 일정은 화면 확인용 가짜 데이터입니다.<br>NH 충청GA 통합 현장 허브 · 샘플 모드</p>' +
    '</footer>';
  }

  function footerHtmlReal() {
    return '<footer class="app-footer">' +
      '<img class="footer-logo" src="nhfire-logo.png" alt="NH농협손해보험" width="744" height="116">' +
      '<p class="footer-note">NH 충청GA 통합 현장 허브 · 충청GA지점</p>' +
    '</footer>';
  }

  /* ---------- 일정 ---------- */
  function schedItemHtml(it, showDay) {
    var tagCls = it.tag === '교육' ? 'tag-edu' : it.tag === '방문' ? 'tag-visit' : 'tag-meet';
    var small = showDay ? '<small>' + (it.offset === 1 ? '내일' : (it.month + '/' + it.day)) + '</small>' : '';
    return '<div class="sched-item">' +
      '<div class="sched-time"><b>' + esc(it.time) + '</b>' + small + '</div>' +
      '<div class="sched-info"><b>' + esc(it.title) + '</b><span>' + esc(it.place) + '</span></div>' +
      '<span class="tag ' + tagCls + '">' + esc(it.tag) + '</span>' +
    '</div>';
  }

  function scheduleCardHtml(items) {
    var todayItems = items.filter(function (i) { return i.offset === 0; });
    var weekItems = items.filter(function (i) { return i.offset > 0; });
    var h = '<div class="card sched-card">';
    h += '<div class="sched-today-head"><span class="today-pill">오늘</span><span>' + esc(fmtDateKr(new Date())) + '</span></div>';
    h += todayItems.length
      ? todayItems.map(function (i) { return schedItemHtml(i, false); }).join('')
      : '<div class="empty" style="border:0;background:var(--soft);padding:12px;">오늘 예정된 일정이 없습니다.</div>';
    if (weekItems.length) {
      h += '<details class="sched-week"><summary><span>이번 주 예정 · ' + weekItems.length + '건<small class="when-closed">탭해서 펼치기</small><small class="when-open">탭해서 접기</small></span><i class="sched-toggle"></i></summary>' +
        '<div class="sched-week-body">' + weekItems.map(function (i) { return schedItemHtml(i, true); }).join('') + '</div></details>';
    }
    h += '</div>';
    return h;
  }

  /* ---------- 대리점 카드 ---------- */
  function agencyRankCardHtml(a, rank) {
    var cls = deltaCls(a.delta);
    var rankCls = rank && rank <= 3 ? ' rank-' + rank : '';
    return '<button type="button" class="agency-card' + (a.active ? '' : ' is-off') + '" data-action="open-agency" data-id="' + esc(a.id) + '">' +
      '<span class="rank' + rankCls + '">' + (rank || '–') + '</span>' +
      '<span class="agency-main">' +
        '<span class="agency-top"><b class="agency-name">' + esc(a.name) + '</b>' +
          '<span class="badge ' + (a.active ? 'badge-on' : 'badge-off') + '">' + (a.active ? '가동' : '미가동') + '</span></span>' +
        '<span class="agency-sub">' + esc(a.region) + ' · ' + (a.active ? '사용인 ' + a.activePerformers + '명' : '실적 없음') + ' · 담당 ' + esc(a.manager) + '</span>' +
        '<span class="agency-delta ' + cls + '">' + esc(deltaLabel(a.delta)) + '</span>' +
      '</span>' +
      '<span class="agency-amt"><b>' + esc(manwon(a.amount)) + '</b><small>' + esc(won(a.amount)) + '</small></span>' +
      CHEV +
    '</button>';
  }

  function salesCardHtml(a) {
    var cls = deltaCls(a.delta);
    return '<button type="button" class="agency-card sales-card' + (a.active ? '' : ' is-off') + '" data-action="open-agency" data-id="' + esc(a.id) + '">' +
      '<span class="agency-main">' +
        '<span class="agency-top"><b class="agency-name">' + esc(a.name) + '</b>' +
          (a.active ? '<span class="badge badge-on">유실적 가동</span>' : '<span class="badge badge-off">미가동</span>') + '</span>' +
        '<span class="agency-sub">' + esc(a.region) + ' · 유실적 가동 사용인 ' + a.activePerformers + '명</span>' +
        '<span class="agency-delta ' + cls + '">전월 대비 ' + esc(deltaLabel(a.delta)) + '</span>' +
      '</span>' +
      '<span class="agency-amt"><b>' + esc(manwon(a.amount)) + '</b><small>' + esc(won(a.amount)) + '</small></span>' +
      CHEV +
    '</button>';
  }

  function reqCardHtml(a) {
    var r = a.eduRequest;
    return '<button type="button" class="req-card" data-action="open-agency" data-id="' + esc(a.id) + '">' +
      '<span class="req-main"><b>' + esc(a.name) + '</b><span>' + esc(r.topic) + ' · ' + esc(dateShort(r.date)) + '</span></span>' +
      '<span class="badge ' + (EDU_STATUS_CLS[r.status] || 'badge-gray') + '">' + esc(r.status) + '</span>' +
      CHEV +
    '</button>';
  }

  function resCardHtml(r) {
    var dateTxt = r.date ? String(r.date).replace(/-/g, '.') : '날짜 미상';
    var meta = [];
    if (r.pages) meta.push(r.pages + '페이지');
    if (r.tags && r.tags.length) meta.push(r.tags.join(' · '));
    var warn = warnBadgesHtml(r.tags);
    var inner =
      '<span class="res-top"><span class="cat-badge cat-' + esc(r.category) + '">' + esc(r.category) + '</span>' +
        '<span class="res-date">' + esc(dateTxt) + '</span></span>' +
      '<b class="res-title">' + esc(r.title) + '</b>' +
      (warn ? '<span class="res-warns">' + warn + '</span>' : '') +
      '<p class="res-summary">' + esc(r.summary) + '</p>' +
      '<span class="res-meta">' + esc(meta.join(' · ')) + '</span>';
    if (state.mode === 'real' && r.category === '약관' && r.storagePath) {
      return '<div class="res-card res-card-term" role="button" tabindex="0" data-action="open-resource" data-id="' + esc(r.id) + '">' + inner +
        '<div class="res-acts">' +
          '<button type="button" class="res-act res-act-open" data-action="open-term" data-path="' + esc(r.storagePath) + '">📄 바로 열기</button>' +
          '<button type="button" class="res-act" data-action="save-term" data-path="' + esc(r.storagePath) + '">저장</button>' +
        '</div>' +
      '</div>';
    }
    return '<button type="button" class="res-card" data-action="open-resource" data-id="' + esc(r.id) + '">' + inner + '</button>';
  }

  /* =====================================================================
     오늘 방문 대리점 (2027-01-01 v22)
     — 기존 visit_logs 재사용: log_type='visit' · memo='방문 대리점 체크' (DB 마이그레이션 0건)
     ===================================================================== */
  function isVisitCheck(v) {
    return !!v && v.type === 'visit' && String(v.memo || '').trim() === VISIT_CHECK_MEMO;
  }
  function todayVisitChecks() {
    var t = dateKey(new Date());
    return (state.visits || []).filter(function (v) { return isVisitCheck(v) && v.date === t; });
  }
  function findVisitCheck(id) {
    var list = state.visits || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  /* =====================================================================
     v35 — 같은 대리점의 여러 사무실에 하루 여러 건 방문 체크
     — 기존 visit_logs 재사용(place 문자열만 구분, DB 마이그레이션 0건):
       · 추가 사무실이 없는 지사 : place = 지사명 (v22~v34 와 그대로 호환)
       · 추가 사무실이 있는 지사 : 기본 주소 '지사명 (기본)' · 추가 사무실 '지사명 (라벨)'
       · v34 이전에 남긴 '지사명' 행(접미사 없음)은 그 지사의 '기본 주소' 방문으로 본다.
     ===================================================================== */
  function visitHasExtras(b) { return !!(b && extraAddressesOf(b.code).length); }
  /* 이 지사의 사무실 선택지 목록 — [기본 주소] + 추가 사무실 주소들 */
  function visitOptionList(b) {
    var extras = extraAddressesOf(b.code);
    var hasExtras = extras.length > 0;
    var opts = [{
      key: 'base', label: '기본 주소',
      address: branchAddressClean(b.address) || '등록된 주소가 없어요',
      place: hasExtras ? b.name + ' (기본)' : b.name,
      legacyPlace: hasExtras ? b.name : ''
    }];
    extras.forEach(function (e) {
      var lb = String(e.label || '').trim() || '추가 사무실';
      opts.push({
        key: String(e.id), label: lb,
        address: branchAddressClean(e.address) || '주소가 없어요',
        place: b.name + ' (' + lb + ')', legacyPlace: ''
      });
    });
    return opts;
  }
  /* 오늘 이미 그 사무실을 다녀왔는지 — 같은 branchId + 같은 place 만 중복으로 본다.
     legacyPlace(추가 사무실이 있는 지사의 접미사 없는 옛 '지사명' 행)는 기본 주소 방문으로 친다. */
  function visitOfficeDone(branchId, place, legacyPlace) {
    var list = todayVisitChecks();
    for (var i = 0; i < list.length; i++) {
      var v = list[i];
      if (v.branchId !== branchId) continue;
      var vp = String(v.place || '');
      if (vp === place) return true;
      if (legacyPlace && vp === legacyPlace) return true;
    }
    return false;
  }
  /* 장소 표시 분리 — '더금융 챔피언 (수원)' → { base: '더금융 챔피언', office: '수원' }.
     지사명 자체에 괄호가 있어도 접미사만 사무실로 본다(지사를 찾으면 지사명 기준, 못 찾으면 끝 괄호). */
  function visitPlaceSplit(place, branchId) {
    var p = String(place || '');
    var b = null;
    if (branchId) { for (var i = 0; i < state.branches.length; i++) if (state.branches[i].id === branchId) { b = state.branches[i]; break; } }
    if (b) {
      if (p.indexOf(b.name + ' (') === 0 && p.slice(-1) === ')') return { base: b.name, office: p.slice(b.name.length + 2, -1) };
      return { base: p, office: '' };
    }
    var m = p.match(/^(.*?) \(([^()]+)\)$/);
    if (m) return { base: m[1], office: m[2] };
    return { base: p, office: '' };
  }
  function visitCheckChipHtml(v) {
    var acts = '';
    if (canEditVisit(v)) acts += '<button type="button" class="vc-row-btn" data-action="edit-visit" data-id="' + esc(v.id) + '" aria-label="' + esc((v.place || '') + ' 수정') + '">수정</button>';
    if (canDeleteReq(v)) acts += '<button type="button" class="vc-row-btn del" data-action="delete-visit" data-id="' + esc(v.id) + '" aria-label="' + esc((v.place || '') + ' 삭제') + '">삭제</button>';
    var parts = visitPlaceSplit(v.place, v.branchId);
    return '<span class="vc-row" data-vc-id="' + esc(v.id) + '">' +
      '<button type="button" class="vc-chip" data-action="open-visitcheck" data-id="' + esc(v.id) + '" aria-label="' + esc((v.place || '') + ' 방문 상세') + '">' +
        '<span class="vc-chip-dot"></span><span class="vc-chip-name">' + esc(parts.base || '지사 미지정') + '</span>' +
        (parts.office ? '<span class="vc-chip-off">' + esc(parts.office) + '</span>' : '') + '</button>' +
      (acts ? '<span class="vc-row-acts">' + acts + '</span>' : '') +
    '</span>';
  }
  function visitCheckCardHtml(showReq) {
    if (state.mode !== 'real') return '';
    var list = todayVisitChecks();
    var nbOpen = !!(state.nearby && state.nearby.open);
    return '<section class="section vc-sec">' +
      '<div class="section-head"><h2 class="section-title">📍 ' + VISIT_CHECK_TITLE + ' ' + list.length + '곳</h2><span class="section-sub">' + (list.length ? '탭해서 상세 · 수정 · 삭제' : '한 번에 한 곳씩') + '</span></div>' +
      '<div class="vc-card">' +
        (list.length ? '<div class="vc-chips">' + list.map(visitCheckChipHtml).join('') + '</div>' : '<p class="vc-empty">오늘 다녀온 대리점을 톡 눌러 남겨보세요.</p>') +
        '<button type="button" class="vc-add" data-action="open-visitcheck-sheet">＋ 오늘 방문 대리점 추가</button>' +
        (showReq ? '<button type="button" class="vc-add vc-req-add" data-action="open-request-sheet">＋ 요청일지 작성</button>' : '') +
        '<button type="button" class="vc-add vc-nearby-toggle' + (nbOpen ? ' on' : '') + '" data-action="toggle-nearby" aria-expanded="' + (nbOpen ? 'true' : 'false') + '">📍 주변 가까운 대리점 추천 ' + (nbOpen ? '∧' : '∨') + '</button>' +
        nearbyCardHtml() +
      '</div>' +
    '</section>';
  }

  /* =====================================================================
     📍 주변 가까운 대리점 추천 (v32 · #28297 · #28564 / v33 대리점 지역 필터 · #28970 · 기본 5곳 #29042)
     — 출발 지점(현재 위치 / 출발 지사 / 지역 칩) → branch_mappings 951곳 +
       branch_extra_addresses 추가 사무실 전부를 직선거리(Haversine)로 가까운 순 정렬.
     — v33: 대리점 지역(전체 · 충남 · 충북 · 대전) 칩으로 결과만 거른다(출발 지점은 그대로).
     — v33 #29042: 처음에는 가까운 순 5곳만, 더보기 를 누를 때마다 5곳씩 더 펼친다(지역 칩을 바꾸면 다시 5곳).
     — 현재 위치는 이 화면 계산에만 쓰고 서버에 저장하지 않는다.
     ===================================================================== */
  var NEARBY_CHIPS = [
    { label: '천안시청', lat: 36.81604, lng: 127.11454 },
    { label: '아산역', lat: 36.79408, lng: 127.10383 },
    { label: '대전역', lat: 36.33138, lng: 127.43335 },
    { label: '청주역', lat: 36.64638, lng: 127.39395 },
    { label: '세종시청', lat: 36.47900, lng: 127.28850 },
    { label: '병점역', lat: 37.20680, lng: 127.03350 },
    { label: '수원역', lat: 37.26578, lng: 127.00003 }
  ];
  /* v33 (#28970): 대리점 지역 필터 — 해인님 말 순서 그대로 전체 · 충남 · 충북 · 대전.
     세종 · 기타(타 시도)는 전체에만 나오고, 각 지역은 사무실 주소의 시·도 기준으로 분류한다. */
  var NEARBY_PAGE = 5;   /* v33 #29042: 처음 보여 줄 개수 · 더보기 한 번에 5곳씩 */
  var NEARBY_REGION_CHIPS = [
    { key: 'all', label: '전체' },
    { key: 'chungnam', label: '충남' },
    { key: 'chungbuk', label: '충북' },
    { key: 'daejeon', label: '대전' }
  ];
  var NEARBY_REGION_LABELS = { chungnam: '충남', chungbuk: '충북', daejeon: '대전', sejong: '세종', etc: '기타' };
  var NEARBY_REGION_BY_LABEL = { '충남': 'chungnam', '충북': 'chungbuk', '대전': 'daejeon', '세종': 'sejong', '기타': 'etc' };
  function nearbyRegionKey() {
    var k = state.nearby && state.nearby.region;
    return (k === 'chungnam' || k === 'chungbuk' || k === 'daejeon') ? k : 'all';
  }
  /* 사무실 주소의 시·도로 지역 판정(맨 앞 우편번호 '(31470)' 는 떼고 본다).
     주소가 시·도를 말하지 않으면(예: '백석동') 지사 권역 region_label 로 대체하고, 그것도 없으면 기타. */
  function nearbyRegionFromAddress(addr) {
    var t = String(addr == null ? '' : addr).replace(/^\(?\d{5}\)?\s*/, '').trim();
    if (t.indexOf('대전') === 0) return 'daejeon';
    if (t.indexOf('충청남도') === 0 || t.indexOf('충남') === 0) return 'chungnam';
    if (t.indexOf('충청북도') === 0 || t.indexOf('충북') === 0) return 'chungbuk';
    if (t.indexOf('세종') === 0) return 'sejong';
    if (/^(서울|경기|인천|강원|전남|전북|경남|경북|울산|부산|대구|광주|제주)/.test(t)) return 'etc';
    return '';
  }
  function nearbyRegionOf(address, fallbackLabel) {
    return nearbyRegionFromAddress(address) || NEARBY_REGION_BY_LABEL[String(fallbackLabel || '').trim()] || 'etc';
  }
  function nearbyHaversineKm(lat1, lng1, lat2, lng2) {
    var R = 6371.0088, toRad = Math.PI / 180;
    var p1 = lat1 * toRad, p2 = lat2 * toRad;
    var dp = (lat2 - lat1) * toRad, dl = (lng2 - lng1) * toRad;
    var h = Math.sin(dp / 2) * Math.sin(dp / 2) + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) * Math.sin(dl / 2);
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
  }
  function nearbyKmTxt(km) {
    if (km < 0.1) return '0.1km 미만';
    if (km >= 100) return Math.round(km) + 'km';
    return km.toFixed(1) + 'km';
  }
  function nearbyBranchRows() {
    var maps = (state.raw && state.raw.mappings) || [];
    return maps.filter(function (m) { return m.branch_code && m.lat != null && m.lng != null; }).slice().sort(function (a, b) {
      return String(a.sub_branch_name || '').localeCompare(String(b.sub_branch_name || ''), 'ko');
    });
  }
  function nearbyBranchOptionsHtml() {
    var nb = state.nearby || {};
    var q = String(nb.branchFilter || '').trim().toLowerCase();
    var selCode = (nb.origin && nb.origin.kind === 'branch') ? nb.origin.code : '';
    var rows = nearbyBranchRows().filter(function (m) {
      if (!q) return true;
      return String(m.sub_branch_name || '').toLowerCase().indexOf(q) > -1
        || String(m.hq_name || '').toLowerCase().indexOf(q) > -1
        || String(m.manager_name || '').toLowerCase().indexOf(q) > -1
        || String(m.branch_code || '').toLowerCase().indexOf(q) > -1
        || String(m.region_label || '').toLowerCase().indexOf(q) > -1;
    });
    var h = '<option value="">출발 지사 선택 (' + rows.length + '곳)</option>';
    h += rows.map(function (m) {
      var t = String(m.sub_branch_name || m.branch_code) + (m.region_label ? ' · ' + m.region_label : '') + (m.manager_name ? ' · ' + m.manager_name : '');
      return '<option value="' + esc(m.branch_code) + '"' + (m.branch_code === selCode ? ' selected' : '') + '>' + esc(t) + '</option>';
    }).join('');
    return h;
  }
  function nearbyCandidates() {
    var list = [];
    var maps = (state.raw && state.raw.mappings) || [];
    var byCode = {};
    maps.forEach(function (m) { if (m.branch_code) byCode[m.branch_code] = m; });
    maps.forEach(function (m) {
      if (m.lat == null || m.lng == null) return;
      var rk = nearbyRegionOf(m.address, m.region_label);
      list.push({
        kind: 'branch', code: m.branch_code, name: m.sub_branch_name || m.branch_code,
        manager: m.manager_name || '', regionKey: rk, regionLabel: NEARBY_REGION_LABELS[rk] || '', address: m.address || '',
        lat: Number(m.lat), lng: Number(m.lng), geo: m.geocode_status || '', extraLabel: ''
      });
    });
    (state.extraAddresses || []).forEach(function (e) {
      if (e.lat == null || e.lng == null) return;
      var m = byCode[e.branch_code];
      if (m && branchAddressClean(m.address) === branchAddressClean(e.address)) return;   /* 대표 주소와 같은 주소는 중복 제외 */
      /* v33: 추가 사무실은 대표 지사의 권역이 아니라 그 사무실 주소의 시·도로 분류(주소에 시·도가 없으면 지사 권역으로 대체) */
      var rk = nearbyRegionOf(e.address, m ? m.region_label : '');
      if (m) {
        list.push({
          kind: 'extra', code: e.branch_code, name: m.sub_branch_name || m.branch_code,
          manager: m.manager_name || '', regionKey: rk, regionLabel: NEARBY_REGION_LABELS[rk] || '', address: e.address || '',
          lat: Number(e.lat), lng: Number(e.lng), geo: e.geocode_status || '', extraLabel: e.label || ''
        });
      } else {
        list.push({
          kind: 'extra', code: e.branch_code, name: e.label || '추가 사무실',
          manager: '', regionKey: rk, regionLabel: NEARBY_REGION_LABELS[rk] || '', address: e.address || '',
          lat: Number(e.lat), lng: Number(e.lng), geo: e.geocode_status || '', extraLabel: e.label || '', repName: e.rep_name || ''
        });
      }
    });
    return list;
  }
  function nearbyRanked() {
    var o = state.nearby && state.nearby.origin;
    if (!o) return [];
    var rf = nearbyRegionKey();
    var out = [];
    nearbyCandidates().forEach(function (c) {
      if (rf !== 'all' && c.regionKey !== rf) return;   /* v33 대리점 지역 필터 — 결과만 거르고 출발 지점은 그대로 */
      var km = nearbyHaversineKm(o.lat, o.lng, c.lat, c.lng);
      var x = {};
      for (var k in c) x[k] = c[k];
      x.km = km;
      out.push(x);
    });
    out.sort(function (a, b) { return a.km - b.km; });
    return out;
  }
  function nearbyResultsHtml() {
    var nb = state.nearby || {};
    var o = nb.origin;
    if (!o) {
      return '<div class="nb-hint">출발 지점을 고르면 직선거리 가까운 순으로 대리점을 보여 드려요.<br>📍 현재 위치 · 출발 지사 검색 · 지역 칩 중 하나를 골라 주세요.</div>';
    }
    var rf = nearbyRegionKey();
    var rfLabel = NEARBY_REGION_LABELS[rf] || '';
    var ranked = nearbyRanked();
    if (!ranked.length) {
      return '<div class="nb-hint">' + (rf !== 'all'
        ? esc(rfLabel) + ' 지역에 좌표가 있는 대리점이 없어요.<br>다른 지역을 골라 주세요.'
        : '좌표가 있는 대리점이 없어요.') + '</div>';
    }
    var limit = Math.max(NEARBY_PAGE, Number(nb.limit) || NEARBY_PAGE);   /* v33 #29042: 기본 5곳 + 더보기 5곳씩 */
    var shown = ranked.slice(0, limit);
    /* 출발 지사 라벨이 이미 같은 지역('… · 충남')을 담으면 지역 표시를 겹쳐 쓰지 않는다 */
    var subRegion = (rf !== 'all' && String(o.label || '').indexOf('· ' + rfLabel) === -1) ? ' · ' + esc(rfLabel) : '';
    var h = '<div class="nb-res-head"><span class="nb-res-title">가까운 순 <b>' + ranked.length + '곳</b></span><span class="nb-res-sub">' + esc(o.label || '출발') + ' 기준' + subRegion + '</span></div>';
    h += '<div class="nb-list">' + shown.map(function (c, i) {
      var approx = (c.geo === 'road' || c.geo === 'dong');
      var mapUrl = branchMapUrl(c.address);
      var labelChip = (c.extraLabel && c.extraLabel !== c.name) ? '<span class="nb-extra-tag">' + esc(c.extraLabel) + '</span>' : '';
      return '<div class="nb-row">' +
        '<div class="nb-row-main">' +
          '<div class="nb-row-top"><span class="nb-rank">' + (i + 1) + '</span><b class="nb-name">' + esc(c.name) + '</b>' + labelChip + '</div>' +
          '<div class="nb-row-sub">' +
            (c.manager ? '<span class="bc-tag bc-tag-mgr" style="--as:' + esc(assigneeColor(c.manager)) + '">' + esc(c.manager) + '</span>' : '') +
            (c.regionLabel ? '<span class="nb-region">' + esc(c.regionLabel) + '</span>' : '') +
            (approx ? '<span class="nb-approx">근사</span>' : '') +
          '</div>' +
        '</div>' +
        '<div class="nb-row-right">' +
          '<b class="nb-km">' + esc(nearbyKmTxt(c.km)) + '</b>' +
          '<div class="nb-row-acts">' +
            '<button type="button" class="nb-act nb-act-add" data-action="nearby-add-visit" data-code="' + esc(c.code) + '" data-name="' + esc(c.name) + '" data-label="' + esc(c.extraLabel || '') + '">방문 추가</button>' +
            (mapUrl ? '<a class="nb-act nb-act-map" href="' + esc(mapUrl) + '" target="_blank" rel="noopener noreferrer">지도</a>' : '') +
          '</div>' +
        '</div>' +
      '</div>';
    }).join('') + '</div>';
    if (ranked.length > shown.length) {
      h += '<button type="button" class="nb-more" data-action="nearby-more">더보기 (' + (ranked.length - shown.length) + '곳 더) ∨</button>';
    }
    return h;
  }
  function nearbyCardHtml() {
    var nb = state.nearby || {};
    if (!nb.open) return '';
    var o = nb.origin;
    var rf = nearbyRegionKey();
    var h = '<div class="nb-card">' +
      '<div class="nb-origin-row">' +
        '<button type="button" class="nb-origin-btn nb-gps' + (o && o.kind === 'gps' ? ' on' : '') + '" data-action="nearby-gps"' + (nb.geoBusy ? ' disabled' : '') + '>📍 ' + (nb.geoBusy ? '위치 찾는 중…' : '현재 위치') + '</button>' +
        '<span class="nb-origin-cur">' + (o ? '출발 · ' + esc(o.label || '') : '출발 지점을 고르세요') + '</span>' +
      '</div>' +
      (nb.geoMsg ? '<p class="nb-msg">' + esc(nb.geoMsg) + '</p>' : '') +
      '<p class="nb-gps-note">현재 위치는 이 화면 계산에만 쓰고 서버에 저장하지 않아요.</p>' +
      '<label class="nb-label" for="nb-branch-filter">출발 지사</label>' +
      '<div class="search-box nb-search">' + ICONS.search +
        '<input id="nb-branch-filter" type="search" placeholder="지사명 · 본점명 · 담당자 · 코드 검색 (951곳)" value="' + esc(nb.branchFilter || '') + '" autocomplete="off" aria-label="출발 지사 검색"></div>' +
      '<select id="nb-branch-sel" class="nb-select" aria-label="출발 지사 선택">' + nearbyBranchOptionsHtml() + '</select>' +
      '<div class="nb-label nb-label-chips">출발 지역</div>' +
      '<div class="nb-chips">' + NEARBY_CHIPS.map(function (c) {
        var on = o && o.kind === 'chip' && o.label === c.label;
        return '<button type="button" class="nb-chip' + (on ? ' on' : '') + '" data-action="nearby-chip" data-label="' + esc(c.label) + '" data-lat="' + c.lat + '" data-lng="' + c.lng + '">' + esc(c.label) + '</button>';
      }).join('') + '</div>' +
      '<div class="nb-label nb-label-chips">대리점 지역</div>' +
      '<div class="nb-chips nb-rchips" role="group" aria-label="대리점 지역 필터">' + NEARBY_REGION_CHIPS.map(function (c) {
        var rOn = rf === c.key;
        return '<button type="button" class="nb-chip nb-rchip' + (rOn ? ' on' : '') + '" data-action="nearby-region" data-region="' + c.key + '" aria-pressed="' + (rOn ? 'true' : 'false') + '">' + esc(c.label) + '</button>';
      }).join('') + '</div>' +
      nearbyResultsHtml() +
      '<p class="nb-foot">직선거리 기준 · 차량 이동은 지도 확인 · © OpenStreetMap contributors</p>' +
    '</div>';
    return h;
  }
  function nearbyUseGps() {
    if (!state.nearby) return;
    if (!navigator.geolocation) {
      state.nearby.geoMsg = '이 브라우저에서는 현재 위치를 쓸 수 없어요. 출발 지사를 골라 주세요.';
      rerenderKeepScroll();
      return;
    }
    if (state.nearby.geoBusy) return;
    state.nearby.geoBusy = true; state.nearby.geoMsg = '';
    rerenderKeepScroll();
    navigator.geolocation.getCurrentPosition(function (pos) {
      state.nearby.geoBusy = false;
      state.nearby.origin = { kind: 'gps', label: '현재 위치', lat: Number(pos.coords.latitude), lng: Number(pos.coords.longitude) };
      state.nearby.limit = NEARBY_PAGE;
      rerenderKeepScroll();
    }, function (err) {
      state.nearby.geoBusy = false;
      var m = '위치를 가져오지 못했어요. 출발 지사를 골라 주세요.';
      if (err && err.code === 1) m = '위치 권한이 꺼져 있어요. 브라우저 설정에서 위치를 허용하거나 출발 지사를 골라 주세요.';
      else if (err && err.code === 2) m = '현재 위치를 확인할 수 없어요. 출발 지사를 골라 주세요.';
      else if (err && err.code === 3) m = '위치 요청 시간이 초과됐어요. 다시 시도하거나 출발 지사를 골라 주세요.';
      state.nearby.geoMsg = m;
      rerenderKeepScroll();
    }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 });
  }
  function nearbyPickBranch(code) {
    var m = null;
    ((state.raw && state.raw.mappings) || []).forEach(function (x) { if (x.branch_code === code && x.lat != null) m = x; });
    if (!m) { toast('그 지사의 좌표를 찾지 못했어요'); return; }
    state.nearby.origin = { kind: 'branch', code: code, label: String(m.sub_branch_name || code) + (m.region_label ? ' · ' + m.region_label : ''), lat: Number(m.lat), lng: Number(m.lng) };
    state.nearby.limit = NEARBY_PAGE; state.nearby.geoMsg = '';
    rerenderKeepScroll();
  }
  function nearbyAddVisit(code, name, label) {
    if (state.mode !== 'real') { toast('로그인 후 사용할 수 있어요'); return; }
    var b = null;
    for (var i = 0; i < state.branches.length; i++) { if (state.branches[i].code === code) { b = state.branches[i]; break; } }
    if (b) {
      /* v35: 추가 사무실이 있는 지사는 사무실 라벨까지 place 에 담는다 — 기본 주소 '지사명 (기본)', 추가 사무실 '지사명 (라벨)' */
      var lb = String(label || '').trim();
      if (!visitHasExtras(b)) { saveVisitCheck(b, b.name, {}); return; }
      if (lb) { saveVisitCheck(b, b.name + ' (' + lb + ')', {}); return; }
      saveVisitCheck(b, b.name + ' (기본)', { legacyPlace: b.name });
      return;
    }
    /* branch_mappings 에만 있는 추가 사무실(지사 행 없음) — 기존처럼 이름으로 저장 */
    var place = String(name || '');
    if (!place) return;
    var dup = todayVisitChecks().filter(function (v) {
      return !v.branchId && String(v.place || '') === place;
    })[0];
    if (dup) { toast('이미 오늘 방문에 담긴 대리점이에요 · ' + place); return; }
    if (state.visitSaving) return;
    state.visitSaving = true;
    REAL.insertVisit({
      type: 'visit', place: place, memo: VISIT_CHECK_MEMO,
      regionId: state.profile && state.profile.region_id ? state.profile.region_id : null,
      branchId: null, nextVisit: false
    }).then(function () { return reloadRealVisits(); }).then(function () {
      state.visitSaving = false;
      rerenderKeepScroll();
      toast('오늘 방문 대리점 · ' + place);
    }).catch(function (err) { state.visitSaving = false; toast('저장 실패: ' + (err.message || err)); });
  }
  function visitCheckPickHtml(q) {
    var s = String(q || '').trim();
    var list = state.branches.filter(function (b) { return branchMatchesQuery(b, s); });
    if (!list.length) return '<div class="empty">검색어에 맞는 지사가 없어요.<br>지사명 · 본점명 · 지사코드로 다시 찾아보세요.</div>';
    var shown = list.slice(0, 60);
    var h = shown.map(function (b) {
      var nx = extraAddressesOf(b.code).length;   /* v35: 추가 사무실이 있으면 사무실 고르기 시트가 열린다 */
      return '<button type="button" class="vc-pick" data-action="vc-pick" data-id="' + esc(b.id) + '">' +
        '<span class="vc-pick-main"><b>' + esc(b.name) + '</b><span>' + esc(b.hqName || '') + (b.regionName ? ' · ' + esc(b.regionName) : '') + '</span></span>' +
        (nx ? '<span class="vc-pick-extra">사무실 ' + (nx + 1) + '곳</span>' : '') + CHEV + '</button>';
    }).join('');
    if (list.length > shown.length) h += '<p class="vc-pick-more">검색어를 더 좁히면 나머지 ' + (list.length - shown.length) + '곳도 볼 수 있어요.</p>';
    return h;
  }
  function renderVisitCheckList(q) {
    var el = document.getElementById('vc-pick-list');
    if (el) el.innerHTML = visitCheckPickHtml(q);
  }
  function openVisitCheckSheet() {
    if (state.mode !== 'real') { toast('로그인 후 사용할 수 있어요'); return; }
    var sheet = document.getElementById('agency-sheet');
    var q = state.vcQuery || '';
    sheet.innerHTML =
      '<div class="sheet-handle"></div>' +
      '<div class="sheet-head"><div><span class="sheet-kicker">' + VISIT_CHECK_TITLE + '</span><h3 class="sheet-title">어느 대리점에 다녀오셨어요?</h3></div>' +
        '<button type="button" class="icon-close" data-action="close-sheet" aria-label="닫기">×</button></div>' +
      '<div class="search-box vc-search-box">' + ICONS.search +
        '<input id="vc-search" type="search" placeholder="지사명 · 본점명 · 지사코드 검색" value="' + esc(q) + '" autocomplete="off" aria-label="방문 대리점 검색"></div>' +
      '<div class="vc-pick-list" id="vc-pick-list">' + visitCheckPickHtml(q) + '</div>' +
      '<p class="sheet-note">탭하면 오늘 방문 대리점으로 바로 저장돼요 · 추가 사무실이 있는 대리점은 사무실을 골라요</p>';
    openSheet(sheet);
    sheet.scrollTop = 0;
  }
  /* v35: 추가 사무실이 있는 대리점은 같은 시트 안에서 사무실을 고른다(기본 주소 + 추가 사무실 주소 N곳). */
  function openVisitOfficePicker(branchId) {
    var b = null;
    for (var j = 0; j < state.branches.length; j++) if (state.branches[j].id === branchId) { b = state.branches[j]; break; }
    if (!b) { toast('지사 정보를 찾지 못했어요'); return; }
    var opts = visitOptionList(b);
    var sheet = document.getElementById('agency-sheet');
    var rows = opts.map(function (o) {
      var done = visitOfficeDone(b.id, o.place, o.legacyPlace);
      return '<button type="button" class="vc-office' + (done ? ' done' : '') + '" data-action="vc-office-pick" data-id="' + esc(b.id) + '" data-key="' + esc(o.key) + '" aria-pressed="' + (done ? 'true' : 'false') + '" data-place="' + esc(o.place) + '">' +
        '<span class="vc-office-main">' +
          '<span class="vc-office-top"><b class="vc-office-name">' + esc(o.label) + '</b>' +
            (done ? '<span class="vc-office-badge">오늘 방문 완료</span>' : '') + '</span>' +
          '<span class="vc-office-addr">' + esc(o.address) + '</span>' +
        '</span>' +
        (done ? '' : CHEV) +
      '</button>';
    }).join('');
    sheet.innerHTML =
      '<div class="sheet-handle"></div>' +
      '<div class="sheet-head"><div><span class="sheet-kicker">' + VISIT_CHECK_TITLE + ' · ' + esc(b.name) + '</span><h3 class="sheet-title">어느 사무실에 다녀오셨어요?</h3></div>' +
        '<button type="button" class="icon-close" data-action="close-sheet" aria-label="닫기">×</button></div>' +
      '<button type="button" class="vc-office-back" data-action="vc-pick-back" aria-label="대리점 검색으로 돌아가기">‹ 다른 대리점 찾기</button>' +
      '<div class="vc-office-list">' + rows + '</div>' +
      '<p class="sheet-note">사무실마다 따로 오늘 방문 대리점에 담겨요 · 이미 다녀온 사무실은 오늘 방문 완료로 표시돼요</p>';
    openSheet(sheet);
    sheet.scrollTop = 0;
  }
  /* v35: 오늘 방문 대리점 저장 공용 헬퍼 — 사무실 선택 시트 · [📍 주소] 시트 · 주변 추천이 모두 이 한 곳으로 저장한다.
     opts: { legacyPlace, closeOnSaved, onSaved } */
  function saveVisitCheck(b, place, opts) {
    opts = opts || {};
    if (!b || !place) return;
    if (state.mode !== 'real') { toast('로그인 후 사용할 수 있어요'); return; }
    if (visitOfficeDone(b.id, place, opts.legacyPlace || '')) { toast('이미 오늘 방문에 담긴 사무실이에요 · ' + place); return; }
    if (state.visitSaving) return;
    state.visitSaving = true;
    REAL.insertVisit({
      type: 'visit', place: place, memo: VISIT_CHECK_MEMO,
      regionId: state.profile && state.profile.region_id ? state.profile.region_id : null,
      branchId: b.id, nextVisit: false
    }).then(function () { return reloadRealVisits(); }).then(function () {
      state.visitSaving = false;
      rerenderKeepScroll();   /* 시트 뒤 홈의 오늘 방문 대리점 목록도 바로 갱신 */
      if (opts.closeOnSaved) closeSheets();
      if (opts.onSaved) opts.onSaved();
      toast('오늘 방문 대리점 · ' + place);
    }).catch(function (err) { state.visitSaving = false; toast('저장 실패: ' + (err.message || err)); });
  }
  function pickVisitCheck(branchId) {
    var b = null;
    for (var j = 0; j < state.branches.length; j++) if (state.branches[j].id === branchId) { b = state.branches[j]; break; }
    if (!b) { toast('지사 정보를 찾지 못했어요'); return; }
    if (state.mode !== 'real') { toast('로그인 후 사용할 수 있어요'); return; }
    if (!visitHasExtras(b)) {
      /* 추가 사무실이 없는 지사 — 기존처럼 원터치 저장 (place = 지사명) */
      saveVisitCheck(b, b.name, { closeOnSaved: true });
      return;
    }
    openVisitOfficePicker(b.id);
  }
  function pickVisitOffice(branchId, key) {
    var b = null;
    for (var j = 0; j < state.branches.length; j++) if (state.branches[j].id === branchId) { b = state.branches[j]; break; }
    if (!b) { toast('지사 정보를 찾지 못했어요'); return; }
    var opts = visitOptionList(b), o = null;
    opts.forEach(function (x) { if (String(x.key) === String(key)) o = x; });
    if (!o) { toast('사무실 정보를 찾지 못했어요'); return; }
    saveVisitCheck(b, o.place, { legacyPlace: o.legacyPlace, closeOnSaved: true });
  }

  function openVisitCheckDetail(id) {
    var v = findVisitCheck(id);
    if (!v) { toast('기록을 찾지 못했어요'); return; }
    var b = null;
    for (var i = 0; i < state.branches.length; i++) if (state.branches[i].id === v.branchId) { b = state.branches[i]; break; }
    var parts = visitPlaceSplit(v.place, v.branchId);   /* v35: '지사명 (사무실)' → 사무실 배지로도 보여 준다 */
    var sheet = document.getElementById('agency-sheet');
    var h = '<div class="sheet-handle"></div>' +
      '<div class="sheet-head"><div><span class="sheet-kicker">' + VISIT_CHECK_TITLE + ' · ' + esc(fmtDateKr(new Date(v.ts))) + '</span><h3 class="sheet-title">' + esc(v.place || '지사 미지정') + '</h3></div>' +
        '<button type="button" class="icon-close" data-action="close-sheet" aria-label="닫기">×</button></div>' +
      '<div class="sheet-badges"><span class="badge badge-blue">방문</span>' + (parts.office ? '<span class="hq-chip vc-off-chip">🏢 ' + esc(parts.office) + '</span>' : '') + (b && b.regionName ? '<span class="hq-chip">' + esc(b.regionName) + '</span>' : '') + '</div>' +
      '<div class="drill-stats two">' +
        '<div><span>본점</span><b>' + esc((b && b.hqName) || '–') + '</b></div>' +
        '<div><span>오늘 방문</span><b>' + todayVisitChecks().length + '곳</b></div>' +
      '</div>' +
      (b && b.amount ? '<div class="drill-stats"><div><span>11월 순실적</span><b>' + esc(won(b.amount)) + '</b></div><div><span>유실적 사용인</span><b>' + (b.activePeople != null ? b.activePeople + '명' : '–') + '</b></div><div><span>10만원 이상</span><b>' + (b.active10 != null ? b.active10 + '명' : '–') + '</b></div></div>' : '') +
      '<p class="sheet-note">' + VISIT_CHECK_TITLE + ' · 내 계정 기록</p>';
    if (canEditVisit(v) || canDeleteReq(v)) h += '<div class="vc-detail-acts">' +
      (canEditVisit(v) ? '<button type="button" class="vc-edit" data-action="edit-visit" data-id="' + esc(v.id) + '">수정</button>' : '') +
      (canDeleteReq(v) ? '<button type="button" class="vc-cancel" data-action="vc-delete" data-id="' + esc(v.id) + '">삭제</button>' : '') + '</div>';
    sheet.innerHTML = h;
    openSheet(sheet);
    sheet.scrollTop = 0;
  }
  function deleteVisitCheck(id) {
    if (state.mode !== 'real') return;
    if (!window.confirm('정말 삭제할까요?')) return;
    REAL.deleteVisit(id).then(function () { return reloadRealVisits(); }).then(function () {
      closeSheets();
      rerenderKeepScroll();
      toast('방문 기록을 삭제했습니다');
    }).catch(function (err) { toast('삭제 실패: ' + (err.message || err)); });
  }

  /* =====================================================================
     시상 근접자 예시 10명 (동물 이름 · 실제 사용인 이름 0명 · 예시 데이터)
     ===================================================================== */
  function nearGap(it) { return Math.max(0, it.target - it.current); }
  function nearPct(it) { return it.target > 0 ? Math.min(100, (it.current / it.target) * 100) : 0; }
  function nearAwardRowHtml(it, idx) {
    var gap = nearGap(it);
    var pct = nearPct(it);
    return '<div class="na-row" data-na-idx="' + (idx == null ? '' : idx) + '" data-na-tier="' + esc(it.tier) + '">' +
      '<span class="na-av" aria-hidden="true">' + it.emoji + '</span>' +
      '<div class="na-main">' +
        '<div class="na-top"><b class="na-name">' + esc(it.name) + '</b><span class="na-agency">' + esc(it.agency) + '</span>' +
          '<span class="na-gap">부족 ' + esc(won(gap)) + '</span></div>' +
        '<div class="na-bar" role="img" aria-label="목표 달성률 ' + pct.toFixed(1) + '%"><i style="width:' + pct.toFixed(1) + '%"></i></div>' +
        '<div class="na-meta"><span>현재 ' + esc(won(it.current)) + '</span><span>목표 ' + esc(won(it.target)) + '</span><b>' + pct.toFixed(1) + '%</b></div>' +
      '</div>' +
    '</div>';
  }
  function nearAwardsCardHtml() {
    var top = NEAR_AWARDS.slice(0, 3);
    return '<section class="section na-sec">' +
      '<div class="section-head"><h2 class="section-title">시상 근접자</h2><span class="na-eg">예시 데이터</span></div>' +
      '<div class="na-card">' +
        '<p class="na-note">실제 사용인 이름이 아닌 <b>동물 이름 예시</b> 10명 · 목표 구간 · 현재 실적 · 부족 금액</p>' +
        top.map(function (it, i) { return nearAwardRowHtml(it, i); }).join('') +
        '<button type="button" class="na-more" data-action="open-near-awards">전체 10명 보기' + CHEV + '</button>' +
      '</div>' +
    '</section>';
  }
  function nearAwardsFiltered() {
    return NEAR_AWARDS.filter(function (it) { return state.naFilter === 'all' || it.tier === state.naFilter; });
  }
  function renderNearAwardsModal() {
    var modal = document.getElementById('resource-modal');
    var list = nearAwardsFiltered();
    var counts = { all: NEAR_AWARDS.length, '5': 0, '10': 0 };
    NEAR_AWARDS.forEach(function (it) { counts[it.tier]++; });
    modal.innerHTML =
      '<div class="modal-top"><span class="na-eg na-eg-lg">예시 데이터</span>' +
        '<button type="button" class="icon-close" data-action="close-modal" aria-label="닫기">×</button></div>' +
      '<h3 class="modal-title">시상 근접자 <span class="na-title-sub">예시 10명</span></h3>' +
      '<p class="modal-summary">실제 사용인 정보가 아닌 동물 이름 예시예요. 목표 구간 · 현재 실적 · 부족 금액을 함께 보여드려요.</p>' +
      '<div class="pills na-filters" role="tablist" aria-label="부족 금액 필터">' +
        NEAR_AWARD_FILTERS.map(function (f) {
          var on = state.naFilter === f.id;
          return '<button type="button" class="pill na-fbtn' + (on ? ' active' : '') + '" data-action="na-filter" data-value="' + f.id + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + f.label + ' <b>' + counts[f.id] + '</b></button>';
        }).join('') +
      '</div>' +
      '<div class="na-list">' + list.map(function (it, i) { return nearAwardRowHtml(it, i); }).join('') + '</div>' +
      '<button type="button" class="modal-close-btn" data-action="close-modal">닫기</button>' +
      '<p class="modal-note">예시 데이터 · 실제 시상 현황과 다릅니다</p>';
  }
  function openNearAwardsModal() {
    state.naFilter = 'all';
    renderNearAwardsModal();
    showModalEl();
  }

  /* =====================================================================
     홈 화면 (역할별)
     ===================================================================== */
  function viewHome() {
    var h;
    if (state.role === 'edu') h = viewHomeEdu();
    else if (state.role === 'sales') h = viewHomeSales();
    else h = viewHomeBranch();
    return calcCtaHtml() + h;
  }

  function branchRankingHtml() {
    var all = state.agencies;
    var ranks = rankMapOf(all);
    var activeList = all.filter(function (a) { return a.active; });
    var list = activeList.filter(function (a) { return matchAmount(a, state.branchFilter); });
    var offList = all.filter(function (a) { return !a.active; });

    var h = '<div class="section-head"><h2 class="section-title">현재 가동 대리점 순위</h2><span class="section-sub">' + list.length + '곳</span></div>';
    h += '<div class="pills">' + AMOUNT_FILTERS.map(function (f) {
      return '<button type="button" class="pill' + (state.branchFilter === f.id ? ' active' : '') + '" data-action="set-branch-filter" data-value="' + f.id + '">' + f.label + '</button>';
    }).join('') + '</div>';
    h += list.length
      ? '<div class="list">' + list.map(function (a) { return agencyRankCardHtml(a, ranks[a.id]); }).join('') + '</div>'
      : '<div class="empty">선택한 금액 구간에 해당하는 가동 대리점이 없습니다.</div>';
    if (offList.length) {
      h += '<div class="off-line"><span class="off-label">미가동 ' + offList.length + '곳</span>' +
        offList.map(function (a) {
          return '<button type="button" class="off-chip" data-action="open-agency" data-id="' + esc(a.id) + '">' + esc(a.name) + ' · ' + esc(deltaLabel(a.delta)) + ' ›</button>';
        }).join('') + '</div>';
    }
    return h;
  }

  function viewHomeBranch() {
    var meta = ROLE_META[state.role];
    var ags = state.agencies;
    var total = sum(ags, 'amount');
    var prev = sum(ags, 'prev');
    var delta = total - prev;
    var activeCount = ags.filter(function (a) { return a.active; }).length;
    var calm = state.calendar;
    var todayCount = calm.filter(function (c) { return c.offset === 0; }).length;
    var weekCount = calm.filter(function (c) { return c.offset > 0; }).length;

    var h = scopeCardHtml(meta, meta.account + '님, 안녕하세요');
    h += '<div class="stat-grid">' +
      '<div class="stat"><b>' + esc(manwon(total)) + '</b><span>이번 달 실적</span></div>' +
      '<div class="stat"><b>' + activeCount + '/' + ags.length + '</b><span>가동 대리점</span></div>' +
      '<div class="stat"><b class="' + deltaCls(delta) + '">' + esc(deltaLabel(delta)) + '</b><span>전월 대비</span></div>' +
    '</div>';

    h += '<section class="section">' +
      '<div class="section-head"><h2 class="section-title">천안 전체 일정</h2><span class="section-sub">오늘 ' + todayCount + '건 · 이번 주 ' + weekCount + '건</span></div>' +
      scheduleCardHtml(calm) +
    '</section>';

    h += '<section class="section">' + branchRankingHtml() + '</section>';
    return h;
  }

  function salesPillsHtml() {
    return '<div class="pills">' + SALES_FILTERS.map(function (f) {
      return '<button type="button" class="pill' + (state.salesFilter === f.id ? ' active' : '') + '" data-action="set-sales-filter" data-value="' + f.id + '">' + f.label + '</button>';
    }).join('') + '</div>';
  }

  function salesListHtml() {
    var list = state.agencies.filter(function (a) { return matchSales(a, state.salesFilter); });
    return list.length
      ? '<div class="list">' + list.map(salesCardHtml).join('') + '</div>'
      : '<div class="empty">조건에 맞는 담당 대리점이 없습니다.</div>';
  }

  function viewHomeSales() {
    var meta = ROLE_META.sales;
    var ags = state.agencies;
    var total = sum(ags, 'amount');
    var prev = sum(ags, 'prev');
    var delta = total - prev;
    var activeCount = ags.filter(function (a) { return a.active; }).length;
    var list = ags.filter(function (a) { return matchSales(a, state.salesFilter); });

    var h = scopeCardHtml(meta, meta.account + '님, 안녕하세요');
    h += '<div class="stat-grid">' +
      '<div class="stat"><b>' + ags.length + '곳</b><span>내 담당 대리점</span></div>' +
      '<div class="stat"><b>' + activeCount + '곳</b><span>유실적 가동</span></div>' +
      '<div class="stat"><b class="' + deltaCls(delta) + '">' + esc(deltaLabel(delta)) + '</b><span>전월 대비</span></div>' +
    '</div>';

    h += '<section class="section">' +
      '<div class="section-head"><h2 class="section-title">내 담당 대리점</h2><span class="section-sub">' + list.length + '곳</span></div>' +
      salesPillsHtml() + salesListHtml() +
    '</section>';
    return h;
  }

  function viewHomeEdu() {
    var meta = ROLE_META.edu;
    var cal = state.calendar.filter(function (c) { return c.tag === '교육'; });
    var todayCount = cal.filter(function (c) { return c.offset === 0; }).length;
    var weekCount = cal.filter(function (c) { return c.offset > 0; }).length;
    var reqs = state.agencies.filter(function (a) { return a.eduRequest; }).sort(eduStatusOrder);
    var pending = reqs.filter(function (a) { return a.eduRequest.status === '요청'; }).length;
    var confirmed = reqs.filter(function (a) { return a.eduRequest.status === '확정'; }).length;
    var done = reqs.filter(function (a) { return a.eduRequest.status === '완료'; }).length;

    var h = scopeCardHtml(meta, meta.account + '님, 안녕하세요');
    h += '<div class="stat-grid">' +
      '<div class="stat"><b>' + todayCount + '건</b><span>오늘 교육</span></div>' +
      '<div class="stat"><b>' + weekCount + '건</b><span>이번 주 교육</span></div>' +
      '<div class="stat"><b>' + pending + '곳</b><span>교육 요청 대기</span></div>' +
    '</div>';

    h += '<section class="section">' +
      '<div class="section-head"><h2 class="section-title">오늘 · 이번 주 교육 일정</h2><span class="section-sub">교육 ' + cal.length + '건</span></div>' +
      scheduleCardHtml(cal) +
    '</section>';

    h += '<section class="section">' +
      '<div class="section-head"><h2 class="section-title">대리점별 교육 요청 현황</h2><span class="section-sub">요청 ' + pending + ' · 확정 ' + confirmed + ' · 완료 ' + done + '</span></div>' +
      (reqs.length ? '<div class="req-list">' + reqs.map(reqCardHtml).join('') + '</div>' : '<div class="empty">접수된 교육 요청이 없습니다.</div>') +
    '</section>';

    var recent = state.resources.filter(function (r) { return r.category === '교안' || r.category === '약관'; }).slice(0, 3);
    h += '<section class="section">' +
      '<div class="section-head"><h2 class="section-title">최근 배포 교안 · 약관</h2><span class="section-sub">최신 3건</span></div>' +
      '<div class="list">' + recent.map(resCardHtml).join('') + '</div>' +
    '</section>';

    h += '<div class="shortcut-grid">' +
      '<button type="button" class="shortcut-btn" data-action="goto-tab" data-tab="resources">' + ICONS.folder + '자료실 전체 보기</button>' +
      '<button type="button" class="shortcut-btn" data-action="goto-tab" data-tab="disease">' + ICONS.searchPlus + '질병코드 검색</button>' +
    '</div>';
    return h;
  }

  /* =====================================================================
     대리점 탭 (역할별 범위 · 강조 배지)
     ===================================================================== */
  function viewAgencies() {
    if (state.role === 'edu') return viewAgenciesEdu();
    if (state.role === 'sales') return viewAgenciesSales();
    if (state.role === 'deputy') return viewAgenciesDeputy();
    return viewAgenciesBranch();
  }

  function viewAgenciesBranch() {
    var f = state.agencyTabFilter;
    var ranks = rankMapOf(state.agencies);
    var activeCount = state.agencies.filter(function (a) { return a.active; }).length;
    var list = state.agencies.filter(function (a) {
      if (f === 'on') return a.active;
      if (f === 'off') return !a.active;
      return true;
    });
    var h = pageHead('전체 대리점 현황', '지점장 · 전 대리점 ' + state.agencies.length + '곳 (가동 ' + activeCount + ' · 미가동 ' + (state.agencies.length - activeCount) + ')');
    h += '<div class="pills">' + [['all', '전체'], ['on', '가동'], ['off', '미가동']].map(function (p) {
      return '<button type="button" class="pill' + (f === p[0] ? ' active' : '') + '" data-action="set-agency-tab-filter" data-value="' + p[0] + '">' + p[1] + '</button>';
    }).join('') + '</div>';
    h += list.length
      ? '<div class="list">' + list.map(function (a) { return agencyRankCardHtml(a, ranks[a.id]); }).join('') + '</div>'
      : '<div class="empty">해당하는 대리점이 없습니다.</div>';
    return h;
  }

  function viewAgenciesDeputy() {
    var ags = state.agencies;
    var activeCount = ags.filter(function (a) { return a.active; }).length;
    var ranks = rankMapOf(ags);
    var h = pageHead('권역별 대리점 현황', '부지점장 · 권역별 가동 현황을 공유합니다');
    h += '<div class="stat-grid">' +
      '<div class="stat"><b>' + ags.length + '곳</b><span>전체 대리점</span></div>' +
      '<div class="stat"><b>' + activeCount + '곳</b><span>가동</span></div>' +
      '<div class="stat"><b>' + (ags.length - activeCount) + '곳</b><span>미가동</span></div>' +
    '</div>';
    ['천안', '아산', '공주'].forEach(function (region) {
      var list = ags.filter(function (a) { return a.region === region; });
      if (!list.length) return;
      h += '<div class="section region-group">' +
        '<div class="region-head"><b>' + region + '</b><span>' + list.length + '곳 · ' + esc(manwon(sum(list, 'amount'))) + '</span><span class="region-line"></span></div>' +
        '<div class="list">' + list.map(function (a) { return agencyRankCardHtml(a, ranks[a.id]); }).join('') + '</div>' +
      '</div>';
    });
    return h;
  }

  function viewAgenciesEdu() {
    var withReq = state.agencies.filter(function (a) { return a.eduRequest; }).sort(eduStatusOrder);
    var noReq = state.agencies.filter(function (a) { return !a.eduRequest; }).sort(function (a, b) { return b.amount - a.amount; });
    var pending = withReq.filter(function (a) { return a.eduRequest.status === '요청'; }).length;
    var h = pageHead('대리점별 교육 요청 현황', '교육매니저 · 요청 ' + pending + '건 대기 · 요청 있는 대리점 우선 표시');
    h += '<div class="req-list">' + withReq.map(reqCardHtml).join('') + noReq.map(function (a) {
      return '<button type="button" class="req-card" data-action="open-agency" data-id="' + esc(a.id) + '">' +
        '<span class="req-main"><b>' + esc(a.name) + '</b><span>' + esc(a.region) + ' · 담당 ' + esc(a.manager) + ' · 요청 없음</span></span>' +
        '<span class="badge badge-gray">요청 없음</span>' + CHEV + '</button>';
    }).join('') + '</div>';
    return h;
  }

  function viewAgenciesSales() {
    var list = state.agencies.filter(function (a) { return matchSales(a, state.salesFilter); });
    var h = pageHead('내 담당 대리점 ' + state.agencies.length + '곳', '설계매니저 1 전용 · 내 담당 대리점만 표시됩니다');
    h += '<div class="section-head"><h2 class="section-title">담당 대리점 현황</h2><span class="section-sub">' + list.length + '곳</span></div>';
    h += salesPillsHtml() + salesListHtml();
    return h;
  }

  /* =====================================================================
     요청일지 탭 (2027-01-01 방문일지 → 요청일지 전면 개편 · 전원 공통)
     ===================================================================== */
  function reqHeadHtml() {
    var now = new Date();
    var roleLbl = (ROLE_META[state.role] || ROLE_META.branch).label;
    return '<div class="page-head req-page-head"><div class="req-page-title"><h1>요청일지</h1>' +
      '<p>' + esc(fmtDateKr(now)) + ' · ' + esc(roleLbl) + ' · 교육 결과·부재 일정·지원 요청·신규 체결·교육 요청</p></div>' +
      '<button type="button" class="req-copy-btn" data-action="copy-req-guide" aria-label="내 피클에 복붙할 안내 복사">복붙 안내 복사</button></div>';
  }
  function viewVisit() {
    var isReal = state.mode === 'real';
    /* v28 #27930: 지금 로그인한 사람에게 보이는 행만 목록·카운트·미처리 수에 반영 (비용 항목만 있는 행은 숨김) */
    var visits = (state.visits || []).filter(function (v) { return !isVisitCheck(v) && reqProject(v).visible; }).slice().sort(function (a, b) { return String(b.ts).localeCompare(String(a.ts)); });
    var c = reqCounts(visits);
    var list = visits.filter(function (v) { return reqMatchesFilter(v, state.reqFilter); });
    var pending = visits.filter(function (v) { return (v.requestStatus || 'received') !== 'done'; }).length;

    /* v25: 상태 라벨(접수·처리 전)을 버튼 옆에서 요청 목록 헤더 우측으로 이동 — 작성 버튼은 항상 풀폭 */
    var reqStatTxt = isReal ? '접수 ' + c.all + '건 · 처리 전 ' + pending + '건' : '샘플 모드';
    var h = reqHeadHtml();
    if (isReal) h += visitCheckCardHtml();
    h += '<div class="req-top-row">' +
      '<button type="button" class="req-new-btn" data-action="open-request-sheet">＋ 요청일지 작성</button>' +
    '</div>';
    h += '<div class="req-filters">' +
      '<button type="button" class="req-fbtn rf-all' + (state.reqFilter === 'all' ? ' on' : '') + '" data-action="set-req-filter" data-value="all" aria-pressed="' + (state.reqFilter === 'all' ? 'true' : 'false') + '"><span class="req-fbtn-ic">📋</span><span class="req-fbtn-lbl">전체</span><b>' + c.all + '</b></button>' +
      reqBadgeButtonsHtml(c, 'set-req-filter') +
    '</div>';

    h += '<div class="section-head req-list-head"><h2 class="section-title">' + (state.reqFilter === 'all' ? '요청 목록' : esc(optLabel(REQ_FILTERS, state.reqFilter) + ' 목록')) + '</h2><span class="section-sub req-list-sub">' + reqStatTxt + (state.reqFilter === 'all' ? '' : ' · 목록 ' + list.length + '건') + '</span></div>';
    h += list.length
      ? '<div class="req-list">' + list.map(reqLogHtml).join('') + '</div>'
      : '<div class="empty">' + (state.reqFilter === 'all' ? '아직 요청일지 기록이 없어요.<br>＋ 요청일지 작성으로 오늘 교육·부재·지원 요청을 남겨보세요.' : '이 조건에 맞는 요청이 없어요.') + '</div>';

    if (canHandleReq()) {
      h += '<p class="req-foot-note">지점장·부지점장·관리자는 각 요청 카드의 <b>접수 → 확인 → 완료</b>를 탭해서 바로 바꿀 수 있어요.</p>';
    }
    return h;
  }

  /* ---------- 요청일지 작성 바텀시트 (v28 · 2027-01-01 #27918 슬림·조건부 개편) ---------- */
  function reqBranchOptionsHtml() {
    var q = String(state.reqForm.q || '').trim();
    var list = state.branches.filter(function (b) { return branchMatchesQuery(b, q); });
    var opts = '<option value="">지사 선택</option>';
    /* 수정 중인 기존 지사가 현재 범위(내 담당 등) 밖이어도 선택값이 사라지지 않게 유지 */
    if (state.reqForm.branchId && !list.some(function (b) { return b.id === state.reqForm.branchId; })) {
      opts += '<option value="' + esc(state.reqForm.branchId) + '" selected>' + esc(state.editingPlace || '기존 지사') + ' (기존)</option>';
    }
    return opts + list.map(function (b) {
      return '<option value="' + esc(b.id) + '"' + (state.reqForm.branchId === b.id ? ' selected' : '') + '>' + esc(b.name) + ' · ' + esc(b.hqName || '') + '</option>';
    }).join('');
  }
  function reqTypeOn(f, id) { return !!(f && f.types && f.types.indexOf(id) > -1); }
  /* 작성/수정 시트 — 맨 위 날짜·시간 → 유형 4버튼(다중 선택) → 누른 유형의 카드만 펼침 → 신규 설계·체결 → 지사 → 저장 */
  function renderRequestSheet() {
    var sheet = document.getElementById('agency-sheet');
    var f = state.reqForm || (state.reqForm = newReqForm());
    var onEdu = reqTypeOn(f, 'edu'), onAbs = reqTypeOn(f, 'absence'), onSup = reqTypeOn(f, 'support'), onOther = reqTypeOn(f, 'other');
    var today = dateKey(new Date());
    var h = '<div class="sheet-handle"></div>' +
      '<div class="sheet-head"><div><span class="sheet-kicker">' + (state.editingId ? '요청일지 · 수정' : '요청일지 · 10초 입력') + '</span><h3 class="sheet-title">' + (state.editingId ? '요청일지 수정' : '요청일지 작성') + '</h3></div>' +
        '<button type="button" class="icon-close" data-action="close-sheet" aria-label="닫기">×</button></div>' +

      '<div class="vs-field rf-date-sec"><span class="field-label">날짜 · 시간</span>' +
        '<div class="rf-dates">' +
          '<div><label class="field-label rf-sublabel" for="rf-start">시작일</label><input id="rf-start" class="field-input" type="date" value="' + esc(f.start || today) + '"></div>' +
          '<div><label class="field-label rf-sublabel" for="rf-end">종료일</label><input id="rf-end" class="field-input" type="date" value="' + esc(f.end || f.start || today) + '"></div>' +
        '</div>' +
        '<div class="rf-time-row"><label class="field-label rf-sublabel" for="rf-time">시간 <small>선택 · 비워도 돼요</small></label>' +
          '<input id="rf-time" class="field-input rf-time-input" type="time" value="' + esc(f.time || '') + '"></div>' +
      '</div>' +

      '<div class="vs-field"><span class="field-label">유형 <small>여러 개 선택 가능</small></span><div class="pills vs-types rf-types">' +
        REQ_TYPES.map(function (t) {
          var on = reqTypeOn(f, t.id);
          return '<button type="button" class="pill rf-type-btn' + (on ? ' active' : '') + '" data-action="rf-toggle-type" data-value="' + t.id + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + t.label + '</button>';
        }).join('') +
      '</div></div>';

    if (onEdu) {
      h += '<div class="rf-block is-focus" data-card="edu">' +
        '<div class="rf-block-head">🎓 교육</div>' +
        /* v37 (#29692): 교육자료·교육요청 칩 — 원래 📦 지원요청에 있던 것을 🎓 교육 맨 위로 옮겼다 */
        '<div class="rf-edu-items" data-role="edu-items">' +
          '<label class="field-label" for="rf-edu-items-pills">교육자료 · 교육요청 <small>해당되면 선택</small></label>' +
          '<div class="pills rf-pills rf-multi rf-wrap" id="rf-edu-items-pills" role="group" aria-label="교육자료 · 교육요청">' + EDU_ITEMS.map(function (s) {
            var on = (f.supportItems || []).indexOf(s.id) > -1;
            return '<button type="button" class="pill rf-edu-item' + (on ? ' active' : '') + '" data-action="rf-support-item" data-value="' + s.id + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + s.label + '</button>';
          }).join('') + '</div>' +
        '</div>' +
        '<label class="field-label rf-edu-first" for="rf-attendees">참석 인원</label>' +
        '<div class="rf-unit rf-half"><input id="rf-attendees" class="field-input" type="number" inputmode="numeric" min="0" max="10000" placeholder="0" value="' + esc(f.attendees === '' || f.attendees == null ? '' : String(f.attendees)) + '"><span>명</span></div>' +
        '<label class="field-label rf-mt" for="rf-edu-memo">교육 반응 · 메모</label>' +
        '<textarea id="rf-edu-memo" class="field-input rf-textarea" rows="2" placeholder="예: 상품 비교 질문 많았음, 반응 좋음">' + esc(f.eduMemo || '') + '</textarea>' +
      '</div>';
    }
    if (onAbs) {
      h += '<div class="rf-block" data-card="absence">' +
        '<div class="rf-block-head">✈️ 부재</div>' +
        '<div class="pills rf-pills rf-wrap">' + ABSENCE_OPTS.map(function (a) {
          var on = f.absenceType === a.id;
          return '<button type="button" class="pill' + (on ? ' active' : '') + '" data-action="rf-absence" data-value="' + a.id + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + a.label + '</button>';
        }).join('') + '</div>' +
      '</div>';
    }
    if (onSup) {
      h += '<div class="rf-block" data-card="support">' +
        '<div class="rf-block-head">📦 지원요청 <small>여러 개 선택</small></div>' +
        '<div class="pills rf-pills rf-multi rf-wrap">' + SUPPORT_ITEMS.map(function (s) {
          var on = (f.supportItems || []).indexOf(s.id) > -1;
          return '<button type="button" class="pill' + (on ? ' active' : '') + '" data-action="rf-support-item" data-value="' + s.id + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + s.label + '</button>';
        }).join('') + '</div>' +
        '<label class="field-label rf-mt" for="rf-support-note">상세 요청 메모</label>' +
        '<textarea id="rf-support-note" class="field-input rf-textarea" rows="2" placeholder="예: 다음 주 화요일 다과 20인분 지원 부탁드려요">' + esc(f.supportNote || '') + '</textarea>' +
      '</div>';
    }
    if (onOther) {
      h += '<div class="rf-block" data-card="other">' +
        '<div class="rf-block-head">📝 기타</div>' +
        '<textarea id="rf-memo" class="field-input rf-textarea" rows="2" placeholder="자유롭게 적어 주세요" aria-label="기타 메모">' + esc(f.memo || '') + '</textarea>' +
      '</div>';
    }

    h += '<div class="rf-block" data-card="new">' +
      '<div class="rf-block-head">📈 신규 설계·체결</div>' +
      '<label class="vs-next rf-chk" for="rf-new"><input type="checkbox" id="rf-new"' + (f.newActivity ? ' checked' : '') + '><span>설계·체결 신호 있음 <small>(갑자기 들어와 체결)</small></span></label>' +
      (f.newActivity ? '<input id="rf-agent" class="field-input rf-mt" type="text" maxlength="60" placeholder="사용인(설계사) 이름 · 예: 홍길동" value="' + esc(f.agentNames) + '" autocomplete="off">' : '') +
    '</div>' +

    '<div class="vs-field"><label class="field-label" for="rf-search">지사명 검색</label>' +
      '<input id="rf-search" class="field-input" type="search" placeholder="지사명 · 본점명 · 지사코드" value="' + esc(f.q) + '" autocomplete="off"></div>' +
    '<div class="vs-field"><label class="field-label" for="rf-branch">지사 선택</label>' +
      '<select id="rf-branch" class="field-select">' + reqBranchOptionsHtml() + '</select></div>' +
    '<button type="button" class="vs-submit" data-action="rf-submit">' + (state.editingId ? '수정 저장' : '요청일지 저장') + '</button>' +
    '<p class="sheet-note">' + (state.editingId ? '수정 저장 · 요청일지 · 내 계정' : '저장 · 요청일지 · 내 계정') + '</p>';
    sheet.innerHTML = h;
  }
  function openRequestSheet() {
    if (state.mode !== 'real' || !state.profile) { toast('로그인 후 사용할 수 있어요'); return; }
    state.editingId = null;
    state.editingIsVisitCheck = false;
    state.editingPlace = '';
    state.reqForm = newReqForm();
    renderRequestSheet();
    var sh = document.getElementById('agency-sheet');
    openSheet(sh);
    sh.scrollTop = 0;
  }
  function submitRequestSheet() {
    var f = state.reqForm || {};
    var b = null;
    for (var i = 0; i < state.branches.length; i++) { if (state.branches[i].id === f.branchId) { b = state.branches[i]; break; } }
    var editingId = state.editingId; var editingVisitCheck = state.editingIsVisitCheck;
    if (!b && !editingId) { toast('지사를 먼저 선택해 주세요'); return; }
    if (state.mode !== 'real') { toast('로그인 후 저장할 수 있어요'); return; }
    var today = dateKey(new Date());
    var start = f.start || today;
    var end = f.end || start;
    if (f.start && f.end && f.end < f.start) { toast('종료일이 시작일보다 빠를 수 없어요'); return; }
    var types = (f.types || []).slice();
    if (!editingVisitCheck && !types.length) { toast('유형을 하나 이상 선택해 주세요 (교육·부재·지원요청·기타)'); return; }
    if (!editingVisitCheck && types.indexOf('absence') > -1 && (!f.absenceType || f.absenceType === 'none')) { toast('부재 종류를 선택해 주세요 (해외여행·워크샵·기타)'); return; }

    var payload;
    if (editingVisitCheck) {
      /* 오늘 방문 대리점 행은 수정해도 그 성격(memo='방문 대리점 체크') 유지 */
      /* v35: 사무실 접미사(' (수원)' · ' (기본)' 등)가 붙은 방문 체크 행을 수정해도 그 사무실 표시를 그대로 보존 */
      var vcPlace = b ? b.name : (state.editingPlace || '');
      var ep0 = String(state.editingPlace || '');
      if (b && ep0.indexOf(b.name + ' (') === 0 && ep0.slice(-1) === ')') vcPlace = b.name + ep0.slice(b.name.length);
      payload = { type: 'visit', place: vcPlace, memo: VISIT_CHECK_MEMO, regionId: state.profile.region_id || null, branchId: f.branchId || null, nextVisit: false, date: start };
    } else {
      var isEdu = types.indexOf('edu') > -1, isAbs = types.indexOf('absence') > -1, isSup = types.indexOf('support') > -1, isOther = types.indexOf('other') > -1;
      /* v37 (#29692): 교육자료·교육요청은 🎓 교육 블록 소속(교육 유형이 켜져 있을 때만 저장) · 물품·다과 등은 📦 지원요청 소속 */
      var picked = (f.supportItems || []).filter(function (x) { return !!x; });
      var eduPicked = isEdu ? picked.filter(reqIsEduItem) : [];
      var supPicked = isSup ? picked.filter(function (x) { return !reqIsEduItem(x); }) : [];
      var items = eduPicked.concat(supPicked).sort(function (x, y) { return reqSupportOrder(x) - reqSupportOrder(y); });
      var supportNote = isSup ? String(f.supportNote || '').trim() : '';
      var otherMemo = isOther ? String(f.memo || '').trim() : '';
      var eduMemo = isEdu ? String(f.eduMemo || '').trim() : '';
      var att = (isEdu && f.attendees !== '' && f.attendees != null) ? Number(f.attendees) : null;
      if (att != null && (isNaN(att) || att < 0 || att > 10000)) { toast('참석 인원은 0~10000 사이로 넣어 주세요'); return; }
      /* v28 저장 봉투 — 유형·시간·교육 반응 메모·지원항목 목록을 memo 끝에 JSON 으로 (스키마 무변경) */
      var env = { v: 28, t: types, s: items };
      if (f.time) env.tm = f.time;
      if (eduMemo) env.e = eduMemo;
      var dbSupport = items.filter(function (x) { return SUPPORT_DB_IDS.indexOf(x) > -1; });
      var logType = isEdu ? 'edu' : (isSup ? 'followup' : 'visit');
      payload = {
        type: logType, place: b ? b.name : (state.editingPlace || ''), memo: reqEncodeMemo(otherMemo, env), regionId: state.profile.region_id || null, branchId: f.branchId || null, nextVisit: false,
        date: start, time: f.time || '',
        eduAttendees: isEdu ? att : null,
        eduMood: isEdu ? (f.eduMood || null) : null,
        absenceType: isAbs ? (f.absenceType || 'other') : 'none',
        absenceStart: start, absenceEnd: end,
        supportTypes: dbSupport,
        supportNote: supportNote || null,
        hasNewActivity: !!f.newActivity,
        agentNames: f.newActivity ? (String(f.agentNames || '').trim() || null) : null,
        needsEducation: items.indexOf('edu_request') > -1
      };
    }
    if (editingId) {
      var orig = null;
      for (var k = 0; k < state.visits.length; k++) if (state.visits[k].id === editingId) { orig = state.visits[k]; break; }
      payload.prevDate = orig ? orig.date : '';
      payload.prevTime = orig ? (reqModel(orig).time || '') : '';
    }
    var task = editingId ? REAL.updateVisit(editingId, payload) : REAL.insertVisit(payload);
    task.then(function () {
      state.editingId = null; state.editingIsVisitCheck = false; state.editingPlace = '';
      return reloadRealVisits();
    }).then(function () {
      closeSheets();
      rerenderKeepScroll();
      toast((editingId ? '요청일지 수정 완료 · ' : '요청일지 저장 완료 · ') + payload.place);
    }).catch(function (err) { toast((editingId ? '수정 실패: ' : '저장 실패: ') + (err.message || err)); });
  }
  function setReqStatus(id, status) {
    if (state.mode !== 'real') { toast('로그인 후 사용할 수 있어요'); return; }
    if (!canHandleReq()) { toast('지점장·부지점장·관리자만 상태를 바꿀 수 있어요'); return; }
    var v = null;
    for (var i = 0; i < state.visits.length; i++) if (state.visits[i].id === id) { v = state.visits[i]; break; }
    if (!v) return;
    if ((v.requestStatus || 'received') === status) return;
    REAL.updateVisitStatus(id, status).then(function () {
      return reloadRealVisits();
    }).then(function () {
      rerenderKeepScroll();
      toast('요청 상태 · ' + reqStatusLabel(status));
    }).catch(function (err) { toast('상태 변경 실패: ' + (err.message || err)); });
  }
  function copyReqGuide() {
    var txt = REQ_GUIDE_TEXT;
    function fallback() {
      try {
        var ta = document.createElement('textarea');
        ta.value = txt; ta.setAttribute('readonly', '');
        ta.style.position = 'fixed'; ta.style.top = '-1000px'; ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select(); ta.setSelectionRange(0, txt.length);
        var ok = document.execCommand('copy');
        ta.remove();
        toast(ok ? '복사했어요 · 피클에 붙여넣기' : '복사하지 못했어요');
      } catch (e) { toast('복사하지 못했어요'); }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () { toast('복사했어요 · 피클에 붙여넣기'); }).catch(fallback);
    } else fallback();
  }

  /* =====================================================================
     서명 URL · 약관(nh-terms) · 시상안(nh-awards) · 요청일지 공통 헬퍼 (2027-01-01)
     ===================================================================== */
  var SIGN_CACHE = {};
  function showModalEl() {
    document.getElementById('modal-backdrop').classList.add('open');
    document.body.classList.add('sheet-open');
    var m = document.getElementById('resource-modal');
    if (m) m.scrollTop = 0;
    scheduleHistorySync();
  }
  function fmtFileSize(bytes) {
    var n = Number(bytes || 0);
    if (!n) return '';
    if (n >= 1048576) return (n / 1048576).toFixed(1) + 'MB';
    if (n >= 1024) return Math.round(n / 1024) + 'KB';
    return n + 'B';
  }
  /* v37 — 자료실 파일 저장소는 두 비공개 버킷: 약관(category='약관') → nh-terms, 그 밖의 자료 → nh-resources.
     storagePath 로 state.resources 행을 찾아 버킷을 정한다 (못 찾으면 예전 그대로 약관 버킷). */
  function resBucketForPath(path) {
    var list = state.resources || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].storagePath === path) return list[i].category === '약관' ? 'nh-terms' : 'nh-resources';
    }
    return 'nh-terms';
  }
  function signedTermUrl(path, download) {
    var key = 'term|' + path + '|' + (download || '');
    var c = SIGN_CACHE[key];
    if (c && c.exp > Date.now()) return Promise.resolve(c.url);
    return REAL.signResource(path, resBucketForPath(path), download || undefined, 60).then(function (url) {
      SIGN_CACHE[key] = { url: url, exp: Date.now() + 52000 };
      return url;
    });
  }
  function signedAwardUrl(path, download) {
    var key = 'award|' + path + '|' + (download || '');
    var c = SIGN_CACHE[key];
    if (c && c.exp > Date.now()) return Promise.resolve(c.url);
    return REAL.signAward(path, download || undefined).then(function (url) {
      SIGN_CACHE[key] = { url: url, exp: Date.now() + 112000 };
      return url;
    });
  }
  function termInfo(path) {
    var list = state.resources || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].storagePath === path) return { id: list[i].id, title: list[i].title, sizeBytes: list[i].fileSizeBytes, summary: list[i].summary || '' };
    }
    return null;
  }
  function resFileExt(path) {
    var m = String(path || '').toLowerCase().match(/\.([a-z0-9]+)(?:$|\?)/);
    return m ? m[1] : '';
  }
  /* 저장할 때 브라우저가 받는 파일 이름 — 제목 + 원래 확장자 (금지문자 치환) */
  function safeDownloadName(title, path, fallbackExt) {
    var base = String(title || '').replace(/[\\/:*?"<>|]/g, ' ').replace(/\s+/g, ' ').trim();
    if (!base) base = String(path || '자료').replace(/\.[a-z0-9]+$/i, '').replace(/^.*\//, '');
    var ext = resFileExt(path) || fallbackExt || 'file';
    return base + '.' + ext;
  }
  function termDownloadName(path) {
    var info = termInfo(path);
    return safeDownloadName(info && info.title ? info.title : '', path, 'pdf');
  }
  function triggerDownload(url, filename) {
    var a = document.createElement('a');
    a.href = url; a.download = filename; a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { try { a.remove(); } catch (e) { /* 무시 */ } }, 300);
  }

  /* ---------- 약관 모달 (바로 열기 / 저장) ---------- */
  function openTermModal(path) {
    if (!path) return;
    if (state.mode !== 'real') { toast('로그인 후 약관을 열 수 있어요'); return; }
    var info = termInfo(path);
    var dlName = termDownloadName(path);
    var modal = document.getElementById('resource-modal');
    modal.innerHTML =
      '<div class="modal-top"><span class="cat-badge cat-약관">약관</span>' +
        '<button type="button" class="icon-close" data-action="close-modal" aria-label="닫기">×</button></div>' +
      '<h3 class="modal-title">' + esc(info ? info.title : path) + '</h3>' +
      '<div class="term-meta"><span class="term-tag">' + esc(TERMS_TAG) + '</span>' + (info && info.sizeBytes ? ' · ' + esc(fmtFileSize(info.sizeBytes)) : '') + '</div>' +
      '<div id="term-actions" class="term-actions"><div class="term-loading">서명 링크 발급 중…</div></div>' +
      '<button type="button" class="modal-close-btn" data-action="close-modal">닫기</button>' +
      '<p class="modal-note">로그인한 직원만 열 수 있어요 · 60초 동안 유효한 링크</p>';
    showModalEl();
    Promise.all([signedTermUrl(path, ''), signedTermUrl(path, dlName)]).then(function (urls) {
      var el = document.getElementById('term-actions');
      if (!el) return;
      el.innerHTML =
        '<a class="drive-btn term-open-btn" href="' + esc(urls[0]) + '" target="_blank" rel="noopener noreferrer">' + ICONS.external + '<span>바로 열기</span></a>' +
        '<a class="term-save-btn" href="' + esc(urls[1]) + '" download="' + esc(dlName) + '">저장</a>';
    }).catch(function (err) {
      var el = document.getElementById('term-actions');
      if (el) el.innerHTML = '<div class="term-error">약관 링크를 발급하지 못했어요.<br>' + esc((err && err.message) || '') + '</div>';
    });
  }
  function saveTerm(path) {
    if (!path) return;
    if (state.mode !== 'real') { toast('로그인 후 저장할 수 있어요'); return; }
    var dlName = termDownloadName(path);
    toast('저장 준비 중…');
    signedTermUrl(path, dlName).then(function (url) {
      triggerDownload(url, dlName);
      toast('저장을 시작했어요');
    }).catch(function (err) {
      toast('저장 실패: ' + ((err && err.message) || err));
    });
  }

  /* ---------- 27년 1월 NH 주요상품 라인업 카드 ---------- */
  function productTermsHtml(it) {
    if (it.soon) return '<span class="prod-soon">' + esc(it.soon) + '</span>';
    if (it.terms && it.terms.length) {
      return '<div class="prod-terms' + (it.terms.length > 1 ? ' two' : '') + '">' + it.terms.map(function (t) {
        return '<button type="button" class="pt-terms" data-action="open-term" data-path="' + esc(t.path) + '" aria-label="' + esc(it.name + ' ' + t.label + ' 약관 열기') + '"><span class="pt-ico">📄</span>' + esc(t.label) + '</button>';
      }).join('') + '</div>';
    }
    return '<span class="prod-pending">' + esc(it.pending || '약관 준비중') + '<small>1/4 개정 예정</small></span>';
  }
  function productsCardHtml() {
    var h = '<section class="section prod-sec" id="products-lineup">';
    h += '<div class="section-head"><h2 class="section-title">27년 1월 NH 주요상품 라인업</h2><span class="section-sub">' + productAllTerms().length + '개 약관</span></div>';
    h += '<div class="prod-top"><span class="prod-shield">📄</span><span>각 상품 오른쪽 <b>📄 약관</b>을 탭하면 바로 열기 · 저장</span></div>';
    h += '<div class="term-meta"><span class="term-tag">' + esc(TERMS_TAG) + '</span></div>';
    PRODUCT_GROUPS.forEach(function (g) {
      h += '<div class="prod-group"><div class="prod-group-head"><b>' + esc(g.title) + '</b><span>' + g.items.length + '종</span></div>';
      h += '<div class="prod-list">' + g.items.map(function (it) {
        return '<div class="prod-row">' +
          '<div class="prod-main">' +
            '<div class="prod-name-line"><b class="prod-name">' + esc(it.name) + '</b>' +
              (it.badges || []).map(function (b) { return '<span class="prod-tag pt-' + esc(b.c || 'plain') + '">' + esc(b.t) + '</span>'; }).join('') +
            '</div>' +
            '<div class="prod-meta">' + esc(it.meta) + '</div>' +
            (it.note ? '<div class="prod-note">' + esc(it.note) + '</div>' : '') +
          '</div>' +
          '<div class="prod-side">' + productTermsHtml(it) + '</div>' +
        '</div>';
      }).join('') + '</div></div>';
    });
    h += '</section>';
    return h;
  }

  /* ---------- 시상안 (모대리점별 1쪽/2쪽 · 없으면 공통 폴백) ---------- */
  function shortPeriod(label) {
    return String(label || '').replace(/^20(\d\d)년/, '$1년').replace(/\s+/g, ' ').trim();
  }
  function awardByKey(key) {
    var aw = state.awards;
    if (!aw || !aw.sets) return null;
    for (var i = 0; i < aw.sets.length; i++) if (aw.sets[i].key === key) return aw.sets[i];
    return null;
  }
  function awardForAgency(agencyId) {
    var aw = state.awards;
    if (!aw) return null;
    if (agencyId && aw.byAgencyId && aw.byAgencyId[agencyId]) return aw.byAgencyId[agencyId];
    return aw.common || null;
  }
  function awardQuickHtml() {
    var aw = state.awards;
    if (!aw || !aw.sets || !aw.sets.length) return '';
    var h = '<section class="section award-quick">';
    /* v29 #28145: 공통(기본) 맨 앞 → 나머지 한글 가나다순 */
    var sets = aw.sets.slice().sort(function (a, b) {
      if (a.isCommon !== b.isCommon) return a.isCommon ? -1 : 1;
      return String(a.displayName || '').localeCompare(String(b.displayName || ''), 'ko');
    });
    h += '<div class="section-head"><h2 class="section-title">🏆 ' + esc(shortPeriod(aw.periodLabel)) + ' 시상안 모아보기</h2><span class="section-sub">' + sets.length + '세트</span></div>';
    h += '<div class="award-chips">' + sets.map(function (s) {
      return '<button type="button" class="award-chip' + (s.isCommon ? ' is-common' : '') + '" data-action="open-award" data-award="' + esc(s.key) + '">🏆 ' + esc(s.isCommon ? '공통(기본)' : s.displayName) + '</button>';
    }).join('') + '</div>';
    h += '</section>';
    return h;
  }
  var awardView = { key: null, pageIdx: 0 };
  var awLoadSeq = 0;
  function openAward(key) {
    if (state.mode !== 'real') { toast('로그인 후 시상안을 볼 수 있어요'); return; }
    var set = awardByKey(key);
    if (!set || !set.pages.length) { toast('시상안을 찾지 못했어요'); return; }
    awardView = { key: key, pageIdx: 0 };
    renderAwardModal();
    showModalEl();
  }
  function renderAwardModal() {
    var set = awardByKey(awardView.key);
    if (!set) return;
    var modal = document.getElementById('resource-modal');
    var page = set.pages[awardView.pageIdx] || set.pages[0];
    var titleName = set.isCommon ? '공통(기본)' : set.displayName;
    var title = titleName + ' · ' + shortPeriod(set.periodLabel) + ' 장기보험 시상';
    var tabs = set.pages.map(function (p, i) {
      var lbl = p.pageNo === 1 ? '장기보험 시상표' : '별도시책 · 기준';
      return '<button type="button" class="aw-tab' + (i === awardView.pageIdx ? ' on' : '') + '" data-action="award-page" data-idx="' + i + '">' + p.pageNo + '쪽 <small>' + esc(lbl) + '</small></button>';
    }).join('');
    modal.innerHTML =
      '<div class="modal-top"><span class="cat-badge cat-시상표">🏆 시상안</span>' +
        '<button type="button" class="icon-close" data-action="close-modal" aria-label="닫기">×</button></div>' +
      '<h3 class="modal-title aw-title">' + esc(title) + '</h3>' +
      '<div class="aw-tabs" role="tablist">' + tabs + '</div>' +
      '<div class="aw-img-wrap" id="aw-img-wrap"><div class="aw-loading">시상안 이미지 불러오는 중…</div></div>' +
      (set.note ? '<p class="aw-note">※ ' + esc(set.note) + '</p>' : '') +
      '<div class="aw-foot"><button type="button" class="aw-save" data-action="award-save">현재 쪽 저장</button></div>' +
      '<p class="modal-note">' + esc(page.title) + ' · ' + esc(shortPeriod(set.periodLabel)) + ' · 비공개 시상안(로그인 직원 전용)</p>';
    loadAwardImage(set, page);
  }
  function loadAwardImage(set, page) {
    var seq = ++awLoadSeq;
    var titleName = set.isCommon ? '공통(기본)' : set.displayName;
    var alt = titleName + ' ' + page.pageNo + '쪽 ' + page.title;
    signedAwardUrl(page.path, '').then(function (url) {
      if (seq !== awLoadSeq) return;
      var w = document.getElementById('aw-img-wrap');
      if (!w) return;
      w.innerHTML = '';
      w.classList.remove('is-loaded');
      var img = document.createElement('img');
      img.className = 'aw-img';
      img.alt = alt;
      if (page.width) img.width = page.width;
      if (page.height) img.height = page.height;
      img.onload = function () { if (seq === awLoadSeq) w.classList.add('is-loaded'); };
      img.onerror = function () { if (seq === awLoadSeq) w.innerHTML = '<div class="aw-error">이미지를 불러오지 못했어요.<br>잠시 후 다시 열어 주세요.</div>'; };
      img.src = url;
      w.appendChild(img);
    }).catch(function (err) {
      if (seq !== awLoadSeq) return;
      var w = document.getElementById('aw-img-wrap');
      if (w) w.innerHTML = '<div class="aw-error">시상안 링크를 발급하지 못했어요.<br>' + esc((err && err.message) || '') + '</div>';
    });
  }
  function saveAwardPage() {
    var set = awardByKey(awardView.key);
    if (!set) return;
    var page = set.pages[awardView.pageIdx] || set.pages[0];
    var titleName = set.isCommon ? '공통(기본)' : set.displayName;
    var dlName = shortPeriod(set.periodLabel).replace(/\s+/g, '') + '_시상안_' + titleName + '_' + page.pageNo + '쪽.jpg';
    toast('시상안 저장 준비 중…');
    signedAwardUrl(page.path, dlName).then(function (url) {
      triggerDownload(url, dlName);
      toast('시상안 저장을 시작했어요');
    }).catch(function (err) {
      toast('시상안 저장 실패: ' + ((err && err.message) || err));
    });
  }

  /* ---------- 요청일지 공통 (v28 · 2027-01-01 #27918 슬림·조건부 개편 · #27930 비용항목 열람 제한) ---------- */
  function reqStatusLabel(id) {
    for (var i = 0; i < REQ_STATUS.length; i++) if (REQ_STATUS[i].id === id) return REQ_STATUS[i].label;
    return '접수';
  }
  function optLabel(arr, id) {
    for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i].label;
    return '';
  }

  /* v28 저장 봉투 — DB 스키마 무변경 제약(log_type·edu_mood·absence_type·support_types) 안에서
     유형 다중선택·시간·교육 반응 메모·확장 지원항목(교육요청·A4·회식비·기타)을 memo 끝에 JSON 으로 보관.
     memo 앞쪽은 사람이 읽는 기타 메모 평문이고, 봉투가 없는 v27 이하 행은 기존 컬럼만으로 그대로 읽는다. */
  var REQ_ENV_MARK = '⟦v28⟧';
  function reqEncodeMemo(otherMemo, env) {
    var text = String(otherMemo || '').replace(/\s+$/, '');
    return (text ? text + '\n' : '') + REQ_ENV_MARK + JSON.stringify(env);
  }
  function reqParseEnv(memo) {
    var s = String(memo || '');
    var at = s.lastIndexOf(REQ_ENV_MARK);
    if (at < 0) return null;
    try {
      var o = JSON.parse(s.slice(at + REQ_ENV_MARK.length));
      if (!o || o.v !== 28) return null;
      return { text: s.slice(0, at).replace(/\n+$/, ''), env: o };
    } catch (e) { return null; }
  }
  function reqTypeOpt(id) {
    for (var i = 0; i < REQ_TYPES.length; i++) if (REQ_TYPES[i].id === id) return REQ_TYPES[i];
    return { id: id, label: id, badge: 'badge-gray' };
  }
  function reqIsEduItem(id) { return EDU_ITEM_IDS.indexOf(id) > -1; }
  function reqSupportLabel(id) {
    for (var i = 0; i < EDU_ITEMS.length; i++) if (EDU_ITEMS[i].id === id) return EDU_ITEMS[i].label;
    for (var i = 0; i < SUPPORT_ITEMS.length; i++) if (SUPPORT_ITEMS[i].id === id) return SUPPORT_ITEMS[i].label;
    return LEGACY_SUPPORT_LABELS[id] || id;
  }
  function reqSupportOrder(id) {
    for (var i = 0; i < EDU_ITEMS.length; i++) if (EDU_ITEMS[i].id === id) return i;
    for (var i = 0; i < SUPPORT_ITEMS.length; i++) if (SUPPORT_ITEMS[i].id === id) return EDU_ITEMS.length + i;
    return EDU_ITEMS.length + SUPPORT_ITEMS.length;
  }
  function reqIsCostItem(id) { return SUPPORT_COST_IDS.indexOf(id) > -1; }

  /* 열람 마스킹 (#27930) — 비용성 지원항목(물품·다과·판촉물·A4·회식비·구 운영비)은
     지점장(branch_manager) · 관리자(is_admin) · 작성자 본인에게만 보인다. */
  function canSeeReqCost(v) {
    if (state.mode !== 'real' || !state.profile) return true;
    if (state.isAdmin) return true;
    if (state.profile.role === 'branch_manager') return true;
    return !!(v && v.authorId && v.authorId === state.profile.id);
  }

  /* 저장된 visit_logs 행 → v28 요청 모델 (봉투 있으면 봉투 기준, 없으면 v27 이하 컬럼에서 유추) */
  function reqModel(v) {
    var parsed = reqParseEnv(v.memo);
    var env = parsed ? parsed.env : null;
    var items = env ? (Object.prototype.toString.call(env.s) === '[object Array]' ? env.s.slice() : []) : (v.supportTypes || []).slice();
    if (v.needsEducation && items.indexOf('edu_request') < 0) items.push('edu_request');
    var otherMemo = parsed ? parsed.text : (isVisitCheck(v) ? '' : (v.memo || ''));
    var types;
    if (env && Object.prototype.toString.call(env.t) === '[object Array]') {
      types = env.t.slice();
    } else {
      types = [];
      if (v.type === 'edu' || v.eduAttendees != null || v.eduMood) types.push('edu');
      if (v.absenceType && v.absenceType !== 'none') types.push('absence');
      if (items.length || v.supportNote) types.push('support');
      if (otherMemo) types.push('other');
    }
    /* v37 (#29692): 교육자료·교육요청(재료·요청)은 🎓 교육 항목이다.
       · 옛 행이 📦 지원요청 쪽에만 저장해 env.t 에 'support' 만 있어도 → 교육 유형을 채워 배지·필터가 교육으로 센다.
       · 지원요청 항목(물품·다과 등)도 지원 메모도 없이 교육 항목만 있는데 env.t 에 'support' 가 남아 있으면 그 support 는 뺀다.
         (지점장이 아닌 사람에게 비용 항목이 가려져 support 가 빠지는 #27930 마스킹은 reqProject 에서 그대로 유지) */
    var hasEduItem = false, hasSupItem = false;
    for (var ii = 0; ii < items.length; ii++) { if (reqIsEduItem(items[ii])) hasEduItem = true; else hasSupItem = true; }
    if (hasEduItem) types.push('edu');
    if (hasEduItem && !hasSupItem && !v.supportNote && types.indexOf('support') > -1) {
      types = types.filter(function (id) { return id !== 'support'; });
    }
    types = REQ_TYPES.map(function (t) { return t.id; }).filter(function (id) { return types.indexOf(id) > -1; });
    var start = v.absenceStart || v.date || '';
    var end = v.absenceEnd || start;
    return {
      isV28: !!env,
      types: types,
      time: env ? (env.tm || '') : '',
      eduMemo: env ? (env.e || '') : '',
      items: items,
      supportNote: v.supportNote || '',
      otherMemo: otherMemo,
      start: start,
      end: end,
      absenceType: (v.absenceType && v.absenceType !== 'none') ? v.absenceType : ''
    };
  }

  /* 지금 로그인한 사람 기준으로 보이는 만큼만 투영 — 목록·홈 알림·카운트가 모두 이걸 쓴다.
     비용 항목이 숨겨져 보이는 내용이 하나도 없으면 visible=false (목록·카운트에서 제외).
     v37: eduItems(교육자료·교육요청 · 비용 항목 아님 · 모두에게 보임)와 visItems(지원요청 항목)를 나눠 센다. */
  function reqProject(v) {
    var m = reqModel(v);
    var seeCost = canSeeReqCost(v);
    var eduItems = [], supItems = [];
    for (var i = 0; i < m.items.length; i++) { if (reqIsEduItem(m.items[i])) eduItems.push(m.items[i]); else supItems.push(m.items[i]); }
    var visItems = supItems.filter(function (id) { return seeCost || !reqIsCostItem(id); });
    var costHidden = visItems.length < supItems.length;
    var showNote = !!m.supportNote && (!costHidden || visItems.length > 0);
    var types = m.types.filter(function (t) { return t !== 'support' || visItems.length > 0 || showNote; });
    var hasNew = !!v.hasNewActivity;
    var eduInfo = (v.eduAttendees != null) || !!m.eduMemo;
    var visible = types.length > 0 || hasNew || eduInfo || (!m.isV28 && !costHidden);
    return {
      model: m, isV28: m.isV28, seeCost: seeCost, visItems: visItems, eduItems: eduItems, costHidden: costHidden, showNote: showNote,
      types: types, hasNew: hasNew, absenceType: m.absenceType, hasEduReq: !!v.needsEducation, visible: visible
    };
  }
  function reqMatchesFilter(v, f) {
    if (isVisitCheck(v)) return false;
    var p = reqProject(v);
    if (!p.visible) return false;
    if (!f || f === 'all') return true;
    /* v29: 칩 = 4유형. 그 요청에 해당 유형이 "포함"돼 있으면 걸린다 (한 행이 여러 칩에 걸릴 수 있음).
       지원요청은 비용 항목이 가려진 행에서 이미 p.types 에서 빠진다(#27930 마스킹 유지). */
    return p.types.indexOf(f) > -1;
  }
  function reqCounts(list) {
    var c = { all: 0 };
    REQ_FILTERS.forEach(function (f) { c[f.id] = 0; });
    (list || []).forEach(function (v) {
      if (isVisitCheck(v)) return;
      var p = reqProject(v);
      if (!p.visible) return;
      c.all++;
      REQ_FILTERS.forEach(function (f) { if (p.types.indexOf(f.id) > -1) c[f.id]++; });
    });
    return c;
  }
  function canHandleReq() {
    if (state.mode !== 'real' || !state.profile) return false;
    var r = state.profile.role;
    return r === 'branch_manager' || r === 'vice_branch_manager' || !!state.isAdmin;
  }
  function canDeleteReq(v) {
    if (state.mode !== 'real' || !state.profile) return true;
    return v.authorId === state.profile.id || state.profile.role === 'branch_manager' || !!state.isAdmin;
  }
  /* 수정 권한 (v27 #27767) — 본인 작성 행 또는 지점장·관리자 (DB RLS visit_logs_update_* 와 동일 범위) */
  function canEditVisit(v) {
    if (state.mode !== 'real' || !state.profile || !v) return false;
    return v.authorId === state.profile.id || state.profile.role === 'branch_manager' || !!state.isAdmin;
  }
  function reqBadgeButtonsHtml(c, action) {
    return REQ_FILTERS.map(function (f) {
      var on = action === 'set-req-filter' && state.reqFilter === f.id;
      return '<button type="button" class="req-fbtn rf-' + f.id + (on ? ' on' : '') + '" data-action="' + action + '" data-value="' + f.id + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
        '<span class="req-fbtn-ic">' + f.ic + '</span><span class="req-fbtn-lbl">' + f.label + '</span><b>' + c[f.id] + '</b></button>';
    }).join('');
  }
  function fmtRange(a, b) {
    return reqRangeLabel(a, b);
  }
  function shortMd(k) { var p = String(k || '').split('-'); return p.length === 3 ? Number(p[1]) + '/' + Number(p[2]) : ''; }
  function reqRangeLabel(start, end) {
    var a = shortMd(start), b = shortMd(end);
    if (a && b && b !== a) return a + '~' + b;
    return a || b || '';
  }
  function reqWhenLabel(m) {
    var rng = reqRangeLabel(m.start, m.end);
    if (!rng) return '';
    return rng + (m.time ? ' ' + m.time : '');
  }
  function reqLogHtml(v) {
    var p = reqProject(v);
    var m = p.model;
    var t = VISIT_TYPES[v.type] || VISIT_TYPES.visit;
    var d = new Date(v.ts);
    var legacyWhen = (d.getMonth() + 1) + '/' + d.getDate() + ' ' + hhmm(v.ts);
    var timeLbl = m.isV28 ? (reqWhenLabel(m) || legacyWhen) : legacyWhen;
    var st = v.requestStatus || 'received';
    var handle = canHandleReq();
    var badges = '';
    if (m.isV28) {
      badges = p.types.map(function (id) { var o = reqTypeOpt(id); return '<span class="badge ' + o.badge + '">' + esc(o.label) + '</span>'; }).join('');
    } else {
      badges = '<span class="badge ' + t.badge + '">' + esc(t.label) + '</span>';
    }
    var chips = [];
    /* v37: 🎓 교육 칩 = 참석 · 반응 · 교육자료/교육요청(교육 항목) — 값이 없으면 기존과 같이 '교육' */
    if (v.eduAttendees != null || v.eduMood || p.eduItems.length) {
      var eduParts = [];
      if (v.eduAttendees != null) eduParts.push('참석 ' + v.eduAttendees + '명');
      if (v.eduMood) eduParts.push('반응 ' + optLabel(EDU_MOODS, v.eduMood));
      if (v.eduAttendees == null && v.eduMood && !p.eduItems.length) eduParts.unshift('교육');
      if (p.eduItems.length) eduParts.push(p.eduItems.map(reqSupportLabel).join(' · '));
      chips.push('<span class="rc rc-edu">🎓 ' + esc(eduParts.join(' · ') || '교육') + '</span>');
    }
    if (p.absenceType) {
      var rng = reqRangeLabel(m.start, m.end);
      chips.push('<span class="rc rc-abs">✈️ ' + esc(optLabel(ABSENCE_TYPES, p.absenceType) + (rng ? ' ' + rng : '')) + '</span>');
    }
    /* 지원요청 — 비용 항목은 열람 권한이 있을 때만 (없으면 0개 → 칩 자체가 안 보인다) */
    if (p.visItems.length) {
      chips.push('<span class="rc rc-sup">📦 ' + esc(p.visItems.map(reqSupportLabel).join(' · ')) + '</span>');
    }
    if (v.hasNewActivity) {
      chips.push('<span class="rc rc-new">📈 신규 체결' + (v.agentNames ? ' · ' + esc(v.agentNames) : '') + '</span>');
    }

    var acts = '';
    if (canEditVisit(v)) acts += '<button type="button" class="req-act-btn" data-action="edit-visit" data-id="' + esc(v.id) + '" aria-label="요청 수정">수정</button>';
    if (canDeleteReq(v)) acts += '<button type="button" class="req-act-btn del" data-action="delete-visit" data-id="' + esc(v.id) + '" aria-label="요청 삭제">삭제</button>';
    var h = '<div class="req-item st-' + esc(st) + '" data-req-id="' + esc(v.id) + '">';
    h += '<div class="req-item-top"><span class="req-when">' + esc(timeLbl) + '</span>' +
      badges +
      (v.authorName ? '<span class="req-author">' + esc(v.authorName) + '</span>' : '') +
      (acts ? '<span class="req-row-acts">' + acts + '</span>' : '') +
      '</div>';
    h += '<b class="req-place">' + esc(v.place || '지사 미지정') + '</b>';
    if (chips.length) h += '<div class="req-chips">' + chips.join('') + '</div>';
    if (m.eduMemo) h += '<p class="req-memo req-memo-pre">🎓 ' + esc(m.eduMemo) + '</p>';
    if (m.otherMemo) h += '<p class="req-memo req-memo-pre">' + esc(m.otherMemo) + '</p>';
    if (p.showNote) h += '<p class="req-memo req-memo-pre">지원 메모 · ' + esc(m.supportNote) + '</p>';
    if (handle) {
      h += '<div class="req-status-row" role="group" aria-label="처리 상태">' + REQ_STATUS.map(function (s) {
        return '<button type="button" class="req-status-btn rst-' + s.id + (st === s.id ? ' on' : '') + '" data-action="set-req-status" data-id="' + esc(v.id) + '" data-status="' + s.id + '" aria-pressed="' + (st === s.id ? 'true' : 'false') + '">' + s.label + '</button>';
      }).join('') + '<span class="req-status-note">' + (v.handledAt ? esc(fmtKst(v.handledAt).slice(5)) + ' 처리' : '탭해서 상태 변경') + '</span></div>';
    } else {
      h += '<div class="req-status-row readonly"><span class="req-status-pill rst-' + esc(st) + '">' + esc(reqStatusLabel(st)) + '</span></div>';
    }
    h += '</div>';
    return h;
  }
  function newReqForm() {
    var today = dateKey(new Date());
    return {
      q: '', branchId: '',
      start: today, end: today, time: '',
      types: [],
      attendees: '', eduMemo: '', eduMood: '',
      absenceType: 'none',
      supportItems: [], supportNote: '',
      memo: '',
      newActivity: false, agentNames: ''
    };
  }
  /* 기존 visit_logs 행 → 요청일지 작성/수정 시트 초기값 (v28: 봉투가 있으면 그대로, v27 이하 행은 컬럼에서 변환) */
  function visitToReqForm(v) {
    var m = reqModel(v);
    var f = newReqForm();
    f.branchId = v.branchId || '';
    f.start = m.start || f.start;
    f.end = m.end || f.start;
    f.time = m.time || '';
    f.types = m.types.slice();
    f.attendees = (v.eduAttendees == null) ? '' : String(v.eduAttendees);
    f.eduMood = v.eduMood || '';            /* 구버전 반응값은 화면에 안 보이게 보존만 (수정 저장 시 유지) */
    f.eduMemo = m.eduMemo;
    f.absenceType = m.absenceType || 'none';
    f.supportItems = m.items.slice();
    f.supportNote = m.supportNote;
    f.memo = state.editingIsVisitCheck ? '' : m.otherMemo;
    f.newActivity = !!v.hasNewActivity;
    f.agentNames = v.agentNames || '';
    return f;
  }
  function openEditVisit(id) {
    var v = null;
    for (var i = 0; i < state.visits.length; i++) if (state.visits[i].id === id) { v = state.visits[i]; break; }
    if (!v) { toast('기록을 찾지 못했어요'); return; }
    if (!canEditVisit(v)) { toast('작성자 · 지점장 · 관리자만 수정할 수 있어요'); return; }
    state.editingId = v.id;
    state.editingIsVisitCheck = isVisitCheck(v);
    state.editingPlace = v.place || '';
    state.reqForm = visitToReqForm(v);
    state.reqForm.q = '';
    renderRequestSheet();
    openSheet(document.getElementById('agency-sheet'));
  }

  /* =====================================================================
     자료실 탭 (전원 공통)
     ===================================================================== */
  /* ---------- 자료실 월별 · 카테고리별 2열 갤러리 (2027-01-01 v22) ---------- */
  /* v29 #28145: 카테고리 칩 순서 — 전체 → 공지 → 소식지 → 나머지 */
  var RES_REAL_CATS = ['all', '공지', '소식지', '인수기준', '부록', '분류표', '매뉴얼', '가이드', '약관'];
  var RES_CAT_ICON = { '소식지': '📰', '인수기준': '📋', '부록': '📎', '분류표': '🗂️', '매뉴얼': '📘', '가이드': '🧭', '약관': '📄', '공지': '📢', '교안': '📚', '리플렛': '📑', '시상표': '🏆' };
  function resCatIcon(cat) { return RES_CAT_ICON[cat] || '📁'; }
  function driveFileId(url) {
    var m = String(url || '').match(/\/d\/([A-Za-z0-9_-]+)/);
    return m ? m[1] : '';
  }
  function driveSaveUrl(url) {
    var u = String(url || '');
    var id = driveFileId(u);
    if (!id) return '';
    if (u.indexOf('docs.google.com/spreadsheets') > -1) return 'https://docs.google.com/spreadsheets/d/' + id + '/export?format=xlsx';
    return 'https://drive.google.com/uc?export=download&id=' + id;
  }
  function resMonthOf(r) { return r && r.date ? String(r.date).slice(0, 7).replace('-', '.') : ''; }
  function resMonths() {
    var seen = {}, out = [];
    (state.resources || []).forEach(function (r) {
      var m = resMonthOf(r);
      if (m && !seen[m]) { seen[m] = 1; out.push(m); }
    });
    out.sort(function (a, b) { return b.localeCompare(a); });
    return out;
  }
  function defaultResMonth() {
    var months = resMonths();
    if (!months.length) return 'all';
    var now = new Date();
    var cur = now.getFullYear() + '.' + pad2(now.getMonth() + 1);
    if (months.indexOf(cur) > -1) return cur;        // 이번 달 자료가 있으면 이번 달
    return months[0];                                 // 이번 달 0건이면 데이터 있는 최신월
  }
  function ensureResMonth() {
    var months = resMonths();
    if (!state.resMonth) state.resMonth = defaultResMonth();
    else if (state.resMonth !== 'all' && months.indexOf(state.resMonth) < 0) state.resMonth = defaultResMonth();
  }

  /* =====================================================================
     🔎 최신 약관·담보 찾기 (v29 · 2027-01-01 #28006/#28015/#28024/#28084)
     Supabase public.term_pages 12,404쪽(약관 9건 · 상품 8개 · 플랜 9개) 원문 검색
       · sb.rpc('search_term_pages', { p_query, p_product, p_include_old, p_limit 1..200 })
       · sb.rpc('list_term_products') → '전체 상품' 드롭다운
       · PDF 열기: storage.from('nh-terms').createSignedUrl(path, 60) + '#page=N'
     ===================================================================== */
  var TERM_CHIPS = ['질병수술비', '상해수술비', '유사암', '주요치료비', '간병인', '납입면제'];
  var TERM_PAGE_LIMIT = 200;   // RPC p_limit 최대치 — 넘으면 상품별로 다시 불러 정확히 묶는다
  var TERM_ROW_TOP = 3;        // 그룹마다 처음 보이는 대표 쪽 수
  var termProductsPromise = null;
  var integTermState = { query: '', loading: false, rows: [], total: 0, error: '' };
  var integTermSeq = 0;
  var integTermTimer = null;

  function resetTermState() {
    if (PV && PV.open) pvForceClose();
    state.term = {
      query: '', product: '', includeOld: false,
      loading: false, error: '', result: null, seq: 0,
      products: null, productsLoading: false, productsError: '',
      expanded: {}
    };
    integTermState = { query: '', loading: false, rows: [], total: 0, error: '' };
    integTermSeq = (integTermSeq || 0) + 1;
    if (integTermTimer) { clearTimeout(integTermTimer); integTermTimer = null; }
  }

  function termNormalizeQuery(q) {
    return String(q == null ? '' : q).replace(/\s+/g, ' ').trim();
  }
  function termProductLabel(p) {
    return String((p && p.product_name) || '') + (p && p.plan_name ? ' (' + p.plan_name + ')' : '');
  }
  function termGroupName(g) {
    var n = String(g.productName || '').trim();
    if (g.planName) n += ' (' + g.planName + ')';
    return n || String(g.docTitle || '약관');
  }
  /* 검색어(띄어쓰기 토큰)를 원문 스니펫에서 <mark> 로 강조 — PDF 가 글자 사이에 넣은 공백도 건너뛰고 잡는다 */
  function termHighlight(text, query) {
    var s = String(text == null ? '' : text);
    var toks = String(query || '').trim().split(/\s+/).filter(function (x) { return x.length > 0; });
    if (!toks.length) return esc(s);
    toks.sort(function (a, b) { return b.length - a.length; });
    var pat = toks.map(function (tk) {
      return tk.split('').map(function (ch) { return ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('\\s*');
    }).join('|');
    var re;
    try { re = new RegExp(pat, 'gi'); } catch (e) { return esc(s); }
    var out = '', last = 0, n = 0, m;
    while (n < 40 && (m = re.exec(s))) {
      if (!m[0].length) { re.lastIndex += 1; continue; }
      if (m.index > last) out += esc(s.slice(last, m.index));
      out += '<mark>' + esc(m[0]) + '</mark>';
      last = m.index + m[0].length;
      n += 1;
    }
    out += esc(s.slice(last));
    return out;
  }

  function termProductOptionsHtml() {
    var cur = (state.term && state.term.product) || '';
    var opts = '<option value="">전체 상품</option>';
    ((state.term && state.term.products) || []).forEach(function (p) {
      var rid = String(p.resource_id || '');
      opts += '<option value="' + esc(rid) + '"' + (cur === rid ? ' selected' : '') + '>' + esc(termProductLabel(p)) + '</option>';
    });
    return opts;
  }

  /* 상품 목록(문서 9건) — 한 번만 불러오고, 드롭다운을 그 자리에서 채운다(화면 전체 재렌더 없이) */
  function ensureTermProducts() {
    var t = state.term;
    if (!t) return Promise.resolve([]);
    if (t.products) return Promise.resolve(t.products);
    if (termProductsPromise) return termProductsPromise;
    if (state.mode !== 'real' || !REAL || !REAL.listTermProducts) return Promise.resolve([]);
    t.productsLoading = true; t.productsError = '';
    termProductsPromise = REAL.listTermProducts().then(function (rows) {
      t.products = rows || [];
      t.productsLoading = false;
      termProductsPromise = null;
      var sel = document.getElementById('term-product');
      if (sel) sel.innerHTML = termProductOptionsHtml();
      return t.products;
    }).catch(function (err) {
      t.productsLoading = false;
      t.productsError = (err && err.message) || String(err);
      termProductsPromise = null;
      return [];
    });
    return termProductsPromise;
  }

  function termSearchCardHtml() {
    var t = state.term;
    var q = t.query || '';
    var h = '<section class="section term-sec" id="term-search-card">';
    h += '<div class="section-head term-head"><h2 class="section-title">최신 약관·담보 찾기</h2><span class="section-sub">약관 9건 · 12,404쪽 원문</span></div>';
    h += '<p class="term-lead">담보명을 넣으면 약관 원문에서 찾아 그 쪽으로 바로 엽니다.</p>';
    h += '<div class="term-row">' +
      '<div class="search-box term-box">' + ICONS.search +
        '<input id="term-q" type="search" placeholder="예: 질병수술비 — 전체 상품 원문" value="' + esc(q) + '" autocomplete="off" enterkeyhint="search" aria-label="약관·담보 검색">' +
        '<button type="button" class="term-x" id="term-x" data-action="term-clear" aria-label="검색어 지우기"' + (String(q).trim() ? '' : ' hidden') + '>×</button>' +
      '</div>' +
      '<button type="button" class="term-go" data-action="term-search">검색</button>' +
    '</div>';
    h += '<div class="term-opts">' +
      '<select id="term-product" class="term-select" aria-label="상품 선택">' + termProductOptionsHtml() + '</select>' +
      '<label class="term-chk" for="term-old"><input type="checkbox" id="term-old"' + (t.includeOld ? ' checked' : '') + '><span>이전판 포함</span></label>' +
    '</div>';
    h += '<div class="term-chips">' + TERM_CHIPS.map(function (c) {
      return '<button type="button" class="term-chip' + (termNormalizeQuery(q) === c ? ' on' : '') + '" data-action="term-chip" data-q="' + esc(c) + '">' + esc(c) + '</button>';
    }).join('') + '</div>';
    h += '<div id="term-result" class="term-result">' + termResultHtml() + '</div>';
    h += '</section>';
    return h;
  }

  function termHitHtml(r, query) {
    var pg = Number(r.page) || 0;
    return '<div class="term-hit">' +
      '<div class="term-hit-head">' +
        '<span class="term-pg">p.' + pg + '</span>' +
        '<span class="term-hcnt">' + (Number(r.hit) || 0) + '건</span>' +
        (r.versionTag && r.isCurrent === false ? '<span class="term-old-tag">이전판 ' + esc(r.versionTag) + '</span>' : '') +
        '<button type="button" class="term-pdf" data-action="term-pdf" data-path="' + esc(r.storagePath) + '" data-page="' + pg + '" data-q="' + esc(query || '') + '" aria-label="p.' + pg + ' 약관 PDF 앱에서 열기">PDF 열기 (p.' + pg + ')</button>' +
      '</div>' +
      '<p class="term-sn">' + termHighlight(r.snippet, query) + '</p>' +
    '</div>';
  }

  function termResultHtml() {
    var t = state.term;
    if (!t) return '';
    if (t.loading) return '<div class="term-loading">약관 12,404쪽 원문에서 찾는 중…</div>';
    if (t.error) return '<div class="term-error">약관 검색에 실패했어요.<br>' + esc(t.error) + '<br>잠시 후 다시 시도해 주세요.</div>';
    var r = t.result;
    if (!r) return '';
    var q = esc(r.query);
    var h = '<div class="term-res-head"><div class="term-res-title">‘' + q + '’ 검색 결과</div>' +
      '<button type="button" class="term-res-clear" data-action="term-clear">결과 지우기 ×</button></div>';
    if (!r.groups.length) {
      h += '<div class="term-empty">' + (r.product
        ? '선택한 상품 약관에는 ‘' + q + '’ 담보가 없습니다.<br>다른 상품이나 <b>전체 상품</b>으로 찾아보세요.'
        : '‘' + q + '’와 일치하는 약관 원문을 찾지 못했어요.<br>담보명을 짧게 줄여 다시 찾아보세요.') + '</div>';
      return h;
    }
    h += '<div class="term-sum"><b>' + r.groups.length + '개 상품</b> · ' + r.totalPages + '쪽 · ' + r.hits + '건' +
      (r.truncated ? ' <span>(상위 ' + TERM_PAGE_LIMIT + '쪽만 표시)</span>' : '') + '</div>';
    r.groups.forEach(function (g) {
      var open = !!t.expanded[g.rid];
      var rows = open ? g.rows : g.rows.slice(0, TERM_ROW_TOP);
      h += '<div class="term-group" data-rid="' + esc(g.rid) + '">' +
        '<div class="term-ghead"><b class="term-gname">' + esc(termGroupName(g)) + '</b>' +
          '<span class="term-gbadge">매칭 ' + g.pages + '쪽 · ' + g.hits + '건</span></div>' +
        '<div class="term-hits">' + rows.map(function (x) { return termHitHtml(x, r.query); }).join('') + '</div>';
      if (g.rows.length > TERM_ROW_TOP) {
        h += '<button type="button" class="term-more' + (open ? ' is-open' : '') + '" data-action="term-more" data-rid="' + esc(g.rid) + '" aria-expanded="' + (open ? 'true' : 'false') + '">' +
          (open ? '접기 ∧' : '다른 쪽 더 보기 ∨ <small>' + (g.rows.length - TERM_ROW_TOP) + '쪽 더</small>') + '</button>';
      }
      h += '</div>';
    });
    if (r.zeroDocs && r.zeroDocs.length) {
      h += '<div class="term-zero"><b>0건 상품</b> ' + r.zeroDocs.map(esc).join(' · ') + ' — 해당 담보가 없는 상품입니다</div>';
    }
    return h;
  }

  function renderTermResultBox() {
    var box = document.getElementById('term-result');
    if (box) box.innerHTML = termResultHtml();
  }

  function updateTermChipState() {
    var t = state.term;
    if (!t) return;
    var q = termNormalizeQuery(t.query);
    var chips = document.querySelectorAll('.term-chip');
    for (var i = 0; i < chips.length; i++) {
      if (chips[i].getAttribute('data-q') === q) chips[i].classList.add('on');
      else chips[i].classList.remove('on');
    }
    var x = document.getElementById('term-x');
    if (x) {
      if (String(t.query || '').trim()) x.removeAttribute('hidden');
      else x.setAttribute('hidden', '');
    }
  }

  function termClearAll() {
    var t = state.term;
    if (!t) return;
    t.seq += 1;
    t.query = ''; t.result = null; t.error = ''; t.loading = false; t.expanded = {};
    var inp = document.getElementById('term-q');
    if (inp) inp.value = '';
    updateTermChipState();
    renderTermResultBox();
  }

  /* RPC 결과 → 상품(문서)별 그룹 모델 */
  function buildTermResult(q, product, includeOld, rows, totalPages, truncated) {
    var map = {}, order = [];
    (rows || []).forEach(function (r) {
      var rid = String(r.resource_id || r.storage_path || 'doc');
      var g = map[rid];
      if (!g) {
        g = map[rid] = {
          rid: rid, productName: r.product_name || '', planName: r.plan_name || '', docTitle: r.doc_title || '',
          storagePath: r.storage_path || '', versionTag: r.version_tag || '', isCurrent: r.is_current !== false,
          rows: [], hits: 0, maxHit: 0, pages: 0
        };
        order.push(g);
      }
      var hc = Number(r.hit_count) || 0;
      g.rows.push({
        page: Number(r.page_no) || 0, hit: hc, snippet: r.snippet || '',
        storagePath: r.storage_path || g.storagePath, isCurrent: r.is_current !== false, versionTag: r.version_tag || ''
      });
      g.hits += hc;
      if (hc > g.maxHit) g.maxHit = hc;
    });
    var hits = 0;
    order.forEach(function (g) {
      g.rows.sort(function (a, b) { return (b.hit - a.hit) || (a.page - b.page); });
      g.pages = g.rows.length;
      hits += g.hits;
    });
    order.sort(function (a, b) { return (b.maxHit - a.maxHit) || termGroupName(a).localeCompare(termGroupName(b), 'ko'); });
    var zeroDocs = [];
    if (!product && !truncated && state.term.products && state.term.products.length) {
      var have = {};
      order.forEach(function (g) { have[g.rid] = 1; });
      state.term.products.forEach(function (p) {
        if (!have[String(p.resource_id || '')]) zeroDocs.push(termProductLabel(p));
      });
    }
    return {
      query: q, product: product, includeOld: includeOld, groups: order,
      totalPages: totalPages || 0, hits: hits, truncated: !!truncated, zeroDocs: zeroDocs
    };
  }

  function runTermSearch() {
    var t = state.term;
    if (!t) return;
    if (state.mode !== 'real') { toast('로그인 후 약관·담보를 검색할 수 있어요'); return; }
    var q = termNormalizeQuery(t.query);
    t.query = q;
    if (!q) { t.seq += 1; t.result = null; t.error = ''; t.loading = false; renderTermResultBox(); updateTermChipState(); return; }
    var seq = ++t.seq;
    var product = t.product || '';
    var includeOld = !!t.includeOld;
    t.loading = true; t.error = ''; t.expanded = {}; t.result = null;
    renderTermResultBox();
    updateTermChipState();
    ensureTermProducts();
    REAL.searchTermPages(q, { product: product || null, includeOld: includeOld, limit: TERM_PAGE_LIMIT }).then(function (rows) {
      rows = rows || [];
      if (seq !== t.seq) return null;
      var totalPages = rows.length ? (Number(rows[0].total_pages) || rows.length) : 0;
      if (totalPages <= rows.length) return { rows: rows, totalPages: totalPages, truncated: false };
      /* 매칭 쪽이 200을 넘는다(예: 유사암 763쪽) → 상품별로 다시 불러 정확히 묶고 건수도 합산 */
      return ensureTermProducts().then(function (prods) {
        if (seq !== t.seq) return null;
        var docs = (prods || []).slice();
        if (product) docs = docs.filter(function (p) { return String(p.resource_id || '') === product; });
        if (!docs.length) return { rows: rows, totalPages: totalPages, truncated: true };
        return Promise.all(docs.map(function (p) {
          return REAL.searchTermPages(q, { product: String(p.resource_id || ''), includeOld: includeOld, limit: TERM_PAGE_LIMIT })
            .then(function (rr) { return { rows: rr || [], fail: false }; })
            .catch(function () { return { rows: [], fail: true }; });
        })).then(function (parts) {
          if (seq !== t.seq) return null;
          var all = [], truncated = false;
          parts.forEach(function (pt) {
            if (pt.fail) { truncated = true; return; }
            var tp = pt.rows.length ? (Number(pt.rows[0].total_pages) || pt.rows.length) : 0;
            if (tp > pt.rows.length) truncated = true;
            pt.rows.forEach(function (r) { all.push(r); });
          });
          return { rows: all, totalPages: totalPages, truncated: truncated };
        });
      });
    }).then(function (got) {
      if (!got || seq !== t.seq) return;
      t.result = buildTermResult(q, product, includeOld, got.rows, got.totalPages, got.truncated);
      t.loading = false;
      renderTermResultBox();
    }).catch(function (err) {
      if (seq !== t.seq) return;
      t.loading = false;
      t.error = (err && err.message) || String(err);
      t.result = null;
      renderTermResultBox();
    });
  }

  /* 자료실 탭이 다시 그려진 뒤 — 검색어가 남아 있는데 결과가 아직 없으면 이어서 검색 */
  function termAfterRender() {
    if (state.mode !== 'real' || state.tab !== 'resources') return;
    var t = state.term;
    if (!t) return;
    var q = termNormalizeQuery(t.query);
    if (!q || t.loading) return;
    var r = t.result;
    if (r && r.query === q && r.product === (t.product || '') && r.includeOld === !!t.includeOld) return;
    runTermSearch();
  }

  /* =====================================================================
     📄 약관 PDF 인앱 쪽 뷰어 (v30 · 2027-01-01 #28253/#28283)
     · Supabase 비공개 버킷 nh-terms 의 원본 PDF 를 createSignedUrl(300초) 로 서명해
       PDF.js 3.11.174 (jsDelivr → 실패 시 unpkg) 로 그 쪽(page_no)을 <canvas> 에 렌더링한다.
     · Range 요청(PDFDataRangeTransport) 우선 → 실패하면 전체(ArrayBuffer) 로드로 자동 폴백.
     · 탭: 📄 원본 PDF(기본) | 📝 원문 글자(term_pages.content · 실패 시 PDF 글자 레이어) + 검색어 <mark>
     · 하단 바: ← 이전 쪽 · 쪽 입력 · 다음 쪽 → · −/+ 확대축소 · 원본 PDF 저장
     · 기존 오버레이/뒤로가기(popstate) 체계에 'pdf' 오버레이로 참여 → 안드로이드 뒤로가기는 뷰어만 닫는다.
     ===================================================================== */
  var PV_CDNS = [
    { base: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/' },
    { base: 'https://unpkg.com/pdfjs-dist@3.11.174/' }
  ];
  var PV_SIGN_TTL = 300;        /* 서명 URL 유효 초 (5분) — 만료 전 재서명 */
  var PV_ZOOM_MIN = 0.75, PV_ZOOM_MAX = 3, PV_ZOOM_STEP = 0.25;
  var PV = {
    open: false, path: '', page: 0, total: 0, versionTag: '',
    title: '', product: '',
    query: '', tab: 'pdf', zoom: 1,
    seq: 0, loading: false, error: '',
    shownPage: 0, shownZoom: 0, renderTask: null,
    doc: null, docPath: '', docPromise: null, forceFull: false,
    signUrl: '', signExp: 0, signPend: null,
    cdn: null, libPromise: null,
    text: '', textPg: 0, textSource: '', textLoading: false, textError: '', textMetaRow: null
  };
  var pvResizeTimer = null;

  function pvFmtNum(n) { return Number(n || 0).toLocaleString('en-US'); }

  /* ---------- PDF.js 로더 (CDN 2곳 순서 시도) ---------- */
  function pvLoadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src; s.async = true;
      s.onload = function () { resolve(); };
      s.onerror = function () { reject(new Error('PDF.js 스크립트를 불러오지 못했어요')); };
      document.head.appendChild(s);
    });
  }
  function pvLoadPdfJs() {
    if (window.pdfjsLib && PV.cdn) return Promise.resolve(window.pdfjsLib);
    if (PV.libPromise) return PV.libPromise;
    var i = 0;
    function tryNext() {
      if (i >= PV_CDNS.length) return Promise.reject(new Error('PDF.js를 불러오지 못했어요 · 네트워크를 확인해 주세요'));
      var cdn = PV_CDNS[i++];
      return pvLoadScript(cdn.base + 'build/pdf.min.js').then(function () {
        if (!window.pdfjsLib) throw new Error('pdfjsLib 없음');
        window.pdfjsLib.GlobalWorkerOptions.workerSrc = cdn.base + 'build/pdf.worker.min.js';
        PV.cdn = cdn;
        return window.pdfjsLib;
      }).catch(function () { PV.cdn = null; return tryNext(); });
    }
    PV.libPromise = tryNext().then(function (lib) { PV.libPromise = null; return lib; }, function (err) { PV.libPromise = null; throw err; });
    return PV.libPromise;
  }

  /* ---------- 서명 URL (300초 · 만료 15초 전 재발급) ---------- */
  function pvSignedUrl(force) {
    if (!force && PV.signUrl && PV.signExp > Date.now() + 15000) return Promise.resolve(PV.signUrl);
    if (!force && PV.signPend) return PV.signPend;
    PV.signUrl = ''; PV.signExp = 0;
    var pend = REAL.signResource(PV.path, resBucketForPath(PV.path), '', PV_SIGN_TTL).then(function (url) {
      if (PV.signPend === pend) { PV.signUrl = url; PV.signExp = Date.now() + (PV_SIGN_TTL - 15) * 1000; PV.signPend = null; }
      return url;
    }, function (err) {
      if (PV.signPend === pend) PV.signPend = null;
      throw err;
    });
    PV.signPend = pend;
    return pend;
  }

  /* Range 청크 하나 — 206 이 아니면 401/403 은 재서명 후 재시도 */
  function pvFetchRange(begin, end, attempt) {
    attempt = attempt || 0;
    return pvSignedUrl(attempt > 0).then(function (url) {
      return fetch(url, { headers: { Range: 'bytes=' + begin + '-' + (end - 1) }, cache: 'no-store' });
    }).then(function (res) {
      if (res.status === 206) return res.arrayBuffer();
      if ((res.status === 401 || res.status === 403) && attempt < 2) return pvFetchRange(begin, end, attempt + 1);
      throw new Error('Range 요청 실패 (' + res.status + ')');
    });
  }

  /* Range 우선 로드 — CORS 로 Accept-Ranges 가 안 보이면 PDF.js 기본 Range 감지가 꺼지므로
     HEAD 로 전체 크기만 받아 직접 PDFDataRangeTransport 를 돌린다. */
  function pvRangeDoc(lib, url, base) {
    return new Promise(function (resolve, reject) {
      var settled = false, aborted = false;
      function fail(err) {
        if (settled) return;
        settled = true; aborted = true;
        reject(err || new Error('Range 로드 실패'));
      }
      fetch(url, { method: 'HEAD', cache: 'no-store' }).then(function (res) {
        if (!res.ok) throw new Error('HEAD ' + res.status);
        var len = parseInt(res.headers.get('content-length') || '', 10);
        if (!len || len < 1024) throw new Error('PDF 크기를 읽지 못했어요');
        var transport = new lib.PDFDataRangeTransport(len, new Uint8Array(0));
        transport.requestDataRange = function (begin, end) {
          pvFetchRange(begin, end, 0).then(function (buf) {
            if (aborted) return;
            transport.onDataRange(begin, new Uint8Array(buf));
          }).catch(fail);
        };
        transport.abort = function () { aborted = true; };
        var task = lib.getDocument({
          range: transport,
          cMapUrl: base + 'cmaps/', cMapPacked: true, standardFontDataUrl: base + 'standard_fonts/',
          rangeChunkSize: 65536, disableAutoFetch: true, disableStream: true, verbosity: 0
        });
        task.promise.then(function (doc) {
          if (settled) { try { doc.destroy(); } catch (e) { /* 무시 */ } return; }
          settled = true;
          resolve(doc);
        }, fail);
      }).catch(fail);
    });
  }

  /* 폴백 — 서명 URL 로 전체 PDF(ArrayBuffer)를 받아 연다 */
  function pvFullDoc(lib, base) {
    return pvSignedUrl(true).then(function (url) {
      return fetch(url, { cache: 'no-store' });
    }).then(function (res) {
      if (!res.ok) throw new Error('PDF ' + res.status);
      return res.arrayBuffer();
    }).then(function (buf) {
      return lib.getDocument({
        data: new Uint8Array(buf),
        cMapUrl: base + 'cmaps/', cMapPacked: true, standardFontDataUrl: base + 'standard_fonts/',
        disableAutoFetch: true, disableStream: true, verbosity: 0
      }).promise;
    });
  }

  function pvDestroyDoc() {
    if (PV.renderTask) { try { PV.renderTask.cancel(); } catch (e) { /* 무시 */ } PV.renderTask = null; }
    var d = PV.doc;
    PV.doc = null; PV.docPath = ''; PV.docPromise = null;
    PV.shownPage = 0; PV.shownZoom = 0;
    if (d && d.destroy) { try { d.destroy(); } catch (e) { /* 무시 */ } }
  }
  function pvEnsureDoc() {
    if (PV.doc && PV.docPath === PV.path) return Promise.resolve(PV.doc);
    if (PV.docPromise && PV.docPath === PV.path) return PV.docPromise;
    var path = PV.path;
    PV.docPath = path;
    var chain = pvLoadPdfJs().then(function (lib) {
      var base = PV.cdn.base;
      if (!PV.forceFull) {
        return pvSignedUrl(false).then(function (url) {
          return pvRangeDoc(lib, url, base);
        }).catch(function () {
          PV.forceFull = true;              /* Range 실패 → 전체 로드로 자동 폴백 */
          return pvFullDoc(lib, base);
        });
      }
      return pvFullDoc(lib, base);
    }).then(function (doc) {
      if (PV.path !== path) { try { doc.destroy(); } catch (e) { /* 무시 */ } throw new Error('closed'); }
      PV.doc = doc; PV.docPromise = null;
      /* v37: 약관 메타(list_term_products)에 없는 자료실 PDF 도 쪽수는 원본 PDF 에서 바로 읽는다 */
      if (doc && doc.numPages) { PV.total = doc.numPages; pvUpdateHead(); pvUpdateBar(); }
      return doc;
    }, function (err) {
      if (PV.docPath === path) { PV.docPromise = null; PV.docPath = ''; }
      throw err;
    });
    PV.docPromise = chain;
    return chain;
  }

  /* ---------- 뷰어 껍데기 ---------- */
  function pvShellHtml() {
    return '<div class="pv-panel">' +
      '<header class="pv-head">' +
        '<button type="button" class="pv-back" data-action="nav-back" aria-label="이전으로" title="이전으로">' + ICONS.arrowL + '</button>' +
        '<div class="pv-title-wrap">' +
          '<b class="pv-title" id="pv-title">약관</b>' +
          '<span class="pv-pageinfo" id="pv-pageinfo">p.1</span>' +
        '</div>' +
        '<button type="button" class="pv-close" data-action="pv-close" aria-label="닫기">×</button>' +
      '</header>' +
      '<div class="pv-tabs" role="tablist" aria-label="보기 방식">' +
        '<button type="button" class="pv-tab on" role="tab" id="pv-tab-pdf" data-action="pv-tab" data-tab="pdf" aria-selected="true">📄 원본 PDF</button>' +
        '<button type="button" class="pv-tab" role="tab" id="pv-tab-text" data-action="pv-tab" data-tab="text" aria-selected="false">📝 원문 글자</button>' +
      '</div>' +
      '<div class="pv-body">' +
        '<div class="pv-pane pv-pane-pdf" id="pv-pane-pdf">' +
          '<div class="pv-stage" id="pv-stage"><canvas id="pv-canvas" aria-label="약관 원본 PDF 쪽"></canvas></div>' +
          '<div class="pv-overlay" id="pv-overlay"><div class="pv-spin" aria-hidden="true"></div><div class="pv-ov-text" id="pv-ov-text">원본 PDF 불러오는 중…</div>' +
            '<button type="button" class="pv-retry" id="pv-retry" data-action="pv-retry" hidden>다시 시도</button></div>' +
        '</div>' +
        '<div class="pv-pane pv-pane-text" id="pv-pane-text" hidden>' +
          '<div class="pv-text-meta" id="pv-text-meta"></div>' +
          '<div class="pv-text" id="pv-text"></div>' +
        '</div>' +
      '</div>' +
      '<footer class="pv-bar">' +
        '<div class="pv-nav">' +
          '<button type="button" class="pv-btn" id="pv-prev" data-action="pv-prev">← 이전 쪽</button>' +
          '<label class="pv-pagebox"><input id="pv-page-input" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="5" autocomplete="off" aria-label="쪽 번호 입력"><span class="pv-pageof" id="pv-pageof"></span></label>' +
          '<button type="button" class="pv-btn" id="pv-next" data-action="pv-next">다음 쪽 →</button>' +
        '</div>' +
        '<div class="pv-tools">' +
          '<div class="pv-zoom" role="group" aria-label="확대 축소">' +
            '<button type="button" class="pv-zbtn" data-action="pv-zoom" data-dir="-1" aria-label="축소 (-)">−</button>' +
            '<span class="pv-zval" id="pv-zval">100%</span>' +
            '<button type="button" class="pv-zbtn" data-action="pv-zoom" data-dir="1" aria-label="확대 (+)">+</button>' +
          '</div>' +
          '<button type="button" class="pv-save" id="pv-save" data-action="pv-save">원본 PDF 저장</button>' +
        '</div>' +
      '</footer>' +
    '</div>';
  }

  function pvUpdateHead() {
    var t = document.getElementById('pv-title');
    if (t) t.textContent = PV.title || PV.product || '자료실 문서';
    var pi = document.getElementById('pv-pageinfo');
    if (pi) pi.textContent = 'p.' + pvFmtNum(PV.page) + (PV.total ? ' / ' + pvFmtNum(PV.total) : '');
  }
  function pvUpdateBar() {
    var inp = document.getElementById('pv-page-input');
    if (inp && document.activeElement !== inp) inp.value = String(PV.page || '');
    var of = document.getElementById('pv-pageof');
    if (of) of.textContent = PV.total ? '/ ' + pvFmtNum(PV.total) : '';
    var prev = document.getElementById('pv-prev');
    if (prev) prev.disabled = PV.page <= 1;
    var next = document.getElementById('pv-next');
    if (next) next.disabled = !!PV.total && PV.page >= PV.total;
    var z = document.getElementById('pv-zval');
    if (z) z.textContent = Math.round(PV.zoom * 100) + '%';
  }
  function pvUpdateTabs() {
    var pdf = document.getElementById('pv-tab-pdf'), txt = document.getElementById('pv-tab-text');
    if (pdf) { pdf.classList.toggle('on', PV.tab === 'pdf'); pdf.setAttribute('aria-selected', PV.tab === 'pdf' ? 'true' : 'false'); }
    if (txt) { txt.classList.toggle('on', PV.tab === 'text'); txt.setAttribute('aria-selected', PV.tab === 'text' ? 'true' : 'false'); }
    var pp = document.getElementById('pv-pane-pdf'), pt = document.getElementById('pv-pane-text');
    if (pp) { if (PV.tab === 'pdf') pp.removeAttribute('hidden'); else pp.setAttribute('hidden', ''); }
    if (pt) { if (PV.tab === 'text') pt.removeAttribute('hidden'); else pt.setAttribute('hidden', ''); }
  }
  function pvSetOverlay(kind, text) {
    var ov = document.getElementById('pv-overlay');
    if (!ov) return;
    if (kind === 'hide') { ov.classList.remove('on'); return; }
    ov.classList.add('on');
    var spin = ov.querySelector('.pv-spin');
    var tx = document.getElementById('pv-ov-text');
    var rt = document.getElementById('pv-retry');
    if (spin) spin.style.display = kind === 'loading' ? '' : 'none';
    if (tx) tx.innerHTML = text || '';
    if (rt) { if (kind === 'error') rt.removeAttribute('hidden'); else rt.setAttribute('hidden', ''); }
  }

  /* ---------- 문서 메타(쪽수 · 상품명) — list_term_products 로 보완 ---------- */
  function pvApplyMetaRow(row) {
    if (!row || !PV.open) return;
    if (row.storage_path && row.storage_path !== PV.path) return;
    PV.total = Number(row.page_count) || 0;
    PV.product = termProductLabel({ product_name: row.product_name, plan_name: row.plan_name });
    PV.title = PV.product || row.doc_title || PV.title || '약관';
    PV.versionTag = row.version_tag || '';
    if (PV.total && PV.page > PV.total) PV.page = PV.total;
    pvUpdateHead();
    pvUpdateBar();
  }
  function pvEnsureMeta() {
    var path = PV.path;
    if (state.term && state.term.products && state.term.products.length) {
      state.term.products.forEach(function (p) { if (p && p.storage_path === path) pvApplyMetaRow(p); });
    }
    if (PV.total) return;
    if (typeof ensureTermProducts !== 'function') return;
    ensureTermProducts().then(function (list) {
      if (!PV.open || PV.path !== path) return;
      (list || []).forEach(function (p) { if (p && p.storage_path === path) pvApplyMetaRow(p); });
    }).catch(function () { /* 쪽수 없이도 쪽 이동은 그대로 */ });
  }

  /* ---------- PDF 쪽 렌더링 ---------- */
  function pvDrawPage(page, seq, pg) {
    if (PV.renderTask) { try { PV.renderTask.cancel(); } catch (e) { /* 무시 */ } PV.renderTask = null; }
    var pane = document.getElementById('pv-pane-pdf');
    var canvas = document.getElementById('pv-canvas');
    if (!pane || !canvas) return Promise.reject(new Error('뷰어 화면이 없어요'));
    var paneW = pane.clientWidth || window.innerWidth || 390;
    var base = page.getViewport({ scale: 1 });
    var fit = Math.max(100, paneW - 16) / base.width;      /* 폭 맞춤 배율 (zoom 100%) */
    var cssScale = fit * PV.zoom;
    var vpCss = page.getViewport({ scale: cssScale });
    var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    var vp = page.getViewport({ scale: cssScale * dpr });
    canvas.width = Math.max(1, Math.floor(vp.width));
    canvas.height = Math.max(1, Math.floor(vp.height));
    canvas.style.width = Math.floor(vpCss.width) + 'px';
    canvas.style.height = Math.floor(vpCss.height) + 'px';
    var ctx = canvas.getContext('2d');
    ctx.save();
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.restore();
    var task = page.render({ canvasContext: ctx, viewport: vp, intent: 'display' });
    PV.renderTask = task;
    return task.promise.then(function () {
      if (PV.renderTask === task) PV.renderTask = null;
      if (seq === PV.seq) { PV.shownPage = pg; PV.shownZoom = PV.zoom; }
    }, function (err) {
      if (PV.renderTask === task) PV.renderTask = null;
      throw err;
    });
  }

  function pvPdfView(seq, pg, silent) {
    var hasShown = !!(PV.doc && PV.docPath === PV.path && PV.shownPage === pg && PV.shownZoom === PV.zoom);
    PV.loading = true; PV.error = '';
    if (!silent && !hasShown) pvSetOverlay('loading', '원본 PDF 불러오는 중… <b>p.' + pvFmtNum(pg) + '</b>');
    pvEnsureDoc().then(function (doc) {
      if (seq !== PV.seq || !PV.open || PV.tab !== 'pdf' || PV.page !== pg) return null;
      return doc.getPage(pg).then(function (page) {
        if (seq !== PV.seq || !PV.open || PV.tab !== 'pdf' || PV.page !== pg) return null;
        return pvDrawPage(page, seq, pg).then(function () { return true; });
      });
    }).then(function (ok) {
      if (!ok || seq !== PV.seq || !PV.open || PV.tab !== 'pdf' || PV.page !== pg) return;
      PV.loading = false;
      pvSetOverlay('hide');
    }).catch(function (err) {
      if (seq !== PV.seq || !PV.open || PV.tab !== 'pdf' || PV.page !== pg) return;
      if (err && (err.name === 'RenderingCancelledException' || err.message === 'closed')) return;
      /* Range 로 연 문서가 뒤에서 깨졌으면 전체 로드로 한 번만 다시 시도 */
      if (!PV.forceFull && PV.doc) {
        PV.forceFull = true;
        pvDestroyDoc();
        pvRenderCurrent();
        return;
      }
      PV.loading = false;
      PV.error = (err && err.message) || String(err);
      pvSetOverlay('error', '원본 PDF를 열지 못했어요.<br><small>' + esc(PV.error) + '</small>');
    });
  }

  /* ---------- 📝 원문 글자 탭 ---------- */
  function pvPdfText(pg) {
    return pvEnsureDoc().then(function (doc) { return doc.getPage(pg); }).then(function (page) {
      return page.getTextContent();
    }).then(function (tc) {
      var lines = [], lastY = null, cur = null;
      (tc.items || []).forEach(function (it) {
        if (!it.str) return;
        var y = it.transform ? it.transform[5] : 0;
        var x = it.transform ? it.transform[4] : 0;
        if (lastY === null || Math.abs(y - lastY) > 3) { cur = { y: y, items: [] }; lines.push(cur); lastY = y; }
        cur.items.push({ x: x, str: it.str });
      });
      lines.sort(function (a, b) { return b.y - a.y; });
      return lines.map(function (ln) {
        ln.items.sort(function (a, b) { return a.x - b.x; });
        return ln.items.map(function (i) { return i.str; }).join('').replace(/\s+/g, ' ').trim();
      }).filter(function (s) { return s.length > 0; }).join('\n');
    });
  }
  function pvCountMarks(html) {
    var m = String(html || '').match(/<mark>/g);
    return m ? m.length : 0;
  }
  function pvTextView(seq, pg) {
    if (PV.textPg === pg && PV.textSource && !PV.textError) {
      PV.textLoading = false;
      pvRenderTextPane();
      return;
    }
    PV.textLoading = true; PV.textError = ''; PV.text = ''; PV.textMetaRow = null; PV.textPg = 0; PV.textSource = '';
    pvRenderTextPane();
    REAL.fetchTermPage(PV.path, pg).then(function (row) {
      if (seq !== PV.seq || PV.tab !== 'text' || PV.page !== pg) return null;
      if (row) return { source: row.content ? 'db' : 'empty', content: row.content || '', meta: row };
      return pvPdfText(pg).then(function (txt) { return { source: txt ? 'pdf' : 'empty', content: txt || '', meta: null }; });
    }).then(function (got) {
      if (!got || seq !== PV.seq || PV.tab !== 'text' || PV.page !== pg) return;
      PV.textLoading = false;
      PV.textSource = got.source; PV.text = got.content; PV.textPg = pg; PV.textMetaRow = got.meta;
      pvRenderTextPane();
    }).catch(function () {
      /* DB(term_pages) 조회 실패 → 원본 PDF 글자 레이어로 폴백 */
      pvPdfText(pg).then(function (txt) {
        if (seq !== PV.seq || PV.tab !== 'text' || PV.page !== pg) return;
        PV.textLoading = false; PV.textSource = txt ? 'pdf' : 'empty'; PV.text = txt || ''; PV.textPg = pg; PV.textMetaRow = null;
        pvRenderTextPane();
      }).catch(function (err2) {
        if (seq !== PV.seq || PV.tab !== 'text' || PV.page !== pg) return;
        PV.textLoading = false; PV.textError = (err2 && err2.message) || String(err2); PV.textSource = ''; PV.textPg = 0;
        pvRenderTextPane();
      });
    });
  }
  function pvRenderTextPane() {
    var meta = document.getElementById('pv-text-meta');
    var box = document.getElementById('pv-text');
    if (!meta || !box) return;
    var head = '<span class="pv-tm-pg">p.' + pvFmtNum(PV.page) + '</span><span class="pv-tm-k">원문 글자</span>';
    if (PV.textLoading) {
      meta.innerHTML = head + '<span class="pv-tm-load">불러오는 중…</span>';
      box.innerHTML = '<div class="pv-text-empty">이 쪽 원문을 불러오는 중…</div>';
      return;
    }
    if (PV.textError) {
      meta.innerHTML = head;
      box.innerHTML = '<div class="pv-text-empty">원문 글자를 불러오지 못했어요.<br>' + esc(PV.textError) + '</div>';
      return;
    }
    if (PV.textSource === 'pdf') head += '<span class="pv-tm-src">PDF 글자 레이어</span>';
    else if (PV.textSource === 'db') head += '<span class="pv-tm-src">약관 원문</span>';
    if (PV.versionTag) head += '<span class="pv-tm-ver">' + esc(PV.versionTag) + '</span>';
    if (PV.textSource === 'empty' || !PV.text) {
      meta.innerHTML = head;
      box.innerHTML = '<div class="pv-text-empty">이 쪽은 글자 레이어가 없어요(표지·간지 등).<br>「📄 원본 PDF」 탭에서 확인해 주세요.</div>';
      return;
    }
    var html = termHighlight(PV.text, PV.query);
    var n = PV.query ? pvCountMarks(html) : 0;
    if (n) head += '<span class="pv-tm-hit">‘' + esc(PV.query) + '’ <b>' + n + '</b>건</span>';
    meta.innerHTML = head;
    box.innerHTML = html;
  }

  /* ---------- 탭 · 쪽 이동 · 확대 ---------- */
  function pvRenderCurrent(silent) {
    if (!PV.open) return;
    var seq = ++PV.seq;
    var pg = PV.page;
    if (PV.tab === 'pdf') pvPdfView(seq, pg, !!silent);
    else pvTextView(seq, pg);
  }
  function pvSetTab(tab) {
    if (tab !== 'pdf' && tab !== 'text') return;
    if (PV.tab === tab) return;
    PV.tab = tab;
    pvUpdateTabs();
    pvRenderCurrent();
  }
  function pvGoPage(pg) {
    pg = Math.floor(Number(pg) || 0);
    if (pg < 1) pg = 1;
    if (PV.total && pg > PV.total) pg = PV.total;
    PV.page = pg;
    pvUpdateHead();
    pvUpdateBar();
    var pane = document.getElementById('pv-pane-pdf');
    if (pane) { pane.scrollTop = 0; pane.scrollLeft = 0; }
    var tpan = document.getElementById('pv-pane-text');
    if (tpan) tpan.scrollTop = 0;
    pvRenderCurrent();
  }
  function pvStepPage(dir) {
    var pg = PV.page + dir;
    if (pg < 1) return;
    if (PV.total && pg > PV.total) return;
    pvGoPage(pg);
  }
  function pvCommitPageInput() {
    var inp = document.getElementById('pv-page-input');
    if (!inp) return;
    var digits = String(inp.value || '').replace(/[^0-9]/g, '');
    var n = Number(digits);
    if (!digits || !n) { inp.value = String(PV.page); return; }
    if (PV.total && n > PV.total) { n = PV.total; }
    if (n === PV.page) { inp.value = String(PV.page); return; }
    pvGoPage(n);
    try { inp.blur(); } catch (e) { /* 무시 */ }
    inp.value = String(PV.page);
  }
  function pvZoom(dir) {
    if (!dir) return;
    var z = PV.zoom + (dir > 0 ? PV_ZOOM_STEP : -PV_ZOOM_STEP);
    z = Math.round(z * 100) / 100;
    if (z < PV_ZOOM_MIN) z = PV_ZOOM_MIN;
    if (z > PV_ZOOM_MAX) z = PV_ZOOM_MAX;
    if (z === PV.zoom) return;
    PV.zoom = z;
    pvUpdateBar();
    if (PV.tab !== 'pdf') { PV.tab = 'pdf'; pvUpdateTabs(); }
    pvRenderCurrent(true);
  }

  /* ---------- 원본 PDF 저장 (300초 서명 URL · attachment 다운로드) ---------- */
  function pvSavePdf() {
    if (!PV.path) return;
    if (state.mode !== 'real') { toast('로그인 후 약관을 저장할 수 있어요'); return; }
    var dlName = termDownloadName(PV.path);
    toast('원본 PDF 서명 링크 발급 중…');
    REAL.signResource(PV.path, resBucketForPath(PV.path), dlName, PV_SIGN_TTL).then(function (url) {
      triggerDownload(url, dlName);
      toast('원본 PDF 저장을 시작했어요');
    }).catch(function (err) {
      toast('원본 PDF를 저장하지 못했어요: ' + ((err && err.message) || err));
    });
  }

  /* ---------- 열기 · 닫기 ---------- */
  function openPdfViewer(path, pageNo, query) {
    if (!path) return;
    if (state.mode !== 'real') { toast('로그인 후 문서를 열 수 있어요'); return; }
    var pg = Math.max(1, Math.floor(Number(pageNo) || 0) || 1);
    pvDestroyDoc();
    PV.forceFull = false;
    PV.open = true;
    PV.path = String(path);
    PV.page = pg;
    PV.total = 0; PV.versionTag = '';
    PV.title = ''; PV.product = '';
    /* v37: 약관이 아닌 PDF(자료실 가이드·매뉴얼·인수기준)도 열 수 있다 — 제목은 자료 제목으로 시작 */
    var info0 = termInfo(PV.path);
    if (info0 && info0.title) PV.title = info0.title;
    PV.query = termNormalizeQuery(query == null ? '' : query);
    PV.tab = 'pdf';
    PV.zoom = 1;
    PV.seq += 1;
    PV.loading = true; PV.error = '';
    PV.text = ''; PV.textPg = 0; PV.textSource = ''; PV.textError = ''; PV.textLoading = false; PV.textMetaRow = null;
    PV.signUrl = ''; PV.signExp = 0; PV.signPend = null;
    PV.shownPage = 0; PV.shownZoom = 0;

    var el = document.getElementById('pdf-viewer');
    if (!el) return;
    el.innerHTML = pvShellHtml();
    el.classList.add('open');
    el.setAttribute('aria-hidden', 'false');
    document.body.classList.add('sheet-open');
    scheduleHistorySync();
    pvUpdateTabs();
    pvUpdateHead();
    pvUpdateBar();
    pvEnsureMeta();
    pvRenderCurrent();
  }
  function pvHideDom() {
    var el = document.getElementById('pdf-viewer');
    if (el) { el.classList.remove('open'); el.setAttribute('aria-hidden', 'true'); el.innerHTML = ''; }
  }
  function pvClose() {
    if (!PV.open) return;
    PV.open = false;
    PV.seq += 1;
    pvDestroyDoc();
    pvHideDom();
    if (!document.querySelector('.sheet.open') && !document.getElementById('modal-backdrop').classList.contains('open')) {
      document.body.classList.remove('sheet-open');
    }
    scheduleHistorySync();
  }
  /* 오버레이 정리(popstate·로그아웃)용 — history 를 건드리지 않고 뷰어만 닫는다 */
  function pvForceClose() {
    if (!PV.open) return;
    PV.open = false;
    PV.seq += 1;
    pvDestroyDoc();
    pvHideDom();
    document.body.classList.remove('sheet-open');
  }

  window.addEventListener('resize', function () {
    if (!PV.open || PV.tab !== 'pdf') return;
    clearTimeout(pvResizeTimer);
    pvResizeTimer = setTimeout(function () {
      if (PV.open && PV.tab === 'pdf') pvRenderCurrent(true);
    }, 220);
  });

  /* 홈 🔍 통합 검색 '자료실에서 전체 보기 →' — 자료실 탭 최상단 카드에서 이어서 검색 */
  function openTermFromInteg(q) {
    var qq = termNormalizeQuery(q);
    closeSheets();
    var t = state.term;
    t.seq += 1; t.query = qq; t.product = ''; t.includeOld = false;
    t.result = null; t.error = ''; t.loading = false; t.expanded = {};
    if (state.tab === 'resources') {
      renderMain();
    } else {
      state.tab = 'resources';
      renderNav();
      renderMain(true);
      scheduleHistorySync();
    }
    setTimeout(function () {
      var card = document.getElementById('term-search-card');
      if (!card) return;
      var hdr = document.getElementById('app-header');
      var offset = (hdr ? hdr.getBoundingClientRect().height : 0) + 8;   /* 고정 헤더에 카드 제목이 가리지 않게 */
      var y = card.getBoundingClientRect().top + (window.pageYOffset || 0) - offset;
      try { window.scrollTo(0, Math.max(0, y)); } catch (e) { /* 무시 */ }
    }, 160);
  }

  /* ---------- 홈 🔍 통합 검색 안의 '📄 약관·담보 검색 결과' (2글자 이상 · 상위 5건 미리보기) ---------- */
  function scheduleIntegTermSearch() {
    clearTimeout(integTermTimer);
    var q = termNormalizeQuery(state.integQuery);
    if (state.mode !== 'real') { integTermState = { query: q, loading: false, rows: [], total: 0, error: '' }; renderIntegTerm(q); return; }
    if (q.length < 2) { integTermSeq += 1; integTermState = { query: q, loading: false, rows: [], total: 0, error: '' }; renderIntegTerm(q); return; }
    var seq = ++integTermSeq;
    integTermState = { query: q, loading: true, rows: [], total: 0, error: '' };
    renderIntegTerm(q);
    integTermTimer = setTimeout(function () {
      REAL.searchTermPages(q, { limit: 5 }).then(function (rows) {
        if (seq !== integTermSeq) return;
        rows = rows || [];
        integTermState = { query: q, loading: false, rows: rows, total: rows.length ? (Number(rows[0].total_pages) || rows.length) : 0, error: '' };
        renderIntegTerm(q);
      }).catch(function (err) {
        if (seq !== integTermSeq) return;
        integTermState = { query: q, loading: false, rows: [], total: 0, error: (err && err.message) || String(err) };
        renderIntegTerm(q);
      });
    }, 320);
  }
  function renderIntegTerm(q) {
    var el = document.getElementById('integ-term');
    if (!el) return;
    var qq = termNormalizeQuery(q);
    if (qq.length < 2) { el.innerHTML = ''; return; }
    var s = integTermState;
    var mine = s && s.query === qq;
    var h = '<div class="integ-block integ-term-block">';
    if (mine && s.loading) {
      h += '<div class="integ-head"><b>📄 약관·담보 검색 결과</b><span>찾는 중…</span></div>' +
        '<div class="term-iempty">약관 12,404쪽 원문에서 찾는 중…</div>';
    } else if (mine && s.error) {
      h += '<div class="integ-head"><b>📄 약관·담보 검색 결과</b><span>오류</span></div>' +
        '<div class="term-iempty">약관 검색에 실패했어요. 잠시 후 다시 시도해 주세요.</div>';
    } else if (mine && s.rows && s.rows.length) {
      h += '<div class="integ-head"><b>📄 약관·담보 검색 결과</b><span>' + s.total + '쪽</span>' +
        '<button type="button" class="mini-link" data-action="term-open-from-integ" data-q="' + esc(qq) + '">자료실에서 전체 보기 →</button></div>';
      h += s.rows.slice(0, 5).map(function (r) {
        var pg = Number(r.page_no) || 0;
        return '<button type="button" class="integ-row term-irow" data-action="term-pdf" data-path="' + esc(r.storage_path) + '" data-page="' + pg + '" data-q="' + esc(qq) + '">' +
          '<span class="ir-ic">📄</span>' +
          '<span class="ir-main"><b>' + esc(termProductLabel({ product_name: r.product_name, plan_name: r.plan_name })) + ' · p.' + pg + ' · ' + (Number(r.hit_count) || 0) + '건</b>' +
          '<span class="term-isn">' + termHighlight(r.snippet, qq) + '</span></span></button>';
      }).join('');
    } else if (mine) {
      h += '<div class="integ-head"><b>📄 약관·담보 검색 결과</b><span>0쪽</span>' +
        '<button type="button" class="mini-link" data-action="term-open-from-integ" data-q="' + esc(qq) + '">자료실에서 전체 보기 →</button></div>' +
        '<div class="term-iempty">‘' + esc(qq) + '’와 일치하는 약관 원문이 없어요.</div>';
    } else {
      h += '<div class="integ-head"><b>📄 약관·담보 검색 결과</b><span>찾는 중…</span></div>';
    }
    h += '</div>';
    el.innerHTML = h;
  }

  /* ---------- 본사앱(GA Share Box) 바로가기 링크 (v37 · 해인님 #29645) ----------
     자료실 맨 위 · 최신 약관·담보 찾기 카드 바로 위에 놓는 컴팩트 외부 링크 (새 창) */
  var HQ_APP_URL = 'https://share.nhga.today';
  function hqAppLinkHtml() {
    return '<a class="hq-link" href="' + HQ_APP_URL + '" target="_blank" rel="noopener noreferrer" aria-label="본사앱 GA Share Box 바로가기 — 새 창으로 열기">' +
      '<span class="hq-link-ico" aria-hidden="true">🏢</span>' +
      '<span class="hq-link-txt"><b>본사앱 (GA Share Box)</b><small>본사 자료 · 프로모션 · 문서 공유</small></span>' +
      '<span class="hq-link-go">바로가기 <span aria-hidden="true">↗</span></span>' +
    '</a>';
  }

  function viewResources() {
    var isReal = state.mode === 'real';
    var h = pageHead('자료실', isReal ? '주요상품 라인업 · 약관 · 인수기준 · 분류표 · 매뉴얼 · 가이드 · 공지' : '교안 · 약관 · 리플렛 · 소식지 · 시상표 검색');
    if (isReal) {
      ensureTermProducts();
      h += hqAppLinkHtml();
      h += termSearchCardHtml();
    }
    h += calcCtaHtml();
    if (isReal) {
      h += kcdCtaHtml();
      h += productsCardHtml();
      h += awardQuickHtml();
      ensureResMonth();
      var months = resMonths();
      h += '<div class="res-gallery-head"><span class="res-gallery-title">자료실 갤러리</span><span class="res-gallery-sub">월별 · 카테고리별</span></div>';
      h += '<div class="res-months" id="res-months" role="tablist" aria-label="월별 자료">' +
        [['all', '전체']].concat(months.map(function (m) { return [m, m]; })).map(function (x) {
          var on = state.resMonth === x[0];
          return '<button type="button" class="res-month' + (on ? ' on' : '') + '" role="tab" aria-selected="' + (on ? 'true' : 'false') + '" data-action="set-res-month" data-value="' + esc(x[0]) + '">' + esc(x[1]) + '</button>';
        }).join('') + '</div>';
      h += '<div class="search-box res-search-box">' + ICONS.search +
        '<input id="res-search" type="search" placeholder="제목 · 요약 · 태그 검색 (예: 인수기준, 분류표, 가이드)" value="' + esc(state.resQuery) + '" autocomplete="off"></div>';
      h += '<div class="res-cats" id="res-cats" role="tablist" aria-label="카테고리">' +
        RES_REAL_CATS.map(function (c) {
          var on = state.resCat === c;
          return '<button type="button" class="res-cat-tab' + (on ? ' on' : '') + '" role="tab" aria-selected="' + (on ? 'true' : 'false') + '" data-action="set-res-cat" data-value="' + esc(c) + '">' + (c === 'all' ? '전체' : esc(c)) + '</button>';
        }).join('') + '</div>';
      h += '<div class="count-line" id="res-count"></div><div class="res-grid" id="res-list"></div>';
      return h;
    }
    var cats = ['all', '약관', '교안', '리플렛', '소식지', '시상표'];
    h += '<div class="search-box">' + ICONS.search +
      '<input id="res-search" type="search" placeholder="제목 · 내용 · 태그 검색 (예: 신담보, 약관)" value="' + esc(state.resQuery) + '" autocomplete="off"></div>';
    h += '<div class="pills">' + cats.map(function (c) {
      return '<button type="button" class="pill' + (state.resCat === c ? ' active' : '') + '" data-action="set-res-cat" data-value="' + c + '">' + (c === 'all' ? '전체' : c) + '</button>';
    }).join('') + '</div>';
    h += '<div class="count-line" id="res-count"></div><div class="list" id="res-list"></div>';
    return h;
  }

  function filteredResources() {
    var q = (state.resQuery || '').trim().toLowerCase();
    var isReal = state.mode === 'real';
    return state.resources.filter(function (r) {
      if (isReal && state.resMonth && state.resMonth !== 'all' && resMonthOf(r) !== state.resMonth) return false;
      if (state.resCat !== 'all' && r.category !== state.resCat) return false;
      if (!q) return true;
      var hay = (r.title + ' ' + r.summary + ' ' + r.category + ' ' + (r.tags || []).join(' ')).toLowerCase();
      return hay.indexOf(q) > -1;
    });
  }

  function resGridCardHtml(r) {
    var warn = warnBadgesHtml(r.tags);
    var dateTxt = r.date ? String(r.date).slice(5).replace('-', '.') : '';
    var hasStorage = !!r.storagePath;   /* v37: 약관 외 자료도 Storage 에서 바로 열린다 */
    return '<button type="button" class="res-gcard' + (hasStorage ? ' is-stored' : '') + '" data-action="open-resource" data-id="' + esc(r.id) + '">' +
      '<span class="res-gthumb rg-' + esc(r.category) + '">' +
        '<span class="res-gico" aria-hidden="true">' + resCatIcon(r.category) + '</span>' +
        '<span class="res-gcat">' + esc(r.category) + '</span>' +
      '</span>' +
      '<b class="res-gtitle">' + esc(r.title) + '</b>' +
      '<span class="res-gfoot"><span class="res-gdate">' + esc(dateTxt || '날짜 미상') + '</span>' + (warn ? '<span class="res-gwarn">' + warn + '</span>' : '') + '</span>' +
    '</button>';
  }

  function renderResList() {
    var listEl = document.getElementById('res-list');
    var countEl = document.getElementById('res-count');
    if (!listEl) return;
    var list = filteredResources();
    if (state.mode === 'real') {
      if (countEl) countEl.textContent = '총 ' + list.length + '건' + (state.resMonth && state.resMonth !== 'all' ? ' · ' + state.resMonth : '') + (state.resQuery ? ' · 검색' : '');
      listEl.innerHTML = list.length
        ? list.map(resGridCardHtml).join('')
        : '<div class="empty res-grid-empty">이 달 · 이 카테고리에 자료가 없어요.<br>다른 달이나 카테고리를 골라보세요.</div>';
      return;
    }
    if (countEl) countEl.textContent = '총 ' + list.length + '건 · 샘플 자료';
    listEl.innerHTML = list.length
      ? list.map(resCardHtml).join('')
      : '<div class="empty">검색 결과가 없습니다.<br>다른 키워드나 카테고리로 찾아보세요.</div>';
  }

  /* =====================================================================
     질병코드 탭 (전원 공통) — 🧬 KCD-9 상병마스터 78,197건 검색 (Supabase kcd_codes)
     ===================================================================== */
  function kcdDotted(code) {
    // 점 없는 원본(C509) → 읽기 편한 표시(C50.9). 3자리 이하(I63)는 그대로.
    var c = String(code || '');
    return c.length > 3 ? c.slice(0, 3) + '.' + c.slice(3) : c;
  }
  function kcdTagWocd(wocd) { return wocd === '한방' ? '한방' : '양방'; }
  function kcdTagsHtml(c) {
    var t = [];
    t.push(c.wcd === 'N'
      ? '<span class="kcd-tag kcd-tag-incomplete">불완전</span>'
      : '<span class="kcd-tag kcd-tag-complete">완전코드</span>');
    if (c.msick === 'N') t.push('<span class="kcd-tag kcd-tag-nomsick">주상병불가</span>');
    if (c.sex === 'Y') t.push('<span class="kcd-tag kcd-tag-sex">남성</span>');
    else if (c.sex === 'X') t.push('<span class="kcd-tag kcd-tag-sex">여성</span>');
    t.push('<span class="kcd-tag ' + (c.wocd === '한방' ? 'kcd-tag-korean' : 'kcd-tag-western') + '">' + kcdTagWocd(c.wocd) + '</span>');
    if (c.cdd) t.push('<span class="kcd-tag kcd-tag-cdd">법정감염병 ' + esc(c.cdd) + '</span>');
    return t.join('');
  }
  function kcdCardHtml(c) {
    var disp = kcdDotted(c.code);
    var rawDiff = disp !== c.code;
    return '<div class="code-card kcd-card">' +
      '<div class="kcd-code-row">' +
        '<span class="kcd-code-badge">' + esc(disp) + '</span>' +
        (rawDiff ? '<span class="kcd-code-raw">' + esc(c.code) + '</span>' : '') +
        '<button type="button" class="kcd-copy-btn" data-action="copy-kcd" data-code="' + esc(c.code) + '" aria-label="' + esc(c.code) + ' 코드 복사" title="원본 코드 복사">복사</button>' +
      '</div>' +
      '<b class="code-ko kcd-ko">' + esc(String(c.kr || '').trim()) + '</b>' +
      (c.en ? '<span class="code-en">' + esc(c.en) + '</span>' : '') +
      '<div class="kcd-tags">' + kcdTagsHtml(c) + '</div>' +
    '</div>';
  }

  function viewDisease() {
    if (state.mode !== 'real') {
      var hs = pageHead('질병코드', 'KCD-9 스타일 코드 · 한글 · 영문 검색');
      hs += '<div class="code-note"><span class="sample-badge small"><i></i>샘플 30건 · 정식 KCD-9 78,197건은 로그인 후 검색됩니다</span></div>';
      hs += '<div class="search-box">' + ICONS.search +
        '<input id="code-search" type="search" placeholder="코드 · 한글 · 영문 검색 (예: I21, 고혈압)" value="' + esc(state.codeQuery) + '" autocomplete="off"></div>';
      hs += '<div class="pills" id="code-chips"></div>';
      hs += '<div class="count-line" id="code-count"></div><div class="code-list" id="code-list"></div>';
      return hs;
    }
    var h = pageHead('🧬 KCD-9 질병코드 검색', '건강보험심사평가원 상병마스터(KCD-9) · 전체 ' + KCD_TOTAL_TEXT + ' · 0.1초 검색');
    h += '<div class="kcd-search-row">' +
      '<div class="search-box kcd-search-box">' + ICONS.search +
        '<input id="code-search" type="search" placeholder="코드 · 질환명 검색 (예: I63, 뇌경색, 유방암, C50.9)" value="' + esc(state.codeQuery) + '" autocomplete="off" enterkeyhint="search" aria-label="KCD-9 질병코드 검색">' +
        '<button type="button" class="kcd-clear" id="kcd-clear" data-action="kcd-clear" aria-label="검색어 지우기"' + (state.codeQuery ? '' : ' hidden') + '>✕</button>' +
      '</div>' +
      '<button type="button" class="kcd-search-btn" data-action="kcd-search">검색</button>' +
    '</div>';
    h += '<div class="pills kcd-wocd-pills" id="kcd-wocd" role="tablist" aria-label="양한방 필터">' + kcdWocdChipsHtml() + '</div>';
    h += '<div class="kcd-quick-row">' +
      '<span class="kcd-quick-label">자주 찾는</span>' +
      '<div class="kcd-quick-chips">' + KCD_QUICK_CHIPS.map(function (c) {
        var active = state.codeQuery.trim().toUpperCase() === c.q;
        return '<button type="button" class="kcd-chip' + (active ? ' active' : '') + '" data-action="set-code-query" data-q="' + esc(c.q) + '">' + esc(c.label) + '</button>';
      }).join('') + '</div>' +
    '</div>';
    h += '<div class="count-line" id="code-count"></div>' +
      '<div class="kcd-syn-note" id="kcd-syn-note" hidden></div>' +
      '<div class="code-list kcd-list" id="code-list"></div>' +
      '<div class="kcd-attrib-space" aria-hidden="true"></div>' +
      '<div class="kcd-attrib" id="kcd-attrib">' + KCD_ATTRIB + '</div>';
    return h;
  }

  function kcdWocdChipsHtml() {
    return KCD_WOCD_FILTERS.map(function (f) {
      var on = state.codeWocd === f.id;
      return '<button type="button" class="pill' + (on ? ' active' : '') + '" role="tab" aria-selected="' + (on ? 'true' : 'false') + '" data-action="set-kcd-wocd" data-value="' + f.id + '">' + f.label + '</button>';
    }).join('');
  }
  function renderKcdWocdChips() {
    var el = document.getElementById('kcd-wocd');
    if (el) el.innerHTML = kcdWocdChipsHtml();
  }

  function renderCodeChips() {
    var el = document.getElementById('code-chips');
    if (!el) return;
    var cur = state.codeQuery.trim().toLowerCase();
    el.innerHTML = CODE_CHIPS.map(function (q) {
      var active = cur === q.toLowerCase();
      return '<button type="button" class="pill' + (active ? ' active' : '') + '" data-action="set-code-query" data-q="' + esc(q) + '">' + esc(q) + '</button>';
    }).join('');
  }

  function renderKcdList() {
    var listEl = document.getElementById('code-list');
    var countEl = document.getElementById('code-count');
    var synEl = document.getElementById('kcd-syn-note');
    renderKcdWocdChips();
    if (!listEl) return;
    var q = state.codeQuery.trim();
    var r = state.codeResult;
    if (countEl) {
      if (!q) {
        countEl.textContent = '전체 ' + KCD_TOTAL_TEXT + ' · 코드나 질환명을 입력하면 바로 검색됩니다 (최대 30건 표시)';
      } else if (!r) {
        countEl.textContent = state.codeLoading ? '검색 중…' : '';
      } else {
        var n = r.items.length;
        var nTxt = n >= 30 ? '상위 30건' : n + '건';
        countEl.textContent = '“' + r.query + '” 검색 결과 ' + nTxt + ' · 전체 ' + KCD_TOTAL_TEXT + ' 기준' + (state.codeLoading ? ' · 검색 중…' : '');
      }
    }
    if (synEl) {
      if (r && r.synonym) {
        synEl.hidden = false;
        synEl.innerHTML = '‘' + esc(r.query) + '’은(는) 공식 상병명이 아니어서 <b>‘' + esc(r.synonym) + '’</b>(으)로도 함께 검색했어요';
      } else {
        synEl.hidden = true;
        synEl.innerHTML = '';
      }
    }
    if (state.codeError) {
      listEl.innerHTML = '<div class="empty">' + esc(state.codeError) + '<br>잠시 후 다시 검색해 주세요.</div>';
      return;
    }
    if (!q) {
      listEl.innerHTML = '<div class="empty kcd-empty">KCD-9 질병코드 <b>' + KCD_TOTAL_TEXT + '</b>을(를) 검색할 수 있어요.<br>코드(예: I63, C50.9) · 질환명(예: 뇌경색, 유방암)으로 찾아보세요.</div>';
      return;
    }
    if (!r) {
      listEl.innerHTML = '<div class="empty">검색 중…</div>';
      return;
    }
    listEl.innerHTML = r.items.length
      ? r.items.map(kcdCardHtml).join('')
      : '<div class="empty">검색 결과가 없습니다.<br>다른 코드 · 질환명으로 찾아보세요.<br><span class="kcd-empty-ex">예: I63, 뇌경색, 유방암, C50.9</span></div>';
  }

  function renderCodeList() {
    if (state.mode === 'real') { renderKcdList(); return; }
    var listEl = document.getElementById('code-list');
    var countEl = document.getElementById('code-count');
    renderCodeChips();
    if (!listEl || !state.codeResult) return;
    var r = state.codeResult;
    var q = state.codeQuery.trim();
    if (countEl) {
      countEl.textContent = q
        ? '“' + q + '” 검색 결과 ' + r.count + '건 · 샘플 ' + r.total + '건 기준'
        : '샘플 ' + r.total + '건 전체 표시';
    }
    listEl.innerHTML = r.count
      ? r.items.map(function (c) {
          return '<div class="code-card">' +
            '<div class="code-top"><b class="code-id">' + esc(c.code) + '</b><span class="badge badge-blue">' + esc(c.cat) + '</span></div>' +
            '<b class="code-ko">' + esc(c.ko) + '</b>' +
            '<span class="code-en">' + esc(c.en) + '</span>' +
          '</div>';
        }).join('')
      : '<div class="empty">검색 결과가 없습니다.<br>샘플 30건 범위에서만 검색됩니다. (정식 78,197건은 로그인 후)</div>';
  }

  var codeSeq = 0;
  var codeTimer = null;
  function runCodeSearch() {
    clearTimeout(codeTimer);
    var q = state.codeQuery.trim();
    if (state.mode !== 'real') {
      var sseq = ++codeSeq;
      DATA.searchDiseaseCodes(state.codeQuery).then(function (res) {
        if (sseq !== codeSeq) return;
        state.codeResult = res;
        if (state.tab === 'disease') renderCodeList();
      });
      return;
    }
    var seq = ++codeSeq;
    if (!q) {
      state.codeLoading = false;
      state.codeError = '';
      state.codeResult = null;
      if (state.tab === 'disease') renderCodeList();
      return;
    }
    state.codeLoading = true;
    state.codeError = '';
    if (state.tab === 'disease') renderCodeList();
    REAL.searchKcd(q, { wocd: state.codeWocd }).then(function (res) {
      if (seq !== codeSeq) return;
      state.codeLoading = false;
      state.codeResult = res;
      if (state.tab === 'disease') renderCodeList();
    }).catch(function (err) {
      if (seq !== codeSeq) return;
      state.codeLoading = false;
      state.codeResult = null;
      state.codeError = '검색 실패: ' + ((err && err.message) || err);
      if (state.tab === 'disease') renderCodeList();
    });
  }
  function setKcdClearVisible() {
    var input = document.getElementById('code-search');
    var clr = document.getElementById('kcd-clear');
    if (clr) clr.hidden = !(input ? input.value : state.codeQuery);
  }
  function scheduleCodeSearch() {
    clearTimeout(codeTimer);
    setKcdClearVisible();
    codeTimer = setTimeout(runCodeSearch, 220);   // 디바운스 220ms 자동 검색
  }
  function setCodeQuery(q) {
    state.codeQuery = q;
    var input = document.getElementById('code-search');
    if (input) input.value = q;
    setKcdClearVisible();
    if (state.mode === 'real' && state.tab === 'disease') renderKcdQuickActive();
    runCodeSearch();
  }
  function renderKcdQuickActive() {
    var chips = document.querySelectorAll('.kcd-quick-chips .kcd-chip');
    if (!chips.length) return;
    var cur = state.codeQuery.trim().toUpperCase();
    Array.prototype.forEach.call(chips, function (b) {
      b.classList.toggle('active', b.getAttribute('data-q') === cur);
    });
  }
  function kcdClear() {
    clearTimeout(codeTimer);
    state.codeQuery = '';
    state.codeResult = null;
    state.codeError = '';
    state.codeLoading = false;
    var input = document.getElementById('code-search');
    if (input) { input.value = ''; try { input.focus(); } catch (e) {} }
    setKcdClearVisible();
    if (state.mode === 'real' && state.tab === 'disease') renderKcdQuickActive();
    codeSeq++;
    renderCodeList();
  }
  function copyKcd(code) {
    var txt = String(code || '');
    if (!txt) return;
    function done(ok) { toast(ok ? '복사했어요 · ' + txt : '복사하지 못했어요'); }
    function fallback() {
      try {
        var ta = document.createElement('textarea');
        ta.value = txt; ta.setAttribute('readonly', '');
        ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        var ok = document.execCommand('copy');
        document.body.removeChild(ta);
        done(ok);
      } catch (e) { done(false); }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () { done(true); }).catch(fallback);
    } else fallback();
  }
  function kcdCtaHtml() {
    return '<button type="button" class="calc-cta kcd-cta" data-action="goto-tab" data-tab="disease" aria-label="🧬 KCD-9 질병코드 검색 · 78,197건 · 0.1초 검색">' +
      '<span class="calc-cta-ico kcd-cta-ico" aria-hidden="true">🧬</span>' +
      '<span class="calc-cta-txt"><b>KCD-9 질병코드 검색</b><small>78,197건 · 0.1초 검색</small></span>' +
      '<span class="calc-cta-go">열기 ›</span>' +
    '</button>';
  }
  function gotoDiseaseSearch(q) {
    state.codeQuery = String(q == null ? '' : q).trim();
    state.codeWocd = 'all';
    state.codeResult = null;
    state.codeError = '';
    state.codeLoading = false;
    if (state.tab !== 'disease') {
      state.tab = 'disease';
      renderNav();
      renderMain(true);
      scheduleHistorySync();
    } else {
      renderMain();
    }
  }

  /* =====================================================================
     로그인 · 샘플 모드 · 실데이터 모드
     ===================================================================== */
  /* =====================================================================
     🧮 보험료 계산기 (뉴헤아림 3.10.10 · 2701 신담보 종별)
     - 실데이터: Supabase premium_riders / premium_rates (로그인 4역할만, RLS)
     - 샘플 모드: 화면 체험용 가짜 숫자만 (실제 요율·담보코드는 정적 파일에 없음)
     ===================================================================== */
  var CALC_DEFAULT_IDX = [0, 4, 6, 9, 12]; // 엑셀 기본 예시 O 행 (표시 순서 기준)

  function resetCalcState() {
    state.calc = {
      loaded: false, loading: false, error: '',
      model: null, sampleModel: null, inited: false,
      gender: '여', age: 50, maturity: 90, payment: 20,
      selected: {}, amounts: {}, showSun: false
    };
  }

  function buildCalcModel(raw) {
    var riders = (raw && raw.riders ? raw.riders : []).slice().sort(function (a, b) { return (a.sort_order || 0) - (b.sort_order || 0); });
    var byKey = {};
    var sunCodes = {};
    (raw && raw.rates ? raw.rates : []).forEach(function (r) {
      var k = r.table_type + '|' + r.policy_type + '|' + r.kidi_code + '|' + r.gender + '|' + r.maturity + '|' + r.payment_term;
      byKey[k] = r.rates_json || {};
      if (r.table_type === 'P_SUN_BEFORE') sunCodes[r.kidi_code] = true;
    });
    return { riders: riders, byKey: byKey, sunCodes: sunCodes, sample: false };
  }

  function sampleCalcModel() {
    if (state.calc.sampleModel) return state.calc.sampleModel;
    var defs = [
      { code: 'SMP-1', name: '샘플 담보 A · 한도 고정형', base: 10000000, max: 80, fixed: true },
      { code: 'SMP-2', name: '샘플 담보 B · 가입금액형', base: 1000000, max: 80, fixed: false },
      { code: 'SMP-3', name: '샘플 담보 C · 순통치 비교용', base: 20000000, max: 80, fixed: true },
      { code: 'SMP-4', name: '샘플 담보 D · 고급형(60세까지)', base: 40000000, max: 60, fixed: false }
    ];
    var riders = defs.map(function (d, i) {
      return { kidi_code: d.code, category: '샘플', rider_name: d.name, base_amount: d.base, max_age: d.max, fixed_amount: d.fixed, sort_order: i + 1 };
    });
    var byKey = {};
    var sunCodes = {};
    riders.forEach(function (r, idx) {
      [1, 2].forEach(function (gender) {
        [90, 100].forEach(function (mat) {
          [20, 25, 30].forEach(function (pay) {
            var maxAge = Math.min(r.max_age, mat - pay);
            if (maxAge < 20) return;
            [1, 2].forEach(function (pt) {
              var rates = {};
              for (var a = 20; a <= maxAge; a++) {
                rates[String(a)] = 1000 + idx * 730 + (pt === 1 ? 190 : 0) + (gender === 1 ? 55 : 0) + a * 11 + (mat - 90) * 30 + (pay - 20) * 4;
              }
              byKey['P_' + pt + '|' + pt + '|' + r.kidi_code + '|' + gender + '|' + mat + '|' + pay] = rates;
            });
          });
        });
      });
      if (idx === 2) {
        sunCodes[r.kidi_code] = true;
        [1, 2].forEach(function (gender) {
          [90, 100].forEach(function (mat) {
            [20, 25, 30].forEach(function (pay) {
              var maxAge = Math.min(r.max_age, mat - pay);
              if (maxAge < 20) return;
              [1, 2].forEach(function (pt) {
                var rates = {};
                for (var a = 20; a <= maxAge; a++) {
                  rates[String(a)] = 2500 + idx * 730 + (pt === 1 ? 190 : 0) + (gender === 1 ? 55 : 0) + a * 11 + (mat - 90) * 30 + (pay - 20) * 4;
                }
                byKey['P_SUN_BEFORE|' + pt + '|' + r.kidi_code + '|' + gender + '|' + mat + '|' + pay] = rates;
              });
            });
          });
        });
      }
    });
    state.calc.sampleModel = { riders: riders, byKey: byKey, sunCodes: sunCodes, sample: true };
    return state.calc.sampleModel;
  }

  function initCalcSelection(model) {
    var c = state.calc;
    if (c.inited) return;
    c.selected = {};
    c.amounts = {};
    (model.riders || []).forEach(function (r, i) {
      c.amounts[r.kidi_code] = r.base_amount / 10000;
      if (model.sample) {
        if (i === 0 || i === 2) c.selected[r.kidi_code] = true;
      } else if (CALC_DEFAULT_IDX.indexOf(i) > -1) {
        c.selected[r.kidi_code] = true;
      }
    });
    c.inited = true;
  }

  function calcRate(model, tableType, policyType, code, genderNum, maturity, payment, age) {
    var m = model.byKey[tableType + '|' + policyType + '|' + code + '|' + genderNum + '|' + maturity + '|' + payment];
    if (!m) return 0;
    var v = m[String(age)];
    return v ? Number(v) : 0;
  }

  function calcPremium(rate, amountManwon, baseAmount) {
    if (!rate) return null;
    var amt = Number(amountManwon);
    if (!isFinite(amt)) return null;
    if (amt <= 0) return 0;
    return Math.round(rate * amt * 10000 / baseAmount);
  }

  function calcContext() {
    var model = state.mode === 'real' ? state.calc.model : sampleCalcModel();
    var c = state.calc;
    var genderNum = c.gender === '남' ? 1 : 2;
    var age = Number(c.age), maturity = c.maturity, payment = c.payment;
    var ageOk = isFinite(age) && age >= 20 && age <= 80 && Math.floor(age) === age;
    var comboOk = ageOk && (age + payment <= maturity);
    var condMsg = '';
    if (!ageOk) condMsg = '나이는 20~80세 정수로 입력';
    else if (age + payment > maturity) condMsg = maturity + '세만기 ' + payment + '년납은 ' + (maturity - payment) + '세까지 가입';
    var rows = [];
    var t1 = 0, t2 = 0, selCount = 0, missCount = 0;
    (model.riders || []).forEach(function (r, idx) {
      var fixed = !!r.fixed_amount;
      var amt = fixed ? (r.base_amount / 10000) : c.amounts[r.kidi_code];
      if (amt === undefined || amt === null || amt === '') amt = r.base_amount / 10000;
      var amtNum = Number(amt);
      var r1 = comboOk ? calcRate(model, 'P_1', 1, r.kidi_code, genderNum, maturity, payment, age) : 0;
      var r2 = comboOk ? calcRate(model, 'P_2', 2, r.kidi_code, genderNum, maturity, payment, age) : 0;
      var p1 = calcPremium(r1, amtNum, r.base_amount);
      var p2 = calcPremium(r2, amtNum, r.base_amount);
      var note = '';
      if (p1 === null) note = age > r.max_age ? r.max_age + '세까지 가입' : '만기·납기 조합 없음';
      var sel = !!c.selected[r.kidi_code];
      var row = {
        rider: r, idx: idx, fixed: fixed, amount: amt, amountNum: amtNum,
        p1: p1, p2: p2, diff: (p1 === null || p2 === null) ? null : p1 - p2,
        note: note, selected: sel, available: p1 !== null
      };
      rows.push(row);
      if (sel) {
        selCount++;
        if (p1 === null) missCount++;
        else { t1 += p1; t2 += (p2 === null ? 0 : p2); }
      }
    });
    var diff = t1 - t2;
    var ratio = t1 === 0 ? 0 : diff / t1;
    var msg = '';
    if (!ageOk) msg = condMsg;
    else if (!comboOk) msg = condMsg + ' — 조건을 바꿔 주세요.';
    else if (selCount === 0) msg = '가입 칸에 O를 선택하세요.';
    else if (missCount > 0) msg = '선택한 담보 중 ' + missCount + '건은 현재 조건으로 가입할 수 없어 합계에서 빠졌습니다. 비고를 확인하세요.';
    var sunRows = [];
    (model.riders || []).forEach(function (r) {
      if (!model.sunCodes[r.kidi_code]) return;
      var amtBase = r.base_amount / 10000;
      function prem(tableType, pt) {
        var rr = comboOk ? calcRate(model, tableType, pt, r.kidi_code, genderNum, maturity, payment, age) : 0;
        return calcPremium(rr, amtBase, r.base_amount);
      }
      function pair(b, a) {
        return { before: b, after: a, diff: (b === null || a === null) ? null : a - b, rate: (b === null || a === null || !b) ? null : a / b - 1 };
      }
      sunRows.push({ rider: r, one: pair(prem('P_SUN_BEFORE', 1), prem('P_1', 1)), two: pair(prem('P_SUN_BEFORE', 2), prem('P_2', 2)) });
    });
    return {
      model: model, ok: ageOk && comboOk, ageOk: ageOk, comboOk: comboOk, condMsg: condMsg,
      genderNum: genderNum, age: age, maturity: maturity, payment: payment,
      rows: rows, t1: t1, t2: t2, diff: diff, ratio: ratio, selCount: selCount, missCount: missCount, msg: msg, sunRows: sunRows
    };
  }

  function calcWon(v) { return v === null || v === undefined ? '–' : Number(v).toLocaleString('ko-KR') + '원'; }
  function calcRatePct(v) { return v === null || v === undefined ? '–' : (v > 0 ? '+' : '') + (v * 100).toFixed(2) + '%'; }
  function calcSelCountText(ctx) { return ctx.rows.length + '개 담보 · 선택 ' + ctx.selCount + '건'; }

  function calcCtaHtml() {
    return '<button type="button" class="calc-cta" data-action="goto-tab" data-tab="calc">' +
      '<span class="calc-cta-ico" aria-hidden="true">🧮</span>' +
      '<span class="calc-cta-txt"><b>보험료 계산기</b><small>뉴헤아림 3.10.10 · 1종 vs 2종 · 순통치 변경 비교</small></span>' +
      '<span class="calc-cta-go">열기 ›</span>' +
    '</button>';
  }

  function calcSumHtml(ctx) {
    var ratioTxt = ctx.t1 === 0 ? '0.00%' : (ctx.ratio * 100).toFixed(2) + '%';
    return '<div class="calc-sum-grid">' +
      '<div class="calc-sum-col one"><span>1종 · 납입면제형</span><b id="calc-t1">' + calcWon(ctx.t1) + '</b></div>' +
      '<div class="calc-sum-col two"><span>2종 · 납입면제 미부가형</span><b id="calc-t2">' + calcWon(ctx.t2) + '</b></div>' +
    '</div>' +
    '<div class="calc-diff-row"><span>차액 (1종 − 2종)</span><b id="calc-diff">' + calcWon(ctx.diff) + '</b><em id="calc-ratio">1종 대비 ' + ratioTxt + '</em></div>' +
    '<div class="calc-msg" id="calc-msg">' + (ctx.msg ? esc(ctx.msg) : '') + '</div>';
  }

  function sunRowHtml(label, cls, p) {
    var diffCls = p.diff == null ? 'na' : (p.diff < 0 ? 'down' : 'up');
    return '<div class="sun-row">' +
      '<span class="sun-kind ' + cls + '">' + label + '</span>' +
      '<span class="sun-flow"><b>' + calcWon(p.before) + '</b><i aria-hidden="true">→</i><b>' + calcWon(p.after) + '</b></span>' +
      '<span class="sun-delta ' + diffCls + '"><b>' + calcWon(p.diff) + '</b><small>' + calcRatePct(p.rate) + '</small></span>' +
    '</div>';
  }

  function calcSunHtml(ctx) {
    if (!ctx.sunRows.length) return '<div class="empty" style="border:0;">순통치 변경 비교 대상 담보가 없습니다.</div>';
    var c = state.calc;
    var h = '<div class="calc-sun-head"><b>순환계통합치료비(순통치) 변경 전 / 후</b><span>' + esc(c.gender + ' · ' + ctx.age + '세 · ' + ctx.maturity + '세만기 · ' + ctx.payment + '년납') + '</span></div>' +
      '<div class="sun-legend"><span>변경 전 → 변경 후</span><span>차액 · 변동률</span></div>';
    ctx.sunRows.forEach(function (s) {
      var limitMan = Math.round(s.rider.base_amount / 10000);
      var limitTxt = limitMan >= 10000 ? (limitMan / 10000) + '억원' : limitMan.toLocaleString('ko-KR') + '만원';
      h += '<div class="sun-card">' +
        '<div class="sun-limit"><b>' + esc(limitTxt) + '</b><small>' + esc(s.rider.rider_name) + '</small></div>' +
        sunRowHtml('1종', 'one', s.one) +
        sunRowHtml('2종', 'two', s.two) +
      '</div>';
    });
    return h;
  }

  function calcRiderCardHtml(row) {
    var r = row.rider;
    var rid = row.idx;
    var cls = 'calc-rider card' + (row.selected ? ' is-on' : '') + (row.available ? '' : ' is-off');
    return '<div class="' + cls + '" id="calc-rider-' + rid + '">' +
      '<div class="calc-rider-top">' +
        '<input type="checkbox" class="calc-chk" id="calc-chk-' + rid + '" data-action="calc-toggle-rider" data-code="' + esc(r.kidi_code) + '"' + (row.selected ? ' checked' : '') + ' aria-label="' + esc(r.rider_name) + ' 가입 선택">' +
        '<label class="calc-rider-name" for="calc-chk-' + rid + '"><span class="calc-cat">' + esc(r.category) + '</span>' + esc(r.rider_name) + '</label>' +
      '</div>' +
      '<div class="calc-rider-mid">' +
        '<span class="calc-amt-lbl">가입금액</span>' +
        '<input class="calc-amt" id="calc-amt-' + rid + '" data-code="' + esc(r.kidi_code) + '" type="number" inputmode="numeric" min="1" step="100" value="' + esc(row.amount) + '"' + (row.fixed ? ' disabled' : '') + ' aria-label="가입금액 (만원)">' +
        '<span class="calc-amt-unit">만원</span>' +
        (row.fixed ? '<span class="calc-fixed">한도 고정</span>' : '') +
      '</div>' +
      '<div class="calc-rider-vals">' +
        '<div class="calc-val-cell"><span>1종</span><b class="' + (row.p1 === null ? 'na' : 'one') + '" id="calc-r1-' + rid + '">' + calcWon(row.p1) + '</b></div>' +
        '<div class="calc-val-cell"><span>2종</span><b class="' + (row.p2 === null ? 'na' : 'two') + '" id="calc-r2-' + rid + '">' + calcWon(row.p2) + '</b></div>' +
        '<div class="calc-val-cell"><span>차액</span><b class="' + (row.diff === null ? 'na' : 'diff') + '" id="calc-rd-' + rid + '">' + calcWon(row.diff) + '</b></div>' +
      '</div>' +
      '<div class="calc-rider-note" id="calc-note-' + rid + '">' + (row.note ? esc(row.note) : '') + '</div>' +
    '</div>';
  }

  function viewCalc() {
    var isReal = state.mode === 'real';
    var head = pageHead('🧮 보험료 계산기', isReal ? '뉴헤아림 3.10.10 · 2701 신담보 · 실제 요율' : '샘플(가짜 숫자) 화면 체험 — 실제 요율 아님');
    if (isReal) {
      if (state.calc.error) {
        return head + '<div class="card calc-error"><b>요율을 불러오지 못했습니다.</b><span>' + esc(state.calc.error) + '</span><button type="button" class="shortcut-btn" data-action="calc-retry">다시 시도</button></div>';
      }
      if (state.calc.loading || !state.calc.loaded || !state.calc.model) {
        return head + '<div class="empty" style="margin-top:20px;">보험료 요율을 불러오는 중…</div>';
      }
    } else {
      sampleCalcModel();
      initCalcSelection(state.calc.sampleModel);
    }
    var ctx = calcContext();
    var c = state.calc;
    var h = head;
    if (!isReal) {
      h += '<div class="calc-sample-warn"><div><b>샘플(가짜 숫자)입니다.</b><span>실제 요율·담보코드는 로그인 후에만 조회됩니다.</span></div><button type="button" class="mini-link" data-action="exit-sample">실제 로그인 →</button></div>';
    }
    var ageOpts = '';
    for (var a = 20; a <= 80; a++) ageOpts += '<option value="' + a + '"' + (Number(c.age) === a ? ' selected' : '') + '>' + a + '세</option>';
    h += '<div class="card calc-cond">' +
      '<div class="calc-cond-grid">' +
        '<div class="calc-field"><span class="field-label">성별</span><div class="calc-seg">' +
          ['남', '여'].map(function (g) { return '<button type="button" class="calc-seg-btn' + (c.gender === g ? ' active' : '') + '" data-action="calc-set-gender" data-value="' + g + '" aria-pressed="' + (c.gender === g) + '">' + g + '</button>'; }).join('') +
        '</div></div>' +
        '<div class="calc-field"><span class="field-label">보험나이 (20~80세)</span><select class="field-select" id="calc-age" aria-label="보험나이">' + ageOpts + '</select></div>' +
        '<div class="calc-field"><span class="field-label">만기</span><div class="calc-seg">' +
          [90, 100].map(function (m) { return '<button type="button" class="calc-seg-btn' + (c.maturity === m ? ' active' : '') + '" data-action="calc-set-maturity" data-value="' + m + '" aria-pressed="' + (c.maturity === m) + '">' + m + '세</button>'; }).join('') +
        '</div></div>' +
        '<div class="calc-field"><span class="field-label">납기</span><div class="calc-seg">' +
          [20, 25, 30].map(function (p) { return '<button type="button" class="calc-seg-btn' + (c.payment === p ? ' active' : '') + '" data-action="calc-set-payment" data-value="' + p + '" aria-pressed="' + (c.payment === p) + '">' + p + '년</button>'; }).join('') +
        '</div></div>' +
      '</div>' +
      '<div class="calc-condmsg ' + (ctx.ok ? 'ok' : 'warn') + '" id="calc-condmsg">' + (ctx.ok ? '✓ 가입 가능한 조합 · 고지구분 3.10.10 고정' : esc(ctx.condMsg)) + '</div>' +
    '</div>';
    h += '<div class="calc-sum card" id="calc-sum">' + calcSumHtml(ctx) + '</div>';
    h += '<button type="button" class="calc-sun-toggle' + (c.showSun ? ' on' : '') + '" data-action="calc-toggle-sun" aria-expanded="' + (!!c.showSun) + '">순통치 변경 전/후 비교 <span>' + (c.showSun ? '접기 ▴' : '펼치기 ▾') + '</span></button>';
    h += '<div class="calc-sun card' + (c.showSun ? '' : ' hidden') + '" id="calc-sun">' + calcSunHtml(ctx) + '</div>';
    h += '<section class="section">' +
      '<div class="section-head"><h2 class="section-title">담보별 월 보험료</h2><span class="section-sub" id="calc-sel-count">' + esc(calcSelCountText(ctx)) + '</span></div>' +
      '<div class="calc-riders" id="calc-riders">' + ctx.rows.map(calcRiderCardHtml).join('') + '</div>' +
    '</section>';
    h += '<div class="calc-foot card">' +
      '<p><b>계산 기준</b> 보험료 = P테이블 18번째 값(월납영업P) × 가입금액 ÷ 기준가입금액, 담보별 원 단위 반올림.</p>' +
      '<p>반올림 방식은 제공 자료에 없어 가정한 값이라 전산 보험료와 1원 단위 차이가 날 수 있습니다. 주계약·기존 담보 보험료와 담보별 가입한도·동시가입 제한은 반영되지 않았습니다.</p>' +
      '<p>1종 = 납입면제형 · 2종 = 납입면제 미부가형 · 고지구분 3.10.10 고정 · ' + (isReal ? '요율 출처: 로그인 계정 기준' : '샘플 모드: 가짜 숫자') + '</p>' +
    '</div>';
    return h;
  }

  function updateCalcLive() {
    if (state.tab !== 'calc') return;
    var ctx = calcContext();
    var sumEl = document.getElementById('calc-sum');
    if (sumEl) sumEl.innerHTML = calcSumHtml(ctx);
    var sunEl = document.getElementById('calc-sun');
    if (sunEl) sunEl.innerHTML = calcSunHtml(ctx);
    var condEl = document.getElementById('calc-condmsg');
    if (condEl) {
      condEl.className = 'calc-condmsg ' + (ctx.ok ? 'ok' : 'warn');
      condEl.textContent = ctx.ok ? '✓ 가입 가능한 조합 · 고지구분 3.10.10 고정' : ctx.condMsg;
    }
    ctx.rows.forEach(function (row) {
      var e1 = document.getElementById('calc-r1-' + row.idx), e2 = document.getElementById('calc-r2-' + row.idx), e3 = document.getElementById('calc-rd-' + row.idx), e4 = document.getElementById('calc-note-' + row.idx);
      if (e1) { e1.textContent = calcWon(row.p1); e1.className = row.p1 === null ? 'na' : 'one'; }
      if (e2) { e2.textContent = calcWon(row.p2); e2.className = row.p2 === null ? 'na' : 'two'; }
      if (e3) { e3.textContent = calcWon(row.diff); e3.className = row.diff === null ? 'na' : 'diff'; }
      if (e4) e4.textContent = row.note;
      var card = document.getElementById('calc-rider-' + row.idx);
      if (card) card.classList.toggle('is-off', !row.available);
    });
    var sc = document.getElementById('calc-sel-count');
    if (sc) sc.textContent = calcSelCountText(ctx);
  }

  function ensureCalcLoaded() {
    if (state.mode !== 'real' || !state.calc) return;
    if (state.calc.loaded || state.calc.loading) return;
    state.calc.loading = true;
    state.calc.error = '';
    REAL.fetchPremiumCalc().then(function (raw) {
      var model = buildCalcModel(raw);
      state.calc.model = model;
      state.calc.inited = false;
      initCalcSelection(model);
      state.calc.loaded = true;
      state.calc.loading = false;
      if (state.mode === 'real' && state.tab === 'calc') renderMain();
    }).catch(function (err) {
      state.calc.loading = false;
      state.calc.error = (err && err.message) ? err.message : String(err);
      if (state.mode === 'real' && state.tab === 'calc') renderMain();
    });
  }

  function calcSet(key, val) {
    if (!state.calc) return;
    state.calc[key] = val;
    rerenderKeepScroll();
  }
  function calcToggleRider(code, checked) {
    if (!state.calc || !code) return;
    state.calc.selected[code] = !!checked;
    rerenderKeepScroll();
  }
  function calcToggleSun() {
    if (!state.calc) return;
    state.calc.showSun = !state.calc.showSun;
    rerenderKeepScroll();
  }

  function authErrMsg(err) {
    var m = (err && err.message) || String(err || '');
    if (/invalid login credentials/i.test(m)) return '사번(또는 이메일)과 비밀번호가 올바르지 않습니다.';
    if (/email not confirmed/i.test(m)) return '이메일 인증이 완료되지 않았습니다. 지점장에게 문의해 주세요.';
    if (/rate limit|too many/i.test(m)) return '로그인 시도가 너무 많습니다. 잠시 후 다시 시도해 주세요.';
    if (/failed to fetch|network|load failed/i.test(m)) return '서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.';
    return m || '로그인에 실패했습니다.';
  }

  /* ---------- 첫 로그인 비밀번호 설정 패널 ---------- */
  /* 로그인 전 화면은 누구나 똑같이 — 이름·직급은 서버 응답에도, 화면에도 쓰지 않는다. */
  function viewFirstLoginSetup() {
    var inv = state.invite || {};
    var err = state.inviteError ? '<div class="login-error" id="setup-error" role="alert">' + esc(state.inviteError) + '</div>' : '<div class="login-error" id="setup-error" role="alert"></div>';
    return '<form class="login-card setup-card" id="setup-form" novalidate autocomplete="off">' +
      '<div class="setup-top">' +
        '<span class="setup-badge">첫 로그인 · 비밀번호 설정</span>' +
        '<span class="setup-emp">사번 ' + esc(inv.emp_id || '') + '</span>' +
      '</div>' +
      '<h2 class="setup-title">첫 로그인 비밀번호 설정</h2>' +
      '<p class="setup-desc">처음 사용하실 비밀번호를 직접 정해 주세요.<br>설정을 마치면 바로 로그인됩니다.</p>' +
      '<label class="field-label" for="setup-pw">사용하실 비밀번호 (6자 이상)</label>' +
      '<input class="field-input" id="setup-pw" name="new-password" type="password" autocomplete="new-password" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="비밀번호 (6자 이상)">' +
      '<label class="field-label" for="setup-pw2" style="margin-top:9px;">비밀번호 확인</label>' +
      '<input class="field-input" id="setup-pw2" name="confirm-password" type="password" autocomplete="new-password" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="비밀번호 한 번 더">' +
      err +
      '<button type="submit" class="login-btn" id="setup-btn">비밀번호 설정하고 시작하기</button>' +
      '<button type="button" class="setup-cancel" data-action="setup-cancel" id="setup-cancel">다른 사번으로 돌아가기</button>' +
    '</form>';
  }

  function viewLogin() {
    var err = state.authError ? '<div class="login-error" id="login-error" role="alert">' + esc(state.authError) + '</div>' : '<div class="login-error" id="login-error" role="alert"></div>';
    var notice = state.sessionNotice ? '<div class="login-notice" id="login-notice" role="status">' + esc(state.sessionNotice) + '</div>' : '';
    var savedEmp = loadSavedEmpId();
    var empVal = state.email || savedEmp || '';
    var hero = '<div class="login-hero">' +
        '<img class="login-logo" src="nhfire-logo.png" alt="NH농협손해보험">' +
        '<span class="login-org">NH농협손해보험 · 충청GA지점</span>' +
        '<h1 class="login-title">충청GA 통합 현장 허브</h1>' +
        '<p class="login-sub">로그인하면 권한에 맞는 자료(대리점 · 지사 실적 · 일정 · 자료실)가 표시됩니다.</p>' +
      '</div>';
    if (state.invite) {
      return '<div class="login-wrap">' + hero + notice + viewFirstLoginSetup() +
        '<p class="login-note">비밀번호는 암호화되어 저장되며, 지점장도 볼 수 없습니다.</p>' +
      '</div>';
    }
    return '<div class="login-wrap">' + hero + notice +
      '<form class="login-card" id="login-form" novalidate autocomplete="off">' +
        '<label class="field-label" for="login-email">사번</label>' +
        '<input class="field-input" id="login-email" name="username" type="text" inputmode="text" autocapitalize="characters" autocorrect="off" spellcheck="false" autocomplete="username" placeholder="예: A0000000" value="' + esc(empVal) + '">' +
        '<label class="remember-row" for="login-remember">' +
          '<input type="checkbox" class="remember-chk" id="login-remember" name="remember" checked>' +
          '<span>사번 기억하기</span>' +
        '</label>' +
        '<p class="login-hint">사번(또는 등록 이메일)과 비밀번호로 로그인해 주세요. 사번만 기억하고 비밀번호는 저장하지 않습니다.</p>' +
        '<label class="field-label" for="login-password" style="margin-top:9px;">비밀번호</label>' +
        '<input class="field-input" id="login-password" name="password" type="password" autocomplete="new-password" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="비밀번호">' +
        err +
        '<button type="submit" class="login-btn" id="login-btn">로그인</button>' +
      '</form>' +
      '<div class="login-divider"><span>또는</span></div>' +
      '<button type="button" class="sample-btn" data-action="enter-sample">샘플 모드로 둘러보기</button>' +
      '<p class="login-note">샘플 모드는 가짜 데이터로 화면만 체험합니다.<br>실제 대리점 · 지사 · 실적 · 자료실은 로그인 후에만 보입니다.</p>' +
    '</div>';
  }

  function viewNoProfile() {
    return '<div class="login-wrap">' +
      '<div class="login-hero">' +
        '<img class="login-logo" src="nhfire-logo.png" alt="NH농협손해보험">' +
        '<span class="login-org">NH농협손해보험 · 충청GA지점</span>' +
      '</div>' +
      '<div class="login-card np-card">' +
        '<div class="np-icon">' + ICONS.lock + '</div>' +
        '<h2 class="np-title">권한 프로필 등록 대기 중입니다.</h2>' +
        '<p class="np-desc">지점장에게 계정 승인을 요청해 주세요.</p>' +
        (state.email ? '<p class="np-email">로그인 계정 · ' + esc(state.email) + '</p>' : '') +
        '<button type="button" class="login-btn" data-action="logout">로그아웃</button>' +
      '</div>' +
    '</div>';
  }

  function showLoginError(msg) {
    state.authError = msg || '';
    var el = document.getElementById('login-error');
    if (el) el.textContent = state.authError;
  }
  function setLoginBusy(busy) {
    state.authBusy = busy;
    var btn = document.getElementById('login-btn');
    if (btn) { btn.disabled = busy; btn.textContent = busy ? '로그인 중…' : '로그인'; }
  }

  /* ---------- 첫 로그인 초대 확인 · 비밀번호 직접 설정 ---------- */
  function checkInvite(empId) {
    var id = String(empId == null ? '' : empId).trim();
    if (!id || id.indexOf('@') > -1) return Promise.resolve(null);
    return REAL.checkEmpInviteStatus(id).then(function (res) {
      if (res && res.status === 'needs_setup') {
        /* 서버는 status 만 돌려준다 — 화면에는 사용자가 입력한 사번만 표시 */
        return { emp_id: id.toUpperCase() };
      }
      return null;
    }).catch(function () { return null; });
  }

  function showInvite(inv) {
    state.invite = inv;
    state.inviteError = '';
    state.inviteBusy = false;
    state.authError = '';
    state.authBusy = false;
    state.sessionNotice = '';
    renderMain();
    window.scrollTo(0, 0);
    var el = document.getElementById('setup-pw');
    if (el) { try { el.focus(); } catch (e) { /* 무시 */ } }
  }

  function showInviteError(msg) {
    state.inviteError = msg || '';
    var el = document.getElementById('setup-error');
    if (el) el.textContent = state.inviteError;
  }
  function setSetupBusy(busy) {
    state.inviteBusy = busy;
    var btn = document.getElementById('setup-btn');
    if (btn) { btn.disabled = busy; btn.textContent = busy ? '설정 중…' : '비밀번호 설정하고 시작하기'; }
  }
  function setupErrMsg(err) {
    var m = (err && err.message) || String(err || '');
    if (/failed to fetch|network|load failed/i.test(m)) return '서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.';
    if (/rate limit|too many/i.test(m)) return '시도가 너무 많습니다. 잠시 후 다시 시도해 주세요.';
    return m || '비밀번호 설정에 실패했습니다.';
  }

  function doFirstLoginSetup() {
    if (state.inviteBusy || !state.invite) return;
    var pwEl = document.getElementById('setup-pw');
    var pw2El = document.getElementById('setup-pw2');
    var pw = pwEl ? pwEl.value : '';
    var pw2 = pw2El ? pw2El.value : '';
    if (pw.length < 6) { showInviteError('비밀번호는 6자 이상으로 설정해 주세요.'); if (pwEl) { try { pwEl.focus(); } catch (e) {} } return; }
    if (pw !== pw2) { showInviteError('비밀번호가 서로 달라요. 다시 확인해 주세요.'); if (pw2El) { try { pw2El.focus(); } catch (e) {} } return; }
    showInviteError('');
    setSetupBusy(true);
    var empId = state.invite.emp_id;
    REAL.completeFirstLoginSetup(empId, pw).then(function () {
      return REAL.signIn(empId, pw);
    }).then(function () {
      saveEmpId(empId);
      return REAL.getSession();
    }).then(function (session) {
      if (!session || !session.user) throw new Error('세션을 만들지 못했습니다.');
      state.invite = null;
      state.inviteError = '';
      state.inviteBusy = false;
      toast('비밀번호 설정 완료 · 환영합니다!');
      return enterReal(session.user);
    }).catch(function (err) {
      var msg = setupErrMsg(err);
      /* 직전 요청이 계정 생성까지 성공했는데 로그인 단계에서 끊긴 경우 → 입력한 비밀번호로 바로 로그인 시도 */
      if (/이미 비밀번호 설정이 완료/.test(msg)) {
        return REAL.signIn(empId, pw).then(function () {
          saveEmpId(empId);
          return REAL.getSession();
        }).then(function (session) {
          if (session && session.user) {
            state.invite = null; state.inviteError = ''; state.inviteBusy = false;
            toast('비밀번호 설정 완료 · 환영합니다!');
            return enterReal(session.user);
          }
          throw err;
        }).catch(function () {
          setSetupBusy(false);
          state.invite = null;
          state.email = empId;
          renderMain();
          showLoginError(msg);
        });
      }
      setSetupBusy(false);
      showInviteError(msg);
    });
  }

  function doLogin() {
    if (state.authBusy) return;
    var idEl = document.getElementById('login-email');
    var pwEl = document.getElementById('login-password');
    var loginId = (idEl && idEl.value || '').trim();
    var pw = pwEl ? pwEl.value : '';
    if (!loginId) { showLoginError('사번과 비밀번호를 입력해 주세요.'); return; }
    var remEl = document.getElementById('login-remember');
    var remember = !remEl || remEl.checked;
    state.email = loginId;
    showLoginError('');
    setLoginBusy(true);
    /* 사번이 첫 로그인 초대(비밀번호 미설정) 상태면 비밀번호 입력 없이도 설정 패널로 안내 */
    checkInvite(loginId).then(function (inv) {
      if (inv) { setLoginBusy(false); showInvite(inv); return; }
      if (!pw) { setLoginBusy(false); showLoginError('사번과 비밀번호를 입력해 주세요.'); return; }
      return REAL.signIn(loginId, pw).then(function () {
        /* 로그인 성공 시에만 사번을 기억(또는 삭제) — 비밀번호는 저장하지 않음 */
        if (remember) saveEmpId(loginId); else saveEmpId('');
        return REAL.getSession();
      }).then(function (session) {
        if (!session || !session.user) throw new Error('세션을 만들지 못했습니다.');
        return enterReal(session.user);
      }).catch(function (err) {
        setLoginBusy(false);
        showLoginError(authErrMsg(err));
      });
    });
  }

  function enterReal(user) {
    state.authBusy = false;
    markActiveNow();   // v34: 새 로그인(첫 로그인 설정 완료 포함) 즉시 활동 시각 기록
    state.mode = 'boot';
    state.loading = true;
    state.email = user && user.email ? user.email : '';
    renderHeader(); renderNav(); renderMain();
      return REAL.fetchProfile(user.id).then(function (profile) {
      if (!profile) {
        state.mode = 'noprofile';
        state.profile = null;
        state.loading = false;
        render();
        return;
      }
      profile.email = state.email || '';   /* 내 사번 매칭용 (v27 · a0207873@nhga.internal → A0207873) */
      return loadRealData(profile);
    }).catch(function (err) {
      state.mode = 'login';
      state.loading = false;
      state.authError = '자료를 불러오지 못했습니다: ' + (err.message || err);
      render();
    });
  }

  function loadRealData(profile) {
    return REAL.fetchAll().then(function (raw) {
      var defScope = defaultScopeForProfile(profile);
      var model = REAL.buildScopedModel(raw, profile, defScope);
      applyEduScopeFilter(model, defScope, profile);
      state.profile = profile;
      state.raw = raw;
      state.isAdmin = !!profile.is_admin;
      state.scope = defScope;
      state.adminScope = (defScope === 'mine') ? 'all' : defScope;
      state.branchQuery = '';
      state.sessionNotice = '';
      state.profileMap = model.profileMap;
      state.summary = model.summary;
      state.agencies = model.agencies;
      state.branches = model.branches || [];
      state.extraAddresses = raw.extraAddresses || [];
      state.extraForm = null;
      state.addrSheetBranchId = null;
      state.nearby = { open: false, origin: null, branchFilter: '', limit: 5, geoBusy: false, geoMsg: '', region: 'all' };
      state.calendar = model.schedules;
      state.resources = model.resources;
      state.awards = model.awards || null;
      state.visits = model.visits;
      state.diseases = model.diseases;
      state.role = DB_ROLE_KEY[profile.role] || 'branch';
      state.viewAll = !!profile.view_all;
      state.mode = 'real';
      state.loading = false;
      state.homeSchedView = 'day';
      state.editingId = null; state.editingIsVisitCheck = false; state.editingPlace = '';
      state.tab = 'home';
      state.showAllBranchesRank = false;
      state.homeRankFilter = 'on';
      state.resQuery = ''; state.resCat = 'all'; state.resMonth = null; state.naFilter = 'all';
      state.agencyTabFilter = 'all'; state.salesFilter = 'all'; state.schedFilter = 'all';
      state.schedRegion = (defScope === 'mine') ? 'all' : defaultSchedRegionFor(profile); state.schedAssignee = 'all'; state.schedType = 'all';
      state.schedAnchor = null; state.schedWeekSel = null;
      state.reqFilter = 'all'; state.reqForm = null;
      state.codeQuery = ''; state.codeResult = null;
      resetCalcState();
      resetTermState();
      ensureTermProducts();   /* v29: 자료실 '전체 상품' 드롭다운을 로그인 직후 미리 불러 둔다 */
      markActiveNow();   // v34: 데이터 로딩 완료 시점에도 최신으로
      try { history.replaceState({ __nh: 1, d: 0, tab: 'home', overlay: null }, '', location.href); } catch (e) { /* 무시 */ }
      render();
      window.scrollTo(0, 0);
      scheduleHistorySync();
    });
  }

  function resetSessionState() {
    state.mode = 'login';
    state.email = '';
    state.profile = null;
    state.profileMap = {};
    state.summary = [];
    state.diseases = [];
    state.agencies = [];
    state.branches = [];
    state.extraAddresses = [];
    state.extraForm = null;
    state.addrSheetBranchId = null;
    state.nearby = { open: false, origin: null, branchFilter: '', limit: 5, geoBusy: false, geoMsg: '', region: 'all' };
    state.raw = null;
    state.isAdmin = false;
    state.adminScope = 'all';
    state.scope = 'all';
    state.homeSchedView = 'day';
    state.editingId = null; state.editingIsVisitCheck = false; state.editingPlace = '';
    state.branchQuery = '';
    state.calendar = [];
    state.resources = [];
    state.awards = null;
    state.visits = [];
    state.reqFilter = 'all';
    state.reqForm = null;
    state.resMonth = null;
    state.naFilter = 'all';
    state.viewAll = false;
    state.showAllBranchesRank = false;
    state.homeRankFilter = 'on';
    state.tab = 'home';
    state.loading = false;
    state.authError = '';
    state.authBusy = false;
    state.invite = null;
    state.inviteError = '';
    state.inviteBusy = false;
    state.codeResult = null;
    clearLastActive();
    resetCalcState();
    resetTermState();
  }

  function doLogout() {
    REAL.signOut().then(function () {
      var cur = nhState();
      resetSessionState();
      state.sessionNotice = '';
      render();
      window.scrollTo(0, 0);
      if (cur && cur.d > 0) { try { history.go(-cur.d); } catch (e) { /* 무시 */ } }
      toast('로그아웃했습니다');
    });
  }

  function enterSample() {
    state.mode = 'sample';
    state.authError = '';
    state.loading = true;
    state.tab = 'home';
    resetCalcState();
    state.visits = loadVisits();
    var saved = null;
    try { saved = localStorage.getItem(ROLE_KEY); } catch (e) { /* 무시 */ }
    if (saved && ROLE_META[saved]) state.role = saved;
    renderHeader(); renderNav(); renderMain();
    Promise.all([
      DATA.getCalendar(),
      DATA.getResources(),
      DATA.getAgencies(state.role)
    ]).then(function (res) {
      state.calendar = res[0];
      state.resources = res[1];
      state.agencies = res[2];
      state.summary = [];
      state.diseases = [];
      state.loading = false;
      render();
      window.scrollTo(0, 0);
    }).catch(function (err) {
      state.loading = false;
      renderMain();
      toast('샘플 데이터를 불러오지 못했습니다');
    });
  }

  function exitSample() {
    resetSessionState();
    render();
    window.scrollTo(0, 0);
  }

  function toggleViewAll() {
    if (state.mode !== 'real' || !state.profile || state.profile.role !== 'vice_branch_manager') return;
    var next = !state.viewAll;
    state.viewAll = next;
    REAL.updateViewAll(state.profile.id, next).then(function () {
      state.profile.view_all = next;
      renderHeader();
      renderMain();
      var y = window.scrollY;
      window.scrollTo(0, y);
      toast(next ? '일정 표시 · 전체 보기' : '일정 표시 · 내 권역 우선');
    }).catch(function (err) {
      state.viewAll = !next;
      renderHeader();
      toast('설정 저장 실패: ' + (err.message || ''));
    });
  }

  function reloadRealVisits() {
    return REAL.fetchVisitLogs().then(function (raw) {
      state.visits = REAL.mapVisits(raw, state.profile, state.profileMap || {});
    });
  }

  /* ---------- 실데이터 일정 (4개 직급 모두 전체 일정) ---------- */
  function sortedSchedules() {
    var list = state.calendar.slice().sort(function (a, b) {
      return String(a.startsAt).localeCompare(String(b.startsAt));
    });
    if (state.mode === 'real' && state.profile && state.profile.role === 'vice_branch_manager' && !state.viewAll) {
      var my = [], other = [];
      list.forEach(function (c) {
        var mine = c.isCommon || c.calendarType === 'holiday' || (state.profile.region_id && c.regionId === state.profile.region_id);
        (mine ? my : other).push(c);
      });
      return my.concat(other);
    }
    return list;
  }

  /* 홈 '전체 일정' 카드 — 오늘(offset 0) 일정만 표시. 이번 주·이후 예정 목록은 일정 탭에서 본다 */
  function realScheduleCardHtml(items) {
    var todayItems = items.filter(function (i) { return i.offset === 0; });
    var h = '<div class="card sched-card">';
    if (state.profile && state.profile.role === 'vice_branch_manager') {
      h += '<div class="sched-scope-note">' + (state.viewAll ? '전체 권역 일정을 보고 있습니다' : '내 권역(' + esc(profileScopeLabel(state.profile)) + ') 우선 표시 · 다른 권역 일정도 모두 보입니다') + '</div>';
    }
    h += '<div class="sched-today-head"><span class="today-pill">오늘</span><span>' + esc(fmtDateKr(new Date())) + '</span></div>';
    h += todayItems.length
      ? todayItems.map(function (i) { return schedItemHtml(i, false); }).join('')
      : '<div class="empty" style="border:0;background:var(--soft);padding:12px;">오늘 예정된 일정이 없어요</div>';
    h += '<div class="sched-all-row"><button type="button" class="sched-all-link" data-action="goto-tab" data-tab="schedule">일정 탭 전체 보기 →</button></div>';
    h += '</div>';
    return h;
  }

  /* ---------- 실데이터 대리점 카드 ---------- */
  function realAgencyCardHtml(a, rank) {
    var cls = deltaCls(a.delta);
    var rankCls = rank && rank <= 3 ? ' rank-' + rank : '';
    return '<button type="button" class="agency-card' + (a.active ? '' : ' is-off') + '" data-action="open-agency" data-id="' + esc(a.id) + '">' +
      '<span class="rank' + rankCls + '">' + (rank || '–') + '</span>' +
      '<span class="agency-main">' +
        '<span class="agency-top"><b class="agency-name">' + esc(a.name) + '</b>' +
          '<span class="badge ' + (a.active ? 'badge-on' : 'badge-off') + '">' + (a.active ? '가동' : '미가동') + '</span></span>' +
        '<span class="agency-sub">' + esc(a.regionName || '권역 미배정') + ' · 지사 ' + a.branchCount + '곳' + (a.manager ? ' · 담당 ' + esc(a.manager) : '') + '</span>' +
        '<span class="agency-delta ' + cls + '">' + esc(deltaLabel(a.delta)) + (a.deltaRate != null ? ' (' + esc(fmtRate(a.deltaRate)) + ')' : '') + '</span>' +
      '</span>' +
      '<span class="agency-amt"><b>' + esc(manwon(a.amount)) + '</b><small>' + esc(won(a.amount)) + '</small></span>' +
      CHEV +
    '</button>';
  }

  function summaryTableHtml() {
    var rows = state.summary || [];
    if (!rows.length) return '';
    var h = '<section class="section"><div class="section-head"><h2 class="section-title">충청GA지점 월별 요약</h2><span class="section-sub">' + esc(String(rows[0].label).replace('-', '.')) + ' ~ ' + esc(String(rows[rows.length - 1].label).replace('-', '.')) + ((state.isAdmin && state.adminScope !== 'all') ? ' · 지점 전체 기준' : '') + '</span></div>';
    h += '<div class="card sum-card">' +
      '<div class="sum-row sum-head"><span>월</span><span>순실적</span><span>전월 대비</span><span>유실적 사용인</span><span>10만↑</span></div>';
    rows.forEach(function (s) {
      var dc = s.deltaRate != null ? (s.deltaRate > 0 ? 'up' : s.deltaRate < 0 ? 'down' : 'flat') : deltaCls(s.delta);
      var dTxt = s.deltaRate != null ? fmtRate(s.deltaRate) : (s.delta ? deltaLabel(s.delta) : '–');
      h += '<div class="sum-row">' +
        '<span><b>' + esc(String(s.label).slice(5)) + '월</b></span>' +
        '<span><b>' + esc(manwon(s.amount)) + '</b></span>' +
        '<span class="' + dc + '"><b>' + esc(dTxt) + '</b></span>' +
        '<span><b>' + (s.active != null ? s.active + '명' : '–') + '</b></span>' +
        '<span><b>' + (s.active10 != null ? s.active10 + '명' : '–') + '</b></span>' +
      '</div>';
    });
    h += '</div>';
    var last = rows[rows.length - 1];
    if (last && last.asOf) h += '<p class="sum-note">2026년 11월 ' + esc(String(last.businessDays || 18)) + '영업일 누계 · 마감 ' + esc(String(last.asOf).slice(0, 10).replace(/-/g, '.')) + ' · 단위 원</p>';
    h += '</section>';
    return h;
  }

  /* =====================================================================
     2단계 — 통합 검색 · 이번 주 방문 현황 · 일정(월/주/일) · 지사 [지도][상세][실적]
     ===================================================================== */
  /* 담당자 색: 달력에 있는 담당자 이름을 가나다순으로 정렬해 16색 팔레트를 겹치지 않게 배정 (아바타·바·점·필터 칩 공용) */
  var SCHED_PALETTE = ['#D93A3E', '#D9480F', '#B45309', '#0B8A4B', '#2E7D32', '#0F766E', '#0B7285', '#0284C7', '#005EB8', '#4338CA', '#7C3AED', '#6D4C9F', '#BE123C', '#A61E4D', '#7A5A3A', '#5B6B7A'];
  var _schedNames = null, _schedNamesLen = -1;
  function assigneeColor(name) {
    var s = String(name || '');
    var i = schedNames().indexOf(s);
    if (i < 0) {
      var h = 0;
      for (var k = 0; k < s.length; k++) h = (h * 31 + s.charCodeAt(k)) % 9973;
      i = h;
    }
    return SCHED_PALETTE[i % SCHED_PALETTE.length];
  }
  function assigneeChipHtml(name, cls) {
    if (!name) return '';
    var c = assigneeColor(name);
    return '<span class="as-chip' + (cls ? ' ' + cls : '') + '" style="--as:' + c + '"><i style="background:' + c + '"></i>' + esc(name) + '</span>';
  }

  /* ---------- 통합 검색 (지사명 · 본점명 · 일정 · 자료실 · 질병코드 · 약관·담보) — v23 헤더 🔍 시트 · v29 약관·담보 추가 ---------- */
  function integSearchHtml() {
    return '<div class="search-box integ-box">' + ICONS.search +
      '<input id="integ-search" type="search" placeholder="통합 검색 · 지사명 · 본점명 · 일정 · 자료실 · 질병코드 · 약관·담보" value="' + esc(state.integQuery) + '" autocomplete="off" aria-label="통합 검색"></div>' +
      '<div id="integ-results"></div>' +
      '<div id="integ-term"></div>';
  }
  function openIntegSearch() {
    if (state.mode !== 'real') { toast('로그인 후 사용할 수 있어요'); return; }
    if (state.loading) { toast('자료를 불러오는 중이에요'); return; }
    var sheet = document.getElementById('agency-sheet');
    sheet.innerHTML =
      '<div class="sheet-handle"></div>' +
      '<div class="sheet-head"><div><span class="sheet-kicker">통합 검색</span><h3 class="sheet-title">무엇을 찾으세요?</h3></div>' +
        '<button type="button" class="icon-close" data-action="close-sheet" aria-label="닫기">×</button></div>' +
      '<div class="integ-sheet-body">' + integSearchHtml() + '</div>' +
      '<p class="sheet-note">지사명 · 본점명 · 일정 · 자료실 · 질병코드 · 약관·담보까지 한 번에</p>';
    openSheet(sheet);
    sheet.scrollTop = 0;
    renderIntegResults();
    scheduleIntegTermSearch();
    setTimeout(function () {
      var inp = document.getElementById('integ-search');
      if (inp) { try { inp.focus(); } catch (e) { /* 무시 */ } }
    }, 120);
  }
  function integCounts(q) {
    var s = String(q || '').trim().toLowerCase();
    if (!s) return null;
    var nb = state.branches.filter(function (b) {
      return String(b.name || '').toLowerCase().indexOf(s) > -1 || String(b.hqName || '').toLowerCase().indexOf(s) > -1 || String(b.code || '').toLowerCase().indexOf(s) > -1;
    });
    var ns = (state.calendar || []).filter(function (c) {
      return String(c.title || '').toLowerCase().indexOf(s) > -1 || String(c.assignee || '').toLowerCase().indexOf(s) > -1 || String(c.place || '').toLowerCase().indexOf(s) > -1;
    });
    var nr = (state.resources || []).filter(function (r) {
      return (String(r.title || '') + ' ' + String(r.summary || '') + ' ' + (r.tags || []).join(' ') + ' ' + String(r.category || '')).toLowerCase().indexOf(s) > -1;
    });
    var nc = (state.diseases || []).filter(function (c) {
      return (String(c.code || '') + ' ' + String(c.ko || '') + ' ' + String(c.en || '') + ' ' + String(c.cat || '')).toLowerCase().indexOf(s) > -1;
    });
    return { q: q, branches: nb, schedules: ns, resources: nr, diseases: nc };
  }
  function renderIntegResults() {
    var el = document.getElementById('integ-results');
    if (!el) return;
    var r = integCounts(state.integQuery);
    if (!r) { el.innerHTML = ''; return; }
    var kcdQ = String(state.integQuery || '').trim();
    var kcdEntry = kcdQ ? 1 : 0;   // KCD-9 질병코드 검색 진입 1건
    var total = r.branches.length + r.schedules.length + r.resources.length + r.diseases.length + kcdEntry;
    var cats = [
      { id: 'all', label: '전체', n: total },
      { id: 'branches', label: '지사', n: r.branches.length },
      { id: 'schedules', label: '일정', n: r.schedules.length },
      { id: 'resources', label: '자료실', n: r.resources.length },
      { id: 'diseases', label: '질병코드', n: r.diseases.length + kcdEntry }
    ];
    var h = '<div class="pills integ-pills">' + cats.map(function (c) {
      return '<button type="button" class="pill' + (state.integCat === c.id ? ' active' : '') + '" data-action="integ-cat" data-value="' + c.id + '">' + c.label + ' ' + c.n + '</button>';
    }).join('') + '</div>';
    if (!total) { el.innerHTML = h + '<div class="empty">검색 결과가 없습니다.<br>다른 키워드로 찾아보세요.</div>'; return; }
    var cat = state.integCat;
    function block(title, count, catId, rows) {
      if (!count) return '';
      return '<div class="integ-block"><div class="integ-head"><b>' + title + '</b><span>' + count + '건</span>' +
        '<button type="button" class="mini-link" data-action="integ-goto" data-cat="' + catId + '">전체 보기 ›</button></div>' + rows + '</div>';
    }
    if (cat === 'all' || cat === 'branches') {
      var bl = r.branches.slice(0, 4).map(function (b) {
        return '<button type="button" class="integ-row" data-action="open-agency" data-id="' + esc(b.agencyId) + '"><span class="ir-ic">' + ICONS.store + '</span><span class="ir-main"><b>' + esc(b.name) + '</b><span>' + esc(b.hqName || '') + ' · ' + esc(b.code || '') + '</span></span>' + CHEV + '</button>';
      }).join('');
      h += block('지사', r.branches.length, 'branches', bl);
    }
    if (cat === 'all' || cat === 'schedules') {
      var sl = r.schedules.slice(0, 4).map(function (c) {
        return '<button type="button" class="integ-row" data-action="jump-schedule" data-date="' + esc(c.date) + '"><span class="ir-ic">' + ICONS.cal + '</span><span class="ir-main"><b>' + esc(c.title) + '</b><span>' + esc(c.date) + ' · ' + esc(c.allDay ? '종일' : c.time) + (c.assignee ? ' · ' + esc(c.assignee) : '') + '</span></span>' + CHEV + '</button>';
      }).join('');
      h += block('일정', r.schedules.length, 'schedules', sl);
    }
    if (cat === 'all' || cat === 'resources') {
      var rl = r.resources.slice(0, 4).map(function (res) {
        return '<button type="button" class="integ-row" data-action="open-resource" data-id="' + esc(res.id) + '"><span class="ir-ic">' + ICONS.folder + '</span><span class="ir-main"><b>' + esc(res.title) + '</b><span>' + esc(res.category) + (res.date ? ' · ' + esc(res.date) : '') + '</span></span>' + CHEV + '</button>';
      }).join('');
      h += block('자료실', r.resources.length, 'resources', rl);
    }
    if (cat === 'all' || cat === 'diseases') {
      var dl = r.diseases.slice(0, 4).map(function (c) {
        return '<div class="integ-row is-static"><span class="ir-ic">' + ICONS.searchPlus + '</span><span class="ir-main"><b>' + esc(c.code) + ' ' + esc(c.ko) + '</b><span>' + esc(c.cat) + '</span></span></div>';
      }).join('');
      h += block('질병코드', r.diseases.length, 'diseases', dl);
    }
    if (kcdQ && (cat === 'all' || cat === 'diseases')) {
      h += '<div class="integ-block kcd-integ-block"><div class="integ-head"><b>질병코드 · KCD-9</b><span>' + KCD_TOTAL_TEXT + '</span></div>' +
        '<button type="button" class="integ-row kcd-integ-row" data-action="integ-kcd" data-q="' + esc(kcdQ) + '"><span class="ir-ic">🧬</span><span class="ir-main"><b>‘' + esc(kcdQ) + '’ KCD-9 질병코드 검색</b><span>건강보험심사평가원 상병마스터 · 최대 30건 바로 보기</span></span>' + CHEV + '</button></div>';
    }
    el.innerHTML = h;
  }
  function integGoto(cat) {
    closeSheets();
    var q = state.integQuery;
    if (cat === 'branches') { state.branchQuery = q; state.agencyTabFilter = 'all'; gotoTab('agencies'); }
    else if (cat === 'schedules') { gotoTab('schedule'); }
    else if (cat === 'resources') { state.resQuery = q; state.resCat = 'all'; state.resMonth = 'all'; gotoTab('resources'); }
    else if (cat === 'diseases') { gotoDiseaseSearch(q); }
  }

  /* ---------- 홈 요청일지 알림 요약 바 (지점장·부지점장·관리자) ---------- */
  function reqSummaryBarHtml() {
    var p = state.profile || {};
    var show = state.isAdmin || p.role === 'branch_manager' || p.role === 'vice_branch_manager';
    if (!show) return '';
    var reqVisits = (state.visits || []).filter(function (v) { return !isVisitCheck(v) && reqProject(v).visible; });
    var c = reqCounts(reqVisits);
    var pending = reqVisits.filter(function (v) { return (v.requestStatus || 'received') !== 'done'; }).length;
    return '<section class="section req-sum-sec">' +
      '<div class="section-head"><h2 class="section-title">🔔 요청일지 알림</h2><span class="section-sub">접수 ' + c.all + '건 · 처리 전 ' + pending + '건</span></div>' +
      '<div class="req-filters req-sum-bar">' + reqBadgeButtonsHtml(c, 'req-goto') + '</div>' +
    '</section>';
  }

  /* ---------- 일정 탭 (TimeTree 동기화 · 월별/주별/일별 · 교육/휴무 · 담당자 칩) ---------- */
  var SCHED_KIND_COLOR = { '교육': '#005EB8', '휴무': '#0B8A4B', '생일': '#BE123C', '공휴일': '#C2410C' };
  var SCHED_MAX_LANES = 4;                 // 월별 그리드에서 한 주에 쌓는 가로 바 최대 줄 수
  var SCHED_DOT_MAX = 4;                   // 주별 스트립 날짜 아래 색상 점 최대 개수
  var SCHED_AV_MAX = 3;                    // 목록 오른쪽 담당자 아바타 최대 개수
  function schedTypeOf(c) { return c.calendarType === 'holiday' ? 'holiday' : 'education'; }
  function schedKindLabel(c) {
    if (schedTypeOf(c) !== 'holiday') return '교육';
    var t = String(c.title || '');
    if (/생일|birthday/i.test(t)) return '생일';
    if (/월차|반차|반휴|휴가|휴무|연차/.test(t)) return '휴무';
    return '공휴일';
  }
  function schedEndDate(c) { return (c.endDate && c.endDate > c.date) ? c.endDate : c.date; }
  function schedAssignees(c) {
    var out = [];
    String(c.assignees || '').split('/').forEach(function (s) { s = s.trim(); if (s && out.indexOf(s) < 0) out.push(s); });
    if (!out.length && c.assignee) out.push(c.assignee);
    return out;
  }
  function schedNames() {
    var cal = state.calendar || [];
    if (_schedNames && _schedNamesLen === cal.length) return _schedNames;
    var seen = {}, list = [];
    cal.forEach(function (c) {
      if (c.assignee && !seen[c.assignee]) { seen[c.assignee] = 1; list.push(c.assignee); }
      schedAssignees(c).forEach(function (n) { if (!seen[n]) { seen[n] = 1; list.push(n); } });
    });
    list.sort(function (a, b) { return a.localeCompare(b, 'ko'); });
    _schedNames = list; _schedNamesLen = cal.length;
    return list;
  }
  function schedColor(c) {
    var nm = c.assignee || (schedAssignees(c)[0] || '');
    if (nm) return assigneeColor(nm);
    return SCHED_KIND_COLOR[schedKindLabel(c)] || SCHED_KIND_COLOR['교육'];
  }
  /* 담당자가 없는 '교육'(전체 공통 일정)은 파스텔 바, 담당자·휴무·생일·공휴일은 솔리드 바 */
  function schedPastel(c) { return !c.assignee && !c.assignees && schedKindLabel(c) === '교육'; }
  /* 아바타 이니셜용 짧은 이름: '충청 조혜영PM'→'조혜영PM', '청주안미화매니저'→'안미화매니저' */
  function schedPersonShort(name) {
    var n = String(name || '').trim();
    var parts = n.split(/\s+/);
    if (parts.length > 1) n = parts[parts.length - 1];
    var all = schedNames(), best = '';
    for (var i = 0; i < all.length; i++) {
      var o = all[i];
      if (o !== n && o.length >= 2 && n.length > o.length && n.slice(-o.length) === o && o.length > best.length) best = o;
    }
    return best || n;
  }
  function schedInitial(name) { return schedPersonShort(name).charAt(0) || '?'; }
  function schedAvHtml(names, max) {
    max = max || SCHED_AV_MAX;
    if (!names || !names.length) return '';
    var h = '<span class="tt-av" aria-hidden="true">';
    names.slice(0, max).forEach(function (n) {
      h += '<span class="av" style="background:' + assigneeColor(n) + '" title="' + esc(n) + '">' + esc(schedInitial(n)) + '</span>';
    });
    if (names.length > max) h += '<span class="av more">+' + (names.length - max) + '</span>';
    return h + '</span>';
  }
  function schedSort(a, b) {
    if (!!a.allDay !== !!b.allDay) return a.allDay ? -1 : 1;
    return String(a.startsAt).localeCompare(String(b.startsAt));
  }
  function schedShortDate(k) {
    var p = String(k).split('-');
    return Number(p[1]) + '/' + Number(p[2]);
  }
  function schedDayDiff(aKey, bKey) {
    var a = new Date(aKey + 'T00:00:00'), b = new Date(bKey + 'T00:00:00');
    return Math.round((b - a) / 86400000);
  }
  function scheduleAssignees() {
    var m = {};
    (state.calendar || []).forEach(function (c) { if (c.assignee) m[c.assignee] = (m[c.assignee] || 0) + 1; });
    return Object.keys(m).map(function (k) { return { name: k, n: m[k] }; }).sort(function (a, b) { return b.n - a.n; });
  }
  /* =====================================================================
     일정 지점·이름 필터 (v23 · 2027-01-01 #26684/#26696/#26708)
     · 1줄 지점 칩: 전체 · 충남 · 대전 · 충북 — OR 합집합(소속 사람 OR 지역 키워드 OR 공통)
     · 2줄 이름 칩: 지점별 소속 이름 — 누르면 지역 제한 없이 그 사람 일정 전체 + 공통
     · 다른 지점 사람이 타지점 지역에서 교육하면 '원정' 태그, 주인 없는 일정은 '공통' 태그
     (DB 수정 없이 프런트 매핑 — TimeTree 담당자 표기가 '정길'·'병'·'김해인RM' 등 제각각)
     ===================================================================== */
  var SCHED_REGIONS = [
    { id: 'chungnam', label: '충남', color: '#005EB8', staff: ['김해인', '최정임', '김란', '신예원'],
      keys: ['천안', '아산', '서산', '당진', '홍성', '예산', '보령', '태안', '청양', '서천', '논산', '계룡', '공주', '금산', '부여', '충남'] },
    { id: 'daejeon', label: '대전', color: '#7C3AED', staff: ['김정길', '김은혜', '라미정', '박지영', '이우혜', '이슬기'],
      keys: ['대전', '둔산', '유성', '대덕', '서대전', '한밭'] },
    { id: 'chungbuk', label: '충북', color: '#0B8A4B', staff: ['박병준', '박성준', '임나희', '조혜영', '안미화'],
      keys: ['충북', '청주', '세종', '진천', '음성', '충주', '제천', '보은', '옥천', '영동', '괴산', '증평', '청원'] }
  ];
  var SCHED_STAFF = {
    '김해인': ['김해인', '해인'], '최정임': ['최정임', '정임'], '김란': ['김란', '란'], '신예원': ['신예원', '예원'],
    '김정길': ['김정길', '정길'], '김은혜': ['김은혜', '은혜'], '라미정': ['라미정', '미정'], '박지영': ['박지영', '지영'], '이우혜': ['이우혜', '우혜'], '이슬기': ['이슬기', '슬기'],
    '박병준': ['박병준', '병준', '병'], '박성준': ['박성준', '성준'], '임나희': ['임나희', '나희'], '조혜영': ['조혜영', '혜영'], '안미화': ['안미화', '미화'],
    '하태인': ['하태인']
  };
  var SCHED_BRANCH_HEAD = '하태인';
  var SCHED_INFO_CACHE = {};

  function schedRegionById(id) {
    for (var i = 0; i < SCHED_REGIONS.length; i++) if (SCHED_REGIONS[i].id === id) return SCHED_REGIONS[i];
    return null;
  }
  function schedRegionLabel(id) { var r = schedRegionById(id); return r ? r.label : '전체'; }
  function schedRegionOfStaff(name) {
    for (var i = 0; i < SCHED_REGIONS.length; i++) if (SCHED_REGIONS[i].staff.indexOf(name) > -1) return SCHED_REGIONS[i];
    return null;
  }
  function schedStaffNamesForRegion(regionId) {
    if (regionId === 'all') {
      var out = [];
      SCHED_REGIONS.forEach(function (r) { r.staff.forEach(function (n) { out.push(n); }); });
      out.push(SCHED_BRANCH_HEAD);
      return out;
    }
    var rg = schedRegionById(regionId);
    return rg ? rg.staff.slice() : [];
  }
  /* 담당자 표기 토큰('정길', '병', '김해인RM', '청주안미화매니저' …) → 정식 이름 */
  function schedStaffByToken(text) {
    var out = [];
    String(text || '').split('/').forEach(function (raw) {
      var tok = String(raw || '').toLowerCase().replace(/\s+/g, '');
      if (!tok) return;
      Object.keys(SCHED_STAFF).forEach(function (name) {
        if (out.indexOf(name) > -1) return;
        var aliases = SCHED_STAFF[name];
        for (var i = 0; i < aliases.length; i++) {
          var a = aliases[i];
          if (tok === a || (a.length >= 2 && tok.indexOf(a) > -1)) { out.push(name); break; }
        }
      });
    });
    return out;
  }
  /* 제목에 이름이 들어간 일정('김은혜9/10월차', '란 오후 반차' …) — 정식 이름은 부분일치, 별칭은 단어 일치만 */
  function schedStaffInTitle(title) {
    var out = [];
    var raw = String(title || '').toLowerCase();
    var norm = raw.replace(/\s+/g, '');
    var toks = raw.split(/[\s\/,·()\[\]{}<>~'"]+/).filter(Boolean);
    Object.keys(SCHED_STAFF).forEach(function (name) {
      var hit = norm.indexOf(name) > -1;
      if (!hit) {
        var aliases = SCHED_STAFF[name];
        for (var i = 0; i < aliases.length; i++) {
          if (aliases[i] !== name && toks.indexOf(aliases[i]) > -1) { hit = true; break; }
        }
      }
      if (hit) out.push(name);
    });
    return out;
  }
  function schedMatchInfo(c) {
    if (c.id && SCHED_INFO_CACHE[c.id]) return SCHED_INFO_CACHE[c.id];
    var staff = [];
    function add(arr) { arr.forEach(function (n) { if (staff.indexOf(n) < 0) staff.push(n); }); }
    add(schedStaffByToken(c.assignee || ''));
    add(schedStaffByToken(c.assignees || ''));
    if (!staff.length) add(schedStaffInTitle(c.title || ''));
    var info = { staff: staff, regionStaff: [], staffRegions: {}, placeRegions: {} };
    var i, j, rg;
    for (i = 0; i < SCHED_REGIONS.length; i++) {
      rg = SCHED_REGIONS[i];
      for (j = 0; j < staff.length; j++) {
        if (rg.staff.indexOf(staff[j]) > -1 && info.regionStaff.indexOf(staff[j]) < 0) {
          info.regionStaff.push(staff[j]);
          info.staffRegions[rg.id] = 1;
        }
      }
    }
    var rid = c.regionId === 'sejong' ? 'chungbuk' : c.regionId;
    var hay = [c.title || '', c.place || '', c.description || ''].join(' ');
    for (i = 0; i < SCHED_REGIONS.length; i++) {
      rg = SCHED_REGIONS[i];
      if (rid && rid === rg.id) { info.placeRegions[rg.id] = 1; continue; }
      for (j = 0; j < rg.keys.length; j++) {
        if (hay.indexOf(rg.keys[j]) > -1) { info.placeRegions[rg.id] = 1; break; }
      }
    }
    if (c.id) SCHED_INFO_CACHE[c.id] = info;
    return info;
  }
  /* 주인(지점 소속 사람)도 없고 지역 키워드도 없는 일정 = 전 지점 공통(신정·설날·전체 회의·지점장 일정 등) */
  function schedIsCommon(info) { return !info.regionStaff.length && !Object.keys(info.placeRegions).length; }
  function schedRegionFilterOn() { return state.schedRegion !== 'all' || state.schedAssignee !== 'all'; }
  /* 필터가 켜졌을 때만 작은 태그: '공통' / '원정 · 대전→충남' */
  function schedFilterTagHtml(c) {
    if (!schedRegionFilterOn()) return '';
    var info = schedMatchInfo(c);
    if (schedIsCommon(info)) return '<span class="sch-tag sch-common">공통</span>';
    if (!info.regionStaff.length) return '';
    var places = Object.keys(info.placeRegions);
    if (!places.length) return '';
    var overlap = places.some(function (k) { return !!info.staffRegions[k]; });
    if (overlap) return '';
    var home = Object.keys(info.staffRegions).map(schedRegionLabel).join('·');
    var to = places.map(schedRegionLabel).join('·');
    return '<span class="sch-tag sch-cross" title="' + esc(home + ' 소속이 ' + to + ' 지역 일정을 지원') + '">원정 · ' + esc(home + '→' + to) + '</span>';
  }
  function schedStaffCount(name) {
    var n = 0;
    (state.calendar || []).forEach(function (c) {
      if (state.schedType !== 'all' && schedTypeOf(c) !== state.schedType) return;
      if (schedMatchInfo(c).staff.indexOf(name) > -1) n++;
    });
    return n;
  }
  function filteredSchedules() {
    return (state.calendar || []).filter(function (c) {
      if (state.schedType !== 'all' && schedTypeOf(c) !== state.schedType) return false;
      var info = schedMatchInfo(c);
      if (state.schedAssignee !== 'all') {
        /* 이름 칩: 지역 제한 없이 그 사람 일정 전체 + 전 지점 공통 */
        if (info.staff.indexOf(state.schedAssignee) < 0 && !schedIsCommon(info)) return false;
        return true;
      }
      if (state.schedRegion !== 'all') {
        /* 지점 칩: OR 합집합 — 소속 사람 일정 OR 그 지역에서 열리는 일정 OR 전 지점 공통 */
        var rg = state.schedRegion;
        if (!info.staffRegions[rg] && !info.placeRegions[rg] && !schedIsCommon(info)) return false;
      }
      return true;
    });
  }
  /* 1줄 지점 칩 */
  function schedRegionChipsHtml() {
    var h = '<div class="pills sch-region-pills" role="tablist" aria-label="지점 선택">';
    h += '<button type="button" class="pill sch-rchip' + (state.schedRegion === 'all' ? ' active' : '') + '" data-action="sched-region" data-value="all" aria-pressed="' + (state.schedRegion === 'all') + '">전체</button>';
    SCHED_REGIONS.forEach(function (rg) {
      var on = state.schedRegion === rg.id;
      h += '<button type="button" class="pill sch-rchip' + (on ? ' active' : '') + '" style="--rc:' + rg.color + '" data-action="sched-region" data-value="' + rg.id + '" aria-pressed="' + on + '"><i></i>' + esc(rg.label) + '</button>';
    });
    return h + '</div>';
  }
  /* 2줄 이름 칩 (선택 지점 소속만, 1줄 가로 스크롤) */
  function schedStaffChipsHtml() {
    var names = schedStaffNamesForRegion(state.schedRegion);
    var h = '<div class="pills sch-staff-pills" role="tablist" aria-label="이름 선택">';
    h += '<button type="button" class="pill sch-nchip sch-nchip-all' + (state.schedAssignee === 'all' ? ' active' : '') + '" data-action="sched-assignee" data-value="all" aria-pressed="' + (state.schedAssignee === 'all') + '">전체</button>';
    names.forEach(function (n) {
      var rg = schedRegionOfStaff(n);
      var on = state.schedAssignee === n;
      var col = rg ? rg.color : '#8A6100';
      h += '<button type="button" class="pill sch-nchip' + (on ? ' active' : '') + '" style="--rc:' + col + '" data-action="sched-assignee" data-value="' + esc(n) + '" aria-pressed="' + on + '"><i></i>' + esc(n === SCHED_BRANCH_HEAD ? n + ' 지점장' : n) + ' <small>' + schedStaffCount(n) + '</small></button>';
    });
    return h + '</div>';
  }
  /* 필터 결과 한 줄 서브 라벨 (예: 충남 · 김해인·최정임·김란·신예원) */
  function schedFilterSubHtml() {
    var txt;
    if (state.schedAssignee !== 'all') {
      txt = '이름 · ' + state.schedAssignee + (state.schedAssignee === SCHED_BRANCH_HEAD ? ' 지점장' : '') + ' — 지역 제한 없이 본인 일정 + 공통';
    } else if (state.schedRegion !== 'all') {
      txt = schedRegionLabel(state.schedRegion) + ' · ' + schedStaffNamesForRegion(state.schedRegion).join('·');
    } else {
      txt = '전체 지점 · 충남·대전·충북 15명 + 지점장';
    }
    return '<div class="sch-filter-sub"><span>' + esc(txt) + '</span><b>' + filteredSchedules().length + '건</b></div>';
  }
  function schedAnchorDate() {
    var a = state.schedAnchor ? new Date(state.schedAnchor + 'T00:00:00') : new Date();
    a.setHours(0, 0, 0, 0);
    return a;
  }
  /* 달력 주(일~토 고정): 그 달의 1일이 든 주부터 말일이 든 주까지 */
  function schedMonthWeeks(y, m) {
    var first = new Date(y, m, 1);
    var last = new Date(y, m + 1, 0);
    var cur = new Date(first); cur.setDate(1 - first.getDay());
    var end = new Date(last); end.setDate(last.getDate() + (6 - last.getDay()));
    var out = [];
    while (cur <= end) {
      var w = { start: new Date(cur), end: new Date(cur) };
      w.end.setDate(w.end.getDate() + 6);
      w.startKey = dateKey(w.start); w.endKey = dateKey(w.end);
      w.days = [];
      for (var i = 0; i < 7; i++) { var d = new Date(w.start); d.setDate(d.getDate() + i); w.days.push(d); }
      out.push(w);
      cur.setDate(cur.getDate() + 7);
    }
    return out;
  }
  function schedWeekInfo(anchor) {
    var y = anchor.getFullYear(), m = anchor.getMonth();
    var weeks = schedMonthWeeks(y, m);
    var aKey = dateKey(anchor);
    var idx = 0;
    for (var i = 0; i < weeks.length; i++) {
      if (aKey >= weeks[i].startKey && aKey <= weeks[i].endKey) { idx = i; break; }
    }
    return { y: y, m: m, weeks: weeks, idx: idx, week: weeks[idx] };
  }
  function schedMove(unit, dir) {
    var a = schedAnchorDate();
    if (unit === 'month') a = new Date(a.getFullYear(), a.getMonth() + dir, 1);
    else if (unit === 'week') a.setDate(a.getDate() + 7 * dir);
    else a.setDate(a.getDate() + dir);
    state.schedAnchor = dateKey(a);
    if (unit !== 'month') state.schedWeekSel = state.schedAnchor;
    rerenderKeepScroll();
  }
  function schedWeekPick(ym, idx) {
    var p = String(ym || '').split('-');
    var y = Number(p[0]), m = Number(p[1]) - 1;
    var weeks = schedMonthWeeks(y, m);
    var w = weeks[idx];
    if (!w) return;
    var mk = y + '-' + pad2(m + 1);
    var inMonth = w.days.filter(function (d) { return dateKey(d).slice(0, 7) === mk; });
    var withEv = inMonth.filter(function (d) {
      var k = dateKey(d);
      return filteredSchedules().some(function (c) { return c.date <= k && schedEndDate(c) >= k; });
    });
    var pick = withEv.length ? dateKey(withEv[0]) : (inMonth.length ? dateKey(inMonth[0]) : w.startKey);
    state.schedAnchor = pick;
    state.schedWeekSel = pick;
    rerenderKeepScroll();
  }
  function schedScrollToGroup(k) {
    var g = document.getElementById('wk-g-' + k);
    if (!g) return;
    var hdr = document.getElementById('app-header');
    var off = (hdr ? hdr.offsetHeight : 0) + 10;
    var y = g.getBoundingClientRect().top + window.scrollY - off;
    window.scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
  }
  function schedNavHtml(label, unit) {
    return '<div class="tt-head">' +
      '<button type="button" class="tt-nav" data-action="sched-move" data-unit="' + unit + '" data-dir="-1" aria-label="이전">' + ICONS.arrowL + '</button>' +
      '<b class="tt-hlabel">' + esc(label) + '</b>' +
      '<button type="button" class="tt-nav" data-action="sched-move" data-unit="' + unit + '" data-dir="1" aria-label="다음">' + ICONS.arrowR + '</button>' +
      '<button type="button" class="tt-today" data-action="sched-today">오늘</button>' +
    '</div>';
  }
  /* 한 줄 카드: 왼쪽 시간 | 가운데 제목·보조줄 | 오른쪽 담당자 아바타 (TimeTree 리스트 위젯) */
  function schedTimeHtml(c) {
    if (c.allDay) return '<div class="tt-time"><b>종일</b></div>';
    var s = hhmm(c.startsAt);
    var e = c.endsAt ? hhmm(c.endsAt) : '';
    return '<div class="tt-time"><b>' + esc(s) + '</b>' + (e && e !== s ? '<small>~' + esc(e) + '</small>' : '') + '</div>';
  }
  function schedSubHtml(c, dayKey) {
    var kind = schedKindLabel(c);
    var col = schedColor(c);
    var names = schedAssignees(c);
    var bits = [];
    if (dayKey && c.date < dayKey) bits.push('전일부터');
    if (names.length === 1) bits.push(esc(names[0]));
    else if (names.length > 1) bits.push(esc(names[0]) + ' 외 ' + (names.length - 1) + '명');
    if (c.place) bits.push(esc(c.place));
    var range = schedEndDate(c) !== c.date
      ? '<span class="tt-range">' + esc(schedShortDate(c.date)) + '–' + esc(schedShortDate(schedEndDate(c))) + '</span>' : '';
    return '<span class="tt-sub"><span class="tt-kind" style="--sc:' + col + '"><i></i>' + esc(kind) + '</span>' + range +
      (bits.length ? '<span class="tt-who">' + bits.join(' · ') + '</span>' : '') + schedFilterTagHtml(c) + '</span>';
  }
  function ttRowHtml(c, dayKey) {
    var names = schedAssignees(c);
    return '<div class="tt-row' + (schedTypeOf(c) === 'holiday' ? ' is-hol' : '') + '">' +
      schedTimeHtml(c) +
      '<div class="tt-main"><b class="tt-title">' + esc(c.title) + '</b>' + schedSubHtml(c, dayKey) + '</div>' +
      schedAvHtml(names, SCHED_AV_MAX) +
    '</div>';
  }
  /* ---------- 월별: 주 단위 행 + 가로 색상 바(여러 날 일정은 칸을 가로질러 연속) ---------- */
  function schedMonthHtml(anchor) {
    var y = anchor.getFullYear(), m = anchor.getMonth();
    var ym = y + '-' + pad2(m + 1);
    var weeks = schedMonthWeeks(y, m);
    var items = filteredSchedules();
    var todayKey = dateKey(new Date());
    var h = '<div class="tt-card mo-card">' + schedNavHtml(y + '년 ' + (m + 1) + '월', 'month');
    h += '<div class="mo-dow">' + DOW.map(function (d, i) {
      return '<span class="' + (i === 0 ? 'sun' : i === 6 ? 'sat' : '') + '">' + d + '</span>';
    }).join('') + '</div>';
    weeks.forEach(function (w) {
      var segs = [];
      items.forEach(function (c) {
        var cs = c.date, ce = schedEndDate(c);
        if (ce < w.startKey || cs > w.endKey) return;
        var s = cs < w.startKey ? w.startKey : cs;
        var e = ce > w.endKey ? w.endKey : ce;
        segs.push({ c: c, c0: schedDayDiff(w.startKey, s), c1: schedDayDiff(w.startKey, e), s: s });
      });
      segs.forEach(function (sg) { sg.span = sg.c1 - sg.c0; });
      segs.sort(function (a, b) {
        if (a.c0 !== b.c0) return a.c0 - b.c0;
        if (a.span !== b.span) return b.span - a.span;
        return String(a.c.startsAt).localeCompare(String(b.c.startsAt));
      });
      var laneEnds = [];
      segs.forEach(function (sg) {
        sg.lane = -1;
        for (var i = 0; i < laneEnds.length; i++) {
          if (laneEnds[i] < sg.c0) { sg.lane = i; laneEnds[i] = sg.c1; return; }
        }
        if (laneEnds.length < SCHED_MAX_LANES) { sg.lane = laneEnds.length; laneEnds.push(sg.c1); }
      });
      var hidden = {};
      segs.forEach(function (sg) {
        if (sg.lane >= 0) return;
        for (var d = sg.c0; d <= sg.c1; d++) hidden[d] = (hidden[d] || 0) + 1;
      });
      h += '<div class="mo-week">';
      w.days.forEach(function (d, i) {
        var k = dateKey(d);
        var cls = 'mo-cell' + (i === 0 ? ' sun' : i === 6 ? ' sat' : '') + (k.slice(0, 7) !== ym ? ' out' : '') + (k === todayKey ? ' today' : '');
        h += '<button type="button" class="' + cls + '" data-action="sched-day-sheet" data-date="' + k + '" aria-label="' + esc(fmtDateKr(d)) + ' 일정 보기">' +
          '<span class="mo-num">' + d.getDate() + '</span>' +
          (hidden[i] ? '<span class="mo-more">+' + hidden[i] + '</span>' : '') +
        '</button>';
      });
      segs.forEach(function (sg) {
        if (sg.lane < 0) return;
        var c = sg.c;
        var col = schedColor(c);
        var timeLbl = c.allDay ? '종일' : c.time;
        var cls = 'mo-bar' + (schedPastel(c) ? ' pastel' : '') +
          (c.date < w.startKey ? ' cont-l' : '') + (schedEndDate(c) > w.endKey ? ' cont-r' : '');
        h += '<button type="button" class="' + cls + '" style="grid-column:' + (sg.c0 + 1) + ' / span ' + (sg.c1 - sg.c0 + 1) + ';grid-row:' + (sg.lane + 2) + ';--sc:' + col + '" data-action="sched-day-sheet" data-date="' + esc(sg.s) + '" title="' + esc(timeLbl + ' · ' + c.title) + '">' +
          '<span>' + esc(c.title) + '</span></button>';
      });
      h += '</div>';
    });
    h += '</div>';
    return h;
  }
  /* ---------- 주별: 고정 달력 주차(일~토) 7일 스트립 + 그 주 전체 날짜순 리스트 ---------- */
  function schedWeekHtml(anchor) {
    var info = schedWeekInfo(anchor);
    var w = info.week;
    var ym = info.y + '-' + pad2(info.m + 1);
    var items = filteredSchedules();
    var todayKey = dateKey(new Date());
    var selKey = state.schedWeekSel;
    if (!selKey || selKey < w.startKey || selKey > w.endKey) selKey = dateKey(anchor);
    var h = '<div class="tt-card wk-card">' + schedNavHtml(info.y + '년 ' + (info.m + 1) + '월 ' + (info.idx + 1) + '주차', 'week');
    h += '<div class="wk-chips" role="tablist" aria-label="주차 선택">' + info.weeks.map(function (ww, i) {
      return '<button type="button" class="wk-chip' + (i === info.idx ? ' active' : '') + '" data-action="sched-week-idx" data-month="' + ym + '" data-idx="' + i + '">' + (i + 1) + '주</button>';
    }).join('') + '</div>';
    h += '<div class="wk-strip">' + w.days.map(function (d, i) {
      var k = dateKey(d);
      var dayItems = items.filter(function (c) { return c.date <= k && schedEndDate(c) >= k; }).sort(schedSort);
      var dots = dayItems.slice(0, SCHED_DOT_MAX).map(function (c) { return '<i style="background:' + schedColor(c) + '"></i>'; }).join('');
      if (dayItems.length > SCHED_DOT_MAX) dots += '<i class="wk-plus">+</i>';
      var cls = 'wk-day' + (i === 0 ? ' sun' : i === 6 ? ' sat' : '') + (k === selKey ? ' sel' : '') + (k === todayKey ? ' today' : '') + (k.slice(0, 7) !== ym ? ' out' : '');
      return '<button type="button" class="' + cls + '" data-action="sched-week-sel" data-date="' + k + '" aria-pressed="' + (k === selKey ? 'true' : 'false') + '">' +
        '<span class="wk-dow">' + DOW[i] + '</span>' +
        '<span class="wk-num">' + d.getDate() + '</span>' +
        '<span class="wk-dots">' + dots + '</span>' +
      '</button>';
    }).join('') + '</div>';
    var grouped = {};
    items.forEach(function (c) {
      if (schedEndDate(c) < w.startKey || c.date > w.endKey) return;
      var from = c.date < w.startKey ? w.startKey : c.date;
      (grouped[from] = grouped[from] || []).push(c);
    });
    var keys = Object.keys(grouped).sort();
    if (!keys.length) {
      h += '<div class="empty wk-empty">이 주에는 일정이 없습니다.</div></div>';
      return h;
    }
    if (!grouped[selKey]) {
      var sd = new Date(selKey + 'T00:00:00');
      h += '<div class="wk-note">' + esc((sd.getMonth() + 1) + '/' + sd.getDate() + ' (' + DOW[sd.getDay()] + ')') + '에는 이 주에 일정이 없어요</div>';
    }
    h += '<div class="wk-list">' + keys.map(function (k) {
      var dd = new Date(k + 'T00:00:00');
      var list = grouped[k].slice().sort(schedSort);
      var out = k.slice(0, 7) !== ym;
      return '<section class="wk-group' + (k === selKey ? ' is-focus' : '') + '" id="wk-g-' + k + '">' +
        '<div class="wk-gh"><b' + (out ? ' class="out"' : '') + '>' + (dd.getMonth() + 1) + '/' + dd.getDate() + ' (' + DOW[dd.getDay()] + ')</b>' +
          (k === todayKey ? '<span class="wk-gh-today">오늘</span>' : '') +
          '<span class="wk-gh-n">' + list.length + '건</span></div>' +
        '<div class="tt-list">' + list.map(function (c) { return ttRowHtml(c, k); }).join('') + '</div>' +
      '</section>';
    }).join('') + '</div>';
    h += '</div>';
    return h;
  }
  /* ---------- 일별: 선택한 하루만 — 종일 상단 고정 + 시간순 타임라인 ---------- */
  function schedDayItems(k) {
    return filteredSchedules().filter(function (c) { return c.date <= k && schedEndDate(c) >= k; }).sort(schedSort);
  }
  function schedDayHtml(anchor) {
    var k = dateKey(anchor);
    var items = schedDayItems(k);
    var allDay = items.filter(function (c) { return c.allDay; });
    var timed = items.filter(function (c) { return !c.allDay; });
    var label = anchor.getFullYear() + '년 ' + (anchor.getMonth() + 1) + '월 ' + anchor.getDate() + '일 (' + DOW[anchor.getDay()] + ')';
    var h = '<div class="tt-card dy-card">' + schedNavHtml(label, 'day');
    if (!items.length) {
      h += '<div class="dy-empty">이 날은 일정이 없습니다.</div></div>';
      return h;
    }
    if (allDay.length) {
      h += '<div class="dy-allday"><div class="dy-ad-h">종일</div><div class="tt-list">' + allDay.map(function (c) { return ttRowHtml(c, k); }).join('') + '</div></div>';
    }
    if (timed.length) {
      h += '<div class="dy-tl">' + timed.map(function (c) {
        var col = schedColor(c);
        var names = schedAssignees(c);
        var e = c.endsAt ? hhmm(c.endsAt) : '';
        return '<div class="dy-item">' +
          '<div class="dy-time"><b>' + esc(hhmm(c.startsAt)) + '</b>' + (e ? '<small>~' + esc(e) + '</small>' : '') + '</div>' +
          '<div class="dy-rail"><i style="background:' + col + '"></i></div>' +
          '<div class="dy-body"><b class="tt-title">' + esc(c.title) + '</b>' + schedSubHtml(c, k) + schedAvHtml(names, 4) + '</div>' +
        '</div>';
      }).join('') + '</div>';
    }
    h += '</div>';
    return h;
  }
  /* ---------- 타임트리에서 수정 ↗ (v24 · 2027-01-01 #26727) ----------
     TimeTree 동기화 일정(external_id = 32자리 hex)은 그 이벤트의 TimeTree 페이지로 바로 연다.
     - 캘린더 alias는 source로 구분(실제 TimeTree URL에서 확인): 교육 → ftzyyCjTbGuT · 휴무 → 1hqSwrQey6Mb
     - 앱에서 직접 만든 일정(external_id 없음)은 링크를 만들지 않는다(깨진 URL 금지) */
  var TIMETREE_CAL_ALIAS = { timetree_education: 'ftzyyCjTbGuT', timetree_holiday: '1hqSwrQey6Mb' };
  function timetreeEditUrl(c) {
    var ext = c && c.externalId ? String(c.externalId) : '';
    if (!/^[0-9a-f]{32}$/i.test(ext)) return '';
    var cal = TIMETREE_CAL_ALIAS[c.source || ''];
    if (cal) return 'https://timetreeapp.com/calendars/' + cal + '/events/' + ext;
    // source를 알 수 없을 때만 그 주의 주별 페이지로 (지어낸 ID를 넣지 않는다)
    var d = new Date(c.date + 'T00:00:00');
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return 'https://timetreeapp.com/calendars/weekly/' + d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function timetreeEditBtnHtml(c) {
    var url = timetreeEditUrl(c);
    if (!url) return '<p class="tt-app-note">앱에서 직접 만든 일정 · 앱 안에서 수정</p>';
    return '<a class="tt-edit-link" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer" aria-label="' + esc(c.title + ' — 타임트리에서 수정 (새 창으로 열기)') + '">' +
      '<span>타임트리에서 수정 <b aria-hidden="true">↗</b></span></a>';
  }
  /* ---------- 날짜 칸 탭 → 그 날 전체 일정 바텀시트 ---------- */
  function openSchedDaySheet(k) {
    var items = schedDayItems(k);
    var dd = new Date(k + 'T00:00:00');
    var todayKey = dateKey(new Date());
    var sheet = document.getElementById('agency-sheet');
    var h = '<div class="sheet-handle"></div>' +
      '<div class="sheet-head"><div><span class="sheet-kicker">일정 · ' + dd.getFullYear() + '년</span><h3 class="sheet-title">' + (dd.getMonth() + 1) + '월 ' + dd.getDate() + '일 (' + DOW[dd.getDay()] + ')</h3></div>' +
      '<button type="button" class="icon-close" data-action="close-sheet" aria-label="닫기">×</button></div>' +
      '<div class="sheet-badges"><span class="badge badge-blue">' + items.length + '건</span>' +
        (k === todayKey ? '<span class="badge badge-on">오늘</span>' : '') + '</div>';
    if (!items.length) h += '<div class="empty" style="margin-top:10px;">이 날은 일정이 없습니다.</div>';
    else h += '<div class="tt-list sheet-tt-list">' + items.map(function (c) {
      return '<div class="sheet-sched-item">' + ttRowHtml(c, k) + timetreeEditBtnHtml(c) + '</div>';
    }).join('') + '</div>';
    h += '<button type="button" class="dy-open-btn" data-action="sched-open-day" data-date="' + k + '">이 날 일별로 보기</button>' +
      '<p class="sheet-note">TimeTree 동기화 일정 · 수정은 타임트리에서</p>';
    sheet.innerHTML = h;
    openSheet(sheet);
    sheet.scrollTop = 0;
  }
  /* ---------- 일정 탭 맨 위 NH 연락처 · FAX · 신전산 · 청구서 + 충청GA 연락망 카드 (v31 #28472·#28484) ----------
     기본은 접힌 슬림 바(달력이 바로 보이게) · 누르면 약관 캡처 그대로의 전체 카드가 열린다. */
  var SCT_ID_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="8.5" cy="11" r="2"/><path d="M5.8 16c.6-1.2 1.6-1.8 2.7-1.8s2.1.6 2.7 1.8"/><path d="M14 10.2h4M14 14h3"/></svg>';
  var SCT_CHROME_ICON = '<svg class="sct-ext-chrome" viewBox="0 0 48 48" aria-hidden="true" focusable="false"><path fill="#EA4335" d="M24 24 41.32 14A20 20 0 0 0 6.68 14Z"/><path fill="#FBBC05" d="M24 24 41.32 14A20 20 0 0 1 24 44Z"/><path fill="#34A853" d="M24 24 6.68 14A20 20 0 0 0 24 44Z"/><circle cx="24" cy="24" r="10.2" fill="#fff"/><circle cx="24" cy="24" r="8" fill="#4285F4"/></svg>';
  var SCT_DL_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11"/><path d="M7 10.5 12 15.5 17 10.5"/><path d="M5 19.5h14"/></svg>';
  var SCT_PHONE_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92Z"/></svg>';
  var SCT_FAX_LIST = [['동의서', '0505-060-5019'], ['청구서', '0505-060-7000'], ['청약서', '0505-060-6055']];
  var SCT_TEL_LIST = [['전산문의', '1644-0096', 'tel:16440096'], ['고객센터', '1644-9000', 'tel:16449000'], ['모니터링', '1644-9600', 'tel:16449600']];
  var SCT_GROUPS = [
    { id: 'hq', label: '지점장 · 총무' },
    { id: 'dj', label: '대전' },
    { id: 'cb', label: '충북' },
    { id: 'cn', label: '충남' }
  ];
  var SCT_RANK_CLS = { '지점장': 'hq', '총무': 'staff', 'RM': 'rm', 'HM': 'hm', 'PM': 'pm' };
  var SCT_CLAIM_PDF_URL = 'https://haeintime.github.io/nh-claim-form.pdf';   /* 공개 명함 페이지에 실제 배포된 NH 보험금 청구서 PDF 7쪽 (2027-01-01 HTTP 200 확인) */
  function sctTelHref(phone) { return 'tel:' + String(phone || '').replace(/[^0-9+]/g, ''); }
  function sctPhoneEmpty(phone) {
    var d = String(phone || '').replace(/[^0-9]/g, '');
    return !d || d === '01000000000' || /^0+$/.test(d);
  }
  function schedContactsCardHtml() {
    var open = !!state.schedContactsOpen;
    var total = CHUNGCHEONG_CONTACTS.length;
    var h = '<section class="sct-card' + (open ? ' is-open' : '') + '" aria-label="NH 연락처 · 충청GA 연락망">' +
      '<button type="button" class="sct-bar" data-action="toggle-sched-contacts" aria-expanded="' + (open ? 'true' : 'false') + '">' +
        '<span class="sct-bar-txt">📞 NH 연락처 <i>·</i> FAX <i>·</i> 충청GA ' + total + '명</span>' +
        '<span class="sct-bar-tg">' + (open ? '접기 ∧' : '열기 ∨') + '</span>' +
      '</button>';
    if (!open) return h + '</section>';

    var faxHtml = SCT_FAX_LIST.map(function (f) {
      return '<button type="button" class="sct-cell sct-fax" data-action="copy-fax" data-copy="' + esc(f[1]) + '" data-fax-name="' + esc(f[0]) + '" aria-label="' + esc(f[0] + ' 팩스 ' + f[1] + ' — 누르면 번호 복사') + '">' +
        '<span class="sct-line1"><span class="sct-label">' + esc(f[0]) + '</span></span>' +
        '<span class="sct-num">' + esc(f[1]) + '</span></button>';
    }).join('');
    var telHtml = SCT_TEL_LIST.map(function (t) {
      return '<a class="sct-cell sct-tel" href="' + esc(t[2]) + '" aria-label="' + esc(t[0] + ' ' + t[1] + ' — 누르면 바로 전화 연결') + '">' +
        '<span class="sct-line1"><span class="sct-label">' + esc(t[0]) + '</span></span>' +
        '<span class="sct-num">' + esc(t[1]) + '</span></a>';
    }).join('');

    var groupsHtml = SCT_GROUPS.map(function (g) {
      var people = CHUNGCHEONG_CONTACTS.filter(function (c) { return c.group === g.id; });
      if (!people.length) return '';
      var rows = people.map(function (c) {
        var rk = '<span class="sct-rk sct-rk-' + (SCT_RANK_CLS[c.role] || 'staff') + '">' + esc(c.role) + '</span>';
        if (sctPhoneEmpty(c.phone)) {
          return '<div class="sct-per is-none" aria-label="' + esc(c.role + ' ' + c.name + ' 연락처 미등록') + '">' + rk +
            '<b class="sct-pname">' + esc(c.name) + '</b><span class="sct-pnone">미등록</span></div>';
        }
        return '<a class="sct-per" href="' + esc(sctTelHref(c.phone)) + '" aria-label="' + esc(c.role + ' ' + c.name + ' ' + c.phone + ' — 누르면 바로 전화 연결') + '">' + rk +
          '<b class="sct-pname">' + esc(c.name) + '</b><span class="sct-pnum">' + esc(c.phone) + '</span><span class="sct-pcall" aria-hidden="true">' + SCT_PHONE_ICON + '</span></a>';
      }).join('');
      return '<div class="sct-group" data-group="' + esc(g.id) + '">' +
        '<div class="sct-ghead"><span class="sct-gtag sct-gtag-' + esc(g.id) + '">' + esc(g.label) + '</span><span class="sct-gcnt">' + people.length + '명</span></div>' +
        '<div class="sct-people">' + rows + '</div>' +
      '</div>';
    }).join('');

    h += '<p class="sct-alert" role="note">' + SCT_ID_ICON + '<span>청약 시 고객 신분증 <strong>필수</strong></span></p>' +
      '<div class="sct-inner">' +
        '<div class="sct-grid sct-grid-base">' +
          '<div class="sct-col sct-col-fax"><div class="sct-colhead"><span class="sct-tag">FAX</span><span class="sct-hint">누르면 복사</span></div>' + faxHtml + '</div>' +
          '<div class="sct-col sct-col-tel"><div class="sct-colhead"><span class="sct-tag sct-tag-tel">TEL</span><span class="sct-hint">누르면 전화</span></div>' + telHtml + '</div>' +
        '</div>' +
        '<p class="sct-scope" role="note" aria-label="설계지원 안내: 일반보험·장기재물 설계지원, 단체상해·여행자 보험 제외"><span class="sct-scope-in">일반보험·장기재물 설계지원</span><span class="sct-scope-sep" aria-hidden="true">·</span><span class="sct-scope-ex">단체상해·여행자 보험 제외</span></p>' +
        '<div class="sct-grid sct-grid-support">' +
          '<div class="sct-col sct-col-fax">' +
            '<button type="button" class="sct-cell sct-fax" data-action="copy-fax" data-copy="0505-060-5557" data-fax-name="설계지원" aria-label="설계지원 팩스 0505-060-5557 09~18시 — 누르면 번호 복사">' +
              '<span class="sct-line1"><span class="sct-label">설계지원</span><span class="sct-sub">09~18시</span></span>' +
              '<span class="sct-num">0505-060-5557</span></button>' +
          '</div>' +
          '<div class="sct-col sct-col-tel">' +
            '<a class="sct-cell sct-tel" href="tel:0269386000" aria-label="설계지원 02-6938-6000 — 누르면 바로 전화 연결">' +
              '<span class="sct-line1"><span class="sct-label">설계지원</span></span>' +
              '<span class="sct-num">02-6938-6000</span></a>' +
          '</div>' +
        '</div>' +
        '<div class="sct-ext"><a class="sct-ext-link" href="https://ss.nhfire.co.kr" target="_blank" rel="noopener noreferrer" aria-label="NH 신전산 ss.nhfire.co.kr — 크롬 권장, 새 창으로 열기">' +
          '<span class="sct-ext-left"><span class="sct-tag">WEB</span><span class="sct-ext-name">NH 신전산</span>' + SCT_CHROME_ICON + '<span class="sct-ext-sub">크롬 권장</span></span>' +
          '<span class="sct-ext-right"><span class="sct-ext-url">ss.nhfire.co.kr</span><span class="sct-ext-chip">열기 ↗</span></span>' +
        '</a></div>' +
        '<div class="sct-claim"><a class="sct-claim-link" href="' + SCT_CLAIM_PDF_URL + '" download="NH농협손해보험_보험금청구서.pdf" target="_blank" rel="noopener" aria-label="NH농협손해보험 보험금 청구서 PDF 다운로드 — 7쪽, 누르면 파일 받기">' +
          '<span class="sct-claim-left"><span class="sct-claim-tag">PDF</span><span class="sct-claim-col"><span class="sct-claim-name">보험금 청구서 다운로드</span><span class="sct-claim-sub">NH농협손해보험 · PDF 7쪽</span></span></span>' +
          '<span class="sct-claim-chip">' + SCT_DL_ICON + '다운로드</span>' +
        '</a></div>' +
        '<div class="sct-roster">' +
          '<div class="sct-roster-head"><span class="sct-roster-title">충청GA 연락망 <em>(' + total + '명)</em></span><span class="sct-roster-sub">번호를 누르면 바로 전화</span></div>' +
          groupsHtml +
        '</div>' +
      '</div>' +
    '</section>';
    return h;
  }

  function viewSchedule() {
    var isReal = state.mode === 'real';
    var h = pageHead('일정', isReal ? 'TimeTree 충청GA 교육 및 전체일정 · 휴무스케줄 동기화 · 월별/주별/일별' : '샘플 모드 — 일정 달력은 로그인 후 표시됩니다');
    if (!isReal) {
      h += '<div class="empty">로그인하면 TimeTree에서 동기화된 충청GA 교육·휴무 일정을 월별·주별·일별로 볼 수 있습니다.</div>';
      return h;
    }
    h += schedContactsCardHtml();     /* v31 #28472 — 일정 탭 맨 위 연락처·FAX·충청GA 17명 카드 (기본 접힘) */
    var views = [['month', '월별'], ['week', '주별'], ['day', '일별']];
    h += '<div class="pills seg-pills">' + views.map(function (v) {
      return '<button type="button" class="pill' + (state.schedView === v[0] ? ' active' : '') + '" data-action="sched-view" data-value="' + v[0] + '">' + v[1] + '</button>';
    }).join('') + '</div>';
    h += schedRegionChipsHtml();      /* 1줄 — 지점 칩: 전체 · 충남 · 대전 · 충북 */
    h += schedStaffChipsHtml();       /* 2줄 — 이름 칩: 지점별 소속(전체면 15명 + 지점장) */
    h += schedFilterSubHtml();        /* 결과 한 줄 서브 라벨 + 건수 */
    h += '<div class="pills tt-type-pills">' + [['all', '전체'], ['education', '교육'], ['holiday', '휴무·생일']].map(function (f) {
      return '<button type="button" class="pill' + (state.schedType === f[0] ? ' active' : '') + '" data-action="sched-type" data-value="' + f[0] + '">' + f[1] + '</button>';
    }).join('') + '</div>';
    var a = schedAnchorDate();
    if (state.schedView === 'week') h += schedWeekHtml(a);
    else if (state.schedView === 'day') h += schedDayHtml(a);
    else h += schedMonthHtml(a);
    h += '<p class="sched-src-note">출처 · TimeTree 「충청GA 교육 및 전체일정」·「충청GA 휴무스케줄」 읽기 전용 동기화</p>';
    return h;
  }

  /* ---------- 지사 [실적] 상세 시트 ---------- */
  function openBranchPerf(branchId) {
    var b = null;
    for (var i = 0; i < state.branches.length; i++) { if (state.branches[i].id === branchId) { b = state.branches[i]; break; } }
    if (!b) { toast('지사 정보를 찾지 못했어요'); return; }
    function won0(v) { return Number(v || 0).toLocaleString('ko-KR') + '원'; }
    function pct(v) { return v == null ? '–' : ((v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v * 100).toFixed(2) + '%'); }
    var amount09 = b.amount09 || 0, amount10 = b.prev || 0, amount11 = b.amount || 0;
    var rate10 = amount09 > 0 ? (amount10 - amount09) / amount09 : null;
    var rate11 = b.deltaRate;
    var h = '<div class="sheet-handle"></div>' +
      '<div class="sheet-head"><div><span class="sheet-kicker">' + esc(b.code || '') + (b.regionName ? ' · ' + esc(b.regionName) : '') + '</span><h3 class="sheet-title">' + esc(b.name) + '</h3></div>' +
      '<button type="button" class="icon-close" data-action="close-sheet" aria-label="닫기">×</button></div>' +
      '<div class="sheet-badges"><span class="hq-chip">' + esc(b.hqName || '') + '</span>' +
        (b.active ? '<span class="badge badge-on">가동</span>' : '<span class="badge badge-off">미가동</span>') +
      '</div>' +
      (b.address ? '<div class="bp-addr-row"><p class="bp-addr">' + esc(branchAddressClean(b.address)) + '</p>' +
        (branchMapUrl(b.address) ? '<a class="bp-map-link" href="' + esc(branchMapUrl(b.address)) + '" target="_blank" rel="noopener noreferrer">🗺️ 지도 열기</a>' : '') + '</div>' : '') +
      '<div class="sheet-section-title">최근 3개월 순실적 <small>2026년 9~11월</small></div>' +
      '<div class="bp-months">' +
        '<div class="bp-m"><span>9월</span><b>' + esc(won0(amount09)) + '</b></div>' +
        '<div class="bp-m"><span>10월</span><b>' + esc(won0(amount10)) + '</b><em class="' + deltaCls(amount10 - amount09) + '">' + esc(rate10 == null ? '–' : pct(rate10)) + '</em></div>' +
        '<div class="bp-m"><span>11월</span><b>' + esc(won0(amount11)) + '</b><em class="' + (rate11 == null ? (amount11 - amount10 >= 0 ? 'up' : 'down') : (rate11 > 0 ? 'up' : rate11 < 0 ? 'down' : 'flat')) + '">' + esc(rate11 != null ? pct(rate11) : (b.deltaNote || '–')) + '</em></div>' +
      '</div>' +
      '<div class="drill-stats">' +
        '<div><span>11월 유실적 사용인</span><b>' + (b.activePeople == null ? '–' : b.activePeople + '명') + '</b></div>' +
        '<div><span>10만원 이상</span><b>' + (b.active10 == null ? '–' : b.active10 + '명') + '</b></div>' +
        '<div><span>P/F (11월)</span><b>' + (b.pf == null ? '–' : (b.pf * 100).toFixed(2) + '%') + '</b></div>' +
      '</div>' +
      '<div class="drill-stats">' +
        '<div><span>10만원 신규 진입</span><b>' + (b.newEntrants == null ? '–' : b.newEntrants + '명') + '</b></div>' +
        '<div><span>10만원 이탈</span><b>' + (b.churned == null ? '–' : b.churned + '명') + '</b></div>' +
        '<div><span>전월 대비 증감</span><b class="' + deltaCls(b.delta) + '">' + esc(deltaLabel(b.delta)) + '</b></div>' +
      '</div>' +
      '<p class="sheet-note">2026년 11월 기준 · 18영업일 누계</p>';
    var sheet = document.getElementById('agency-sheet');
    sheet.innerHTML = h;
    openSheet(sheet);
    sheet.scrollTop = 0;
  }

  /* =====================================================================
     홈 (실데이터) — v23 아침 출근 3초 황금 배치
     ① 슬림 인사 카드 + 핵심 숫자 3개(26.11 순실적 · 전월 대비 · 사용인 가동)
     ② 🔔 요청일지 알림 (4배지)
     ③ 📅 오늘 일정 + 📍 오늘 방문 대리점
     ④ 🏆 시상 근접자 (미리보기 3명 + 전체 10명 보기)
     — 통합 검색은 헤더 🔍 아이콘 → 시트, 보험료 계산기·KCD-9 는 각 탭에서
     ===================================================================== */
  function viewRealHome() {
    var p = state.profile || {};
    var latest = state.summary.length ? state.summary[state.summary.length - 1] : null;

    /* ① 슬림 인사 카드 + 핵심 숫자 3개 (같은 카드 하단) — 역할·구역 배지는 헤더에 이미 있으므로 카드에는 인사 한 줄만 */
    var stats;
    if (latest) {
      var rateTxt = latest.deltaRate != null ? (latest.deltaRate > 0 ? '▲ ' : latest.deltaRate < 0 ? '▼ ' : '') + Math.abs(latest.deltaRate * 100).toFixed(2) + '%' : deltaLabel(latest.delta);
      stats = '<div class="home-hero-stats">' +
        '<div><b>' + esc(manwon(latest.amount)) + '</b><span>' + esc(latest.label.slice(2).replace('-', '.') + ' 순실적') + '</span></div>' +
        '<div><b class="' + deltaCls(latest.delta) + '">' + esc(rateTxt) + '</b><span>전월 대비</span></div>' +
        '<div><b>' + (latest.active != null ? latest.active + '명' : '–') + '</b><span>유실적 사용인</span></div>' +
      '</div>';
    } else {
      var tot = sum(state.agencies, 'amount');
      var prev = sum(state.agencies, 'prev');
      var activeA = state.agencies.filter(function (a) { return a.active; }).length;
      stats = '<div class="home-hero-stats">' +
        '<div><b>' + state.agencies.length + '곳</b><span>' + (p.role === 'sales_manager' ? '내 담당 대리점' : '대리점') + '</span></div>' +
        '<div><b class="' + deltaCls(tot - prev) + '">' + esc(deltaLabel(tot - prev)) + '</b><span>전월 대비</span></div>' +
        '<div><b>' + activeA + '곳</b><span>가동 대리점</span></div>' +
      '</div>';
    }
    var h = '<section class="scope-card home-hero">' +
      '<h1 class="scope-title">' + esc(personGreeting(p)) + '</h1>' +
      stats +
    '</section>';

    /* ② 🔔 요청일지 알림 (지원요청 · 부재예정 · 신규체결 · 교육요청) */
    h += reqSummaryBarHtml();

    /* ③ 📅 오늘 일정 (v27: 제목 옆 월별·주별·일별 — 탭 이동 없이 홈 안에서 인플레이스 전환 · 기본 일별=오늘) + 📍 오늘 방문 대리점 */
    var hsView = state.homeSchedView || 'day';
    var hsAnchor = schedAnchorDate();
    var hsF = filteredSchedules();
    var hsCountTxt;
    if (hsView === 'month') {
      var hsk = hsAnchor.getFullYear() + '-' + pad2(hsAnchor.getMonth() + 1);
      hsCountTxt = '이번 달 ' + hsF.filter(function (c) { return c.date.slice(0, 7) === hsk || (c.date < hsk + '-32' && schedEndDate(c) >= hsk + '-01'); }).length + '건';
    } else if (hsView === 'week') {
      var hsw = schedWeekInfo(hsAnchor).week;
      hsCountTxt = '이번 주 ' + hsF.filter(function (c) { return schedEndDate(c) >= hsw.startKey && c.date <= hsw.endKey; }).length + '건';
    } else {
      hsCountTxt = '오늘 ' + schedDayItems(dateKey(new Date())).length + '건';
    }
    h += '<section class="section home-today-sec">' +
      '<div class="section-head home-sched-head">' +
        '<div class="home-sched-title"><h2 class="section-title">📅 오늘 일정</h2>' +
          '<div class="hs-view-toggle" role="tablist" aria-label="홈 일정 보기 전환">' +
            [['month', '월별'], ['week', '주별'], ['day', '일별']].map(function (v) {
              var on = hsView === v[0];
              return '<button type="button" class="hs-vbtn' + (on ? ' on' : '') + '" data-action="home-sched-view" data-value="' + v[0] + '" role="tab" aria-selected="' + (on ? 'true' : 'false') + '">' + v[1] + '</button>';
            }).join('') +
          '</div>' +
        '</div>' +
        '<span class="section-sub">4개 직급 공통 · ' + esc(hsCountTxt) + '</span>' +
      '</div>' +
      (hsView === 'week' ? schedWeekHtml(hsAnchor) : (hsView === 'month' ? schedMonthHtml(hsAnchor) : schedDayHtml(hsAnchor))) +
    '</section>';
    h += visitCheckCardHtml(true);

    /* ④ 🏆 지사 순위 (v28 #27943/#27961: 전체·가동·미가동 필터 칩 3개 — 기본 가동 · 상위 10곳 + 전체 보기 · 내 담당이면 본인 맵핑 지사 전체) */
    var ranks = rankMapOf(state.branches);
    var mineView = state.scope === 'mine';
    var rankFilter = state.homeRankFilter || 'on';
    var activeAll = state.branches.filter(function (b) { return b.active; });
    var inactiveAll = state.branches.filter(function (b) { return !b.active; });
    var rankPool = rankFilter === 'all' ? state.branches : (rankFilter === 'off' ? inactiveAll : activeAll);
    var showAllRank = !mineView && state.showAllBranchesRank && rankPool.length > 10;
    var top = (mineView || showAllRank) ? rankPool : rankPool.slice(0, 10);
    var rankFilterLbl = rankFilter === 'all' ? '전체' : (rankFilter === 'off' ? '미가동' : '가동');
    var rankTitle = mineView ? '내 담당 지사' : (showAllRank ? '지사 순위 · ' + rankFilterLbl + ' ' + rankPool.length + '곳' : '지사 순위 · 상위 ' + top.length + '곳');
    var rankToggle = (!mineView && rankPool.length > 10)
      ? '<button type="button" class="branch-more" data-action="toggle-all-branch-rank" aria-expanded="' + (showAllRank ? 'true' : 'false') + '">' + (showAllRank ? '상위 10곳만 보기 ∧' : '전체 보기 (' + rankPool.length + '곳) ∨') + '</button>'
      : '';
    var rankEmpty = rankFilter === 'off' ? '미가동 지사가 없습니다.' : (rankFilter === 'on' ? '가동 중인 지사가 없습니다.' : '지사가 없습니다.');
    h += '<section class="section home-rank-sec">' +
      '<div class="section-head"><h2 class="section-title">' + rankTitle + '</h2><span class="section-sub">지사 전체 ' + state.branches.length + '곳 · ' + esc(latest ? latest.label.slice(2).replace('-', '.') : '') + ' 순실적순</span></div>' +
      '<div class="pills home-rank-pills" role="tablist" aria-label="지사 순위 필터">' +
        [['all', '전체'], ['on', '가동'], ['off', '미가동']].map(function (x) {
          var on = rankFilter === x[0];
          return '<button type="button" class="pill hrp-btn' + (on ? ' active' : '') + '" role="tab" aria-selected="' + (on ? 'true' : 'false') + '" data-action="set-home-rank-filter" data-value="' + x[0] + '">' + x[1] + '</button>';
        }).join('') +
      '</div>' +
      (top.length ? '<div class="list">' + top.map(function (b) { return realBranchCardHtml(b, ranks[b.id]); }).join('') + '</div>' : '<div class="empty">' + rankEmpty + '</div>') +
      rankToggle +
    '</section>';

    /* ⑤ 🏆 시상 근접자 (예시 10명 · 미리보기 3명 + 전체 10명 보기) */
    h += nearAwardsCardHtml();

    /* v28 #27994: 충청GA지점 월별 요약은 '대리점' 탭 맨 위로 이동 · 하단 바로가기 2개(#27980)는 하단 탭과 중복이라 삭제 */
    return '<div class="home-v23">' + h + '</div>';
  }

  /* ---------- 도로명 주소 정리 · 네이버 지도 검색 URL (v29 · 2027-01-01 #28194) ----------
     "(31109) 충청남도 천안시 … (성정동, 세화프라자)" → "충청남도 천안시 …"
     — 우편번호(5자리 괄호)와 뒤의 괄호 주석(동명·건물명, 중첩 괄호 포함)을 똑 떼고, "10 , 201호" 는 "10, 201호" 로.
     네이버 지도 검색은 우편번호·괄호가 있으면 결과를 못 찾는다(2027-01-01 실기기 확인). */
  function branchAddressClean(addr) {
    var s = String(addr == null ? '' : addr);
    s = s.replace(/^\(\d{5}\)\s*/, '');
    for (var i = 0; i < 3 && /[()]/.test(s); i++) {
      var next = s.replace(/\s*\([^()]*\)\s*/g, ' ');
      if (next === s) break;
      s = next;
    }
    s = s.replace(/[()]/g, ' ');
    s = s.replace(/\s+,/g, ',');
    return s.replace(/\s+/g, ' ').trim();
  }
  function branchMapUrl(addr) {
    var clean = branchAddressClean(addr);
    return clean ? ('https://map.naver.com/p/search/' + encodeURIComponent(clean)) : '';
  }
  /* 담당 부지점장 — 지사가 속한 구역(권역)의 부지점장 프로필(profiles.region_id) 이름.
     profiles 에 부지점장이 없으면 agency.assigned_manager_id 에서 온 b.agencyManager 로 대체. */
  var VICE_TAG_COLOR = { chungnam: '#6D4AC4', daejeon: '#0E7C6A', chungbuk: '#B25E00', sejong: '#B25E00', etc: '#4B5C6E' };
  function viceManagerNameFor(b) {
    var rid = String((b && b.regionId) || '');
    var alt = (rid === 'sejong') ? 'chungbuk' : (rid === 'chungbuk' ? 'sejong' : '');
    var pm = state.profileMap || {};
    var names = [];
    Object.keys(pm).forEach(function (k) {
      var p = pm[k];
      if (!p || p.role !== 'vice_branch_manager') return;
      var pr = String(p.region_id || '');
      if (!(pr === rid || (alt && pr === alt))) return;
      var nm = String(p.display_name || p.manager_name || '').trim();
      if (nm && names.indexOf(nm) < 0) names.push(nm);
    });
    if (names.length) return names.join(' · ');
    return String((b && b.agencyManager) || '').trim();
  }
  function cloneTextClipboard(txt, onDone) {
    var s = String(txt || '');
    if (!s) return;
    function done(ok) { if (onDone) onDone(ok); }
    function fallback() {
      try {
        var ta = document.createElement('textarea');
        ta.value = s; ta.setAttribute('readonly', '');
        ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        var ok = document.execCommand('copy');
        document.body.removeChild(ta);
        done(ok);
      } catch (e) { done(false); }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(s).then(function () { done(true); }).catch(fallback);
    } else fallback();
  }

  /* ---------- 지사 카드 (v29 #28194: 중간 줄 제거 → 색 배지 3개 — 본점(상호) · 담당 부지점장 · 담당 매니저 / [📍 주소] 소형 시트) ---------- */
  function realBranchCardHtml(b, rank) {
    var cls = deltaCls(b.delta);
    var rankCls = rank && rank <= 3 ? ' rank-' + rank : '';
    var addrBtn = b.address
      ? '<button type="button" class="bc-act bc-addr-btn" data-action="open-branch-address" data-branch="' + esc(b.id) + '">' + ICONS.pin + '주소</button>'
      : '<button type="button" class="bc-act bc-map is-off" data-action="no-map" data-name="' + esc(b.name) + '">' + ICONS.pin + '주소</button>';
    var aw = awardForAgency(b.agencyId);
    var awardChip = aw
      ? '<span class="award-chip' + (aw.isCommon ? ' is-common' : '') + '" role="button" tabindex="0" data-action="open-award" data-award="' + esc(aw.key) + '" aria-label="' + esc((aw.isCommon ? '공통 ' : aw.displayName + ' ') + '시상안 보기') + '">🏆 ' + (aw.isCommon ? '공통' : '시상안') + '</span>'
      : '';
    var viceNm = viceManagerNameFor(b);
    /* v31 #28438: '본점(상호)' 배지는 카드 제목의 상호와 겹쳐 중복 → 삭제. 🏆 시상안 · 담당 부지점장 · 담당 매니저만 */
    var tags = (viceNm ? '<span class="bc-tag bc-tag-vice" style="--tc:' + esc(VICE_TAG_COLOR[b.regionId] || VICE_TAG_COLOR.etc) + '" title="담당 부지점장">' + esc(viceNm) + '</span>' : '') +
      (b.managerName ? '<span class="bc-tag bc-tag-mgr" style="--as:' + esc(assigneeColor(b.managerName)) + '" title="담당 매니저">' + esc(b.managerName) + '</span>' : '');
    /* v31 #28438: 카드 안 버튼 역할 분리 — 왼쪽(순위·지사명)=본점 전체 지사 시트 · 오른쪽 금액 영역=지사 실적 시트 */
    return '<div class="agency-card branch-card' + (b.active ? '' : ' is-off') + '">' +
      '<div class="bc-main">' +
        '<button type="button" class="bc-hit" data-action="open-agency" data-id="' + esc(b.agencyId) + '" data-branch="' + esc(b.id) + '" aria-label="' + esc(b.name + ' · 본점 ' + (b.hqName || '') + ' 전체 지사 보기') + '">' +
          '<span class="rank' + rankCls + '">' + (rank || '–') + '</span>' +
          '<span class="agency-main">' +
            '<span class="agency-top"><span class="agency-name-line"><b class="agency-name">' + esc(b.name) + '</b>' +
              '<span class="badge ' + (b.active ? 'badge-on' : 'badge-off') + '">' + (b.active ? '가동' : '미가동') + '</span></span>' + awardChip + '</span>' +
            '<span class="bc-tags">' + tags + '</span>' +
          '</span>' +
        '</button>' +
        '<button type="button" class="agency-amt bc-amt-btn" data-action="open-branch-perf" data-branch="' + esc(b.id) + '" aria-label="' + esc(b.name + ' 실적 보기') + '">' +
          '<span class="bc-amt-col"><b>' + esc(manwon(b.amount)) + '</b><small>' + esc(won(b.amount)) + '</small>' +
            '<span class="agency-delta amt-delta ' + cls + '"><span class="ad-v">' + esc(deltaLabel(b.delta)) + '</span>' + (b.deltaRate != null ? '<span class="ad-r">(' + esc(fmtRate(b.deltaRate)) + ')</span>' : '') + '</span></span>' +
          CHEV +
        '</button>' +
      '</div>' +
      '<div class="bc-acts">' + addrBtn +
        '<button type="button" class="bc-act" data-action="open-agency" data-id="' + esc(b.agencyId) + '">' + ICONS.store + '상세</button>' +
        '<button type="button" class="bc-act bc-perf" data-action="open-branch-perf" data-branch="' + esc(b.id) + '">' + ICONS.chart + '실적</button>' +
      '</div>' +
    '</div>';
  }

  /* ---------- v32 추가 사무실 주소 (branch_extra_addresses) 도우미 (#28564 · #28569) ---------- */
  function extraAddressesOf(branchCode) {
    return (state.extraAddresses || []).filter(function (e) { return String(e.branch_code) === String(branchCode); });
  }
  function canDeleteExtraAddress(e) {
    if (!e || !state.profile) return false;
    if (state.isAdmin) return true;
    if (e.created_by && e.created_by === state.profile.id) return true;
    var r = state.profile.role;
    return r === 'branch_manager' || r === 'vice_branch_manager';
  }
  function addrExtraRowHtml(e, canDel, b) {
    var clean = branchAddressClean(e.address);
    var mapUrl = branchMapUrl(e.address);
    /* v35: 이 사무실도 [방문] 한 번으로 오늘 방문 대리점에 담는다 — 이미 다녀왔으면 ✓ 방문 완료 */
    var place = b ? (b.name + ' (' + (String(e.label || '').trim() || '추가 사무실') + ')') : '';
    var done = !!(b && visitOfficeDone(b.id, place, ''));
    var visitBtn = b ? '<button type="button" class="addr-mini addr-visit' + (done ? ' done' : '') + '" data-action="addr-visit" data-branch="' + esc(b.id) + '" data-office="' + esc(e.id) + '" aria-pressed="' + (done ? 'true' : 'false') + '" aria-label="' + esc((e.label || '추가 사무실') + ' 방문') + '">' + (done ? '✓ 방문 완료' : '방문') + '</button>' : '';
    return '<div class="addr-extra-row" data-extra-id="' + esc(e.id) + '">' +
      '<div class="addr-extra-top">' +
        '<span class="addr-extra-label">' + esc(e.label || '추가 사무실') + '</span>' +
        (e.rep_name ? '<span class="addr-extra-rep">대표 ' + esc(e.rep_name) + '</span>' : '') +
        '<span class="addr-extra-src">' + (e.source === 'sheet_2609' ? '시트' : '내 등록') + '</span>' +
        (canDel ? '<button type="button" class="addr-extra-del" data-action="delete-extra-address" data-id="' + esc(e.id) + '" aria-label="' + esc((e.label || '주소') + ' 삭제') + '">× 삭제</button>' : '') +
      '</div>' +
      '<p class="addr-extra-addr">' + esc(clean) + '</p>' +
      '<div class="addr-extra-acts">' +
        visitBtn +
        '<button type="button" class="addr-mini addr-copy" data-action="copy-branch-addr" data-copy="' + esc(clean) + '">복사</button>' +
        (mapUrl ? '<a class="addr-mini addr-map" href="' + esc(mapUrl) + '" target="_blank" rel="noopener noreferrer">🗺️ 지도</a>' : '') +
      '</div>' +
    '</div>';
  }

  /* ---------- 📍 주소 시트 (v29 #28194 → v32 #28564/#28569) — 대표 도로명 주소 + 추가 사무실 주소(N곳) + [+ 다른 사무실 주소 추가] ---------- */
  function openBranchAddress(branchId, keepScroll) {
    var b = null;
    for (var i = 0; i < state.branches.length; i++) { if (state.branches[i].id === branchId) { b = state.branches[i]; break; } }
    if (!b) { toast('지사 정보를 찾지 못했어요'); return; }
    state.addrSheetBranchId = b.id;
    var clean = branchAddressClean(b.address);
    var mapUrl = branchMapUrl(b.address);
    var extras = extraAddressesOf(b.code);
    /* v35: 기본 주소도 [방문] 으로 오늘 방문 대리점에 담는다 — 추가 사무실이 있으면 '지사명 (기본)', 없으면 '지사명' */
    var basePlace = extras.length ? (b.name + ' (기본)') : b.name;
    var baseDone = visitOfficeDone(b.id, basePlace, extras.length ? b.name : '');
    var formOpen = !!(state.extraForm && state.extraForm.branchId === b.id);
    var sheet = document.getElementById('agency-sheet');
    var prevScroll = sheet ? sheet.scrollTop : 0;
    var h = '<div class="sheet-handle"></div>' +
      '<div class="sheet-head"><div><span class="sheet-kicker">📍 도로명 주소' + (b.hqName ? ' · 본점 ' + esc(b.hqName) : '') + '</span><h3 class="sheet-title">' + esc(b.name) + '</h3></div>' +
      '<button type="button" class="icon-close" data-action="close-sheet" aria-label="닫기">×</button></div>';
    if (!clean) {
      h += '<div class="empty" style="margin-top:10px;">등록된 도로명 주소가 없어요.</div>';
    } else {
      h += (extras.length ? '<div class="addr-base-head">기본 주소</div>' : '') +
        '<div class="addr-box"><span class="addr-ico" aria-hidden="true">📍</span><p class="addr-text">' + esc(clean) + '</p></div>' +
        '<div class="addr-acts">' +
          '<button type="button" class="addr-btn addr-visit' + (baseDone ? ' done' : '') + '" data-action="addr-visit" data-branch="' + esc(b.id) + '" data-office="base" aria-pressed="' + (baseDone ? 'true' : 'false') + '">' + (baseDone ? '✓ 방문 완료' : '방문') + '</button>' +
          '<button type="button" class="addr-btn addr-copy" data-action="copy-branch-addr" data-copy="' + esc(clean) + '">복사</button>' +
          (mapUrl ? '<a class="addr-btn addr-map" href="' + esc(mapUrl) + '" target="_blank" rel="noopener noreferrer">🗺️ 지도 열기</a>' : '') +
        '</div>' +
        '<p class="sheet-note">우편번호를 뺀 도로명 주소로 네이버 지도를 엽니다 · 복사는 도로명 주소만</p>';
    }
    if (extras.length) {
      h += '<div class="addr-extra-head">추가 사무실 주소 <b>' + extras.length + '곳</b></div>' +
        '<div class="addr-extra-list">' + extras.map(function (e) { return addrExtraRowHtml(e, canDeleteExtraAddress(e), b); }).join('') + '</div>';
    }
    h += '<button type="button" class="addr-add-btn' + (formOpen ? ' on' : '') + '" data-action="toggle-extra-form" data-branch="' + esc(b.id) + '" aria-expanded="' + (formOpen ? 'true' : 'false') + '">' + (formOpen ? '∧ 다른 사무실 주소 추가 닫기' : '＋ 다른 사무실 주소 추가') + '</button>';
    if (formOpen) {
      var f = state.extraForm;
      h += '<div class="addr-form">' +
        '<label class="addr-form-label" for="extra-label">라벨 <small>예: 수원 · 병점</small></label>' +
        '<input id="extra-label" class="addr-input" type="text" maxlength="40" placeholder="어디 사무실인지 (예: 수원 · 병점)" value="' + esc(f.label || '') + '" autocomplete="off">' +
        '<label class="addr-form-label" for="extra-address">도로명 주소</label>' +
        '<input id="extra-address" class="addr-input" type="text" maxlength="160" placeholder="예: 경기도 수원시 곡반정로 65번길 15, 4F" value="' + esc(f.address || '') + '" autocomplete="off">' +
        '<div class="addr-form-acts">' +
          '<button type="button" class="addr-btn addr-copy" data-action="toggle-extra-form" data-branch="' + esc(b.id) + '">취소</button>' +
          '<button type="button" class="addr-btn addr-map" data-action="save-extra-address" data-branch="' + esc(b.id) + '"' + (f.busy ? ' disabled' : '') + '>' + (f.busy ? '저장 중…' : '저장') + '</button>' +
        '</div>' +
        '<p class="sheet-note">저장하면 이 지사의 추가 사무실 주소로 바로 등록돼요 (로그인한 4개 직급 모두 가능) · 삭제는 등록한 본인 또는 관리자·지점장·부지점장만</p>' +
      '</div>';
    }
    sheet.innerHTML = h;
    openSheet(sheet);
    sheet.scrollTop = keepScroll ? prevScroll : 0;
  }

  /* v35: [📍 주소] 시트의 [방문] 탭 — 기본 주소(base) 또는 추가 사무실(extra id). 저장 후 시트의 버튼 상태를 바로 갱신한다. */
  function addrVisitClick(branchId, officeKey) {
    var b = null;
    for (var i = 0; i < state.branches.length; i++) { if (state.branches[i].id === branchId) { b = state.branches[i]; break; } }
    if (!b) { toast('지사 정보를 찾지 못했어요'); return; }
    var extras = extraAddressesOf(b.code);
    var hasExtras = extras.length > 0;
    var place = '', legacy = '';
    if (officeKey === 'base') {
      place = hasExtras ? (b.name + ' (기본)') : b.name;
      legacy = hasExtras ? b.name : '';
    } else {
      var e = null;
      extras.forEach(function (x) { if (String(x.id) === String(officeKey)) e = x; });
      if (!e) { toast('사무실 정보를 찾지 못했어요'); return; }
      place = b.name + ' (' + (String(e.label || '').trim() || '추가 사무실') + ')';
    }
    saveVisitCheck(b, place, { legacyPlace: legacy, onSaved: function () { openBranchAddress(b.id, true); } });
  }

  function toggleExtraForm(branchId) {
    if (state.extraForm && state.extraForm.branchId === branchId) state.extraForm = null;
    else state.extraForm = { branchId: branchId, label: '', address: '', busy: false };
    openBranchAddress(branchId);
  }

  function saveExtraAddress(branchId) {
    var b = null;
    for (var i = 0; i < state.branches.length; i++) { if (state.branches[i].id === branchId) { b = state.branches[i]; break; } }
    var f = state.extraForm && state.extraForm.branchId === branchId ? state.extraForm : null;
    if (!b || !f || f.busy) return;
    var label = String(f.label || '').trim();
    var addr = String(f.address || '').trim();
    if (!label) { toast('라벨을 입력해 주세요 (예: 수원 · 병점)'); var l1 = document.getElementById('extra-label'); if (l1) l1.focus(); return; }
    if (!addr) { toast('도로명 주소를 입력해 주세요'); var l2 = document.getElementById('extra-address'); if (l2) l2.focus(); return; }
    f.busy = true;
    REAL.insertExtraAddress({ branchCode: b.code, label: label, address: addr }).then(function () {
      return REAL.fetchExtraAddresses();
    }).then(function (rows) {
      state.extraAddresses = rows || [];
      state.extraForm = null;
      openBranchAddress(branchId);
      var sh = document.getElementById('agency-sheet');
      var ex = sh ? sh.querySelector('.addr-extra-head') : null;
      if (sh && ex) sh.scrollTop = Math.max(0, ex.offsetTop - 64);
      toast('추가 사무실 주소를 저장했어요');
    }).catch(function (err) {
      f.busy = false;
      var msg = String((err && err.message) || err || '');
      if (/duplicate|unique|23505|이미 있는/i.test(msg)) toast('이미 등록된 주소예요');
      else if (/row-level security|42501|permission/i.test(msg)) toast('저장 권한이 없어요 · 로그인 상태를 확인해 주세요');
      else toast('저장 실패: ' + msg);
      openBranchAddress(branchId);
    });
  }

  function deleteExtraAddress(id) {
    var e = null;
    (state.extraAddresses || []).forEach(function (x) { if (x.id === id) e = x; });
    if (!e) { toast('주소를 찾지 못했어요'); return; }
    if (!canDeleteExtraAddress(e)) { toast('이 주소는 본인이 등록했거나 관리자·지점장·부지점장만 삭제할 수 있어요'); return; }
    if (!window.confirm("'" + (e.label || '추가 사무실') + "' 주소를 삭제할까요?")) return;
    var bid = state.addrSheetBranchId;
    REAL.deleteExtraAddress(id).then(function () {
      return REAL.fetchExtraAddresses();
    }).then(function (rows) {
      state.extraAddresses = rows || [];
      if (bid) openBranchAddress(bid); else rerenderKeepScroll();
      toast('추가 사무실 주소를 삭제했어요');
    }).catch(function (err) {
      toast('삭제 실패: ' + ((err && err.message) || err));
    });
  }

  function branchMatchesQuery(b, q) {
    var s = String(q == null ? '' : q).trim().toLowerCase();
    if (!s) return true;
    return String(b.name || '').toLowerCase().indexOf(s) > -1
      || String(b.hqName || '').toLowerCase().indexOf(s) > -1
      || String(b.code || '').toLowerCase().indexOf(s) > -1;
  }

  function filteredBranches() {
    var f = state.agencyTabFilter;
    var q = state.branchQuery || '';
    return state.branches.filter(function (b) {
      if (f === 'on' && !b.active) return false;
      if (f === 'off' && b.active) return false;
      if (f === 'up' && !(b.delta > 0)) return false;
      if (f === 'down' && !(b.delta < 0)) return false;
      return branchMatchesQuery(b, q);
    });
  }

  function branchListHtml() {
    var list = filteredBranches();
    if (!list.length) {
      return '<div class="empty">' + (state.branches.length ? '검색·조건에 맞는 지사가 없습니다.' : '조회 권한이 있는 지사가 없습니다.<br>권한이 있는 지사가 배정되면 여기에 표시됩니다.') + '</div>';
    }
    var ranks = rankMapOf(state.branches);
    return '<div class="list">' + list.map(function (b) { return realBranchCardHtml(b, ranks[b.id]); }).join('') + '</div>';
  }

  function renderBranchList() {
    var el = document.getElementById('branch-list');
    if (el) el.innerHTML = branchListHtml();
    var cnt = document.getElementById('branch-list-count');
    if (cnt) cnt.textContent = filteredBranches().length + '곳';
  }

  function viewRealAgencies() {
    var p = state.profile || {};
    var mineView = state.scope === 'mine';
    var scopeTxt = '';
    if (mineView) scopeTxt = '내 담당';
    else if (state.scope && state.scope !== 'all') scopeTxt = adminScopeLabel(state.scope);
    var f = state.agencyTabFilter;
    var activeCount = state.branches.filter(function (b) { return b.active; }).length;
    var latest = state.summary.length ? state.summary[state.summary.length - 1] : null;
    var title = mineView ? '내 담당 지사 ' + state.branches.length + '곳' : (scopeTxt ? scopeTxt + ' 지사 현황' : '전체 지사 현황');
    var sub = (mineView ? '내 담당 맵핑 · ' : (scopeTxt ? scopeTxt + ' 구역 · ' : '충청GA · ')) + '지사 ' + state.branches.length + '곳 (가동 ' + activeCount + ' · 미가동 ' + (state.branches.length - activeCount) + ')' + (latest ? ' · ' + latest.label.replace('-', '.') + ' 기준' : '');
    var h = pageHead(title, sub);
    /* v28 #27991/#27994: [오늘 방문 대리점] 카드 삭제 · [충청GA지점 월별 요약]을 대리점 탭 맨 위(pageHead 바로 아래·검색창 위)로 이동 */
    h += summaryTableHtml();
    h += '<div class="search-box"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="M20.5 20.5 16.2 16.2"/></svg>' +
      '<input id="branch-search" type="search" placeholder="지사명 · 본점명 · 지사코드 검색 (예: 천안12지점)" value="' + esc(state.branchQuery) + '" autocomplete="off"></div>';
    h += '<div class="pills">' + [['all', '전체'], ['on', '가동'], ['off', '미가동'], ['up', '전월 대비 +'], ['down', '전월 대비 -']].map(function (x) {
      return '<button type="button" class="pill' + (f === x[0] ? ' active' : '') + '" data-action="set-agency-tab-filter" data-value="' + x[0] + '">' + x[1] + '</button>';
    }).join('') + '</div>';
    h += '<div class="section-head"><h2 class="section-title">지사 목록</h2><span class="section-sub" id="branch-list-count">' + filteredBranches().length + '곳</span></div>';
    h += '<div id="branch-list">' + branchListHtml() + '</div>';
    return h;
  }

  function openAgencyReal(id) {
    var a = null;
    for (var i = 0; i < state.agencies.length; i++) { if (state.agencies[i].id === id) { a = state.agencies[i]; break; } }
    if (!a) return;
    var ranks = rankMapOf(state.agencies);
    var rank = ranks[a.id] || null;
    var cls = deltaCls(a.delta);
    var h = '<div class="sheet-handle"></div>' +
      '<div class="sheet-head">' +
        '<div><span class="sheet-kicker">' + esc(a.code) + (a.regionName ? ' · ' + esc(a.regionName) : '') + '</span><h3 class="sheet-title">' + esc(a.name) + '</h3></div>' +
        '<button type="button" class="icon-close" data-action="close-sheet" aria-label="닫기">×</button>' +
      '</div>' +
      '<div class="sheet-badges">' +
        (a.active ? '<span class="badge badge-on">가동</span>' : '<span class="badge badge-off">미가동</span>') +
        (rank ? '<span class="badge badge-blue">대리점 순위 ' + rank + '위</span>' : '') +
        '<span class="delta-chip ' + cls + '">전월 대비 ' + esc(deltaLabel(a.delta)) + (a.deltaRate != null ? ' (' + esc(fmtRate(a.deltaRate)) + ')' : '') + '</span>' +
      '</div>' +
      '<div class="drill-stats">' +
        '<div><span>2026.11 순실적</span><b class="blue">' + esc(won(a.amount)) + '</b></div>' +
        '<div><span>2026.10 실적</span><b>' + esc(won(a.prev)) + '</b></div>' +
        '<div><span>지사</span><b>' + a.branchCount + '곳</b></div>' +
      '</div>' +
      '<div class="sheet-section-title">지사별 실적 <small>2026년 11월 순실적 높은 순</small></div>';
    if (a.branches.length) {
      h += '<ul class="perf-list">' + a.branches.map(function (b, idx) {
        var bcls = deltaCls(b.delta);
        var rate = b.deltaRate != null ? fmtRate(b.deltaRate) : (b.deltaNote || '–');
        return '<li class="perf-row' + (b.amount > 0 ? '' : ' is-off') + '">' +
          '<span class="perf-rank">' + (idx + 1) + '</span>' +
          '<div class="perf-main"><b>' + esc(b.name) + '</b><span>' + esc(b.code) + ' · 유실적 사용인 ' + b.activePeople + '명 · 10만↑ ' + b.active10 + '명</span></div>' +
          '<div class="perf-right"><b>' + esc(won(b.amount)) + '</b><span class="' + (b.deltaRate != null ? (b.deltaRate > 0 ? 'up' : b.deltaRate < 0 ? 'down' : 'flat') : bcls) + '">' + esc(rate) + '</span></div>' +
          '<span class="badge ' + (b.amount > 0 ? 'badge-on' : 'badge-off') + '">' + (b.amount > 0 ? '가동' : '미가동') + '</span>' +
        '</li>';
      }).join('') + '</ul>';
    } else {
      h += '<div class="empty">등록된 지사가 없습니다.</div>';
    }
    h += '<p class="sheet-note">2026년 11월 기준 · 18영업일 누계</p>';
    var sheet = document.getElementById('agency-sheet');
    sheet.innerHTML = h;
    openSheet(sheet);
    sheet.scrollTop = 0;
  }

  /* =====================================================================
     렌더링
     ===================================================================== */
  /* ---------- 범위 전환 바 (v27) ----------
     · 부지점장(관리자 포함): 전체 · 충남 · 대전 · 충북·세종 구역 칩
     · 교육·설계매니저: 내 담당 | 전체 보기 2단 토글
     · 지점장: 전체 고정(바 없음) */
  function scopeBarHtml() {
    var p = state.profile || {};
    var role = p.role || '';
    if (state.mode !== 'real') return '';
    if (role === 'vice_branch_manager' || state.isAdmin) {
      return '<div class="admin-scope-bar" role="group" aria-label="구역 전환 필터">' +
        '<span class="admin-scope-tag">' + (state.isAdmin ? '개발자 · 구역' : '구역') + '</span>' +
        ADMIN_SCOPES.map(function (o) {
          var on = state.scope === o.id;
          return '<button type="button" class="admin-scope-btn' + (on ? ' on' : '') + '" data-action="set-admin-scope" data-scope="' + o.id + '" aria-pressed="' + (on ? 'true' : 'false') + '">' + esc(o.label) + '</button>';
        }).join('') +
      '</div>';
    }
    if (role === 'edu_manager' || role === 'sales_manager') {
      var mine = state.scope === 'mine';
      return '<div class="admin-scope-bar scope-mine-bar" role="group" aria-label="담당 범위 전환">' +
        '<button type="button" class="admin-scope-btn' + (mine ? ' on' : '') + '" data-action="set-admin-scope" data-scope="mine" aria-pressed="' + (mine ? 'true' : 'false') + '">내 담당</button>' +
        '<button type="button" class="admin-scope-btn' + (!mine ? ' on' : '') + '" data-action="set-admin-scope" data-scope="all" aria-pressed="' + (!mine ? 'true' : 'false') + '">전체 보기</button>' +
      '</div>';
    }
    return '';
  }

  /* 교육매니저 '내 담당' 범위: 본인 교육(+전 지점 공통) 일정만 남긴다 (v27) */
  function applyEduScopeFilter(model, scope, profile) {
    if (scope !== 'mine' || !profile || profile.role !== 'edu_manager') return model;
    var myName = personName(profile);
    if (!myName) return model;
    model.schedules = (model.schedules || []).filter(function (c) {
      var info = schedMatchInfo(c);
      return info.staff.indexOf(myName) > -1 || schedIsCommon(info);
    });
    return model;
  }

  function applyAdminScope(scope) {
    if (!state.raw || !state.profile) return;
    var p = state.profile;
    var role = p.role;
    var valid = (role === 'edu_manager' || role === 'sales_manager') ? ['mine', 'all'] : ['all', 'chungnam', 'daejeon', 'chungbuk'];
    if (valid.indexOf(scope) < 0) scope = valid[0];
    state.scope = scope;
    state.adminScope = (scope === 'mine') ? 'all' : scope;
    state.schedRegion = (scope === 'mine') ? 'all' : scope;   /* 구역·전체를 바꾸면 일정 지점 필터도 같은 범위 */
    state.schedAssignee = 'all';
    state.branchQuery = '';
    state.showAllBranchesRank = false;
    state.homeRankFilter = 'on';
    var model = REAL.buildScopedModel(state.raw, p, scope);
    applyEduScopeFilter(model, scope, p);
    state.summary = model.summary;
    state.agencies = model.agencies;
    state.branches = model.branches || [];
    state.calendar = model.schedules;
    state.visits = model.visits;
    state.profileMap = model.profileMap;
    if (model.awards) state.awards = model.awards;
    renderHeader();
    rerenderKeepScroll();
    toast(scope === 'mine' ? '내 담당 보기' : (scope === 'all' ? '전체 보기' : '구역 · ' + adminScopeLabel(scope)));
  }

  function renderHeader() {
    var header = document.getElementById('app-header');
    if (state.mode === 'login' || state.mode === 'noprofile' || state.mode === 'boot') {
      header.innerHTML = '';
      return;
    }
    if (state.mode === 'real') {
      var p = state.profile || {};
      var roleLabel = DB_ROLE_LABEL[p.role] || '';
      var who = personLabel(p);
      var scopeTxt = profileScopeLabel(p);
      header.innerHTML =
        '<div class="header-top">' +
          '<div class="brand">' +
            '<button type="button" class="hdr-back-btn" id="hdr-back" data-action="nav-back" aria-label="이전으로" title="이전으로"' + (canGoBack() ? '' : ' hidden') + '>' + ICONS.arrowL + '</button>' +
            '<img class="brand-logo" src="nhfire-logo.png" alt="NH농협손해보험">' +
            '<span class="brand-div"></span>' +
            '<span class="brand-title">충청GA 현장 허브</span>' +
          '</div>' +
          '<div class="header-actions">' +
            '<button type="button" class="hdr-search-btn" data-action="open-integ-search" aria-label="통합 검색" title="통합 검색">' + ICONS.search + '</button>' +
            '<button type="button" class="logout-btn" data-action="logout" aria-label="로그아웃">' + ICONS.logout + '<span>로그아웃</span></button>' +
          '</div>' +
        '</div>' +
        '<div class="badge-row">' +
          '<span class="role-badge"><span class="role-dot"></span>' + (who ? esc(who) + '님' : esc(roleLabel)) + '</span>' +
          (scopeTxt ? '<span class="region-pill">' + esc(scopeTxt) + '</span>' : '') +
          (state.isAdmin ? '<span class="admin-badge">개발자 전체 보기</span>' : '') +
          (state.isAdmin ? '<button type="button" class="activity-btn" data-action="open-login-activity" aria-label="접속 현황">' + ICONS.clock + '<span>접속 현황</span></button>' : '') +
        '</div>' +
        scopeBarHtml() +
        '<div class="header-accent"></div>';
      return;
    }
    var meta = ROLE_META[state.role] || ROLE_META.branch;
    header.innerHTML =
      '<div class="header-top">' +
        '<div class="brand">' +
          '<button type="button" class="hdr-back-btn" id="hdr-back" data-action="nav-back" aria-label="이전으로" title="이전으로"' + (canGoBack() ? '' : ' hidden') + '>' + ICONS.arrowL + '</button>' +
          '<img class="brand-logo" src="nhfire-logo.png" alt="NH농협손해보험">' +
          '<span class="brand-div"></span>' +
          '<span class="brand-title">충청GA 현장 허브</span>' +
        '</div>' +
        '<button type="button" class="role-chip" data-action="open-role-sheet" aria-label="역할 전환 (현재 ' + esc(meta.label) + ')">' +
          '<span class="role-dot"></span><span>' + esc(meta.label) + '</span>' + ICONS.chevDown +
        '</button>' +
      '</div>' +
      '<div class="badge-row"><span class="sample-badge"><i></i>샘플 데이터 · 화면 체험용</span><button type="button" class="mini-link" data-action="exit-sample">실제 로그인 →</button></div>' +
      '<div class="header-accent"></div>';
  }

  function renderNav() {
    var nav = document.getElementById('bottom-nav');
    if (state.mode !== 'sample' && state.mode !== 'real') {
      nav.innerHTML = '';
      nav.style.display = 'none';
      return;
    }
    nav.style.display = '';
    nav.innerHTML = TABS.map(function (t) {
      var active = state.tab === t.id;
      return '<button type="button" class="nav-btn' + (active ? ' active' : '') + '" data-action="goto-tab" data-tab="' + t.id + '"' + (active ? ' aria-current="page"' : '') + '>' +
        '<span class="nav-ic">' + t.icon + '</span><span class="nav-label">' + t.label + '</span></button>';
    }).join('');
  }

  function renderMain(doScroll) {
    var main = document.getElementById('app-main');
    if (state.mode === 'boot') {
      main.innerHTML = '<div class="empty" style="margin-top:40px;">불러오는 중…</div>';
      return;
    }
    if (state.mode === 'login') {
      main.innerHTML = viewLogin() + loginFooterHtml();
      focusLoginPasswordIfRemembered();
      return;
    }
    if (state.mode === 'noprofile') {
      main.innerHTML = viewNoProfile() + loginFooterHtml();
      return;
    }
    if (state.mode === 'real') {
      if (state.loading) {
        main.innerHTML = '<div class="empty" style="margin-top:40px;">자료를 불러오는 중…</div>';
        return;
      }
      var rhtml = '';
      switch (state.tab) {
        case 'home': rhtml = viewRealHome(); break;
        case 'schedule': rhtml = viewSchedule(); break;
        case 'agencies': rhtml = viewRealAgencies(); break;
        case 'visit': rhtml = viewVisit(); break;
        case 'resources': rhtml = viewResources(); break;
        case 'disease': rhtml = viewDisease(); break;
        case 'calc': ensureCalcLoaded(); rhtml = viewCalc(); break;
        default: rhtml = viewRealHome();
      }
      main.innerHTML = rhtml + footerHtmlReal();
      if (state.tab === 'resources') { renderResList(); termAfterRender(); }
      if (state.tab === 'disease') { renderCodeChips(); runCodeSearch(); renderCodeList(); }
      if (doScroll) window.scrollTo(0, 0);
      return;
    }
    // sample mode
    if (state.loading) {
      main.innerHTML = '<div class="empty" style="margin-top:40px;">불러오는 중…</div>';
      return;
    }
    var html = '';
    switch (state.tab) {
      case 'home': html = viewHome(); break;
      case 'schedule': html = viewSchedule(); break;
      case 'agencies': html = viewAgencies(); break;
      case 'visit': html = viewVisit(); break;
      case 'resources': html = viewResources(); break;
      case 'disease': html = viewDisease(); break;
      case 'calc': html = viewCalc(); break;
      default: html = viewHome();
    }
    main.innerHTML = html + footerHtml();
    if (state.tab === 'resources') renderResList();
    if (state.tab === 'disease') { renderCodeChips(); renderCodeList(); runCodeSearch(); }
    if (doScroll) window.scrollTo(0, 0);
  }

  function loginFooterHtml() {
    return '<footer class="app-footer" style="border-top:0;"><p class="footer-note">NH농협손해보험 충청GA지점 · 통합 현장 허브<br>계정 발급 · 권한은 지점장이 관리합니다.</p></footer>';
  }

  function render() {
    renderHeader();
    renderNav();
    renderMain();
  }

  function rerenderKeepScroll() {
    var y = window.scrollY;
    renderMain();
    window.scrollTo(0, y);
  }

  /* =====================================================================
     시트 · 모달
     ===================================================================== */
  function openSheet(sheetEl) {
    closeSheets(true);
    document.getElementById('backdrop').classList.add('open');
    sheetEl.classList.add('open');
    document.body.classList.add('sheet-open');
    scheduleHistorySync();
  }

  function closeSheets(keepLock) {
    ['role-sheet', 'agency-sheet'].forEach(function (id) {
      document.getElementById(id).classList.remove('open');
    });
    document.getElementById('backdrop').classList.remove('open');
    if (!keepLock) {
      if (!document.getElementById('modal-backdrop').classList.contains('open')) {
        document.body.classList.remove('sheet-open');
      }
      state.vcQuery = '';   /* v35: 시트를 완전히 닫으면 오늘 방문 대리점 검색어를 비운다(뒤로가기 때만 유지) */
      scheduleHistorySync();
    }
  }

  function openRoleSheet() {
    var sheet = document.getElementById('role-sheet');
    sheet.innerHTML =
      '<div class="sheet-handle"></div>' +
      '<h3 class="role-sheet-title">역할 전환</h3>' +
      '<p class="role-sheet-sub">로그인 시뮬레이션 · 역할을 탭하면 화면이 즉시 바뀝니다. (샘플 계정)</p>' +
      '<div class="role-options">' +
        DATA.roles.map(function (r) {
          var current = r.id === state.role;
          return '<button type="button" class="role-option' + (current ? ' is-current' : '') + '" data-action="select-role" data-role="' + r.id + '">' +
            '<span class="role-ico">' + (ROLE_ICONS[r.id] || '') + '</span>' +
            '<span class="role-opt-main"><b>' + esc(r.label) + '</b><span>' + esc(r.desc) + '</span></span>' +
            (current ? '<span class="role-check">✓ 현재 역할</span>' : CHEV) +
          '</button>';
        }).join('') +
      '</div>' +
      '<p class="sheet-note">샘플 계정입니다 · 실제 로그인은 사번으로 합니다</p>';
    openSheet(sheet);
    sheet.scrollTop = 0;
  }

  function openAgency(id) {
    if (state.mode === 'real') return openAgencyReal(id);
    var a = null;
    for (var i = 0; i < state.agencies.length; i++) {
      if (state.agencies[i].id === id) { a = state.agencies[i]; break; }
    }
    if (!a) return;

    var ranks = rankMapOf(state.agencies);
    var rank = ranks[a.id] || null;
    var rankLabel = state.role === 'sales' ? '담당 중 ' : '가동 순위 ';
    var cls = deltaCls(a.delta);

    var h = '<div class="sheet-handle"></div>' +
      '<div class="sheet-head">' +
        '<div><span class="sheet-kicker">' + esc(a.region) + ' · 담당 ' + esc(a.manager) + '</span><h3 class="sheet-title">' + esc(a.name) + '</h3></div>' +
        '<button type="button" class="icon-close" data-action="close-sheet" aria-label="닫기">×</button>' +
      '</div>' +
      '<div class="sheet-badges">' +
        (a.active ? '<span class="badge badge-on">유실적 가동</span>' : '<span class="badge badge-off">미가동</span>') +
        (rank ? '<span class="badge badge-blue">' + rankLabel + rank + '위</span>' : '') +
        '<span class="delta-chip ' + cls + '">전월 대비 ' + esc(deltaLabel(a.delta)) + '</span>' +
      '</div>' +
      '<div class="drill-stats">' +
        '<div><span>이번 달 실적</span><b class="blue">' + esc(won(a.amount)) + '</b></div>' +
        '<div><span>전월 실적</span><b>' + esc(won(a.prev)) + '</b></div>' +
        '<div><span>유실적 사용인</span><b>' + a.activePerformers + ' / ' + a.totalPerformers + '명</b></div>' +
      '</div>';

    if (a.eduRequest) {
      h += '<div class="edu-box">' +
        '<div><b>교육 요청 · ' + esc(a.eduRequest.topic) + '</b><span>' + esc(a.eduRequest.date.replace(/-/g, '.')) + ' 예정</span></div>' +
        '<span class="badge ' + (EDU_STATUS_CLS[a.eduRequest.status] || 'badge-gray') + '">' + esc(a.eduRequest.status) + '</span>' +
      '</div>';
    }

    h += '<div class="sheet-section-title">유실적 사용인 순위 <small>이번 달 금액 높은 순</small></div>';
    if (a.activePerformers > 0) {
      h += '<ul class="perf-list">' + a.performers.map(function (p, idx) {
        var pcls = deltaCls(p.delta);
        return '<li class="perf-row' + (p.active ? '' : ' is-off') + '">' +
          '<span class="perf-rank">' + (idx + 1) + '</span>' +
          '<div class="perf-main"><b>' + esc(p.name) + '</b><span>전월 ' + esc(won(p.prev)) + '</span></div>' +
          '<div class="perf-right"><b>' + esc(won(p.amount)) + '</b><span class="' + pcls + '">' + esc(deltaLabel(p.delta)) + '</span></div>' +
          '<span class="badge ' + (p.active ? 'badge-on' : 'badge-off') + '">' + (p.active ? '유실적 사용인' : '미가동 사용인') + '</span>' +
        '</li>';
      }).join('') + '</ul>';
    } else {
      h += '<div class="empty">유실적 사용인이 없습니다.<br>이번 달 실적 0원 · 전월 ' + esc(won(a.prev)) + '</div>' +
        '<ul class="perf-list" style="margin-top:8px;">' + a.performers.map(function (p, idx) {
          var pcls = deltaCls(p.delta);
          return '<li class="perf-row is-off">' +
            '<span class="perf-rank">' + (idx + 1) + '</span>' +
            '<div class="perf-main"><b>' + esc(p.name) + '</b><span>전월 ' + esc(won(p.prev)) + '</span></div>' +
            '<div class="perf-right"><b>' + esc(won(p.amount)) + '</b><span class="' + pcls + '">' + esc(deltaLabel(p.delta)) + '</span></div>' +
            '<span class="badge badge-off">미가동 사용인</span>' +
          '</li>';
        }).join('') + '</ul>';
    }
    h += '<p class="sheet-note">샘플 데이터 · 실제 데이터는 로그인 후 표시됩니다.</p>';

    var sheet = document.getElementById('agency-sheet');
    sheet.innerHTML = h;
    openSheet(sheet);
    sheet.scrollTop = 0;
  }

  /* =====================================================================
     v37 — 자료실 파일 바로 열기 (2027-01-02 · 해인님 #29602/#29620)
     · 전에는 약관만 nh-terms 에서 열고 나머지 26건은 구글 드라이브 링크로 새 창을 띄워
       안드로이드 크롬에서 '계정 선택'이 떴다 → 26건도 비공개 버킷 nh-resources 로 옮겼다.
     · storage_path 가 있으면(약관 포함) 앱 안에서 연다 — 구글 드라이브는 storage_path 가 없을 때만 폴백.
       - PDF  : v30 PDF.js 인앱 뷰어 (📄 바로 열기) + 저장
       - 이미지: 모달 안 미리보기 (탭하면 새 창에서 크게 보기) + 저장
       - 그 밖(엑셀 등): 서명 URL 열기 + 저장
     ===================================================================== */
  var RES_MODAL_SEQ = 0;
  function resKindOf(r) {
    var ext = resFileExt((r && (r.storagePath || r.fileUrl)) || '');
    if (ext === 'pdf') return 'pdf';
    if (ext === 'jpg' || ext === 'jpeg' || ext === 'png' || ext === 'webp' || ext === 'gif') return 'img';
    return 'file';
  }
  function resDownloadName(r) {
    return safeDownloadName(r && r.title, (r && r.storagePath) || '', 'file');
  }
  function resStorageActsHtml(r, kind) {
    if (kind === 'pdf') {
      return '<div class="res-modal-acts">' +
        '<button type="button" class="drive-btn term-open-btn" data-action="open-pdf" data-path="' + esc(r.storagePath) + '">📄 바로 열기</button>' +
        '<button type="button" class="term-save-btn" data-action="save-term" data-path="' + esc(r.storagePath) + '">저장</button>' +
      '</div>';
    }
    if (kind === 'img') {
      return '<div class="res-img-wrap" id="res-img-wrap"><div class="term-loading">서명 링크 발급 중…</div></div>' +
        '<p class="res-img-hint" id="res-img-hint" hidden>사진을 탭하면 새 창에서 크게 열려요</p>' +
        '<div class="res-modal-acts" id="res-storage-acts"></div>';
    }
    return '<div class="res-modal-acts" id="res-storage-acts"><div class="term-loading">서명 링크 발급 중…</div></div>';
  }
  function fillResStorageActs(r, kind, seq) {
    var dlName = resDownloadName(r);
    Promise.all([signedTermUrl(r.storagePath, ''), signedTermUrl(r.storagePath, dlName)]).then(function (urls) {
      if (seq !== RES_MODAL_SEQ) return;
      if (kind === 'img') {
        var wrap = document.getElementById('res-img-wrap');
        if (wrap) wrap.innerHTML = '<a class="res-img-link" href="' + esc(urls[0]) + '" target="_blank" rel="noopener noreferrer" aria-label="새 창에서 크게 보기">' +
          '<img class="res-img" src="' + esc(urls[0]) + '" alt="' + esc(r.title) + '"></a>';
        var hint = document.getElementById('res-img-hint');
        if (hint) hint.hidden = false;
      }
      var acts = document.getElementById('res-storage-acts');
      if (!acts) return;
      if (kind === 'img') {
        acts.innerHTML = '<a class="drive-btn term-open-btn" href="' + esc(urls[1]) + '" download="' + esc(dlName) + '">저장</a>';
      } else {
        acts.innerHTML = '<a class="drive-btn term-open-btn" href="' + esc(urls[0]) + '" target="_blank" rel="noopener noreferrer">' + ICONS.external + '<span>열기</span></a>' +
          '<a class="term-save-btn" href="' + esc(urls[1]) + '" download="' + esc(dlName) + '">저장</a>';
      }
    }).catch(function (err) {
      if (seq !== RES_MODAL_SEQ) return;
      var errHtml = '<div class="term-error">파일 링크를 발급하지 못했어요.<br>' + esc((err && err.message) || '') + '</div>';
      var wrap = document.getElementById('res-img-wrap');
      if (wrap) wrap.innerHTML = errHtml;
      var acts = document.getElementById('res-storage-acts');
      if (acts) acts.innerHTML = kind === 'img' ? '' : errHtml;
    });
  }

  function openResourceModal(id) {
    var r = null;
    for (var i = 0; i < state.resources.length; i++) {
      if (state.resources[i].id === id) { r = state.resources[i]; break; }
    }
    if (!r) return;
    var modal = document.getElementById('resource-modal');
    if (state.mode === 'real') {
      var warn = warnBadgesHtml(r.tags);
      /* v37: 약관만이 아니라 Storage(nh-terms · nh-resources)에 올린 모든 자료를 앱 안에서 연다 */
      var hasStorage = !!r.storagePath;
      var kind = hasStorage ? resKindOf(r) : '';
      var saveUrl = (!hasStorage && r.fileUrl) ? driveSaveUrl(r.fileUrl) : '';
      var prevMeta = [];
      if (r.date) prevMeta.push(String(r.date).replace(/-/g, '.'));
      if (r.pages) prevMeta.push(r.pages + '쪽');
      if (r.fileSizeBytes) prevMeta.push(fmtFileSize(r.fileSizeBytes));
      var actsHtml = hasStorage
        ? resStorageActsHtml(r, kind)
        : (r.fileUrl ? '<div class="res-modal-acts"><a class="drive-btn" href="' + esc(r.fileUrl) + '" target="_blank" rel="noopener noreferrer">' + ICONS.external + '<span>열기</span></a>' + (saveUrl ? '<a class="term-save-btn" href="' + esc(saveUrl) + '" target="_blank" rel="noopener noreferrer" download>저장</a>' : '') + '</div>' : '');
      modal.innerHTML =
        '<div class="modal-top"><span class="cat-badge cat-' + esc(r.category) + '">' + esc(r.category) + '</span>' +
          '<button type="button" class="icon-close" data-action="close-modal" aria-label="닫기">×</button></div>' +
        '<div class="res-prev rg-' + esc(r.category) + '">' +
          '<span class="res-prev-ico" aria-hidden="true">' + resCatIcon(r.category) + '</span>' +
          '<span class="res-prev-txt"><span class="res-prev-cat">' + esc(r.category) + '</span>' +
            (prevMeta.length ? '<span class="res-prev-meta">' + esc(prevMeta.join(' · ')) + '</span>' : '') + '</span>' +
          (warn ? '<span class="res-prev-warn">' + warn + '</span>' : '') +
        '</div>' +
        '<h3 class="modal-title">' + esc(r.title) + '</h3>' +
        '<p class="modal-summary">' + esc(r.summary) + '</p>' +
        (r.body && r.body.length ? '<div class="modal-body"><b>목차</b><ul>' + r.body.map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('') + '</ul></div>' : '') +
        ((r.tags && r.tags.length) ? '<div class="modal-tags">' + r.tags.map(function (t) { return '<span class="modal-tag">#' + esc(t) + '</span>'; }).join('') + '</div>' : '') +
        actsHtml +
        '<button type="button" class="modal-close-btn" data-action="close-modal">닫기</button>' +
        '<p class="modal-note">' + (hasStorage ? '로그인한 직원만 열 수 있어요 · 60초 동안 유효한 링크' : '구글 드라이브에서 열기' + (r.date ? ' · ' + esc(r.date) : '')) + '</p>';
      document.getElementById('modal-backdrop').classList.add('open');
      document.body.classList.add('sheet-open');
      scheduleHistorySync();
      RES_MODAL_SEQ += 1;
      if (hasStorage && kind !== 'pdf') fillResStorageActs(r, kind, RES_MODAL_SEQ);
      return;
    }
    modal.innerHTML =
      '<div class="modal-top"><span class="cat-badge cat-' + esc(r.category) + '">' + esc(r.category) + '</span>' +
        '<button type="button" class="icon-close" data-action="close-modal" aria-label="닫기">×</button></div>' +
      '<h3 class="modal-title">' + esc(r.title) + '</h3>' +
      '<p class="modal-summary">' + esc(r.summary) + '</p>' +
      '<div class="modal-body"><b>미리보기 목차 (샘플)</b><ul>' +
        r.body.map(function (b) { return '<li>' + esc(b) + '</li>'; }).join('') +
      '</ul></div>' +
      '<div class="modal-tags">' + r.tags.map(function (t) { return '<span class="modal-tag">#' + esc(t) + '</span>'; }).join('') + '</div>' +
      '<button type="button" class="modal-close-btn" data-action="close-modal">닫기</button>' +
      '<p class="modal-note">' + esc(r.date) + ' · ' + r.pages + '페이지 · 샘플 미리보기 (실제 원문은 로그인 후 제공)</p>';
    document.getElementById('modal-backdrop').classList.add('open');
    document.body.classList.add('sheet-open');
    scheduleHistorySync();
  }

  /* =====================================================================
     관리자(is_admin) 전용 · 접속 현황 (마지막 로그인 시각 KST)
     ===================================================================== */
  function fmtKst(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    try {
      var parts = {};
      new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
        .formatToParts(d).forEach(function (p) { parts[p.type] = p.value; });
      return parts.year + '.' + parts.month + '.' + parts.day + ' ' + parts.hour + ':' + parts.minute;
    } catch (e) {
      var k = new Date(d.getTime() + 9 * 3600 * 1000);
      return k.getUTCFullYear() + '.' + pad2(k.getUTCMonth() + 1) + '.' + pad2(k.getUTCDate()) + ' ' + pad2(k.getUTCHours()) + ':' + pad2(k.getUTCMinutes());
    }
  }

  function activityWho(r) {
    var name = String(r && r.full_name || '').trim();
    var role = String(r && r.role_label || '').trim();
    if (role && name && name.length > role.length && name.slice(-role.length) === role) name = name.slice(0, -role.length).trim();
    if (!name) return role;
    return role ? name + ' ' + role : name;
  }

  function renderLoginActivity(rows) {
    var el = document.getElementById('activity-list');
    if (!el) return;
    rows = rows || [];
    if (!rows.length) { el.innerHTML = '<div class="empty" style="margin:14px 0;">등록된 사용자가 없습니다.</div>'; return; }
    el.innerHTML = rows.map(function (r) {
      var pending = !!r.pending;
      var timeTxt = pending ? '첫 로그인 대기' : (r.last_sign_in_at ? fmtKst(r.last_sign_in_at) + ' KST' : '로그인 기록 없음');
      return '<div class="activity-row' + (pending ? ' is-pending' : '') + '">' +
        '<div class="activity-main"><b>' + esc(activityWho(r)) + '</b><span>사번 ' + esc(r.emp_id || '') + ' · ' + esc(r.role_label || '') + '</span></div>' +
        '<div class="activity-time' + (pending ? ' is-pending' : '') + '">' + esc(timeTxt) + '</div>' +
      '</div>';
    }).join('');
  }

  function openLoginActivityModal() {
    if (!state.isAdmin || state.mode !== 'real') return;
    var modal = document.getElementById('resource-modal');
    modal.innerHTML =
      '<div class="modal-top"><span class="cat-badge cat-공지">관리자</span>' +
        '<button type="button" class="icon-close" data-action="close-modal" aria-label="닫기">×</button></div>' +
      '<h3 class="modal-title">접속 현황</h3>' +
      '<p class="modal-summary">사용자별 마지막 로그인 시각 (KST) · 아직 첫 로그인 전인 계정은 <b>첫 로그인 대기</b>로 표시됩니다.</p>' +
      '<div id="activity-list" class="activity-list"><div class="empty" style="margin:14px 0;">불러오는 중…</div></div>' +
      '<button type="button" class="modal-close-btn" data-action="close-modal">닫기</button>' +
      '<p class="modal-note">비밀번호는 저장·표시되지 않습니다</p>';
    document.getElementById('modal-backdrop').classList.add('open');
    document.body.classList.add('sheet-open');
    scheduleHistorySync();
    REAL.adminListLoginActivity().then(function (rows) {
      renderLoginActivity(rows);
    }).catch(function (err) {
      var el = document.getElementById('activity-list');
      if (el) el.innerHTML = '<div class="empty" style="margin:14px 0;">접속 현황을 불러오지 못했습니다.<br>' + esc((err && err.message) || '') + '</div>';
    });
  }

  function closeModal() {
    document.getElementById('modal-backdrop').classList.remove('open');
    if (!document.querySelector('.sheet.open')) document.body.classList.remove('sheet-open');
    scheduleHistorySync();
  }

  /* =====================================================================
     뒤로가기(<) · history.pushState / popstate (v27 · #27725)
     — 모달·시트·하위 탭 진입 시 상단 < 버튼을 보여 주고,
       안드로이드 뒤로가기는 앱을 끄지 않고 모달 닫기 → 이전 탭 → 홈으로 돌아간다.
     ===================================================================== */
  function currentOverlayId() {
    if (PV && PV.open) return 'pdf';
    if (document.getElementById('modal-backdrop').classList.contains('open')) return 'modal';
    if (document.getElementById('agency-sheet').classList.contains('open')) return 'agency-sheet';
    if (document.getElementById('role-sheet').classList.contains('open')) return 'role-sheet';
    return null;
  }
  function overlayOpen() { return !!currentOverlayId(); }
  function canGoBack() {
    if (state.mode !== 'real' && state.mode !== 'sample') return false;
    return overlayOpen() || state.tab !== 'home';
  }
  function syncBackBtn() {
    var b = document.getElementById('hdr-back');
    if (!b) return;
    if (canGoBack()) b.removeAttribute('hidden'); else b.setAttribute('hidden', '');
  }
  function nhState() {
    var s = history.state;
    return (s && s.__nh) ? s : null;
  }
  function closeOverlaySilent() {
    ['role-sheet', 'agency-sheet'].forEach(function (id) { document.getElementById(id).classList.remove('open'); });
    document.getElementById('backdrop').classList.remove('open');
    document.getElementById('modal-backdrop').classList.remove('open');
    if (PV && PV.open) pvForceClose();
    document.body.classList.remove('sheet-open');
  }
  var histSyncTimer = null;
  function scheduleHistorySync() {
    if (histSyncTimer) clearTimeout(histSyncTimer);
    histSyncTimer = setTimeout(function () { histSyncTimer = null; syncHistory(); }, 0);
  }
  function syncHistory() {
    if (state.mode !== 'real' && state.mode !== 'sample') { syncBackBtn(); return; }
    var cur = nhState();
    var curD = cur ? (cur.d || 0) : 0;
    var curTab = cur ? (cur.tab || 'home') : 'home';
    var curOv = cur ? (cur.overlay || null) : null;
    var vTab = state.tab || 'home';
    var vOv = currentOverlayId();
    if (vOv) {
      if (curOv === vOv && curTab === vTab) { syncBackBtn(); return; }
      if (curOv || (cur && curTab !== vTab && curD > 0)) {
        /* 시트→모달, 시트 닫고 탭 이동 같은 전환은 깊이를 유지하고 교체 */
        try { history.replaceState({ __nh: 1, d: curD, tab: vTab, overlay: vOv }, '', location.href); } catch (e) { /* 무시 */ }
      } else {
        try { history.pushState({ __nh: 1, d: curD + 1, tab: vTab, overlay: vOv }, '', location.href); } catch (e) { /* 무시 */ }
      }
    } else if (curOv) {
      if (curTab !== vTab) {
        try { history.replaceState({ __nh: 1, d: curD, tab: vTab, overlay: null }, '', location.href); } catch (e) { /* 무시 */ }
      } else {
        history.back(); return;   /* UI 로 모달 닫음 → 앞서 쌓은 history 한 칸 소비 */
      }
    } else if (curTab !== vTab || !cur) {
      if (vTab === 'home') {
        if (cur && curD > 0) { history.go(-curD); return; }
        if (!cur) { try { history.replaceState({ __nh: 1, d: 0, tab: 'home', overlay: null }, '', location.href); } catch (e) { /* 무시 */ } }
      } else {
        try { history.pushState({ __nh: 1, d: curD + 1, tab: vTab, overlay: null }, '', location.href); } catch (e) { /* 무시 */ }
      }
    }
    syncBackBtn();
  }
  function navBack() {
    var cur = nhState();
    if (cur && cur.d > 0) { history.back(); return; }
    if (overlayOpen()) { closeOverlaySilent(); scheduleHistorySync(); syncBackBtn(); return; }
    if (state.tab !== 'home') { state.tab = 'home'; renderNav(); renderMain(true); scheduleHistorySync(); }
  }

  /* =====================================================================
     토스트
     ===================================================================== */
  var toastTimer = null;
  function toast(msg) {
    var t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2300);
  }

  /* =====================================================================
     동작 (역할 전환 · 탭 · 필터 · 방문일지)
     ===================================================================== */
  function gotoTab(tab) {
    if (!tab || state.tab === tab) return;
    state.tab = tab;
    if (tab === 'calc' && state.mode === 'real') ensureCalcLoaded();
    renderNav();
    renderMain(true);
    scheduleHistorySync();
  }

  function switchRole(role) {
    if (!ROLE_META[role]) return;
    if (role === state.role) { closeSheets(); return; }
    state.role = role;
    try { localStorage.setItem(ROLE_KEY, role); } catch (e) { /* 무시 */ }
    closeSheets();
    DATA.getAgencies(role).then(function (list) {
      state.agencies = list;
      state.branchFilter = 'all';
      state.salesFilter = 'all';
      state.agencyTabFilter = 'all';
      state.schedFilter = 'all';
      state.schedRegion = 'all';
      state.schedAssignee = 'all';
      renderHeader();
      renderMain();
      window.scrollTo(0, 0);
      toast(ROLE_META[role].label + ' 역할로 전환했습니다 · 샘플 계정');
    });
  }

  function deleteVisit(id) {
    if (!window.confirm('정말 삭제할까요?')) return;
    if (state.mode === 'real') {
      REAL.deleteVisit(id).then(function () {
        return reloadRealVisits();
      }).then(function () {
        rerenderKeepScroll();
        toast('기록을 삭제했습니다');
      }).catch(function (err) {
        toast('삭제 실패: ' + (err.message || err));
      });
      return;
    }
    var before = state.visits.length;
    state.visits = state.visits.filter(function (v) { return v.id !== id; });
    if (state.visits.length === before) return;
    saveVisits();
    rerenderKeepScroll();
    toast('기록을 삭제했습니다');
  }

  /* =====================================================================
     이벤트 바인딩
     ===================================================================== */
  document.addEventListener('click', function (e) {
    var el = e.target && e.target.closest ? e.target.closest('[data-action]') : null;
    if (!el) return;
    var action = el.getAttribute('data-action');
    switch (action) {
      case 'enter-sample': enterSample(); break;
      case 'exit-sample': exitSample(); break;
      case 'setup-cancel': state.invite = null; state.inviteError = ''; state.inviteBusy = false; state.authBusy = false; renderMain(); break;
      case 'open-login-activity': openLoginActivityModal(); break;
      case 'open-integ-search': openIntegSearch(); break;
      case 'logout': doLogout(); break;
      case 'toggle-view-all': toggleViewAll(); break;
      case 'toggle-all-branch-rank': state.showAllBranchesRank = !state.showAllBranchesRank; rerenderKeepScroll(); break;
      case 'set-home-rank-filter':
        state.homeRankFilter = el.getAttribute('data-value') || 'on';
        state.showAllBranchesRank = false;
        rerenderKeepScroll();
        break;
      case 'set-admin-scope': applyAdminScope(el.getAttribute('data-scope')); break;
      case 'home-sched-view':
        var hsv = el.getAttribute('data-value') || 'day';
        if (hsv !== 'month' && hsv !== 'week' && hsv !== 'day') hsv = 'day';
        state.homeSchedView = hsv;
        rerenderKeepScroll();
        break;
      case 'nav-back': navBack(); break;
      case 'edit-visit': openEditVisit(el.getAttribute('data-id')); break;
      case 'open-role-sheet': openRoleSheet(); break;
      case 'close-sheet': closeSheets(); break;
      case 'select-role': switchRole(el.getAttribute('data-role')); break;
      case 'open-agency': openAgency(el.getAttribute('data-id')); break;
      case 'goto-tab': gotoTab(el.getAttribute('data-tab')); break;
      case 'set-branch-filter': state.branchFilter = el.getAttribute('data-value'); rerenderKeepScroll(); break;
      case 'set-sales-filter': state.salesFilter = el.getAttribute('data-value'); rerenderKeepScroll(); break;
      case 'set-agency-tab-filter': state.agencyTabFilter = el.getAttribute('data-value'); rerenderKeepScroll(); break;
      case 'set-res-cat': state.resCat = el.getAttribute('data-value'); rerenderKeepScroll(); break;
      case 'set-res-month': state.resMonth = el.getAttribute('data-value') || 'all'; rerenderKeepScroll(); break;
      /* ----- 오늘 방문 대리점 · 시상 근접자 (v22) ----- */
      case 'open-visitcheck-sheet': openVisitCheckSheet(); break;
      case 'vc-pick': pickVisitCheck(el.getAttribute('data-id')); break;
      case 'vc-office-pick': pickVisitOffice(el.getAttribute('data-id'), el.getAttribute('data-key')); break;
      case 'vc-pick-back': openVisitCheckSheet(); break;
      case 'addr-visit': addrVisitClick(el.getAttribute('data-branch'), el.getAttribute('data-office')); break;
      case 'open-visitcheck': openVisitCheckDetail(el.getAttribute('data-id')); break;
      case 'vc-delete': deleteVisitCheck(el.getAttribute('data-id')); break;
      case 'open-near-awards': openNearAwardsModal(); break;
      case 'na-filter': state.naFilter = el.getAttribute('data-value') || 'all'; renderNearAwardsModal(); break;
      case 'set-sched-filter': state.schedFilter = el.getAttribute('data-value'); rerenderKeepScroll(); break;
      case 'set-code-query': setCodeQuery(el.getAttribute('data-q')); break;
      case 'kcd-search': runCodeSearch(); break;
      case 'kcd-clear': kcdClear(); break;
      case 'set-kcd-wocd':
        state.codeWocd = el.getAttribute('data-value') || 'all';
        if (state.tab === 'disease') renderKcdWocdChips();
        if (state.codeQuery.trim()) runCodeSearch();
        break;
      case 'copy-kcd': copyKcd(el.getAttribute('data-code')); break;
      case 'integ-kcd': closeSheets(); gotoDiseaseSearch(el.getAttribute('data-q') || state.integQuery); break;
      case 'open-resource': closeSheets(); openResourceModal(el.getAttribute('data-id')); break;
      case 'close-modal': closeModal(); break;
      case 'delete-visit': deleteVisit(el.getAttribute('data-id')); break;
      /* ----- 약관(nh-terms) · 시상안(nh-awards) ----- */
      case 'open-term': openTermModal(el.getAttribute('data-path')); break;
      case 'save-term': saveTerm(el.getAttribute('data-path')); break;
      case 'open-pdf': openPdfViewer(el.getAttribute('data-path'), 1, ''); break;   /* v37: 자료실 PDF 도 인앱 PDF.js 뷰어로 */
      case 'open-award': openAward(el.getAttribute('data-award')); break;
      case 'award-page': awardView.pageIdx = Number(el.getAttribute('data-idx')) || 0; renderAwardModal(); break;
      case 'award-save': saveAwardPage(); break;
      /* ----- 요청일지 ----- */
      case 'open-request-sheet': openRequestSheet(); break;
      case 'rf-submit': submitRequestSheet(); break;
      case 'rf-toggle-type':
        if (state.reqForm) {
          var tid = el.getAttribute('data-value');
          var ts = state.reqForm.types || [];
          var ti = ts.indexOf(tid);
          if (ti > -1) ts.splice(ti, 1); else ts.push(tid);
          state.reqForm.types = ts;
          renderRequestSheet();
        }
        break;
      case 'rf-absence':
        if (state.reqForm) {
          var aid = el.getAttribute('data-value');
          state.reqForm.absenceType = (state.reqForm.absenceType === aid) ? 'none' : aid;
          renderRequestSheet();
        }
        break;
      case 'rf-support-item':
        if (state.reqForm) {
          var sid = el.getAttribute('data-value');
          var arr = state.reqForm.supportItems || [];
          var at = arr.indexOf(sid);
          if (at > -1) arr.splice(at, 1); else arr.push(sid);
          state.reqForm.supportItems = arr;
          renderRequestSheet();
        }
        break;
      case 'set-req-filter':
        var rf = el.getAttribute('data-value');
        state.reqFilter = (state.reqFilter === rf && rf !== 'all') ? 'all' : rf;
        rerenderKeepScroll();
        break;
      case 'req-goto':
        state.reqFilter = el.getAttribute('data-value') || 'all';
        state.tab = 'visit';
        renderNav(); renderMain(true);
        scheduleHistorySync();
        break;
      case 'set-req-status': setReqStatus(el.getAttribute('data-id'), el.getAttribute('data-status')); break;
      case 'copy-req-guide': copyReqGuide(); break;
      case 'calc-set-gender': calcSet('gender', el.getAttribute('data-value')); break;
      case 'calc-set-maturity': calcSet('maturity', Number(el.getAttribute('data-value'))); break;
      case 'calc-set-payment': calcSet('payment', Number(el.getAttribute('data-value'))); break;
      case 'calc-toggle-rider': calcToggleRider(el.getAttribute('data-code'), el.checked); break;
      case 'calc-toggle-sun': calcToggleSun(); break;
      case 'calc-retry': state.calc.error = ''; state.calc.loaded = false; ensureCalcLoaded(); renderMain(); break;
      case 'integ-cat': state.integCat = el.getAttribute('data-value'); renderIntegResults(); break;
      case 'integ-goto': integGoto(el.getAttribute('data-cat')); break;
      /* ----- 🔎 최신 약관·담보 찾기 (v29) ----- */
      case 'term-search': runTermSearch(); break;
      case 'term-chip':
        state.term.query = el.getAttribute('data-q') || '';
        var tqEl = document.getElementById('term-q');
        if (tqEl) tqEl.value = state.term.query;
        runTermSearch();
        break;
      case 'term-clear': termClearAll(); break;
      case 'term-more':
        var trid = el.getAttribute('data-rid') || '';
        if (trid && state.term.result) {
          state.term.expanded[trid] = !state.term.expanded[trid];
          renderTermResultBox();
        }
        break;
      case 'term-pdf':
        var termSheetEl = document.getElementById('agency-sheet');
        if (termSheetEl && termSheetEl.classList.contains('open')) closeSheets();
        openPdfViewer(el.getAttribute('data-path'), el.getAttribute('data-page'), el.getAttribute('data-q') || '');
        break;
      /* ----- 📄 약관 PDF 인앱 뷰어 (v30) ----- */
      case 'pv-close': pvClose(); break;
      case 'pv-tab': pvSetTab(el.getAttribute('data-tab')); break;
      case 'pv-prev': pvStepPage(-1); break;
      case 'pv-next': pvStepPage(1); break;
      case 'pv-zoom': pvZoom(Number(el.getAttribute('data-dir')) || 0); break;
      case 'pv-save': pvSavePdf(); break;
      case 'pv-retry': pvRenderCurrent(); break;
      case 'term-open-from-integ': openTermFromInteg(el.getAttribute('data-q') || state.integQuery); break;
      case 'jump-schedule': closeSheets(); state.schedAnchor = el.getAttribute('data-date'); state.schedWeekSel = state.schedAnchor; state.tab = 'schedule'; renderNav(); renderMain(true); scheduleHistorySync(); break;
      case 'open-visit-sheet': openRequestSheet(); break;
      case 'sched-view':
        var sv = el.getAttribute('data-value');
        if (sv === 'day' && state.schedWeekSel) state.schedAnchor = state.schedWeekSel;
        state.schedView = sv;
        rerenderKeepScroll();
        break;
      case 'sched-type': state.schedType = el.getAttribute('data-value'); rerenderKeepScroll(); break;
      case 'sched-region':
        state.schedRegion = el.getAttribute('data-value') || 'all';
        state.schedAssignee = 'all';   /* 지점을 바꾸면 이름 필터는 자동 리셋 */
        rerenderKeepScroll();
        break;
      case 'sched-assignee': state.schedAssignee = el.getAttribute('data-value') || 'all'; rerenderKeepScroll(); break;
      case 'sched-move': schedMove(el.getAttribute('data-unit'), Number(el.getAttribute('data-dir'))); break;
      case 'sched-today': state.schedAnchor = null; state.schedWeekSel = null; rerenderKeepScroll(); break;
      case 'sched-week-idx': schedWeekPick(el.getAttribute('data-month'), Number(el.getAttribute('data-idx'))); break;
      case 'sched-week-sel':
        state.schedWeekSel = el.getAttribute('data-date');
        rerenderKeepScroll();
        schedScrollToGroup(state.schedWeekSel);
        break;
      case 'sched-day-sheet': openSchedDaySheet(el.getAttribute('data-date')); break;
      case 'sched-open-day':
        state.schedView = 'day';
        state.schedAnchor = el.getAttribute('data-date');
        state.schedWeekSel = state.schedAnchor;
        closeSheets();
        renderMain(true);
        break;
      case 'toggle-sched-contacts': state.schedContactsOpen = !state.schedContactsOpen; rerenderKeepScroll(); break;
      case 'copy-fax':
        var sctFaxNm = el.getAttribute('data-fax-name') || '';
        var sctFaxNo = el.getAttribute('data-copy') || '';
        cloneTextClipboard(sctFaxNo, function (ok) {
          if (!ok) { toast('복사하지 못했어요'); return; }
          el.classList.add('is-copied');
          setTimeout(function () { el.classList.remove('is-copied'); }, 1400);
          toast(sctFaxNm + ' 팩스 ' + sctFaxNo + ' 복사했어요');
        });
        break;
      case 'open-branch-perf': openBranchPerf(el.getAttribute('data-branch')); break;
      case 'open-branch-address': openBranchAddress(el.getAttribute('data-branch')); break;
      case 'toggle-extra-form': toggleExtraForm(el.getAttribute('data-branch')); break;
      case 'save-extra-address': saveExtraAddress(el.getAttribute('data-branch')); break;
      case 'delete-extra-address': deleteExtraAddress(el.getAttribute('data-id')); break;
      case 'toggle-nearby':
        state.nearby.open = !state.nearby.open;
        rerenderKeepScroll();
        break;
      case 'nearby-gps': nearbyUseGps(); break;
      case 'nearby-chip':
        state.nearby.origin = { kind: 'chip', label: el.getAttribute('data-label') || '출발 지역', lat: Number(el.getAttribute('data-lat')), lng: Number(el.getAttribute('data-lng')) };
        state.nearby.limit = NEARBY_PAGE; state.nearby.geoMsg = '';
        rerenderKeepScroll();
        break;
      case 'nearby-region':
        state.nearby.region = el.getAttribute('data-region') || 'all';
        state.nearby.limit = NEARBY_PAGE;
        rerenderKeepScroll();
        break;
      case 'nearby-more': state.nearby.limit = (Number(state.nearby.limit) || NEARBY_PAGE) + NEARBY_PAGE; rerenderKeepScroll(); break;
      case 'nearby-add-visit': nearbyAddVisit(el.getAttribute('data-code') || '', el.getAttribute('data-name') || '', el.getAttribute('data-label') || ''); break;
      case 'copy-branch-addr':
        cloneTextClipboard(el.getAttribute('data-copy') || '', function (ok) { toast(ok ? '주소를 복사했어요' : '복사하지 못했어요'); });
        break;
      case 'no-map': toast((el.getAttribute('data-name') || '이 지사') + '는 등록된 도로명 주소가 없어요'); break;
      default: break;
    }
  });

  document.addEventListener('input', function (e) {
    var t = e.target;
    if (!t || !t.id) return;
    if (t.id === 'res-search') {
      state.resQuery = t.value;
      renderResList();
    } else if (t.id === 'integ-search') {
      state.integQuery = t.value;
      state.integCat = 'all';
      renderIntegResults();
      scheduleIntegTermSearch();
    } else if (t.id === 'term-q') {
      state.term.query = t.value;
      updateTermChipState();
      if (!String(t.value || '').trim()) {          /* 입력을 다 지우면 결과도 바로 지운다 */
        state.term.seq += 1;
        state.term.loading = false; state.term.error = ''; state.term.result = null;
        renderTermResultBox();
      }
    } else if (t.id === 'rf-search') {
      if (state.reqForm) {
        state.reqForm.q = t.value;
        var sel = document.getElementById('rf-branch');
        if (sel) sel.innerHTML = reqBranchOptionsHtml();
      }
    } else if (t.id === 'rf-attendees') {
      if (state.reqForm) state.reqForm.attendees = t.value;
    } else if (t.id === 'rf-edu-memo') {
      if (state.reqForm) state.reqForm.eduMemo = t.value;
    } else if (t.id === 'rf-agent') {
      if (state.reqForm) state.reqForm.agentNames = t.value;
    } else if (t.id === 'rf-support-note') {
      if (state.reqForm) state.reqForm.supportNote = t.value;
    } else if (t.id === 'rf-memo') {
      if (state.reqForm) state.reqForm.memo = t.value;
    } else if (t.id === 'branch-search') {
      state.branchQuery = t.value;
      renderBranchList();
    } else if (t.id === 'vc-search') {
      state.vcQuery = t.value;
      renderVisitCheckList(t.value);
    } else if (t.id === 'nb-branch-filter') {
      state.nearby.branchFilter = t.value;
      var nbSel = document.getElementById('nb-branch-sel');
      if (nbSel) nbSel.innerHTML = nearbyBranchOptionsHtml();
    } else if (t.id === 'extra-label') {
      if (state.extraForm) state.extraForm.label = t.value;
    } else if (t.id === 'extra-address') {
      if (state.extraForm) state.extraForm.address = t.value;
    } else if (t.id === 'code-search') {
      state.codeQuery = t.value;
      scheduleCodeSearch();
    } else if (t.id.indexOf('calc-amt-') === 0) {
      var code = t.getAttribute('data-code');
      if (code && state.calc) {
        state.calc.amounts[code] = t.value;
        updateCalcLive();
      }
    }
  });

  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t && t.id === 'calc-age' && state.calc) {
      calcSet('age', Number(t.value));
    } else if (t && t.id === 'nb-branch-sel') {
      if (t.value) nearbyPickBranch(t.value);
    } else if (t && t.id === 'rf-branch') {
      if (state.reqForm) state.reqForm.branchId = t.value;
    } else if (t && t.id === 'rf-start') {
      if (state.reqForm) {
        state.reqForm.start = t.value;
        var endEl = document.getElementById('rf-end');
        if (endEl && state.reqForm.end && state.reqForm.start && state.reqForm.end < state.reqForm.start) {
          state.reqForm.end = state.reqForm.start;
          endEl.value = state.reqForm.end;
        }
      }
    } else if (t && t.id === 'rf-end') {
      if (state.reqForm) {
        var newEnd = t.value;
        if (state.reqForm.start && newEnd && newEnd < state.reqForm.start) { newEnd = state.reqForm.start; t.value = newEnd; }
        state.reqForm.end = newEnd;
      }
    } else if (t && t.id === 'rf-time') {
      if (state.reqForm) state.reqForm.time = t.value;
    } else if (t && t.id === 'rf-new') {
      if (state.reqForm) {
        state.reqForm.newActivity = !!t.checked;
        if (!t.checked) state.reqForm.agentNames = '';
        renderRequestSheet();
      }
    } else if (t && t.id === 'term-product') {
      state.term.product = t.value || '';
      if (termNormalizeQuery(state.term.query)) runTermSearch();
    } else if (t && t.id === 'term-old') {
      state.term.includeOld = !!t.checked;
      if (termNormalizeQuery(state.term.query)) runTermSearch();
    } else if (t && t.id === 'pv-page-input') {
      pvCommitPageInput();
    }
  });

  document.addEventListener('submit', function (e) {
    if (e.target && e.target.id === 'login-form') {
      e.preventDefault();
      doLogin();
    } else if (e.target && e.target.id === 'setup-form') {
      e.preventDefault();
      doFirstLoginSetup();
    }
  });

  /* 사번 칸을 벗어나면 첫 로그인 초대 여부를 확인 → 초대면 바로 비밀번호 설정 패널 */
  document.addEventListener('focusout', function (e) {
    var t = e.target;
    if (!t || t.id !== 'login-email') return;
    if (state.mode !== 'login' || state.invite) return;
    var v = String(t.value || '').trim();
    if (v.length < 4 || v.indexOf('@') > -1) return;
    checkInvite(v).then(function (inv) {
      if (inv && state.mode === 'login' && !state.invite) showInvite(inv);
    });
  });

  document.addEventListener('keydown', function (e) {
    /* role=button 칩(지사 카드 안 시상안 버튼 등) — Enter/Space 로 동작 */
    if ((e.key === 'Enter' || e.key === ' ') && e.target && e.target.getAttribute && e.target.getAttribute('role') === 'button' && e.target.getAttribute('data-action')) {
      e.preventDefault();
      e.target.click();
      return;
    }
    if (e.key === 'Enter' && e.target && e.target.id === 'code-search') {
      e.preventDefault();
      clearTimeout(codeTimer);
      runCodeSearch();
      return;
    }
    if (e.key === 'Enter' && e.target && e.target.id === 'pv-page-input') {
      e.preventDefault();
      pvCommitPageInput();
      return;
    }
    if (e.key === 'Enter' && e.target && e.target.id === 'term-q') {
      e.preventDefault();
      state.term.query = e.target.value;
      runTermSearch();
      return;
    }
    if (e.key !== 'Escape') return;
    if (PV && PV.open) { pvClose(); return; }
    if (document.getElementById('modal-backdrop').classList.contains('open')) closeModal();
    else closeSheets();
  });

  document.getElementById('backdrop').addEventListener('click', function () { closeSheets(); });
  document.getElementById('modal-backdrop').addEventListener('click', function (e) {
    if (e.target === this) closeModal();
  });

  /* 안드로이드 하드웨어 뒤로가기 · 브라우저 뒤로가기 → 모달/시트 닫기 → 이전 탭 → 홈 (v27) */
  window.addEventListener('popstate', function () {
    if (state.mode !== 'real' && state.mode !== 'sample') { syncBackBtn(); return; }
    var s = nhState();
    var tab = s && s.tab ? s.tab : 'home';
    var ov = s ? (s.overlay || null) : null;
    var curOv = currentOverlayId();
    if (curOv && curOv !== ov) {
      closeOverlaySilent();
      if (ov && s) {
        /* 앞으로 가기로 오버레이 상태에 도착한 경우: 재개하지 않고 오버레이 표시만 지운다 */
        try { history.replaceState({ __nh: 1, d: (s.d || 1), tab: tab, overlay: null }, '', location.href); } catch (e) { /* 무시 */ }
      }
    }
    if (state.tab !== tab) {
      state.tab = tab || 'home';
      if (state.tab === 'calc' && state.mode === 'real') ensureCalcLoaded();
      renderNav();
      renderMain(true);
    }
    syncBackBtn();
  });

  /* =====================================================================
     PWA 서비스워커 등록은 index.html 인라인 스크립트에서 한다 (update + 1회 자동 새로고침)
     ===================================================================== */

  /* =====================================================================
     부트
     ===================================================================== */
  function init() {
    try {
      var saved = localStorage.getItem(ROLE_KEY);
      if (saved && ROLE_META[saved]) state.role = saved;
    } catch (e) { /* 무시 */ }
    state.visits = loadVisits();
    state.mode = 'boot';
    state.loading = true;

    renderHeader();
    renderNav();
    renderMain();
    bindIdleWatch();

    if (!window.supabase || !REAL || !window.GA_SUPABASE) {
      state.mode = 'login';
      state.loading = false;
      state.authError = '앱을 불러오지 못했습니다. 새로고침해 주세요.';
      renderHeader(); renderNav(); renderMain();
      return;
    }

    REAL.getSession().then(function (session) {
      if (session && session.user) {
        // v34: 세션 복원 시 유휴 만료면 즉시 로그아웃
        if (isIdleExpired()) return idleLogoutNow();
        // v34: 기존 로그인 사용자가 처음 v34 로 올라올 때 기록이 없으면 지금부터 시작(갑자기 로그아웃 방지)
        if (!loadLastActive()) markActiveNow();
        return enterReal(session.user);
      }
      state.mode = 'login';
      state.loading = false;
      renderHeader(); renderNav(); renderMain();
    }).catch(function (err) {
      state.mode = 'login';
      state.loading = false;
      state.authError = '세션 확인 실패: ' + (err.message || err);
      renderHeader(); renderNav(); renderMain();
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
