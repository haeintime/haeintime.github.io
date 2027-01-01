/* =========================================================
   서율의 파티세리 여정 — 콘텐츠 데이터
   ---------------------------------------------------------
   글과 목록은 이 파일만 고치면 사이트 전체에 반영됩니다.
   · 작품 추가       → SEOYUL.gallery.items
   · 실습일지 추가   → SEOYUL.journal.entries
   · 독서 기록 추가  → SEOYUL.reading.items
   · 베이커리 탐방   → SEOYUL.bakery.items
   · 대학·유학 탐색  → SEOYUL.schools.items
   · 자격증          → SEOYUL.challenge.certificates
   · 대회·수상       → SEOYUL.challenge.competitions
   · 성장 타임라인   → SEOYUL.growth.timeline
   * 아직 실제 기록이 없는 곳은 비워 두었습니다. 지어낸 내용은 넣지 마세요.
     (단, SEOYUL.examples 의 '예시' 기록은 화면 카드에 '예시' 배지가 붙는 창작 예시입니다.)
   ========================================================= */
window.SEOYUL = {
  site: {
    name: "서율의 파티세리 여정",
    student: "한서율",
    tagline: "파티셰를 꿈꾸는 한서율의 포트폴리오",
    footerTitle: "한서율 · 파티셰를 향한 성장 포트폴리오",
    footerLine: "차곡차곡 쌓이는 배움, 나만의 디저트 이야기",
    year: "2026",
    instagram: "https://www.instagram.com/seoyul_1118/",
    instagramHandle: "@seoyul_1118"
  },

  /* 가족 생일 (양력 · 매년 반복)
     ⚠ 공개 사이트입니다. 출생연도·나이는 절대 적지 말고 월·일만 둡니다. */
  FAMILY_BIRTHDAYS: [
    { md: "04-20", label: "아빠 생일" },
    { md: "09-10", label: "엄마 생일" },
    { md: "09-14", label: "시우 생일" },
    { md: "11-18", label: "서율 생일" }
  ],

  /* 한서율 TimeTree 일정 (가족 캘린더의 '한서율' 멤버 라벨 일정만)
     색상: 연보라 #B38BDC · 배지: 라벨명 '한서율'
     · date: 시작일 YYYY-MM-DD / endDate: 종료일(하루면 date와 같음) / allDay: 종일 여부
     · ⚠ 공개 사이트입니다. '한서율' 멤버가 붙은 일정만, 민감 메모 없이 제목만 적습니다.
     · 매일 새벽 '📅 서율 타임트리 일정 동기화'가 이 배열만 갱신합니다. */
  SEOYUL_TIMETREE_EVENTS: [
    { date: "2027-01-05", endDate: "2027-01-05", title: "졸업식", allDay: true, label: "한서율", color: "#B38BDC" },
    { date: "2027-03-02", endDate: "2027-03-02", title: "입학식", allDay: true, label: "한서율", color: "#B38BDC" }
  ],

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

  /* 상단 메뉴 — 7개 페이지 (홈 · 학교생활 · 내 서재 · 영화 · 일기 · 베이커리 탐방 · 대학)
     모바일 390px 1줄용 짧은 라벨 + aria-label 에 풀네임 */
  onepageNav: [
    { id: "home", label: "홈", ariaLabel: "홈" },
    { id: "school", label: "학교", ariaLabel: "학교생활" },
    { id: "library", label: "서재", ariaLabel: "내 서재" },
    { id: "movies", label: "영화", ariaLabel: "영화" },
    { id: "diary", label: "일기", ariaLabel: "일기" },
    { id: "tours", label: "탐방", ariaLabel: "베이커리 탐방" },
    { id: "schools", label: "대학", ariaLabel: "대학·유학 탐색" },
    { id: "cheers", label: "방명록", ariaLabel: "응원 방명록" }
  ],

  /* 페이지 머리말 · 학교생활 학기/11개 항목 틀 (기록이 없을 때는 빈 틀만) */
  pages: {
    school: {
      eyebrow: "SCHOOL LIFE",
      title: ["한국조리과학고등학교", "3년을 학기별로"],
      lead: "학기마다의 목표와 실습, 수업, 활동을 차곡차곡 모읍니다.",
      semesters: [
        { key: "1-1", label: "1-1", name: "1학년 1학기", months: ["3월", "4월", "5월", "6월", "7월"] },
        { key: "1-2", label: "1-2", name: "1학년 2학기", months: ["8월", "9월", "10월", "11월", "12월", "1월"] },
        { key: "2-1", label: "2-1", name: "2학년 1학기", months: ["3월", "4월", "5월", "6월", "7월"] },
        { key: "2-2", label: "2-2", name: "2학년 2학기", months: ["8월", "9월", "10월", "11월", "12월", "1월"] },
        { key: "3-1", label: "3-1", name: "3학년 1학기", months: ["3월", "4월", "5월", "6월", "7월"] },
        { key: "3-2", label: "3-2", name: "3학년 2학기", months: ["8월", "9월", "10월", "11월", "12월", "1월"] }
      ],
      sections: [
        { key: "goal", label: "학기 목표", guide: "이번 학기 목표 세우기" },
        { key: "review", label: "학기 총평", guide: "실습활동 · 교과과목 · 학교생활 총평" },
        { key: "practice", label: "월별 실습 기록", guide: "한식 · 제과 · 제빵 월별 실습일지", monthly: true },
        { key: "subject", label: "교과수업 기록", guide: "과목별 점수 · 배운 점 카드" },
        { key: "project100", label: "100일 프로젝트", guide: "영어 · 전공 프로젝트" },
        { key: "research", label: "학급 자율 연구 프로젝트", guide: "계획서 · 실패 · 성공 사례" },
        { key: "contest", label: "학교 요리 대회", guide: "메뉴 · 설명자료 · 레시피 · 당일 후기" },
        { key: "club", label: "동아리 활동", guide: "플레이팅 디저트 동아리 · 반찬봉사 동아리 등" },
        { key: "leadership", label: "리더십 & 봉사 활동", guide: "제과 혜카 등" },
        { key: "readingclub", label: "방과후 독서모임 기록", guide: "회차 · 책 · 토론 후기" },
        { key: "events", label: "학교 행사 & 추억", guide: "수련회 · 체육대회 · 국어 생각노트 · 학교생활 기록" }
      ]
    },
    library: {
      eyebrow: "MY LIBRARY",
      title: ["읽은 책을", "한 권씩 남기다"],
      lead: "표지 사진과 함께 책 제목, 저자, 날짜, 감상평을 적어 둡니다."
    },
    movies: {
      eyebrow: "MOVIE LOG",
      title: ["영화로 남긴", "장면들"],
      lead: "재미있게 본 영화의 포스터와 한마디, 감상평을 모읍니다."
    },
    diary: {
      eyebrow: "MY DAY, MY HEART",
      title: ["나의 하루", "마음 기록"],
      lead: "그날의 마음을 날짜별로 적어 둡니다. 공개해도 괜찮은 기록만 작성해 주세요."
    }
  },

  /* ───────────── 1. 홈 ───────────── */
  home: {
    eyebrow: "SEOYUL'S PÂTISSERIE JOURNEY · ISSUE 01",
    title: ["꿈을 굽고,", "성장을 기록하다"],
    lead: "파티셰를 꿈꾸는 한서율의 포트폴리오",
    desc: [
      "작은 도전과 배움이 모여 나만의 디저트가 되는 곳"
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
    desc: ["한국조리과학고등학교 합격 · 2027년 3월 입학"],
    cards: [
      {
        icon: "drop",
        title: "나를 표현하는 색, 하늘색",
        desc: "맑은 하늘색과 파란색을 좋아합니다. 좋아하는 색을 담아 나만의 여정을 펼쳐 갑니다."
      },
      {
        icon: "whisk",
        title: "어릴 때부터 품어 온 파티셰의 꿈",
        desc: "제과·제빵을 배우고, 국내 대학과 해외 유학의 길도 탐색하며 꿈을 구체화하고 싶습니다."
      },
      {
        icon: "pen",
        title: "직접 들려줄 나의 이야기",
        desc: "꿈을 갖게 된 계기 · 가장 좋아하는 디저트 · 만들 때 느끼는 즐거움 (서율의 이야기로 채울 예정)"
      }
    ]
  },

  /* ───────────── 3. 작품 갤러리 ───────────── */
  gallery: {
    eyebrow: "MY BAKING",
    title: ["손끝에서 완성되는", "작은 행복"],
    lead: "완성한 디저트의 모습과 그 안에 담긴 생각을 모읍니다.",
    desc: [],
    filters: ["전체", "디저트·케이크", "구움과자·빵", "실습작품"],
    emptyTitle: "첫 작품을 기다리는 중",
    emptyDesc: "아직 등록된 기록이 없습니다.",
    /* 예시 이미지 3장 (실제 작품이 등록되면 그 작품이 앞에 보입니다) */
    samples: [
      {
        category: "디저트·케이크",
        title: "블루베리 체리 쇼트케이크",
        image: "assets/sample-cake.webp",
        imageFallback: "assets/sample-cake.png",
        note: "파우더 블루 버터크림에 블루베리와 체리를 올린 쇼트케이크"
      },
      {
        category: "구움과자·빵",
        title: "크루아상과 마들렌",
        image: "assets/sample-pastry.webp",
        imageFallback: "assets/sample-pastry.png",
        note: "결이 살아있는 프렌치 크루아상과 갓 구운 마들렌"
      },
      {
        category: "실습작품",
        title: "과일 타르트와 밀푀유",
        image: "assets/sample-tart.webp",
        imageFallback: "assets/sample-tart.png",
        note: "제철 과일을 가득 올린 타르트와 바삭한 밀푀유"
      }
    ],
    /* 실제 작품 예시 (주석을 풀고 실제 기록을 넣으세요):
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
    lead: "레시피를 따라 만든 경험에서 한 걸음 더.<br class=\"m-br\"> 잘된 점과 아쉬운 점을 관찰하고,<br class=\"m-br\"> 다음 실습의 변화를 기록합니다.",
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
    lead: ["제과·제빵의 원리부터 식품과학, 브랜드와 창업까지.<br class=\"m-br\">", "읽은 내용을 나의 질문과 실습으로 이어갑니다."],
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
    lead: "디저트의 맛과 식감, 진열과 포장,<br class=\"m-br\"> 매장의 분위기를 관찰합니다.",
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
    lead: "국내 대학과 해외 교육기관을 알아보고,<br class=\"m-br\"> 나에게 맞는 배움의 방향을 찾아갑니다.",
    desc: ["국내 5곳 · 해외 7곳,<br class=\"m-br\"> 파티세리·조리 명문 12곳의 공식 정보를<br class=\"m-br\"> 각 학교 공식 홈페이지에서 확인해 정리했습니다."],
    emptyTitle: "첫 진로 탐색 기록을 기다리는 중",
    emptyDesc: "아직 등록된 기록이 없습니다.",
    formTitle: "비교하며 알아볼 내용",
    form: [
      { label: "국내 대학", desc: "학교·학과 · 교육과정 · 실습 환경 · 진학 준비" },
      { label: "해외 유학", desc: "국가·학교 · 과정 · 언어 · 기간 · 학비와 생활비" },
      { label: "정보 확인", desc: "공식 홈페이지 · 자료 기준일 ·<br class=\"m-br\"> 입학처 확인 내용" },
      { label: "나의 판단", desc: "관심을 가진 이유 · 장점과 고민 ·<br class=\"m-br\"> 다음에 알아볼 질문" }
    ],
    /* 예시: { name: "…", country: "국내/해외", program: "…", notes: "…", judgment: "…", checked: "2026-12-20" } */
    homeLabel: "비교 자리",
    emptySlots: ["첫 번째 비교 자리", "다음 비교 자리"],
    items: [],

    /* ── 공식 정보 12곳 ──
       2026-12-31 각 학교 공식 홈페이지에서 확인 (배화여자대학교 2년제는 제외).
       region: "domestic" | "overseas" · featured: 홈 미리보기 대표 4곳
       지도 링크는 확인된 공식 주소를 검색어로 만든 링크입니다. */
    official: {
      updated: "2026-12-31",
      note: "학과·과정·모집 일정은 개편될 수 있으니,<br class=\"m-br\"> 지원 전 각 학교 공식 홈페이지에서 다시 확인하세요.",
      items: [
        {
          id: "kyunghee",
          region: "domestic",
          badge: "대한민국 · 서울",
          name: "경희대학교",
          nameEn: "Kyung Hee University",
          short: "호텔관광대학 조리&푸드디자인학과",
          department: "호텔관광대학 조리&푸드디자인학과",
          departmentEn: "Department of Culinary Arts &<br class=\"m-br\"> Food Design Management",
          highlight: "조리·식품·푸드디자인·경영을 아우르는 4년제 학과 ·<br class=\"m-br\"> 교직 이수 가능",
          note: "",
          address: "02447 서울특별시 동대문구 경희대로 26 (경희대학교 서울캠퍼스 호텔관광대학)",
          phones: [
            { label: "학과사무실", display: "02-961-0830", href: "tel:+8229610830" },
            { label: "대표", display: "02-961-0114", href: "tel:+8229610114" }
          ],
          website: "https://hot.khu.ac.kr/hot20_kor/user/contents/view.do?menuNo=10900168",
          featured: true,
          mapUrl: "https://www.google.com/maps/search/?api=1&query=02447%20%EC%84%9C%EC%9A%B8%ED%8A%B9%EB%B3%84%EC%8B%9C%20%EB%8F%99%EB%8C%80%EB%AC%B8%EA%B5%AC%20%EA%B2%BD%ED%9D%AC%EB%8C%80%EB%A1%9C%2026%20%28%EA%B2%BD%ED%9D%AC%EB%8C%80%ED%95%99%EA%B5%90%20%EC%84%9C%EC%9A%B8%EC%BA%A0%ED%8D%BC%EC%8A%A4%20%ED%98%B8%ED%85%94%EA%B4%80%EA%B4%91%EB%8C%80%ED%95%99%29",
          naverMapUrl: "https://map.naver.com/p/search/02447%20%EC%84%9C%EC%9A%B8%ED%8A%B9%EB%B3%84%EC%8B%9C%20%EB%8F%99%EB%8C%80%EB%AC%B8%EA%B5%AC%20%EA%B2%BD%ED%9D%AC%EB%8C%80%EB%A1%9C%2026%20%28%EA%B2%BD%ED%9D%AC%EB%8C%80%ED%95%99%EA%B5%90%20%EC%84%9C%EC%9A%B8%EC%BA%A0%ED%8D%BC%EC%8A%A4%20%ED%98%B8%ED%85%94%EA%B4%80%EA%B4%91%EB%8C%80%ED%95%99%29"
        },
        {
          id: "sejong",
          region: "domestic",
          badge: "대한민국 · 서울",
          name: "세종대학교",
          nameEn: "Sejong University",
          short: "조리서비스경영학과",
          department: "조리서비스경영학과",
          departmentEn: "Department of Culinary Service Management",
          highlight: "조리 기술과 외식경영·식음료 서비스,<br class=\"m-br\"> AI 외식 데이터 분석까지 배우는 4년제 학과",
          note: "",
          address: "05006 서울특별시 광진구 능동로 209 (군자동) 세종대학교 광개토관 817호",
          phones: [
            { label: "학과사무실", display: "02-3408-1831", href: "tel:+82234081831" },
            { label: "대표", display: "02-3408-3114", href: "tel:+82234083114" }
          ],
          website: "https://www.sejong.ac.kr/kor/college/global-culinary-art-pastry.do",
          featured: false,
          mapUrl: "https://www.google.com/maps/search/?api=1&query=05006%20%EC%84%9C%EC%9A%B8%ED%8A%B9%EB%B3%84%EC%8B%9C%20%EA%B4%91%EC%A7%84%EA%B5%AC%20%EB%8A%A5%EB%8F%99%EB%A1%9C%20209%20%28%EA%B5%B0%EC%9E%90%EB%8F%99%29%20%EC%84%B8%EC%A2%85%EB%8C%80%ED%95%99%EA%B5%90%20%EA%B4%91%EA%B0%9C%ED%86%A0%EA%B4%80%20817%ED%98%B8",
          naverMapUrl: "https://map.naver.com/p/search/05006%20%EC%84%9C%EC%9A%B8%ED%8A%B9%EB%B3%84%EC%8B%9C%20%EA%B4%91%EC%A7%84%EA%B5%AC%20%EB%8A%A5%EB%8F%99%EB%A1%9C%20209%20%28%EA%B5%B0%EC%9E%90%EB%8F%99%29%20%EC%84%B8%EC%A2%85%EB%8C%80%ED%95%99%EA%B5%90%20%EA%B4%91%EA%B0%9C%ED%86%A0%EA%B4%80%20817%ED%98%B8"
        },
        {
          id: "sookmyung-lcb",
          region: "domestic",
          badge: "대한민국 · 서울",
          name: "숙명여자대학교 르 꼬르동 블루-숙명 아카데미",
          summaryName: "르 꼬르동 블루-숙명 아카데미",
          nameEn: "Le Cordon Bleu–Sookmyung Academy",
          short: "제과 디플로마 (Diplôme de Pâtisserie)",
          department: "제과 디플로마 (Diplôme de Pâtisserie)",
          departmentEn: "초급 · 중급 · 상급 3단계",
          highlight: "르 꼬르동 블루 한국 공식 캠퍼스 ·<br class=\"m-br\"> 3학기 9개월 총 360시간 · 매년 1·3·6·10월 개강",
          note: "",
          address: "04310 서울특별시 용산구 청파로47길 100 숙명여자대학교 사회교육관 7층",
          phones: [
            { label: "대표", display: "+82 2 719 6961", href: "tel:+8227196961" }
          ],
          website: "https://www.cordonbleu.edu/seoul/ko",
          featured: false,
          mapUrl: "https://www.google.com/maps/search/?api=1&query=04310%20%EC%84%9C%EC%9A%B8%ED%8A%B9%EB%B3%84%EC%8B%9C%20%EC%9A%A9%EC%82%B0%EA%B5%AC%20%EC%B2%AD%ED%8C%8C%EB%A1%9C47%EA%B8%B8%20100%20%EC%88%99%EB%AA%85%EC%97%AC%EC%9E%90%EB%8C%80%ED%95%99%EA%B5%90%20%EC%82%AC%ED%9A%8C%EA%B5%90%EC%9C%A1%EA%B4%80%207%EC%B8%B5",
          naverMapUrl: "https://map.naver.com/p/search/04310%20%EC%84%9C%EC%9A%B8%ED%8A%B9%EB%B3%84%EC%8B%9C%20%EC%9A%A9%EC%82%B0%EA%B5%AC%20%EC%B2%AD%ED%8C%8C%EB%A1%9C47%EA%B8%B8%20100%20%EC%88%99%EB%AA%85%EC%97%AC%EC%9E%90%EB%8C%80%ED%95%99%EA%B5%90%20%EC%82%AC%ED%9A%8C%EA%B5%90%EC%9C%A1%EA%B4%80%207%EC%B8%B5"
        },
        {
          id: "woosong",
          region: "domestic",
          badge: "대한민국 · 대전",
          name: "우송대학교",
          nameEn: "Woosong University",
          short: "외식조리대학 제과제빵·조리학부",
          department: "외식조리대학 제과제빵·조리학부<br class=\"m-br\"> (제과제빵·조리전공 · 글로벌제과제빵학과)",
          departmentEn: "College of Culinary Arts —<br class=\"m-br\"> Baking & Culinary Division",
          highlight: "4년제 외식조리대학 아래 제과제빵 특화 학부 ·<br class=\"m-br\"> 제과제빵·조리전공과 글로벌제과제빵학과 운영",
          note: "",
          address: "34606 대전광역시 동구 동대전로 171 우송대학교 서캠퍼스 우송타워(W13) 805호",
          phones: [
            { label: "제과제빵·조리학부", display: "042-630-9250", href: "tel:+82426309250" },
            { label: "입학처", display: "042-630-9147", href: "tel:+82426309147" }
          ],
          website: "https://bpc.wsu.ac.kr/main/index.jsp",
          featured: true,
          mapUrl: "https://www.google.com/maps/search/?api=1&query=34606%20%EB%8C%80%EC%A0%84%EA%B4%91%EC%97%AD%EC%8B%9C%20%EB%8F%99%EA%B5%AC%20%EB%8F%99%EB%8C%80%EC%A0%84%EB%A1%9C%20171%20%EC%9A%B0%EC%86%A1%EB%8C%80%ED%95%99%EA%B5%90%20%EC%84%9C%EC%BA%A0%ED%8D%BC%EC%8A%A4%20%EC%9A%B0%EC%86%A1%ED%83%80%EC%9B%8C%28W13%29%20805%ED%98%B8",
          naverMapUrl: "https://map.naver.com/p/search/34606%20%EB%8C%80%EC%A0%84%EA%B4%91%EC%97%AD%EC%8B%9C%20%EB%8F%99%EA%B5%AC%20%EB%8F%99%EB%8C%80%EC%A0%84%EB%A1%9C%20171%20%EC%9A%B0%EC%86%A1%EB%8C%80%ED%95%99%EA%B5%90%20%EC%84%9C%EC%BA%A0%ED%8D%BC%EC%8A%A4%20%EC%9A%B0%EC%86%A1%ED%83%80%EC%9B%8C%28W13%29%20805%ED%98%B8"
        },
        {
          id: "kyonggi",
          region: "domestic",
          badge: "대한민국 · 서울",
          name: "경기대학교 서울캠퍼스",
          nameEn: "Kyonggi University (Seoul Campus)",
          short: "호텔외식경영학부 외식·조리전공",
          department: "관광문화대학 호텔외식경영학부<br class=\"m-br\"> 외식·조리전공",
          departmentEn: "Division of Hotel & Foodservice Management —<br class=\"m-br\"> Foodservice & Culinary",
          highlight: "관광문화대학 호텔외식경영학부의 외식·조리전공 ·<br class=\"m-br\"> 서울캠퍼스 본관 1층",
          note: "",
          address: "03746 서울특별시 서대문구 경기대로9길 24 (경기대학교 서울캠퍼스 본관 1층)",
          phones: [
            { label: "학과", display: "02-390-5384", href: "tel:+8223905384" },
            { label: "대표", display: "02-390-5114", href: "tel:+8223905114" }
          ],
          website: "https://www.kyonggi.ac.kr/u_foodservice/index.do",
          featured: false,
          mapUrl: "https://www.google.com/maps/search/?api=1&query=03746%20%EC%84%9C%EC%9A%B8%ED%8A%B9%EB%B3%84%EC%8B%9C%20%EC%84%9C%EB%8C%80%EB%AC%B8%EA%B5%AC%20%EA%B2%BD%EA%B8%B0%EB%8C%80%EB%A1%9C9%EA%B8%B8%2024%20%28%EA%B2%BD%EA%B8%B0%EB%8C%80%ED%95%99%EA%B5%90%20%EC%84%9C%EC%9A%B8%EC%BA%A0%ED%8D%BC%EC%8A%A4%20%EB%B3%B8%EA%B4%80%201%EC%B8%B5%29",
          naverMapUrl: "https://map.naver.com/p/search/03746%20%EC%84%9C%EC%9A%B8%ED%8A%B9%EB%B3%84%EC%8B%9C%20%EC%84%9C%EB%8C%80%EB%AC%B8%EA%B5%AC%20%EA%B2%BD%EA%B8%B0%EB%8C%80%EB%A1%9C9%EA%B8%B8%2024%20%28%EA%B2%BD%EA%B8%B0%EB%8C%80%ED%95%99%EA%B5%90%20%EC%84%9C%EC%9A%B8%EC%BA%A0%ED%8D%BC%EC%8A%A4%20%EB%B3%B8%EA%B4%80%201%EC%B8%B5%29"
        },
        {
          id: "lcb-paris",
          region: "overseas",
          badge: "프랑스 · 파리",
          name: "르 꼬르동 블루 파리",
          nameEn: "Le Cordon Bleu Paris",
          short: "제과 디플로마 (Diplôme de Pâtisserie)",
          department: "제과 디플로마 (Diplôme de Pâtisserie)",
          departmentEn: "기본 · 중급 · 상급 3단계",
          highlight: "파리 15구 센 강변 본교 ·<br class=\"m-br\"> 표준 9개월 또는 집중 6개월 · 매년 1·4·7·10월 입학",
          note: "",
          address: "13-15 Quai André Citroën, 75015 Paris, France",
          phones: [
            { label: "대표", display: "+33 1 85 65 15 00", href: "tel:+33185651500" }
          ],
          website: "https://www.cordonbleu.edu/paris/home/en",
          featured: true,
          mapUrl: "https://www.google.com/maps/search/?api=1&query=13-15%20Quai%20Andr%C3%A9%20Citro%C3%ABn%2C%2075015%20Paris%2C%20France"
        },
        {
          id: "ecole-ducasse",
          region: "overseas",
          badge: "프랑스 · 파리",
          name: "에콜 뒤카스",
          nameEn: "École Ducasse",
          short: "Bachelor in French Pastry Arts",
          department: "Bachelor in French Pastry Arts<br class=\"m-br\"> (3년제 · 영어)",
          departmentEn: "또는 Diplôme Supérieur des Arts Pâtissiers<br class=\"m-br\"> (ENSP · 프랑스어)",
          highlight: "알랭 뒤카스의 파리 캠퍼스(므동) ·<br class=\"m-br\"> 180 ECTS · 24주 인턴십 3회 포함",
          note: "",
          address: "16 avenue du Maréchal Juin, 92360 Meudon, France",
          phones: [
            { label: "대표", display: "+33 1 34 34 19 10", href: "tel:+33134341910" }
          ],
          website: "https://www.ecoleducasse.com/en/campuses/paris-campus",
          featured: false,
          mapUrl: "https://www.google.com/maps/search/?api=1&query=16%20avenue%20du%20Mar%C3%A9chal%20Juin%2C%2092360%20Meudon%2C%20France"
        },
        {
          id: "ferrandi-paris",
          region: "overseas",
          badge: "프랑스 · 파리",
          name: "페랑디 파리",
          nameEn: "FERRANDI Paris",
          short: "Intensive Professional Program in French Pastry",
          department: "Intensive Professional Program<br class=\"m-br\"> in French Pastry (영어)",
          departmentEn: "또는 Bachelor in Culinary Arts and<br class=\"m-br\"> Entrepreneurship — French Pastry option",
          highlight: "파리 6구 요리·제과 학교 ·<br class=\"m-br\"> 16주 + 선택 3개월 인턴십 · 2027-08-25 개강",
          note: "",
          address: "26 rue de l'Abbé Grégoire, 75006 Paris, France",
          phones: [
            { label: "대표", display: "+33 1 49 54 28 00", href: "tel:+33149542800" }
          ],
          website: "https://www.ferrandi-paris.com/en/our-campuses/paris",
          featured: false,
          mapUrl: "https://www.google.com/maps/search/?api=1&query=26%20rue%20de%20l%27Abb%C3%A9%20Gr%C3%A9goire%2C%2075006%20Paris%2C%20France"
        },
        {
          id: "tsuji-osaka",
          region: "overseas",
          badge: "일본 · 오사카",
          name: "츠지조리사전문학교 [조리·제과]",
          nameEn: "辻調理師専門学校［調理・製菓］",
          short: "제과위생사본과 · 제과기술매니지먼트학과",
          department: "제과위생사본과 (1년제) ·<br class=\"m-br\"> 제과기술매니지먼트학과 (2년제)",
          departmentEn: "",
          highlight: "2024년 4월 옛 츠지제과전문학교 통합 ·<br class=\"m-br\"> 제과위생사 응시자격 · 프랑스 리옹 유학 코스",
          note: "2027학년도는 정원이 찬 학과·클래스가 있다고<br class=\"m-br\"> 공식 입학 페이지에 안내<br class=\"m-br\"> — 지원 전 전화 확인",
          address: "〒545-0053 大阪府大阪市阿倍野区松崎町3-16-11, Japan",
          phones: [
            { label: "학교 대표", display: "+81 6 6624 1101", href: "tel:+81666241101" }
          ],
          website: "https://www.tsuji.ac.jp/college/chorishi/",
          featured: false,
          mapUrl: "https://www.google.com/maps/search/?api=1&query=%E3%80%92545-0053%20%E5%A4%A7%E9%98%AA%E5%BA%9C%E5%A4%A7%E9%98%AA%E5%B8%82%E9%98%BF%E5%80%8D%E9%87%8E%E5%8C%BA%E6%9D%BE%E5%B4%8E%E7%94%BA3-16-11%2C%20Japan"
        },
        {
          id: "cia",
          region: "overseas",
          badge: "미국 · 뉴욕",
          name: "미국 요리학교 CIA",
          nameEn: "The Culinary Institute of America",
          short: "Baking and Pastry Arts (AOS)",
          department: "Baking and Pastry Arts — Associate<br class=\"m-br\"> in Occupational Studies (AOS)",
          departmentEn: "또는 Bachelor's Degree Completion<br class=\"m-br\"> in Baking and Pastry Arts",
          highlight: "뉴욕 하이드파크 캠퍼스 · 64학점 ·<br class=\"m-br\"> 유급 인턴십 학기 포함 · 9월·1월·4월 입학",
          note: "",
          address: "1946 Campus Drive, Hyde Park, NY 12538-1499, USA",
          phones: [
            { label: "대표", display: "+1 845-452-9600", href: "tel:+18454529600" },
            { label: "입학", display: "1-800-285-4627", href: "tel:+18002854627" }
          ],
          website: "https://www.ciachef.edu/",
          featured: false,
          mapUrl: "https://www.google.com/maps/search/?api=1&query=1946%20Campus%20Drive%2C%20Hyde%20Park%2C%20NY%2012538-1499%2C%20USA"
        },
        {
          id: "tokyo-seika",
          region: "overseas",
          badge: "일본 · 도쿄",
          name: "도쿄제과학교",
          nameEn: "東京製菓学校 · École de Pâtisserie de Tokyo",
          short: "양과자본과 · 화과자본과 · 빵(제빵)본과",
          department: "양과자본과 · 화과자본과 · 빵(제빵)본과",
          departmentEn: "昼間部 · 월~금",
          highlight: "1954년 개교 전통교 · 양과자·화과자·제빵을<br class=\"m-br\"> 따로 깊게 파는 실습 중심 커리큘럼",
          note: "2026-12-25 공지 기준 양과자본과·빵본과<br class=\"m-br\"> 유학생 출원 접수 마감 안내<br class=\"m-br\"> — 지원 전 공식 확인",
          address: "〒169-0075 東京都新宿区高田馬場1-14-1",
          phones: [
            { label: "대표", display: "+81 3-3200-7171", href: "tel:+81332007171" }
          ],
          website: "https://www.tokyoseika.ac.jp/",
          featured: true,
          mapUrl: "https://www.google.com/maps/search/?api=1&query=%E3%80%92169-0075%20%E6%9D%B1%E4%BA%AC%E9%83%BD%E6%96%B0%E5%AE%BF%E5%8C%BA%E9%AB%98%E7%94%B0%E9%A6%AC%E5%A0%B41-14-1"
        },
        {
          id: "hattori",
          region: "overseas",
          badge: "일본 · 도쿄",
          name: "핫토리영양전문학교",
          nameEn: "服部栄養専門学校",
          short: "조리사본과 파티시에·블랑제 코스",
          department: "조리사본과 파티시에·블랑제 코스<br class=\"m-br\"> (주간 1년)",
          departmentEn: "調理師本科 パティシエ・ブランジェコース",
          highlight: "1년 과정 · 연 450시간 이상 실습 · 정원 40명 ·<br class=\"m-br\"> 졸업과 함께 조리사 면허 취득",
          note: "",
          address: "〒151-0051 東京都渋谷区千駄ヶ谷5-25-4",
          phones: [
            { label: "대표", display: "+81 3-3356-7171", href: "tel:+81333567171" }
          ],
          website: "https://www.hattori.ac.jp/",
          featured: false,
          mapUrl: "https://www.google.com/maps/search/?api=1&query=%E3%80%92151-0051%20%E6%9D%B1%E4%BA%AC%E9%83%BD%E6%B8%8B%E8%B0%B7%E5%8C%BA%E5%8D%83%E9%A7%84%E3%83%B6%E8%B0%B75-25-4"
        }
      ]
    }
  },

  /* ───────────── 🐰 서율이 토끼 캐릭터 예시 일러스트 ─────────────
     2011년생 토끼띠 서율이를 닮은 파우더 하늘색 앞치마 아기 토끼 파티시에.
     실제 사진이 그 분류에 1장이라도 올라오면 그 자리에서는 실제 사진만 보입니다. */
  bunnyExamples: {
    images: {
      "korean": { title: "미니 도마 앞에서 한식 실습", image: "assets/bunny-korean.webp", imageFallback: "assets/bunny-korean.png" },
      "korean-2": { title: "김밥 말며 한식 배우기", image: "assets/bunny-korean-2.webp", imageFallback: "assets/bunny-korean-2.png" },
      "baking": { title: "딸기 케이크 장식하기", image: "assets/bunny-baking.webp", imageFallback: "assets/bunny-baking.png" },
      "baking-2": { title: "반죽 휘젓고 구움과자 굽기", image: "assets/bunny-baking-2.webp", imageFallback: "assets/bunny-baking-2.png" },
      "school": { title: "친구 토끼들과 도시락 나누기", image: "assets/bunny-school.webp", imageFallback: "assets/bunny-school.png" },
      "reading": { title: "창가에서 책 읽는 토끼", image: "assets/bunny-reading.webp", imageFallback: "assets/bunny-reading.png" },
      "reading-2": { title: "책 읽고 노트에 적기", image: "assets/bunny-reading-2.webp", imageFallback: "assets/bunny-reading-2.png" },
      "reading-3": { title: "러그 위에서 책 읽기", image: "assets/bunny-reading-3.webp", imageFallback: "assets/bunny-reading-3.png" },
      "tour": { title: "골라 보는 빵 진열대", image: "assets/bunny-tour.webp", imageFallback: "assets/bunny-tour.png" },
      "tour-2": { title: "카페에서 탐방 노트 쓰기", image: "assets/bunny-tour-2.webp", imageFallback: "assets/bunny-tour-2.png" },
      "bakery-tour": { title: "골목 빵집 진열대를 들여다보는 토끼", image: "assets/bunny-bakery-tour.webp", imageFallback: "assets/bunny-bakery-tour.png" },
      "movie": { title: "소파에 앉아 영화 보는 토끼", image: "assets/bunny-movie.webp", imageFallback: "assets/bunny-movie.png" },
      "diary": { title: "책상에 앉아 일기 쓰는 토끼", image: "assets/bunny-diary.webp", imageFallback: "assets/bunny-diary.png" }
    },
    portfolio: {
      "한식실습": ["korean", "korean-2"],
      "제과실습": ["baking", "baking-2"]
    },
    school: {
      "학교생활": ["school", "korean", "baking"],
      "동아리": ["baking", "baking-2", "school"],
      "봉사활동": ["korean", "korean-2", "school"]
    },
    library: ["reading", "reading-2", "reading-3"],
    tours: ["bakery-tour", "tour", "tour-2"]
  },

  /* ───────────── ✏️ 예시 콘텐츠 (100% 창작 · 실제 기록 아님) ─────────────
     2027년 1월 화면을 비워 두지 않도록 채운 예시 기록입니다.
     · isExample: true → 화면 카드에 항상 작은 '예시' 배지가 붙습니다.
     · 가족 관리에서 실제 기록을 올리면 실제 기록이 함께 보이고, 예시는 언제든 지울 수 있습니다.
     · 실존 인물·선배 기록·실제 빵집 이름은 쓰지 않았습니다. */
  examples: [
    /* ── 학교 · 1-1 (11개 세부 항목마다 1~2건) ── */
    {
      id: "ex-school-goal", isExample: true, section: "school", entry_date: "2027-03-04",
      title: "1학기 목표 · 칼질과 계량을 내 손으로", subtitle: "학기 목표",
      image_url: "assets/bunny-school.webp",
      meta: { semester: "1-1", sub: "goal" },
      body: "입학 첫 학기에는 기본을 천천히 익히고 싶어요.\n채 썰기와 계량을 매주 한 번씩 연습하고, 실습 후에는 꼭 한 줄 메모를 남기기로 했어요."
    },
    {
      id: "ex-school-review", isExample: true, section: "school", entry_date: "2027-07-16",
      title: "1학기 총평 · 서툰 손이 조금은 편안해졌어요", subtitle: "학기 총평",
      image_url: "assets/bunny-baking.webp",
      meta: { semester: "1-1", sub: "review" },
      body: "처음엔 소금 한 꼬집도 떨리던 손이 이제는 반죽의 촉촉함을 느낄 만큼 자랐어요. 실수한 날 남긴 메모가 다음 실습에서 제일 큰 선생님이 되어 주었습니다."
    },
    {
      id: "ex-school-practice-1", isExample: true, section: "school", entry_date: "2027-04-08",
      title: "한식 실습 · 잡채와 채 썰기", subtitle: "한식",
      image_url: "assets/bunny-korean.webp",
      meta: { semester: "1-1", sub: "practice" },
      body: "당근과 오이는 같은 두께로 썰고, 당면은 미지근한 물에 불렸어요. 재료를 따로 볶으면 색이 살아 있다는 걸 직접 확인했습니다."
    },
    {
      id: "ex-school-practice-2", isExample: true, section: "school", entry_date: "2027-05-13",
      title: "제과 실습 · 첫 머랭과 머핀", subtitle: "제과",
      image_url: "assets/bunny-baking-2.webp",
      meta: { semester: "1-1", sub: "practice" },
      body: "흰자 거품이 뿔 모양으로 서는 순간까지 놓지 않고 저었어요. 오븐 문을 자주 열지 않는 것이 제일 어려웠지만, 예쁘게 부풀어 오른 머핀을 보고 크게 웃었습니다."
    },
    {
      id: "ex-school-subject", isExample: true, section: "school", entry_date: "2027-03-25",
      title: "식품과 영양 · 계량의 기본 단위", subtitle: "교과수업",
      image_url: "assets/bunny-reading-2.webp",
      meta: { semester: "1-1", sub: "subject" },
      body: "1컵, 1큰술, 1작은술이 그램으로 어떻게 바뀌는지 노트에 정리했어요. 저울 눈금을 읽는 법을 알고 나니 레시피가 훨씬 또렷하게 보입니다."
    },
    {
      id: "ex-school-project100", isExample: true, section: "school", entry_date: "2027-06-20",
      title: "100일 프로젝트 · 파티세리 영어 단어 100개", subtitle: "영어 · 전공",
      image_url: "assets/bunny-reading.webp",
      meta: { semester: "1-1", sub: "project100" },
      body: "매일 디저트 도구와 재료의 영어 이름을 세 개씩 적었어요. 어느새 해외 레시피의 제목만 봐도 무슨 디저트인지 알아보게 되었습니다."
    },
    {
      id: "ex-school-research", isExample: true, section: "school", entry_date: "2027-05-28",
      title: "우리 반 연구 · 마들렌이 퍼지는 온도", subtitle: "자율 연구",
      image_url: "assets/bunny-baking-2.webp",
      meta: { semester: "1-1", sub: "research" },
      body: "오븐 온도를 170℃와 180℃로 나누어 마들렌을 구워 보았어요. 180℃에서 배꼽이 더 또렷하게 올라왔고, 온도가 10도만 달라도 결과가 달라진다는 걸 표로 정리했습니다."
    },
    {
      id: "ex-school-contest", isExample: true, section: "school", entry_date: "2027-05-22",
      title: "교내 요리 대회 · 봄 딸기 쇼트케이크", subtitle: "학교 요리 대회",
      image_url: "assets/bunny-baking.webp",
      meta: { semester: "1-1", sub: "contest" },
      body: "딸기 대신 제철 과일을 규칙에 맞게 바꾸어 장식했어요. 급하게 짜지 않으려고 장식 순서를 종이에 먼저 그려 둔 것이 도움이 되었습니다. 시식해 준 친구들이 최고라고 해 주었어요."
    },
    {
      id: "ex-school-club", isExample: true, section: "school", entry_date: "2027-04-15",
      title: "플레이팅 디저트 동아리 · 첫 접시 담기", subtitle: "동아리",
      image_url: "assets/bunny-baking-2.webp",
      meta: { semester: "1-1", sub: "club" },
      body: "같은 푸딩이라도 접시의 여백에 따라 전혀 다르게 보인다는 걸 배웠어요. 소스는 적게, 민트는 아주 작게 올리는 게 제일 어려웠습니다."
    },
    {
      id: "ex-school-leadership", isExample: true, section: "school", entry_date: "2027-06-05",
      title: "반찬 봉사 · 어르신 도시락 김밥 말기", subtitle: "리더십 · 봉사",
      image_url: "assets/bunny-korean-2.webp",
      meta: { semester: "1-1", sub: "leadership" },
      body: "김을 너무 세게 말면 밥이 터지고, 너무 약하면 풀어져요. 친구들과 한 줄로 서서 말고 썰고 담는 일을 나누니 100인분도 금방이었어요."
    },
    {
      id: "ex-school-readingclub", isExample: true, section: "school", entry_date: "2027-04-22",
      title: "방과후 독서모임 1회차 · 오븐 속 작은 과학 노트", subtitle: "1회차",
      image_url: "assets/bunny-reading-3.webp",
      meta: { semester: "1-1", sub: "readingclub" },
      body: "버터가 녹는 온도에 따라 빵의 결이 달라진다는 부분을 같이 읽었어요. 다음 탐방 때 빵집의 크루아상 결을 유심히 보기로 약속했습니다."
    },
    {
      id: "ex-school-events", isExample: true, section: "school", entry_date: "2027-03-12",
      title: "입학 첫 달 · 교복 앞치마를 입는 날", subtitle: "학교 행사",
      image_url: "assets/bunny-school.webp",
      meta: { semester: "1-1", sub: "events" },
      body: "새 앞치마 끈을 두 번이나 묶어 주고도 어색해서 웃었어요. 같은 꿈을 가진 친구들과 도시락을 나누어 먹으며 '우리 3년 잘해 보자'고 다짐했습니다."
    },

    /* ── 내 서재 · 창작 예시 도서 3권 ── */
    {
      id: "ex-reading-1", isExample: true, section: "reading", entry_date: "2027-01-28",
      title: "오븐 속 작은 과학 노트", subtitle: "예시 도서 · 가상의 베이킹 입문서",
      image_url: "assets/bunny-reading.webp",
      body: "버터가 몇 도에서 녹고 설탕이 언제 캐러멜이 되는지, 숫자로만 외우던 것들을 그림처럼 이해하게 되었어요. 레시피의 온도를 볼 때 '왜'를 한 번 더 생각하게 됩니다."
    },
    {
      id: "ex-reading-2", isExample: true, section: "reading", entry_date: "2027-01-30",
      title: "천천히 구워도 괜찮아", subtitle: "예시 도서 · 가상의 성장 에세이",
      image_url: "assets/bunny-reading-2.webp",
      body: "잘 구워진 빵도 있지만, 조금 태운 빵도 그날의 기록이라는 말이 마음에 남았어요. 결과보다 과정을 적어 두는 습관이 생겼습니다."
    },
    {
      id: "ex-reading-3", isExample: true, section: "reading", entry_date: "2027-02-01",
      title: "첫 반죽을 기다리며", subtitle: "예시 도서 · 가상의 파티시에 이야기",
      image_url: "assets/bunny-reading-3.webp",
      body: "아직 서툰 사람이 매일 조금씩 반죽을 만져 보며 성장하는 이야기예요. 3월에 입학하기 전에 읽으니 마음이 차분해졌습니다."
    },

    /* ── 영화 · 요리 · 성장 테마 2편 ── */
    {
      id: "ex-movie-1", isExample: true, section: "movie", entry_date: "2027-01-03",
      title: "라따뚜이", subtitle: "애니메이션 · ★★★★★", image_url: "assets/bunny-movie.webp",
      meta: { year: "2007" },
      body: "작은 쥐가 두건 하나로 요리사의 꿈을 이루는 이야기예요. '누구나 요리할 수 있다'는 말이 오래 마음에 남았어요.\n장면 메모: 주방을 가지런히 정리하는 장면을 보고, 나도 실습 전에 준비물부터 정리해야겠다고 생각했습니다."
    },
    {
      id: "ex-movie-2", isExample: true, section: "movie", entry_date: "2027-01-05",
      title: "리틀 포레스트", subtitle: "힐링 드라마 · ★★★★☆", image_url: "assets/bunny-baking.webp",
      meta: { year: "2018" },
      body: "계절마다 직접 재료를 손질해 밥을 차려 먹는 주인공이 멋있었어요.\n장면 메모: 겨울에 집에서 만든 음식을 천천히 나눠 먹는 장면이 따뜻하게 남아요. 나도 오늘 저녁에 가족과 쿠키를 구워 보려고 해요."
    },

    /* ── 일기 · 입학 전 설렘과 첫 반죽 2편 ── */
    {
      id: "ex-diary-1", isExample: true, section: "diary", entry_date: "2027-01-04",
      title: "입학 전, 오븐 타이머 연습", image_url: "assets/bunny-diary.webp",
      body: "오늘은 집에서 머핀을 구워 보며 오븐 타이머 사용법을 연습했다.\n타이머를 15분에 맞추고 기다리는 동안 괜히 오븐 앞을 서성였다. 엄마가 '타이머는 기다려 주는 도구'라고 해서 같이 웃음이 났다.\n3월에 한조고에 입학하면 이 타이머를 매일 만지게 될 거라고 생각하니 벌써 가슴이 두근거린다."
    },
    {
      id: "ex-diary-2", isExample: true, section: "diary", entry_date: "2027-03-19",
      title: "친구들과의 첫 반죽", image_url: "assets/bunny-baking-2.webp",
      meta: { teacherWho: "담임쌤", teacher: "첫 반죽치고 아주 고르게 잘 치댔어요. 다음 시간엔 소금 넣는 순서를 기억해요!" },
      body: "드디어 같은 반 친구들과 처음으로 함께 반죽을 만들었다.\n밀가루가 얼굴에도 묻고, 반죽이 손에 붙어 서로 보고 웃음이 터졌다. 그래도 힘을 모아 치대니 매끈한 반죽이 완성됐다.\n다음에는 내가 먼저 반죽을 나눠 주는 사람이 되어야지."
    },

    /* ── 베이커리 탐방 · 가상의 동네 빵집 2곳 ── */
    {
      id: "ex-tour-1", isExample: true, section: "tour", entry_date: "2027-01-08",
      title: "골목 끝 작은 빵집", subtitle: "가상의 동네 빵집", image_url: "assets/bunny-bakery-tour.webp",
      body: "크루아상 결이 손으로 만질 수 있을 만큼 또렷했어요. 겉은 바삭하고 속은 촉촉한 이유가 버터를 접는 횟수 때문이라는 걸 맛으로 배웠습니다.\n진열대가 낮아서 아이 눈높이에 빵이 딱 보이는 것도 기억에 남아요."
    },
    {
      id: "ex-tour-2", isExample: true, section: "tour", entry_date: "2027-01-10",
      title: "레몬 타르트와 소금빵이 있는 집", subtitle: "가상의 동네 빵집", image_url: "assets/bunny-tour.webp",
      body: "레몬 크림의 새콤함이 타르트지의 버터 향과 잘 어울렸어요. 소금빵은 겉면의 소금 알갱이가 식감을 살려 주었고, 포장 봉투에 빵 이름과 구운 시간을 적어 주는 배려가 인상적이었습니다."
    }
  ],

  /* ───────────── 자격증 & 대회 (Chapter 01에 통합) ───────────── */
  challenge: {
    /* ── 자격증 (정직한 현재 상태만 기록) ──
       status: "필기 준비 중" | "예정" | "필기 합격" | "취득 완료"
       취득 후에는 acquired(취득일) · licenseNo(자격번호)를 채워 넣습니다. */
    certificates: [
      { name: "한식조리기능사", status: "필기 준비 중", when: "겨울방학 필기 준비", memo: "필기 합격 후 실기 도전 예정" },
      { name: "제과기능사", status: "예정", when: "추후 기록", memo: "파티셰를 향한 핵심 자격증" },
      { name: "제빵기능사", status: "예정", when: "추후 기록", memo: "파티셰를 향한 핵심 자격증" },
      { name: "양식조리기능사", status: "예정", when: "추후 기록", memo: "앞으로 채워 갈 자격증 자리" }
    ],

    /* ── 대회·수상 (참가·수상 이력이 생기면 한 줄씩 추가하면 자동으로 보입니다) ── */
    competitionsTitle: "대회·수상 기록",
    /* 예시: { name: "…", organizer: "…", date: "2027-05-00", prep: "…", result: "…", review: "…" } */
    competitions: []
  },

  /* ───────────── 성장 타임라인 (Chapter 01에 통합 · 2줄) ───────────── */
  growth: {
    timelineTitle: "성장 타임라인",
    timeline: [
      { year: "2026", title: "꿈을 기록하기 시작하다", desc: "중3, 파티세리 포트폴리오 시작" },
      { year: "2027.03", title: "한국조리과학고등학교 입학", desc: "2027년 3월, 1학년 새로운 출발" }
    ]
  }
};

/* 달력에서 읽기 쉽게 전역으로도 노출 */
window.FAMILY_BIRTHDAYS = window.SEOYUL.FAMILY_BIRTHDAYS;
window.SEOYUL_TIMETREE_EVENTS = window.SEOYUL.SEOYUL_TIMETREE_EVENTS;
