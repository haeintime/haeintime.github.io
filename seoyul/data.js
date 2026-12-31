/* =========================================================
   서율의 파티세리 여정 — 콘텐츠 데이터
   ---------------------------------------------------------
   글과 목록은 이 파일만 고치면 사이트 전체에 반영됩니다.
   · 작품 추가       → SEOYUL.gallery.items
   · 실습일지 추가   → SEOYUL.journal.entries
   · 독서 기록 추가  → SEOYUL.reading.items
   · 베이커리 탐방   → SEOYUL.bakery.items
   · 대학·유학 탐색  → SEOYUL.schools.items
   · 대회·자격증     → SEOYUL.challenge.items
   · 자격증 로드맵   → SEOYUL.challenge.certificates
   · 대회·수상       → SEOYUL.challenge.competitions
   · 성장 기록       → SEOYUL.growth.timeline / months
   * 아직 실제 기록이 없는 곳은 비워 두었습니다. 지어낸 내용은 넣지 마세요.
   ========================================================= */
window.SEOYUL = {
  site: {
    name: "서율의 파티세리 여정",
    student: "한서율",
    tagline: "파티셰를 꿈꾸는 한서율의 포트폴리오",
    footerTitle: "한서율 · 파티셰를 향한 성장 포트폴리오",
    footerLine: "차곡차곡 쌓이는 배움, 나만의 디저트 이야기",
    year: "2026"
  },

  /* 상단 메뉴 순서 = 페이지 순서 */
  nav: [
    { id: "home", label: "홈", en: "Home" },
    { id: "about", label: "서율 소개", en: "About" },
    { id: "dream", label: "나의 꿈", en: "Dream" },
    { id: "gallery", label: "작품 갤러리", en: "Gallery" },
    { id: "journal", label: "실습일지", en: "Journal" },
    { id: "reading", label: "독서 기록", en: "Reading" },
    { id: "bakery", label: "베이커리 탐방", en: "Bakery Tour" },
    { id: "schools", label: "대학·유학 탐색", en: "Schools" },
    { id: "challenge", label: "대회·자격증", en: "Challenge" },
    { id: "growth", label: "성장 기록", en: "Growth" }
  ],

  /* ───────────── 1. 홈 ───────────── */
  home: {
    eyebrow: "SEOYUL'S PÂTISSERIE JOURNEY",
    title: ["꿈을 굽고,", "성장을 기록하다"],
    lead: "파티셰를 꿈꾸는 한서율의 포트폴리오",
    desc: [
      "작은 도전과 배움이 모여 나만의 디저트가 되는 곳",
      "만드는 과정부터 새로운 발견까지, 한 걸음씩 기록합니다"
    ],
    statement: {
      title: ["오늘의 작은 시도가", "내일의 나를 만듭니다"],
      desc: [
        "잘 만든 결과뿐 아니라 처음의 서툼, 다시 시도한 이유,",
        "새롭게 알게 된 것까지 소중하게 담아갑니다"
      ]
    },
    explore: {
      eyebrow: "MAKE · DISCOVER · GROW",
      title: "서율의 기록 둘러보기",
      cards: [
        {
          icon: "whisk",
          tag: "만들며 배우기",
          links: [
            { label: "작품 갤러리", route: "gallery" },
            { label: "실습일지", route: "journal" }
          ],
          desc: "완성한 디저트와 만드는 과정, 다음 시도를 위한 메모"
        },
        {
          icon: "book",
          tag: "새롭게 발견하기",
          links: [
            { label: "독서 기록", route: "reading" },
            { label: "베이커리 탐방", route: "bakery" }
          ],
          desc: "책과 공간, 맛에서 발견한 나만의 배움"
        },
        {
          icon: "sprout",
          tag: "꿈을 향해 나아가기",
          links: [
            { label: "대학·유학 탐색", route: "schools" },
            { label: "대회·자격증", route: "challenge" },
            { label: "성장 기록", route: "growth" }
          ],
          desc: "진로 탐색과 도전, 조금씩 달라지는 나의 이야기"
        }
      ]
    },
    waiting: {
      title: "첫 번째 기록을 기다리며",
      desc: [
        "이곳은 앞으로 서율의 실제 경험으로 채워질 공간입니다",
        "작품 사진 한 장, 실습 후 메모 한 줄부터 시작합니다"
      ],
      flow: ["사진", "과정", "배운 점", "다음 도전"]
    }
  },

  /* ───────────── 2. 서율 소개 ───────────── */
  about: {
    eyebrow: "ABOUT SEOYUL",
    title: ["안녕하세요,", "한서율입니다"],
    lead: "파티셰를 꿈꾸며, 작은 도전과 배움을 기록합니다",
    desc: ["한국조리과학고등학교 합격 · 2027년 3월 입학 예정"],
    cards: [
      {
        icon: "drop",
        title: "나를 표현하는 색, 하늘색",
        desc: "맑은 하늘색과 파란색을 좋아합니다. 이곳에도 좋아하는 색을 담아, 나만의 파티세리 여정을 펼쳐 갑니다."
      },
      {
        icon: "whisk",
        title: "어릴 때부터 품어 온 파티셰의 꿈",
        desc: "제과·제빵을 배우고, 국내 대학과 해외 유학의 길도 탐색하며 꿈을 구체화하고 싶습니다."
      },
      {
        icon: "pen",
        title: "직접 들려줄 나의 이야기",
        items: ["꿈을 갖게 된 계기", "가장 좋아하는 디저트", "만들 때 느끼는 즐거움"],
        note: "이 공간은 서율의 실제 이야기로 채울 예정입니다."
      }
    ]
  },

  /* ───────────── 3. 나의 꿈 ───────────── */
  dream: {
    eyebrow: "MY DREAM",
    title: ["나만의 디저트를", "만드는 날까지"],
    lead: "지금의 호기심이 배움이 되고, 배움이 나만의 디저트로 이어지길 바랍니다.",
    desc: [],
    steps: [
      { no: "01", title: "기본을 쌓는 시간", desc: "제과·제빵의 기초를 배우고, 실습과 기록을 통해 나의 강점을 찾아갑니다." },
      { no: "02", title: "배움의 폭을 넓히는 시간", desc: "국내 대학 진학과 해외 유학의 여러 길을 살펴보며, 나에게 맞는 과정을 알아봅니다." },
      { no: "03", title: "나다운 길을 만드는 시간", desc: "취업과 창업을 모두 열린 가능성으로 두고, 어떤 파티셰가 되고 싶은지 구체화합니다." }
    ],
    note: {
      title: "서율의 말로 채울 공간",
      items: ["만들고 싶은 디저트", "전하고 싶은 마음", "나만의 가게 또는 일터의 모습"]
    }
  },

  /* ───────────── 4. 작품 갤러리 ───────────── */
  gallery: {
    eyebrow: "MY BAKING",
    title: ["손끝에서 완성되는", "작은 행복"],
    lead: "완성한 디저트의 모습과 그 안에 담긴 생각을 모읍니다.",
    desc: [],
    filters: ["전체", "디저트·케이크", "구움과자·빵", "실습작품"],
    emptyTitle: "첫 작품을 기다리는 중",
    emptyDesc: "아직 등록된 기록이 없습니다.",
    formTitle: "작품과 함께 남길 이야기",
    form: [
      { label: "작품 정보", desc: "작품명 · 만든 날짜 · 제과 / 제빵 / 케이크" },
      { label: "표현 의도", desc: "어떤 맛과 모양을 만들고 싶었는지" },
      { label: "완성 후 관찰", desc: "맛 · 향 · 식감 · 장식 · 잘된 점" },
      { label: "다음 도전", desc: "아쉬웠던 점 · 다시 만들 때 바꿀 점" }
    ],
    /* 예시 (주석을 풀고 실제 기록을 넣으세요):
       { title: "딸기 생크림 케이크", date: "2026-12-20", category: "디저트·케이크",
         image: "images/cake.jpg",
         intent: "…", observation: "…", next: "…" }
    */
    items: []
  },

  /* ───────────── 5. 실습일지 ───────────── */
  journal: {
    eyebrow: "BAKING JOURNAL",
    title: ["완성보다 소중한,", "만드는 과정"],
    lead: "레시피를 따라 만든 경험에서 한 걸음 더. 잘된 점과 아쉬운 점을 관찰하고 다음 실습의 변화를 기록합니다.",
    desc: [],
    emptyTitle: "첫 실습 기록을 기다리는 중",
    emptyDesc: "아직 등록된 실습일지가 없습니다.",
    formTitle: "나의 실습 기록 양식",
    form: [
      { label: "기본 정보", desc: "실습일 · 메뉴 · 목표 · 참고 레시피" },
      { label: "재료와 조건", desc: "재료별 분량 · 도구 · 오븐 온도 · 굽는 시간" },
      { label: "만드는 과정", desc: "준비 → 반죽 → 성형 → 굽기 → 마무리" },
      { label: "관찰과 개선", desc: "잘된 점 · 어려웠던 점 · 원인 추정 · 다음에 바꿀 한 가지" },
      { label: "사진", desc: "과정 사진과 완성 사진은 원본을 Drive에 보관" }
    ],
    /* 예시:
       { date: "2026-12-15", menu: "사과 파이", goal: "…", recipe: "…",
         ingredients: "…", tools: "…", temperature: "180℃", time: "40분",
         process: "준비 → 반죽 → …", good: "…", hard: "…", cause: "…", next: "…",
         photos: ["images/journal/01.jpg"] }
    */
    entries: []
  },

  /* ───────────── 6. 독서 기록 ───────────── */
  reading: {
    eyebrow: "READING NOTES",
    title: ["책에서 찾은,", "새로운 한 조각"],
    lead: ["제과·제빵의 원리부터 식품과학, 브랜드와 창업까지.", "읽은 내용을 나의 질문과 실습으로 이어갑니다."],
    desc: [],
    emptyTitle: "첫 독서 기록을 기다리는 중",
    emptyDesc: "아직 등록된 독서 기록이 없습니다.",
    formTitle: "읽고 · 생각하고 · 적용하기",
    form: [
      { label: "책 정보", desc: "제목 · 저자 · 읽은 기간" },
      { label: "핵심 내용", desc: "기억하고 싶은 개념 세 가지" },
      { label: "나의 생각", desc: "새롭게 알게 된 점 · 공감한 점 · 남은 질문" },
      { label: "실습 연결", desc: "직접 해보고 싶은 한 가지" }
    ],
    /* 예시: { title: "제과제빵 과학", author: "…", period: "2026.12", summary: "…", thought: "…", practice: "…" } */
    homeLabel: "나의 책장",
    emptySlots: ["첫 번째 책을 기다리며", "다음 책 자리", "다음 책 자리"],
    items: []
  },

  /* ───────────── 7. 베이커리 탐방 ───────────── */
  bakery: {
    eyebrow: "BAKERY TOUR",
    title: ["맛을 보고,", "이유를 발견하다"],
    lead: "디저트의 맛과 식감, 진열과 포장, 매장의 분위기를 관찰합니다.",
    desc: [],
    emptyTitle: "첫 탐방 기록을 기다리는 중",
    emptyDesc: "아직 등록된 기록이 없습니다.",
    formTitle: "나의 관찰 노트",
    form: [
      { label: "방문 정보", desc: "매장명 · 방문일 · 선택한 메뉴" },
      { label: "디저트 관찰", desc: "맛 · 향 · 식감 · 모양 · 가격" },
      { label: "브랜드 관찰", desc: "진열 · 포장 · 서비스 · 공간의 특징" },
      { label: "나의 발견", desc: "좋았던 이유 · 새롭게 배운 점 · 실습에 적용할 아이디어" }
    ],
    /* 예시: { name: "…", date: "2026-12-20", menu: "…", taste: "…", brand: "…", found: "…" } */
    homeLabel: "탐방 노트",
    emptySlots: ["첫 탐방 노트를 기다리며", "다음 탐방 자리", "다음 탐방 자리"],
    items: []
  },

  /* ───────────── 8. 대학·유학 탐색 ───────────── */
  schools: {
    eyebrow: "CAREER & SCHOOLS",
    title: ["배움의 길을", "넓혀 가다"],
    lead: "국내 대학과 해외 교육기관을 알아보고, 나에게 맞는 배움의 방향을 찾아갑니다.",
    desc: [],
    emptyTitle: "첫 진로 탐색 기록을 기다리는 중",
    emptyDesc: "아직 등록된 기록이 없습니다.",
    formTitle: "비교하며 알아볼 내용",
    form: [
      { label: "국내 대학", desc: "학교·학과 · 교육과정 · 실습 환경 · 진학 준비" },
      { label: "해외 유학", desc: "국가·학교 · 과정 · 언어 · 기간 · 학비와 생활비" },
      { label: "정보 확인", desc: "공식 홈페이지 · 자료 기준일 · 입학처 확인 내용" },
      { label: "나의 판단", desc: "관심을 가진 이유 · 장점과 고민 · 다음에 알아볼 질문" }
    ],
    /* 예시: { name: "…", country: "국내/해외", program: "…", notes: "…", judgment: "…", checked: "2026-12-20" } */
    homeLabel: "비교 자리",
    emptySlots: ["첫 번째 비교 자리", "다음 비교 자리"],
    items: []
  },

  /* ───────────── 9. 대회·자격증 ───────────── */
  challenge: {
    eyebrow: "CHALLENGE",
    title: ["도전하며 쌓아 가는", "자신감"],
    lead: "준비한 과정과 배운 점까지, 도전의 경험을 차곡차곡 남깁니다.",
    desc: [],
    emptyTitle: "첫 도전 기록을 기다리는 중",
    emptyDesc: "아직 등록된 기록이 없습니다.",
    formTitle: "도전 기록 양식",
    form: [
      { label: "도전 정보", desc: "대회 또는 자격증명 · 주관기관 · 응시일" },
      { label: "준비 과정", desc: "목표 · 연습 내용 · 어려웠던 점" },
      { label: "결과", desc: "참가·응시·취득·수상 여부를 실제 자료로 확인" },
      { label: "돌아보기", desc: "배운 점 · 아쉬운 점 · 다음 목표" }
    ],
    /* 예시: { name: "…", organizer: "…", date: "2026-12-20", prep: "…", result: "…", review: "…" } */
    items: [],

    /* ── 자격증 로드맵 (정직한 현재 상태만 기록) ──
       status: "필기 준비 중" | "예정" | "필기 합격" | "취득 완료"
       취득 후에는 acquired(취득일) · licenseNo(자격번호)를 채워 넣습니다. */
    homeTitle: "자격증 &amp; 도전",
    certificatesTitle: "자격증 로드맵",
    certificatesLead: "겨울방학 한식조리기능사 필기부터. 앞으로 딸 자격증의 자리를 미리 만들어 두고, 준비 과정과 결과를 차곡차곡 기록합니다.",
    certificates: [
      { name: "한식조리기능사", status: "필기 준비 중", when: "겨울방학 필기 준비", memo: "필기 합격 후 실기 도전 예정" },
      { name: "제과기능사", status: "예정", when: "추후 기록", memo: "파티셰를 향한 핵심 자격증" },
      { name: "제빵기능사", status: "예정", when: "추후 기록", memo: "파티셰를 향한 핵심 자격증" },
      { name: "양식조리기능사", status: "예정", when: "추후 기록", memo: "앞으로 채워 갈 자격증 자리" }
    ],

    /* ── 대회·수상 기록 (참가·수상 이력이 생기면 한 줄씩 추가) ── */
    competitionsTitle: "대회·수상 기록",
    competitionsEmptyTitle: "첫 대회·수상 기록을 기다리는 중",
    competitionsEmptyDesc: "참가한 대회와 수상 이력을 실제 자료로 확인한 뒤 이곳에 기록합니다.",
    /* 예시: { name: "…", organizer: "…", date: "2027-05-00", prep: "…", result: "…", review: "…" } */
    competitions: []
  },

  /* ───────────── 10. 성장 기록 ───────────── */
  growth: {
    eyebrow: "MY GROWTH",
    title: ["어제의 나보다,", "한 걸음"],
    lead: "작은 도전과 배움을 모아 나만의 성장 지도를 만듭니다.",
    desc: [],
    timelineTitle: "성장 타임라인",
    timeline: [
      {
        year: "2026",
        title: "꿈을 기록하기 시작하다",
        desc: "중학교 3학년, 파티셰의 꿈을 향한 배움과 경험을 모으는 포트폴리오를 시작합니다."
      },
      {
        year: "2027.03",
        title: "한국조리과학고등학교 입학 예정",
        desc: "한국조리과학고등학교에 합격하며 2027년 3월부터 1학년으로 새로운 출발을 합니다. 한 걸음씩 쌓아 갈 조리·제과·제빵의 시간을 이곳에 기록합니다."
      }
    ],
    /* 월별 회고 예시:
       { month: "2026-12", learned: "…", hardest: "…", next: "…" }
    */
    months: [],
    nextTitle: "다음 이야기는 직접 채워 갈 예정",
    nextDesc: "새롭게 익힌 기술, 기억에 남는 실패, 스스로 뿌듯했던 순간을 기록합니다.",
    questionsTitle: "한 달을 돌아보는 세 가지 질문",
    questions: [
      "이번 달 새롭게 배운 것은?",
      "가장 어려웠던 순간에서 무엇을 얻었나?",
      "다음 달에 도전하고 싶은 한 가지는?"
    ]
  }
};
