// 해인 AI 사무실 — 데이터 파일 (status.js)
// GitHub Pages 정적 배포본 · status.json 과 같은 내용입니다.
// 페이지에서 바꾼 직급·체크 상태·새 업무 기록은 이 기기 브라우저(localStorage)에 저장됩니다.

window.OFFICE_STATUS = {
  "updatedAt": "2026-12-30 19:41",
  "dateLabel": "2026.12.30 (수)",
  "teams": [
    {
      "id": "lecture",
      "name": "교안제작팀",
      "icon": "📊",
      "desc": "월별 교안·전략회의 PPT·발표 대본"
    },
    {
      "id": "leaflet",
      "name": "리플렛팀",
      "icon": "📰",
      "desc": "사용인 카톡 리플렛·전단지·요약 카드"
    },
    {
      "id": "visit",
      "name": "대리점방문팀",
      "icon": "🚗",
      "desc": "동선·주차·일정·명함 마감 연동"
    },
    {
      "id": "perf",
      "name": "실적관리팀",
      "icon": "📈",
      "desc": "매니저 실적·명함 조회수·구독·환불"
    }
  ],
  "ranks": [
    {
      "id": "신입",
      "label": "신입",
      "rule": "자료 찾기, 요약",
      "promo": "출처와 숫자가 맞으면 대리로"
    },
    {
      "id": "대리",
      "label": "대리",
      "rule": "줄거리, 초안 쓰기",
      "promo": "말투를 거의 안 고치면 과장으로"
    },
    {
      "id": "과장",
      "label": "과장",
      "rule": "샘플 2~3장 만들기",
      "promo": "구성을 크게 안 바꾸면 팀장으로"
    },
    {
      "id": "팀장",
      "label": "팀장",
      "rule": "전체 제작·검수",
      "promo": "약관·보험료·보장금액은 끝까지 직접 확인"
    }
  ],
  "floors": [
    {
      "id": "all",
      "label": "전체",
      "name": "해인 HQ 빌딩 전체",
      "desc": "5F 대표실 ~ 1F 개인 라운지 · AI 11인"
    },
    {
      "id": "5F",
      "label": "5F",
      "name": "5F · 펜트하우스 대표실",
      "desc": "전체 승인 · 체크리스트 · 보석함 총괄"
    },
    {
      "id": "4F",
      "label": "4F",
      "name": "4F · 교안·전략회의 본부",
      "desc": "월별 신담보 교안 · 1/4 전략회의 PPT · 약관 분석"
    },
    {
      "id": "3F",
      "label": "3F",
      "name": "3F · 리플렛 · RE:TONE(사이드 수익화)",
      "desc": "사용인 카톡 리플렛 · 명함 · RE:TONE 홍보·수익화"
    },
    {
      "id": "2F",
      "label": "2F",
      "name": "2F · 현장·실적관리실",
      "desc": "충남/충북 대리점 방문 · 매니저 실적 · 구독·환불"
    },
    {
      "id": "1F",
      "label": "1F",
      "name": "1F · 개인·라이프 라운지",
      "desc": "가족 · 약속 · 개인 SNS · 취미 (업무와 분리!)"
    }
  ],
  "boss": {
    "name": "김해인 대표님",
    "title": "CEO · 총괄 결정권자",
    "avatar": "boss-tiger.png",
    "bubble": "폼나게!",
    "pos": {
      "x": 48,
      "y": 25
    },
    "floors": [
      "5F"
    ],
    "note": "NH농협손해보험 충청GA 부지점장 · RE:TONE 대표"
  },
  "agents": [
    {
      "id": "wooseok",
      "name": "변우석(업무)",
      "badge": "업무폰",
      "emoji": "👑",
      "avatar": "av_wooseok.png",
      "color": "#7C5CFF",
      "bg": "#EFEAFF",
      "status": "가동 중",
      "bubble": "총괄 중!",
      "pos": {
        "x": 68,
        "y": 25
      },
      "floors": [
        "5F",
        "2F"
      ],
      "role": "업무폰 피클 · 보석함 팀장 · 일정·동선·드라이브 총괄",
      "channel": "피클(업무폰) · 보석함 (자동)",
      "defaultRanks": {
        "lecture": "과장",
        "leaflet": "대리",
        "visit": "팀장",
        "perf": "팀장"
      }
    },
    {
      "id": "personal_pickle",
      "name": "진영(개인피클)",
      "badge": "개인폰",
      "emoji": "🐰",
      "avatar": "av_jinyoung.png",
      "color": "#F59E0B",
      "bg": "#FFFBEB",
      "status": "가동 중",
      "bubble": "",
      "pos": {
        "x": 44,
        "y": 82
      },
      "floors": [
        "1F"
      ],
      "role": "개인폰(아이폰) 피클 · 일상·가족·개인 일정 전담",
      "channel": "피클(개인폰) · 보석함 초대 시 연동 가능",
      "defaultRanks": {
        "lecture": "신입",
        "leaflet": "신입",
        "visit": "신입",
        "perf": "신입"
      }
    },
    {
      "id": "personal_muse",
      "name": "이재욱(개인뮤즈)",
      "badge": "개인폰",
      "emoji": "🐱",
      "avatar": "av_leejaewook.png",
      "color": "#EC4899",
      "bg": "#FDF2F8",
      "status": "대기 중",
      "bubble": "",
      "pos": {
        "x": 68,
        "y": 82
      },
      "floors": [
        "1F"
      ],
      "role": "개인폰(아이폰) 뮤즈 · 개인 SNS·아이디어 보조",
      "channel": "뮤즈(개인폰)",
      "defaultRanks": {
        "lecture": "신입",
        "leaflet": "신입",
        "visit": "신입",
        "perf": "신입"
      }
    },
    {
      "id": "claude",
      "name": "송강(클로드)",
      "badge": "유료",
      "emoji": "🦊",
      "avatar": "av_songkang.png",
      "color": "#D96B43",
      "bg": "#FFF0E9",
      "status": "가동 중",
      "bubble": "대본·원고",
      "pos": {
        "x": 41,
        "y": 40
      },
      "floors": [
        "4F",
        "3F"
      ],
      "role": "교안 원고 · 리플렛 문구 · 실적 분석 · 발표 대본",
      "channel": "클로드 연간 플랜 · 보석함",
      "defaultRanks": {
        "lecture": "대리",
        "leaflet": "대리",
        "visit": "신입",
        "perf": "대리"
      }
    },
    {
      "id": "chatgpt",
      "name": "서강준(챗GPT)",
      "badge": "유료",
      "emoji": "🐱",
      "avatar": "av_seokangjun.png",
      "color": "#0F9D7A",
      "bg": "#E6F8F3",
      "status": "가동 중",
      "bubble": "",
      "pos": {
        "x": 53,
        "y": 40
      },
      "floors": [
        "4F",
        "3F"
      ],
      "role": "08:00 뉴스·니즈자료 · 리플렛 시안 · 시각화",
      "channel": "챗GPT 웹 월간",
      "defaultRanks": {
        "lecture": "신입",
        "leaflet": "신입",
        "visit": "신입",
        "perf": "신입"
      }
    },
    {
      "id": "gemini",
      "name": "허남준(제미나이)",
      "badge": "유료",
      "emoji": "🐺",
      "avatar": "av_heonamjun.png",
      "color": "#2F6FED",
      "bg": "#EBF2FF",
      "status": "대기 중",
      "bubble": "",
      "pos": {
        "x": 65,
        "y": 40
      },
      "floors": [
        "4F"
      ],
      "role": "드라이브 5TB 연동 · 방대한 자료 조사·팩트 정리",
      "channel": "보석함 @허남준 · U+ 제미나이",
      "defaultRanks": {
        "lecture": "신입",
        "leaflet": "신입",
        "visit": "신입",
        "perf": "신입"
      }
    },
    {
      "id": "codex",
      "name": "남주혁(코덱스)",
      "badge": "보석함",
      "emoji": "🐻",
      "avatar": "av_namjuhyuk.png",
      "color": "#273043",
      "bg": "#ECEFF4",
      "status": "가동 중",
      "bubble": "",
      "pos": {
        "x": 64,
        "y": 54
      },
      "floors": [
        "3F",
        "2F"
      ],
      "role": "홈페이지 · 모바일 명함 · 업무 자동화 코드 전담",
      "channel": "보석함 @김해인 코덱스",
      "defaultRanks": {
        "lecture": "신입",
        "leaflet": "신입",
        "visit": "신입",
        "perf": "대리"
      }
    },
    {
      "id": "muse",
      "name": "최산(뮤즈)",
      "badge": "업무폰",
      "emoji": "🐺",
      "avatar": "av_choisan.png",
      "color": "#C24B96",
      "bg": "#FCEBF5",
      "status": "점검 필요",
      "bubble": "북부대공!",
      "pos": {
        "x": 46,
        "y": 54
      },
      "floors": [
        "3F"
      ],
      "role": "업무폰 @re.tone.studio 릴스 · 인스타그램 전담",
      "channel": "보석함 @최산 (업무폰)",
      "defaultRanks": {
        "lecture": "신입",
        "leaflet": "대리",
        "visit": "신입",
        "perf": "신입"
      }
    },
    {
      "id": "bird",
      "name": "장기용(버드)",
      "badge": "무료",
      "emoji": "🦁",
      "avatar": "av_jangkiyong.png",
      "color": "#1B8F4E",
      "bg": "#E9F7EF",
      "status": "대기 중",
      "bubble": "",
      "pos": {
        "x": 48,
        "y": 68
      },
      "floors": [
        "2F"
      ],
      "role": "네이버 지도 · 주차 · 식당 · 지역 키워드 보조",
      "channel": "보석함 @버드",
      "defaultRanks": {
        "lecture": "신입",
        "leaflet": "신입",
        "visit": "대리",
        "perf": "신입"
      }
    },
    {
      "id": "handlus",
      "name": "안효섭(핸들러스)",
      "badge": "무료",
      "emoji": "🐕",
      "avatar": "av_ahnhyoseop.png",
      "color": "#6B7280",
      "bg": "#F3F4F6",
      "status": "대기 중",
      "bubble": "",
      "pos": {
        "x": 68,
        "y": 68
      },
      "floors": [
        "2F"
      ],
      "role": "승인된 PC · 브라우저 반복 작업 보조",
      "channel": "PC 보조 (필요 시 실행)",
      "defaultRanks": {
        "lecture": "신입",
        "leaflet": "신입",
        "visit": "신입",
        "perf": "신입"
      }
    },
    {
      "id": "notebooklm",
      "name": "박보검(노트북LM)",
      "badge": "바로가기",
      "emoji": "📚",
      "avatar": "av_parkbogum.png",
      "color": "#005EB8",
      "bg": "#E8F2FC",
      "status": "바로가기",
      "bubble": "약관 분석!",
      "pos": {
        "x": 78,
        "y": 40
      },
      "floors": [
        "4F"
      ],
      "link": "https://notebooklm.google.com/",
      "role": "약관 PDF · 소식지 · Easy Sales(139쪽) 심층 Q&A·오디오 요약",
      "channel": "Google NotebookLM (수동 업로드 · 원클릭 열기)",
      "defaultRanks": {
        "lecture": "대리",
        "leaflet": "신입",
        "visit": "신입",
        "perf": "신입"
      }
    }
  ],
  "seedLogs": [
    {
      "id": "s1",
      "date": "2026-12-30",
      "agentId": "claude",
      "teamId": "lecture",
      "mins": 0,
      "title": "AI 협업 PPT 제작 방법 정리"
    },
    {
      "id": "s2",
      "date": "2026-12-30",
      "agentId": "claude",
      "teamId": "lecture",
      "mins": 0,
      "title": "전립선암 교안 샘플 5장"
    },
    {
      "id": "s3",
      "date": "2026-12-30",
      "agentId": "claude",
      "teamId": "lecture",
      "mins": 0,
      "title": "샘플 대본 김해인 문체로 다시 쓰기"
    },
    {
      "id": "s4",
      "date": "2026-12-30",
      "agentId": "claude",
      "teamId": "lecture",
      "mins": 0,
      "title": "지난 교안 PPT 43개 살펴보기"
    },
    {
      "id": "s5",
      "date": "2026-12-30",
      "agentId": "chatgpt",
      "teamId": "lecture",
      "mins": 0,
      "title": "AI 협업 운영전략 문서"
    },
    {
      "id": "s6",
      "date": "2026-12-30",
      "agentId": "wooseok",
      "teamId": "lecture",
      "mins": 10,
      "title": "AI 협업전략 문서 PDF 저장"
    },
    {
      "id": "s7",
      "date": "2026-12-30",
      "agentId": "wooseok",
      "teamId": "lecture",
      "mins": 15,
      "title": "1월(2701) 자료 10건 한 폴더 모으기"
    },
    {
      "id": "s8",
      "date": "2026-12-30",
      "agentId": "wooseok",
      "teamId": "visit",
      "mins": 10,
      "title": "1/4 전략회의·1/6 교육 일정 규칙 반영"
    },
    {
      "id": "s9",
      "date": "2026-12-30",
      "agentId": "wooseok",
      "teamId": "perf",
      "mins": 15,
      "title": "보석함 AI 팀 협업 규칙 v1.0 확정 공지"
    },
    {
      "id": "s10",
      "date": "2026-12-30",
      "agentId": "wooseok",
      "teamId": "leaflet",
      "mins": 5,
      "title": "굿리치 광고심의 기준 정리"
    },
    {
      "id": "s11",
      "date": "2026-12-30",
      "agentId": "wooseok",
      "teamId": "perf",
      "mins": 10,
      "title": "나이스정보통신 구글폼 11/12 항목 초안 작성"
    },
    {
      "id": "s12",
      "date": "2026-12-30",
      "agentId": "codex",
      "teamId": "perf",
      "mins": 0,
      "title": "보석함 합류 및 코드·명함 전담 규칙 동의"
    }
  ],
  "checks": [
    {
      "id": "c1",
      "defaultStatus": "todo",
      "title": "1/4(월) 전략회의 발표 구성표·대본 확정",
      "detail": "클로드에 채워 둔 프롬프트 붙여넣고 10장 구성 확정 (D-5)",
      "tag": "1/4 09:35"
    },
    {
      "id": "c2",
      "defaultStatus": "hold",
      "title": "결제 환불 문의 회신 대기",
      "detail": "환불 문의 접수 완료 · 결제처 회신 대기",
      "tag": "회신 대기"
    },
    {
      "id": "c3",
      "defaultStatus": "todo",
      "title": "TradingView 계정 삭제 예고 확인",
      "detail": "스팸함 메일 확인 후 계속 쓸 거면 7일 내 로그인",
      "tag": "기한 주의"
    },
    {
      "id": "c4",
      "defaultStatus": "hold",
      "title": "명함 달력 1/6(수) 마감 해제 여부",
      "detail": "1/6(수) 오전 10:00~11:00 교육 일정 외 오후 시간 열어 둘지 결정",
      "tag": "보류"
    },
    {
      "id": "c5",
      "defaultStatus": "hold",
      "title": "2701 소식지 내부 금액 불일치 확인",
      "detail": "p.2 요약 vs p.6~7 상세 비급여암 금액·45세/40세 남 표기 대조",
      "tag": "교육 전 확인"
    },
    {
      "id": "c6",
      "defaultStatus": "done",
      "title": "1월(2701) 농협 자료 10건 한 폴더 정리",
      "detail": "교안 > 2027 > 2701 사본 10건 검증 완료",
      "tag": "12/30 완료"
    },
    {
      "id": "c7",
      "defaultStatus": "done",
      "title": "클로드 웹 Pro 연간 결제 완료",
      "detail": "연간 결제 완료 · 영수증 확인 완료",
      "tag": "12/30 완료"
    },
    {
      "id": "c8",
      "defaultStatus": "done",
      "title": "보석함 AI 팀 협업 규칙 v1.0 확정",
      "detail": "리플렛=클로드, 일정=변우석, 뉴스=챗GPT, 코드=코덱스",
      "tag": "12/30 완료"
    }
  ],
  "projects": [
    {
      "id": "p1",
      "icon": "🎤",
      "name": "1/4(월) 충청GA 전략회의 발표",
      "sub": "충청GA 전략회의 · 09:35~09:55",
      "status": "진행 중",
      "tone": "blue",
      "progress": 55,
      "owners": [
        "wooseok",
        "claude"
      ]
    },
    {
      "id": "p2",
      "icon": "📊",
      "name": "2027년 1월 NH 신담보 교안",
      "sub": "비급여암통합치료비 메인 · 2701 폴더 10건 집결",
      "status": "진행 중",
      "tone": "violet",
      "progress": 45,
      "owners": [
        "claude",
        "gemini",
        "wooseok"
      ]
    },
    {
      "id": "p3",
      "icon": "🎨",
      "name": "RE:TONE 브랜드 스튜디오",
      "sub": "retone-studio.github.io · @re.tone.studio",
      "status": "운영 중",
      "tone": "green",
      "progress": 72,
      "owners": [
        "codex",
        "muse"
      ]
    },
    {
      "id": "p4",
      "icon": "💳",
      "name": "모바일 명함 (haeintime.github.io)",
      "sub": "캘린더 자동 동기화 · 주간 GoatCounter 리포트",
      "status": "운영 중",
      "tone": "green",
      "progress": 90,
      "owners": [
        "codex",
        "wooseok"
      ]
    },
    {
      "id": "p5",
      "icon": "⚖️",
      "name": "ChatOn(Paddle) 환불 문의",
      "sub": "구독 취소 처리됨 · 환불 문의 접수 완료 · 회신 대기",
      "status": "회신 대기",
      "tone": "amber",
      "progress": 75,
      "owners": [
        "wooseok"
      ]
    },
    {
      "id": "p6",
      "icon": "🚗",
      "name": "1/6 · 1/21 현장 교육",
      "sub": "교육 1시간 + 이동 90분 버퍼 반영 완료",
      "status": "일정 확정",
      "tone": "blue",
      "progress": 85,
      "owners": [
        "wooseok",
        "bird"
      ]
    }
  ]
};
