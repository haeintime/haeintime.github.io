/* =========================================================
   서율의 파티세리 여정 — 원페이지(단일 스크롤) 매거진 룩북
   · 모든 섹션을 한 페이지에 그리고, 상단 메뉴는 스무스 스크롤 앵커
   · #sec-top → #sec-about (Chapter 01 · 소개 + 성장 2줄 + 자격증 4줄)
     → #sec-calendar (Chapter 02 · 한 달의 기록 캘린더)
     → #sec-portfolio (Chapter 03) → #sec-schoolphoto (Chapter 04)
     → #sec-homelib (Chapter 05) → #sec-hometour (Chapter 06)
   · 홈은 Chapter 01~06. 응원 방명록은 별도 페이지 #cheers (상단 탭 '방명록')
     — #page-cheers 안 #sec-cheers 는 Supabase public.seoyul_cheers 실시간 연동
     (등록 RPC · 본인 PIN 수정 RPC · 삭제 버튼 없음)
   ========================================================= */
(function () {
  'use strict';

  var D = window.SEOYUL;
  var main = document.getElementById('main');
  var navList = document.getElementById('navList');
  var heroTpl = document.getElementById('heroArt');

  /* ───────────── 아이콘 (24×24, 선 그리기) ───────────── */
  var ICON = {
    whisk: '<path d="M12 3.2c-3.4 2.6-3.6 7.2 0 9.7 3.6-2.5 3.4-7.1 0-9.7z"/><path d="M10.3 3.9C8.2 6.2 8 10 10.3 12.3"/><path d="M13.7 3.9C15.8 6.2 16 10 13.7 12.3"/><path d="M12 5v7.6"/><path d="M12 12.9V20"/><path d="M10.4 20h3.2"/>',
    book: '<path d="M12 6.6C10 4.9 7 4.6 4 5.3v13c3-.7 6-.4 8 1.3 2-1.7 5-2 8-1.3v-13c-3-.7-6-.4-8 1.3z"/><path d="M12 6.6v13"/>',
    sprout: '<path d="M12 21v-8"/><path d="M12 13.2c0-3.5-2.5-5.6-6.2-6.1 0 3.6 2.6 5.7 6.2 6.1z"/><path d="M12 11.2c0-4 2.9-6.3 7.2-6.9 0 4.1-2.9 6.4-7.2 6.9z"/>',
    drop: '<path d="M12 3.6c3.1 3.9 5.6 6.8 5.6 10.1a5.6 5.6 0 0 1-11.2 0c0-3.3 2.5-6.2 5.6-10.1z"/><path d="M9.6 14.2c.3 1.5 1.3 2.4 2.7 2.6"/>',
    pen: '<path d="M4 20l4.6-1.1 9.9-9.9-3.5-3.5-9.9 9.9z"/><path d="M13.4 7l3.5 3.5"/><path d="M4 20h5"/>',
    cake: '<path d="M4.5 20h15"/><path d="M6.5 20v-7.2c0-1 .8-1.8 1.8-1.8h7.4c1 0 1.8.8 1.8 1.8V20"/><path d="M6.5 15.2c1.3.8 2.6-.3 3.9.2 1.2.5 1.9-.7 3.2-.2 1.1.4 2 .3 3.4-.2"/><circle cx="12" cy="8.6" r="1.5"/><path d="M12 7.1c.2-.9.9-1.5 1.8-1.6"/>',
    pin: '<path d="M12 21s6-5.4 6-11a6 6 0 1 0-12 0c0 5.6 6 11 6 11z"/><circle cx="12" cy="10" r="2.2"/>',
    cap: '<path d="M3 9.6l9-4 9 4-9 4z"/><path d="M7 11.6V16c2.8 2.3 7.2 2.3 10 0v-4.4"/><path d="M21 9.6V15"/>',
    medal: '<circle cx="12" cy="14.6" r="4.4"/><path d="M8.6 10.7L6 4h4l2 5"/><path d="M15.4 10.7L18 4h-4l-2 5"/><path d="M12 13l.6 1.3 1.4.2-1 .9.3 1.4-1.3-.7-1.3.7.3-1.4-1-.9 1.4-.2z"/>',
    sparkle: '<path d="M12 3l2.2 6.3 6.3 2.2-6.3 2.2L12 20l-2.2-6.3L3.5 11.5l6.3-2.2z"/>',
    heart: '<path d="M12 20.2s-7.2-4.5-7.2-9.9A4.1 4.1 0 0 1 12 7.7a4.1 4.1 0 0 1 7.2 2.6c0 5.4-7.2 9.9-7.2 9.9z"/>'
  };

  function icon(name, cls) {
    return '<svg class="icon' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (ICON[name] || ICON.sparkle) + '</svg>';
  }

  function lines(arr) {
    return (arr || []).map(function (l) { return '<span>' + l + '</span>'; }).join(' ');
  }

  function pad2(n) { return String(n).padStart(2, '0'); }

  function chapterLine(chapter, en) {
    var parts = String(chapter || '').split(' ');
    var no = parts.length > 1 ? parts.pop() : '';
    var label = parts.join(' ');
    var chapterHtml = '<span class="chapter">' + esc(label) + (no ? ' <span class="chapter-no">' + esc(no) + '</span>' : '') + '</span>';
    return '<p class="chapter-line">' + chapterHtml + '<span class="chapter-rule" aria-hidden="true"></span><span class="eyebrow-en">' + en + '</span></p>';
  }

  function plainLead(lead) {
    return Array.isArray(lead) ? lead.join(' ') : (lead || '');
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

  /* esc() 결과에서 모바일 전용 줄바꿈 토큰만 다시 <br>로 되돌린다 */
  function escBr(s) {
    return esc(s).replace(/&lt;br class=&quot;m-br&quot;&gt;/g, '<br class="m-br">');
  }

  /* 사용자가 입력한 줄바꿈을 <br>로 살린다 (이스케이프 후 적용) */
  function escLines(s) {
    return esc(s).replace(/\r\n|\r|\n/g, '<br>');
  }

  function latestByDate(list, n) {
    return (list || []).slice().sort(function (a, b) {
      return String(b.date || '').localeCompare(String(a.date || ''));
    }).slice(0, n);
  }

  function latestByKey(list, n, key) {
    return (list || []).slice().sort(function (a, b) {
      return String(b[key] || '').localeCompare(String(a[key] || ''));
    }).slice(0, n);
  }

  /* ───────────── v2 5페이지 도우미 — 장문 본문 · 날짜 · 인스타그램 ───────────── */
  /* 사용자가 쓴 글을 줄바꿈 그대로 여러 단락으로 보여 준다 (white-space: pre-wrap) */
  function prose(s) {
    var t = String(s == null ? '' : s);
    if (!t.trim()) return '';
    return '<p class="prose">' + esc(t) + '</p>';
  }

  function pad2n(n) { return String(n).padStart(2, '0'); }

  /* 오늘 날짜 (Asia/Seoul 기준) */
  function todayKst() {
    var parts = {};
    try {
      new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date()).forEach(function (p) { parts[p.type] = p.value; });
      if (parts.year && parts.month && parts.day) return { y: +parts.year, m: +parts.month, d: +parts.day };
    } catch (e) { /* noop */ }
    var now = new Date();
    return { y: now.getFullYear(), m: now.getMonth() + 1, d: now.getDate() };
  }

  function parseDateKey(s) {
    if (!s) return null;
    var m = String(s).trim().match(/^(\d{4})\s*[-./]\s*(\d{1,2})\s*[-./]\s*(\d{1,2})/);
    if (!m) return null;
    var y = +m[1], mo = +m[2], d = +m[3];
    if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
    return y + '-' + pad2(mo) + '-' + pad2(d);
  }

  var KR_WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
  function krDateFromKey(key) {
    var p = String(key || '').split('-');
    if (p.length !== 3) return null;
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    return { y: +p[0], m: +p[1], day: +p[2], wd: KR_WEEKDAYS[d.getDay()] };
  }

  /* 일기 날짜 제목: '4월 1일(수)' — 해가 다르면 앞에 연도를 붙인다 */
  function diaryDateLabel(e) {
    var key = parseDateKey(e && e.entry_date);
    if (!key) return (e && e.title) ? e.title : ((e && e.entry_date) || '날짜 미정');
    var k = krDateFromKey(key);
    var t = todayKst();
    var base = k.m + '월 ' + k.day + '일(' + k.wd + ')';
    return (k.y !== t.y) ? k.y + '년 ' + base : base;
  }

  var IG_ICON = '<svg class="ig-icon" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.2" y="3.2" width="17.6" height="17.6" rx="5.2" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="12" cy="12" r="4.1" fill="none" stroke="currentColor" stroke-width="1.5"/><circle cx="17.2" cy="6.8" r="1.15" fill="currentColor"/></svg>';

  function instaLink(cls) {
    var url = (D.site && D.site.instagram) || 'https://www.instagram.com/seoyul_1118/';
    return '<a class="ig-btn' + (cls ? ' ' + cls : '') + '" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer" aria-label="한서율 인스타그램 @seoyul_1118" title="인스타그램 @seoyul_1118">' + IG_ICON + '</a>';
  }

  function emptyArt(name) {
    return '<div class="empty-art" aria-hidden="true">' +
      '<svg viewBox="0 0 120 120">' +
        '<circle cx="60" cy="60" r="58" fill="#F2F6FA"/>' +
        '<circle cx="60" cy="60" r="50" fill="#FAFBFD" stroke="#C9DEEE" stroke-width="1"/>' +
        '<circle cx="60" cy="60" r="44" fill="none" stroke="#CFDCE7" stroke-width=".8" stroke-dasharray="1 5" stroke-linecap="round"/>' +
        '<circle cx="98" cy="30" r="2.6" fill="#5EA2D6"/>' +
        '<g class="art-glyph" transform="translate(40 40) scale(1.667)">' + (ICON[name] || ICON.sparkle) + '</g>' +
      '</svg>' +
    '</div>';
  }

  function emptyState(title, desc, artName) {
    return '<div class="empty-card">' +
      emptyArt(artName) +
      '<h3 class="empty-title">' + title + '</h3>' +
      '<p class="empty-desc">' + desc + '</p>' +
    '</div>';
  }

  function formGuide(title, form) {
    var cards = (form || []).map(function (f, i) {
      return '<div class="form-card">' +
        '<span class="form-no">' + pad2(i + 1) + '</span>' +
        '<div><h3>' + f.label + '</h3><p>' + f.desc + '</p></div>' +
      '</div>';
    }).join('');
    return '<div class="lb-form-guide">' +
      '<p class="lb-mini-label">' + title + '</p>' +
      '<div class="form-grid">' + cards + '</div>' +
    '</div>';
  }

  /* ───────────── 성장 타임라인 (Chapter 01에 합친 초슬림 2줄) ───────────── */
  function miniGrowth() {
    var p = D.growth;
    var total = (p.timeline || []).length;
    var rows = (p.timeline || []).map(function (t, i) {
      var latest = i === total - 1 && total > 1;
      return '<li class="mg-row' + (latest ? ' is-latest' : '') + '">' +
        '<span class="mg-year">' + t.year + '</span>' +
        '<span class="mg-body">' +
          '<span class="mg-title">' + t.title + '</span>' +
          (latest ? '<span class="tl-flag">Latest</span>' : '') +
          (t.desc ? '<span class="mg-desc">' + t.desc + '</span>' : '') +
        '</span>' +
      '</li>';
    }).join('');
    return '<div class="lb-merged-block mg-block" id="sec-growth">' +
      '<p class="lb-mini-label">' + p.timelineTitle + '</p>' +
      '<ol class="mini-growth">' + rows + '</ol>' +
    '</div>';
  }

  /* ───────────── 자격증 로드맵 ───────────── */
  function certStatusClass(status) {
    var s = String(status || '');
    if (s === '취득 완료' || s === '취득') return 'is-done';
    if (s === '필기 합격' || s === '합격') return 'is-passed';
    if (s.indexOf('준비') !== -1) return 'is-prep';
    return 'is-planned';
  }

  function certSummary(certs) {
    var s = { prep: 0, passed: 0, planned: 0, done: 0 };
    (certs || []).forEach(function (c) {
      var k = certStatusClass(c.status);
      if (k === 'is-done') s.done++;
      else if (k === 'is-passed') s.passed++;
      else if (k === 'is-prep') s.prep++;
      else s.planned++;
    });
    return s;
  }

  /* 초슬림 자격증 요약 한 줄: 자격증 · 준비 중 1 · 예정 3 · 취득 0 */
  function miniCertSummary(certs) {
    var s = certSummary(certs);
    var parts = [
      { key: 'prep', label: '준비 중', n: s.prep },
      { key: 'passed', label: '필기 합격', n: s.passed },
      { key: 'planned', label: '예정', n: s.planned },
      { key: 'done', label: '취득', n: s.done }
    ].filter(function (p) { return p.key !== 'passed' || p.n > 0; });
    return '<p class="mini-cert-summary" aria-label="자격증 현황 요약">' +
      '<span class="mcs-title">자격증</span>' +
      parts.map(function (p) {
        return '<span class="mcs-sep" aria-hidden="true">·</span><span class="mcs-item is-' + p.key + '">' + p.label + ' <b>' + p.n + '</b></span>';
      }).join('') +
    '</p>';
  }

  function certMiniRow(c, i) {
    var st = certStatusClass(c.status);
    return '<li class="mc-row ' + st + '">' +
      '<span class="mc-no" aria-hidden="true">' + pad2(i + 1) + '</span>' +
      '<span class="mc-name">' + c.name + '</span>' +
      '<span class="mc-status cert-status ' + st + '">' + (c.status || '예정') + '</span>' +
    '</li>';
  }

  function miniCerts() {
    var p = D.challenge;
    var certs = p.certificates || [];
    return '<div class="lb-merged-block mc-block" id="sec-certs">' +
      '<p class="lb-mini-label">자격증 &amp; 도전</p>' +
      '<div class="mini-cert-head" id="certSummarySlot">' + miniCertSummary(certs) + '</div>' +
      '<ol class="mini-cert-list" id="certListSlot">' + certs.map(certMiniRow).join('') + '</ol>' +
      '<div class="mini-cert-family" id="certFamilySlot" hidden></div>' +
      awardsBlockHtml() +
    '</div>';
  }

  /* ───────────── 대회·수상 (자격증 바로 아래 별도 탭 영역) ─────────────
     · 가족 관리에서 올린 기록은 section 'certs' + meta.kind('대회'|'수상') 로 저장됩니다.
     · 기존 D.challenge.competitions 정적 기록도 함께 보여 줍니다. */
  var AWARD_TABS = ['전체', '대회', '수상'];

  function awardKindOf(e) {
    var k = e && e.meta && e.meta.kind;
    return (k === '대회' || k === '수상') ? k : '';
  }

  function awardItems() {
    var out = [];
    (D.challenge.competitions || []).forEach(function (it) {
      var kind = (it.kind === '수상' || /수상|입상|대상|금상|은상|동상|우수상/.test(String(it.result || ''))) ? '수상' : '대회';
      out.push({
        kind: kind, title: it.name || '기록', subtitle: it.organizer || '', date: it.date || '',
        body: [it.prep, it.result, it.review].filter(Boolean).join(' · ')
      });
    });
    familyEntriesOf('certs').forEach(function (e) {
      var kind = awardKindOf(e);
      if (!kind) return;
      out.push({ kind: kind, title: e.title || '기록', subtitle: e.subtitle || '', date: e.entry_date || '', body: e.body || '' });
    });
    return out;
  }

  function awardCardHtml(it) {
    return '<article class="award-card">' +
      '<div class="award-top">' +
        '<span class="award-kind is-' + (it.kind === '수상' ? 'win' : 'contest') + '">' + esc(it.kind) + '</span>' +
        (it.date ? '<span class="award-date">' + esc(it.date) + '</span>' : '') +
      '</div>' +
      '<h3 class="award-title">' + esc(it.title) + '</h3>' +
      (it.subtitle ? '<p class="award-sub">' + esc(it.subtitle) + '</p>' : '') +
      (it.body ? '<p class="award-body">' + escLines(it.body) + '</p>' : '') +
    '</article>';
  }

  function awardsInnerHtml() {
    var active = viewState.awardTab || '전체';
    var all = awardItems();
    var tabs = '<div class="award-tabs" role="tablist" aria-label="대회·수상 분류">' + AWARD_TABS.map(function (t) {
      var on = active === t;
      return '<button type="button" class="filter-chip award-tab' + (on ? ' is-active' : '') + '" role="tab" aria-selected="' + on + '" data-award-tab="' + t + '">' + t + '</button>';
    }).join('') + '</div>';
    var list = all.filter(function (it) { return active === '전체' || it.kind === active; });
    var body = list.length
      ? '<div class="award-grid">' + list.map(awardCardHtml).join('') + '</div>'
      : '<p class="award-empty">아직 등록된 대회·수상 기록이 없어요 · 가족 관리에서 추가</p>';
    return tabs + body;
  }

  function awardsBlockHtml() {
    return '<div class="lb-subblock award-block" id="sec-awards">' +
      '<p class="lb-mini-label">대회·수상</p>' +
      '<div id="awardSlot">' + awardsInnerHtml() + '</div>' +
    '</div>';
  }

  function renderAwards() {
    var slot = document.getElementById('awardSlot');
    if (slot) slot.innerHTML = awardsInnerHtml();
  }

  /* ───────────── 작품 갤러리 · 실습일지 ───────────── */
  function workCard(it) {
    return '<article class="work-card">' +
      '<div class="work-thumb">' + (it.image
        ? '<img src="' + it.image + '" alt="' + (it.title || '작품') + ' 사진" loading="lazy">'
        : '<span class="work-thumb-empty">' + icon('cake') + '</span>') + '</div>' +
      '<div class="work-body">' +
        '<div class="work-meta"><span class="badge">' + (it.category || '작품') + '</span><span class="work-date">' + (it.date || '') + '</span></div>' +
        '<h3 class="work-title">' + (it.title || '작품') + '</h3>' +
        (it.intent ? '<p class="work-row"><strong>표현 의도</strong> ' + it.intent + '</p>' : '') +
        (it.observation ? '<p class="work-row"><strong>완성 후 관찰</strong> ' + it.observation + '</p>' : '') +
        (it.next ? '<p class="work-row"><strong>다음 도전</strong> ' + it.next + '</p>' : '') +
      '</div>' +
    '</article>';
  }

  function familyWorkCard(it) {
    return '<article class="work-card is-family">' +
      '<div class="work-thumb">' + (it.image_url
        ? '<img src="' + esc(it.image_url) + '" alt="' + esc(it.title || '작품') + ' 사진" loading="lazy">'
        : '<span class="work-thumb-empty">' + icon('cake') + '</span>') + '</div>' +
      '<div class="work-body">' +
        '<div class="work-meta"><span class="badge">' + esc(it.subtitle || '작품') + '</span><span class="work-date">' + esc(it.entry_date || '') + '</span></div>' +
        '<h3 class="work-title">' + esc(it.title) + '</h3>' +
        (it.body ? '<p class="work-row work-body-text">' + escLines(it.body) + '</p>' : '') +
      '</div>' +
    '</article>';
  }

  /* ───────────── 작품 캐러셀 (좌우 스와이프 + 화살표 + 점) ───────────── */
  var WC_ARROW_L = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3L5 8l5 5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var WC_ARROW_R = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3l5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function galleryMatch(cat, filter) {
    if (!filter || filter === '전체') return true;
    cat = cat || '';
    return cat === filter || cat.split(/\s*[·/]\s*/).indexOf(filter) !== -1;
  }

  function sampleSlide(it) {
    return '<figure class="wc-sample">' +
      '<div class="wc-photo">' +
        '<picture>' +
          (it.imageFallback ? '<source srcset="' + esc(it.image) + '" type="image/webp">' : '') +
          '<img src="' + esc(it.imageFallback || it.image) + '" alt="' + esc(it.title || '디저트') + ' 예시 이미지" width="960" height="720" loading="lazy" decoding="async">' +
        '</picture>' +
        '<span class="wc-sample-badge">예시 이미지</span>' +
      '</div>' +
      '<figcaption class="wc-caption">' +
        '<span class="badge">' + esc(it.category || '예시') + '</span>' +
        '<span class="wc-title">' + esc(it.title || '디저트 예시') + '</span>' +
        (it.note ? '<span class="wc-note">' + esc(it.note) + '</span>' : '') +
      '</figcaption>' +
    '</figure>';
  }

  function carouselHtml(slides) {
    var n = slides.length;
    return '<div class="wc-stage" data-count="' + n + '">' +
      '<div class="wc-frame">' +
        '<div class="wc-viewport" id="wcViewport" tabindex="0" aria-label="작품 사진 넘겨 보기">' +
          '<div class="wc-track">' + slides.map(function (html, i) {
            return '<div class="wc-slide" role="group" aria-label="' + (i + 1) + ' / ' + n + '">' + html + '</div>';
          }).join('') + '</div>' +
        '</div>' +
        (n > 1 ? '<button type="button" class="wc-arrow wc-prev" data-wc="prev" aria-label="이전 사진">' + WC_ARROW_L + '</button>' +
                 '<button type="button" class="wc-arrow wc-next" data-wc="next" aria-label="다음 사진">' + WC_ARROW_R + '</button>' : '') +
      '</div>' +
      (n > 1 ? '<div class="wc-dots" role="group" aria-label="사진 위치">' + slides.map(function (html, i) {
        return '<button type="button" class="wc-dot' + (i === 0 ? ' is-active' : '') + '" data-wc-dot="' + i + '" aria-label="' + (i + 1) + '번째 사진" aria-current="' + (i === 0 ? 'true' : 'false') + '"></button>';
      }).join('') + '</div>' : '') +
    '</div>';
  }

  function galleryContent(filter) {
    var base = (D.gallery.items || []).filter(function (it) { return galleryMatch(it.category, filter); });
    var fam = familyEntriesOf('works').filter(function (it) { return galleryMatch(it.subtitle, filter); });
    var samples = (D.gallery.samples || []).filter(function (it) { return galleryMatch(it.category, filter); });
    var slides = base.map(workCard).concat(fam.map(familyWorkCard)).concat(samples.map(sampleSlide));
    if (!slides.length) {
      var desc = (filter && filter !== '전체')
        ? '‘' + filter + '’ 카테고리의 첫 작품을 기다리고 있습니다.'
        : D.gallery.emptyDesc;
      return emptyState(D.gallery.emptyTitle, desc, 'cake');
    }
    return carouselHtml(slides);
  }

  function wcState() {
    var grid = document.getElementById('galleryGrid');
    var stage = grid ? grid.querySelector('.wc-stage') : null;
    if (!stage) return null;
    var vp = stage.querySelector('.wc-viewport');
    var slides = stage.querySelectorAll('.wc-slide');
    if (!vp || !slides.length) return null;
    return { stage: stage, vp: vp, count: slides.length };
  }

  function wcMark(idx, s) {
    s = s || wcState();
    if (!s) return;
    idx = Math.max(0, Math.min(s.count - 1, idx));
    s.stage.setAttribute('data-index', String(idx));
    Array.prototype.forEach.call(s.stage.querySelectorAll('.wc-dot'), function (d, i) {
      var on = i === idx;
      d.classList.toggle('is-active', on);
      d.setAttribute('aria-current', on ? 'true' : 'false');
    });
  }

  function wcGo(idx) {
    var s = wcState();
    if (!s) return;
    if (idx < 0) idx = s.count - 1;
    if (idx >= s.count) idx = 0;
    s.vp.scrollTo({ left: idx * s.vp.clientWidth, behavior: 'smooth' });
    wcMark(idx, s);
  }

  function wcStep(delta) {
    var s = wcState();
    if (!s) return;
    var cur = Math.round(s.vp.scrollLeft / Math.max(1, s.vp.clientWidth));
    wcGo(cur + delta);
  }

  function initCarousel() {
    var s = wcState();
    if (!s) return;
    s.stage.setAttribute('data-index', '0');
    var ticking = false;
    s.vp.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        ticking = false;
        wcMark(Math.round(s.vp.scrollLeft / Math.max(1, s.vp.clientWidth)), s);
      });
    }, { passive: true });
  }

  function monthLabel(m) {
    if (!m || m === '날짜 미정') return '날짜 미정';
    var parts = String(m).split('-');
    if (parts.length < 2) return m;
    return parts[0] + '년 ' + Number(parts[1]) + '월';
  }

  function journalCard(e) {
    var rows = [
      ['목표', e.goal], ['참고 레시피', e.recipe], ['재료', e.ingredients],
      ['도구', e.tools], ['오븐', [e.temperature, e.time].filter(Boolean).join(' · ')],
      ['만드는 과정', e.process], ['잘된 점', e.good], ['어려웠던 점', e.hard],
      ['원인 추정', e.cause], ['다음에 바꿀 한 가지', e.next]
    ].filter(function (r) { return r[1]; });
    return '<article class="journal-card">' +
      '<div class="journal-head"><h3>' + (e.menu || '실습 기록') + '</h3>' + (e.date ? '<span class="journal-date">' + e.date + '</span>' : '') + '</div>' +
      rows.map(function (r) { return '<p class="journal-row"><strong>' + r[0] + '</strong> ' + r[1] + '</p>'; }).join('') +
    '</article>';
  }

  function journalTimeline(entries) {
    var sorted = entries.slice().sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); });
    var groups = [];
    sorted.forEach(function (e) {
      var m = String(e.date || '').slice(0, 7) || '날짜 미정';
      var g = groups.filter(function (x) { return x.m === m; })[0];
      if (!g) { g = { m: m, list: [] }; groups.push(g); }
      g.list.push(e);
    });
    return '<ol class="timeline-list">' + groups.map(function (g) {
      return '<li class="timeline-month">' +
        '<div class="month-label"><span class="month-dot" aria-hidden="true"></span><span>' + monthLabel(g.m) + '</span></div>' +
        '<div class="month-entries">' + g.list.map(journalCard).join('') + '</div>' +
      '</li>';
    }).join('') + '</ol>';
  }

  /* ───────────── 독서 기록 · 베이커리 탐방 ───────────── */
  function readingShelf() {
    var p = D.reading;
    var base = latestByKey(p.items, 3, 'period');
    var fam = familyEntriesOf('reading');
    var rows = [];
    base.forEach(function (it) {
      rows.push({
        title: it.title || '책',
        meta: [it.author, it.period].filter(Boolean).join(' · '),
        note: it.summary || '',
        image: '', alt: '', date: it.period || ''
      });
    });
    fam.forEach(function (e) {
      rows.push({
        title: esc(e.title || '책'),
        meta: esc([e.subtitle, e.entry_date].filter(Boolean).join(' · ')),
        note: e.body ? escLines(e.body) : '',
        image: e.image_url || '',
        alt: esc((e.title || '책') + ' 사진'),
        date: e.entry_date || ''
      });
    });
    if (rows.length) {
      rows.sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); });
      return '<ol class="shelf">' + rows.map(function (it, i) {
        return '<li class="shelf-slot is-filled' + (it.image ? ' has-cover' : '') + '">' +
          '<span class="shelf-slot-no" aria-hidden="true">' + pad2(i + 1) + '</span>' +
          (it.image ? '<img class="shelf-book-cover" src="' + esc(it.image) + '" alt="' + it.alt + '" loading="lazy">' : '') +
          '<h3 class="shelf-book-title">' + it.title + '</h3>' +
          '<p class="shelf-book-meta">' + it.meta + '</p>' +
          (it.note ? '<p class="shelf-book-note">' + it.note + '</p>' : '') +
        '</li>';
      }).join('') + '</ol>';
    }
    return '<ol class="shelf" aria-label="' + p.homeLabel + '">' + (p.emptySlots || []).map(function (s, i) {
      return '<li class="shelf-slot">' +
        '<span class="shelf-slot-no" aria-hidden="true">' + pad2(i + 1) + '</span>' +
        '<span class="shelf-slot-icon" aria-hidden="true">' + icon('book') + '</span>' +
        '<span class="shelf-slot-label">' + s + '</span>' +
      '</li>';
    }).join('') + '</ol>';
  }

  function bakeryNotes() {
    var p = D.bakery;
    var base = latestByDate(p.items, 3);
    var fam = familyEntriesOf('bakery');
    var rows = [];
    base.forEach(function (it) {
      rows.push({
        name: it.name || '탐방 기록',
        date: it.date || '',
        menu: it.menu || '',
        note: (it.found || it.taste) || '',
        image: '', alt: '', raw: true
      });
    });
    fam.forEach(function (e) {
      rows.push({
        name: esc(e.title || '탐방 기록'),
        date: esc(e.entry_date || ''),
        menu: e.subtitle ? esc(e.subtitle) : '',
        note: e.body ? escLines(e.body) : '',
        image: e.image_url || '',
        alt: esc((e.title || '탐방 기록') + ' 사진'),
        raw: false
      });
    });
    if (rows.length) {
      rows.sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); });
      return '<ol class="note-slots">' + rows.map(function (it, i) {
        return '<li class="note-slot is-filled' + (it.image ? ' has-photo' : '') + '">' +
          '<div class="note-slot-top"><span class="note-slot-no" aria-hidden="true">' + pad2(i + 1) + '</span>' + (it.date ? '<span class="note-slot-date">' + it.date + '</span>' : '') + '</div>' +
          (it.image ? '<img class="note-slot-photo" src="' + esc(it.image) + '" alt="' + it.alt + '" loading="lazy">' : '') +
          '<h3 class="note-slot-title">' + it.name + '</h3>' +
          (it.menu ? '<p class="note-slot-row">' + (it.raw ? '<strong>선택한 메뉴</strong> ' : '') + it.menu + '</p>' : '') +
          (it.note ? '<p class="note-slot-note' + (it.raw ? '' : ' is-full') + '">' + it.note + '</p>' : '') +
        '</li>';
      }).join('') + '</ol>';
    }
    var hint = (p.form && p.form[0] && p.form[0].desc) || '';
    return '<ol class="note-slots">' + (p.emptySlots || []).map(function (s, i) {
      return '<li class="note-slot">' +
        '<div class="note-slot-top"><span class="note-slot-no" aria-hidden="true">' + pad2(i + 1) + '</span><span class="note-slot-icon" aria-hidden="true">' + icon('pin') + '</span></div>' +
        '<span class="note-slot-label">' + s + '</span>' +
        (hint ? '<span class="note-slot-hint">' + hint + '</span>' : '') +
      '</li>';
    }).join('') + '</ol>';
  }

  /* ───────────── 대학·유학 탐색 (공식 정보 12곳) ───────────── */
  function schoolList() {
    return (D.schools.official && D.schools.official.items) || [];
  }

  function schoolCounts() {
    var c = { total: 0, domestic: 0, overseas: 0 };
    schoolList().forEach(function (s) {
      c.total++;
      if (s.region === 'overseas') c.overseas++; else c.domestic++;
    });
    return c;
  }

  function schoolPhones(s) {
    return (s.phones || []).map(function (p) {
      var num = p.href
        ? '<a class="school-tel" href="' + esc(p.href) + '">' + esc(p.display) + '</a>'
        : '<span class="school-tel">' + esc(p.display) + '</span>';
      return '<span class="school-phone">' + num + (p.label ? '<span class="school-phone-label">' + esc(p.label) + '</span>' : '') + '</span>';
    }).join('<span class="school-dot" aria-hidden="true">·</span>');
  }

  function schoolCard(s, i) {
    var ext = '<span class="ext" aria-hidden="true">&nearr;</span>';
    return '<article class="school-card is-open" data-region="' + esc(s.region) + '">' +
      '<div class="school-summary">' +
        '<span class="school-no" aria-hidden="true">' + pad2(i + 1) + '</span>' +
        '<h3 class="school-name">' + esc(s.summaryName || s.name) + '</h3>' +
        '<span class="school-badge">' + esc(s.badge) + '</span>' +
      '</div>' +
      '<div class="school-body">' +
        (s.summaryName ? '<p class="school-fullname">' + esc(s.name) + '</p>' : '') +
        (s.nameEn ? '<p class="school-en">' + escBr(s.nameEn) + '</p>' : '') +
        '<div class="school-dept-block">' +
          '<p class="school-dept">' + escBr(s.department) + '</p>' +
          (s.departmentEn ? '<p class="school-dept-en">' + escBr(s.departmentEn) + '</p>' : '') +
        '</div>' +
        (s.highlight ? '<p class="school-highlight">' + escBr(s.highlight) + '</p>' : '') +
        (s.note ? '<p class="school-note">' + escBr(s.note) + '</p>' : '') +
        '<dl class="school-rows">' +
          '<div class="school-row"><dt>주소</dt><dd>' + esc(s.address) + '</dd></div>' +
          '<div class="school-row"><dt>전화</dt><dd class="school-phones">' + schoolPhones(s) + '</dd></div>' +
        '</dl>' +
        '<div class="school-links">' +
          '<a class="school-link" href="' + esc(s.website) + '" target="_blank" rel="noopener noreferrer">공식 홈페이지 ' + ext + '</a>' +
          '<a class="school-link" href="' + esc(s.mapUrl) + '" target="_blank" rel="noopener noreferrer">구글 지도 ' + ext + '</a>' +
          (s.naverMapUrl ? '<a class="school-link" href="' + esc(s.naverMapUrl) + '" target="_blank" rel="noopener noreferrer">네이버 지도 ' + ext + '</a>' : '') +
        '</div>' +
      '</div>' +
    '</article>';
  }

  function schoolCardsHtml(filter) {
    var list = schoolList().filter(function (s) {
      return !filter || filter === 'all' || s.region === filter;
    });
    return list.map(schoolCard).join('');
  }

  /* =========================================================
     1. #sec-top — 커버(딥 네이비 럭셔리 에디션 표지) + 에디토리얼 리드
     ========================================================= */
  function coverSection() {
    var h = D.home;
    return '<section class="home-cover" id="sec-top" aria-label="표지">' +
      '<div class="cover-hero" id="coverHero">' +
        '<div class="wrap cover-hero-inner">' +
          '<div class="home-copy">' +
            '<p class="cover-eyebrow">' + h.eyebrow + '</p>' +
            '<h1 class="display home-title">' + lines(h.title) + '</h1>' +
            '<p class="home-lead">' + h.lead + '</p>' +
            '<p class="home-desc">' + h.desc[0] + '</p>' +
            '<div class="hero-actions">' +
              '<button type="button" class="btn btn-primary" data-scroll="sec-about">서율 소개 보기</button>' +
              '<button type="button" class="btn btn-ghost" data-goto-page="cheers">응원 남기기</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<div class="home-art" id="heroArtSlot"></div>' +
        '<div class="cover-hero-foot">' +
          '<div class="wrap">' +
            '<span class="cover-foot-name">' + D.site.student + '</span>' +
            '<span class="cover-foot-motto">made with a dream</span>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</section>';
  }

  /* =========================================================
     2. #sec-about — Chapter 01 · 서율 소개 (+ 요리를 시작한 계기 슬롯)
     ========================================================= */
  function storySlotHtml() {
    var list = familyEntriesOf('story').slice().sort(function (a, b) {
      return String(b.created_at || '').localeCompare(String(a.created_at || ''));
    });
    if (!list.length) {
      return '<div class="story-card is-empty">' +
        '<div class="story-head"><span class="story-kicker">요리를 시작한 계기</span></div>' +
        '<p class="story-empty">아직 적지 않은 이야기예요 · 가족 관리에서 ‘서율소개’로 남겨 주세요</p>' +
      '</div>';
    }
    var e = list[0];
    return '<div class="story-card">' +
      '<div class="story-head"><span class="story-kicker">요리를 시작한 계기</span>' +
        (e.entry_date ? '<span class="story-date">' + esc(e.entry_date) + '</span>' : '') + '</div>' +
      (e.title ? '<h3 class="story-title">' + esc(e.title) + '</h3>' : '') +
      (e.subtitle ? '<p class="story-sub">' + esc(e.subtitle) + '</p>' : '') +
      (e.image_url ? '<figure class="story-photo"><img src="' + esc(e.image_url) + '" alt="' + esc(e.title || '요리를 시작한 계기') + ' 사진" loading="lazy"></figure>' : '') +
      (e.body ? prose(e.body) : '') +
    '</div>';
  }

  function aboutSection() {
    var p = D.about;
    var glance = p.cards.map(function (c, i) {
      return '<li>' +
        '<span class="g-no">' + pad2(i + 1) + '</span>' +
        '<span class="g-icon" aria-hidden="true">' + icon(c.icon) + '</span>' +
        '<span class="g-body">' +
          '<span class="g-title">' + c.title + '</span>' +
          (c.desc ? '<span class="g-desc">' + c.desc + '</span>' : '') +
        '</span>' +
      '</li>';
    }).join('');
    return '<section class="lb lb-about" id="sec-about" aria-labelledby="aboutTitle">' +
      '<div class="wrap">' +
        '<div class="lb-about-grid">' +
          '<div class="lb-about-copy">' +
            chapterLine('Chapter 01', 'About Seoyul') +
            '<div class="lb-about-title-row">' +
              '<h2 class="display lb-title" id="aboutTitle">' + lines(p.title) + '</h2>' +
              instaLink('ig-btn--about') +
            '</div>' +
            '<p class="lb-lead">' + p.lead + '</p>' +
          '</div>' +
          '<aside class="lb-about-aside" aria-label="한서율 한눈에 보기">' +
            '<p class="lb-aside-label">Seoyul at a glance</p>' +
            '<ul class="lb-glance">' + glance + '</ul>' +
          '</aside>' +
        '</div>' +
        '<div class="lb-story-slot" id="storySlot">' + storySlotHtml() + '</div>' +
        '<div class="lb-about-merged">' +
          miniGrowth() +
          miniCerts() +
        '</div>' +
        '<p class="slim-guide">가족 관리에서 취득 점수 · 합격 소감을 올리면 자격증 아래에 자동으로 보여요</p>' +
      '</div>' +
    '</section>';
  }

  /* =========================================================
     4. #sec-portfolio — Chapter 03 · 포트폴리오 (4탭 자동 흐름 마퀴)
        탭: 전체 · 작품 · 한식실습 · 제과실습  (분류는 meta.track)
     ========================================================= */
  var PM_TRACKS = ['작품', '한식실습', '제과실습'];
  /* 탭 맨 앞 = 전체 (세 분류의 실제 사진 + 예시 이미지를 중복 없이 합쳐 보여 줌) */
  var PM_TABS = ['전체'].concat(PM_TRACKS);

  /* 🐰 서율이 토끼 캐릭터 예시 컷 — 실제 사진이 없는 분류에만 보여 줍니다 */
  function bunnyExampleList(keys) {
    var ex = D.bunnyExamples || {};
    var images = ex.images || {};
    var out = [];
    (keys || []).forEach(function (k) {
      var it = images[k];
      if (it) out.push({ key: k, title: it.title, image: it.image, imageFallback: it.imageFallback || '' });
    });
    return out;
  }
  function bunnyExampleKeys(group, track) {
    var ex = D.bunnyExamples || {};
    var g = ex[group] || [];
    if (Array.isArray(g)) return g;
    return g[track] || [];
  }

  function workTrack(e) {
    var m = (e && e.meta) || {};
    if (m.track && PM_TRACKS.indexOf(m.track) !== -1) return m.track;
    var t = String((e && e.subtitle) || '');
    if (t.indexOf('한식') !== -1) return '한식실습';
    if (t.indexOf('제과') !== -1 || t.indexOf('제빵') !== -1) return '제과실습';
    return '작품';
  }

  function worksByTrack(track) {
    var fam = familyEntriesOf('works').filter(function (e) { return !!e.image_url && workTrack(e) === track; });
    fam.sort(function (a, b) {
      var fa = (a.meta && a.meta.featured) ? 0 : 1;
      var fb = (b.meta && b.meta.featured) ? 0 : 1;
      if (fa !== fb) return fa - fb;
      var oa = typeof a.sort_order === 'number' ? a.sort_order : 0;
      var ob = typeof b.sort_order === 'number' ? b.sort_order : 0;
      if (oa !== ob) return oa - ob;
      return String(a.created_at || '').localeCompare(String(b.created_at || ''));
    });
    return fam;
  }

  function portfolioSlides(track) {
    track = track || '작품';
    if (track === '전체') {
      /* 전체: 작품 · 한식실습 · 제과실습을 순서대로 합치고 같은 사진은 한 번만 */
      var all = [], seen = {};
      PM_TRACKS.forEach(function (t) {
        portfolioSlides(t).forEach(function (s) {
          var key = (s.image || '') + '|' + (s.title || '');
          if (seen[key]) return;
          seen[key] = 1;
          all.push(s);
        });
      });
      return all;
    }
    var fam = worksByTrack(track);
    var slides = [];
    fam.forEach(function (e) {
      slides.push({
        image: e.image_url,
        fallback: '',
        alt: (e.title || '작품') + ' 사진',
        badge: (e.meta && e.meta.featured) ? '대표 포트폴리오' : (e.subtitle || track),
        title: e.title || '작품',
        sample: false
      });
    });
    if (track === '작품') {
      (D.gallery.samples || []).forEach(function (it) {
        slides.push({
          image: it.image,
          fallback: it.imageFallback || '',
          alt: (it.title || '디저트') + ' 예시 이미지',
          badge: it.category || '예시',
          title: it.title || '디저트 예시',
          sample: true
        });
      });
    } else if (!fam.length) {
      /* 한식실습 · 제과실습: 실제 사진이 0장일 때만 토끼 예시가 흐릅니다 */
      bunnyExampleList(bunnyExampleKeys('portfolio', track)).forEach(function (it) {
        slides.push({
          image: it.image,
          fallback: it.imageFallback || '',
          alt: (it.title || '토끼') + ' 예시 이미지',
          badge: track,
          title: it.title || '토끼 예시',
          sample: true,
          bunny: true
        });
      });
    }
    return slides;
  }

  function pmItemHtml(s, clone) {
    var img = '<picture>' +
      (s.fallback ? '<source srcset="' + esc(s.image) + '" type="image/webp">' : '') +
      '<img src="' + esc(s.fallback || s.image) + '" alt="' + esc(s.alt) + '" width="960" height="720" loading="lazy" decoding="async">' +
      '</picture>';
    return '<figure class="pm-item"' + (clone ? ' aria-hidden="true"' : '') + '>' +
      '<div class="pm-photo">' + img + (s.sample ? '<span class="wc-sample-badge">예시 이미지</span>' : '') + '</div>' +
      '<figcaption class="pm-cap"><span class="badge">' + esc(s.badge) + '</span><span class="pm-title">' + esc(s.title) + '</span></figcaption>' +
    '</figure>';
  }

  function pmTrackHtml(track) {
    var slides = portfolioSlides(track);
    var one = slides.map(function (s) { return pmItemHtml(s, false); }).join('');
    var two = slides.map(function (s) { return pmItemHtml(s, true); }).join('');
    return { html: one + two, count: slides.length, bunny: slides.filter(function (s) { return s.bunny; }).length };
  }

  function pmMarqueeInnerHtml(track) {
    var t = pmTrackHtml(track);
    if (!t.count) {
      return '<a class="pm-empty" href="#home" data-goto-page="home" data-open-family="1">' + esc(track) + ' 사진이 올라오면 여기서 흘러요 · 가족 관리에서 추가 →</a>';
    }
    var dur = Math.max(16, t.count * 5.2);
    return '<div class="pm-wrap" id="portfolioMarquee" data-track="' + esc(track) + '">' +
      '<button type="button" class="pm-arrow pm-prev" data-pm="prev" aria-label="이전 사진">' + WC_ARROW_L + '</button>' +
      '<div class="pm-viewport" tabindex="0" aria-label="' + esc(track) + ' 사진 흐름 — 좌우로 넘겨 볼 수 있어요">' +
        '<div class="pm-track" id="pmTrack" style="--pm-dur:' + dur + 's">' + t.html + '</div>' +
      '</div>' +
      '<button type="button" class="pm-arrow pm-next" data-pm="next" aria-label="다음 사진">' + WC_ARROW_R + '</button>' +
    '</div>' +
    '<p class="pm-hint">사진 위에 마우스를 두거나 손으로 잡으면 멈춰요 · 좌우 화살표로도 넘길 수 있어요</p>' +
    (t.bunny ? '<p class="pm-hint pm-hint--sample">토끼 예시 이미지 · 가족 관리에서 ‘' + (track === '전체' ? '한식실습 · 제과실습' : esc(track)) + '’에 사진을 1장 올리면 그 분류는 실제 사진만 보여요</p>' : '');
  }

  function pmTabsHtml() {
    return '<div class="pm-tabs" role="tablist" aria-label="포트폴리오 분류">' + PM_TABS.map(function (t) {
      var on = viewState.pmTrack === t;
      return '<button type="button" class="pm-tab' + (on ? ' is-active' : '') + '" role="tab" data-pm-tab="' + t + '" aria-selected="' + on + '">' + t + '</button>';
    }).join('') + '</div>';
  }

  function portfolioSection() {
    var p = D.gallery;
    return '<section class="lb lb-works" id="sec-portfolio" aria-labelledby="worksTitle">' +
      '<div class="wrap">' +
        '<div class="lb-wide-head">' +
          chapterLine('Chapter 03', 'My Baking') +
          '<h2 class="display lb-title" id="worksTitle">' + lines(p.title) + '</h2>' +
          '<p class="lb-lead">' + p.lead + '</p>' +
        '</div>' +
        pmTabsHtml() +
        '<div id="pmStage">' + pmMarqueeInnerHtml(viewState.pmTrack) + '</div>' +
      '</div>' +
    '</section>';
  }

  /* ── 학교생활 사진 갤러리 (4탭: 전체 · 학교생활 · 동아리 · 봉사활동 · 자동 흐름 · 클릭하면 #school) ── */
  var SG_TRACKS = ['학교생활', '동아리', '봉사활동'];
  /* 탭 맨 앞 = 전체 (세 분류의 실제 사진 + 예시 이미지를 중복 없이 합쳐 보여 줌) */
  var SG_TABS = ['전체'].concat(SG_TRACKS);

  function schoolSubTrack(sub) {
    if (sub === 'club') return '동아리';
    if (sub === 'leadership') return '봉사활동';
    return '학교생활';
  }

  function schoolPhotoSlides(track) {
    track = track || '학교생활';
    var rows = (FAMILY.entries || []).filter(function (e) {
      if (!e.image_url) return false;
      if (e.section === 'journal') return track === '전체' || track === '학교생활';
      if (e.section !== 'school') return false;
      if (track === '전체') return true;
      var sub = (e.meta && e.meta.sub) || 'goal';
      return schoolSubTrack(sub) === track;
    });
    rows.sort(function (a, b) {
      return String(b.entry_date || b.created_at || '').localeCompare(String(a.entry_date || a.created_at || ''));
    });
    return rows.map(function (e) {
      var m = e.meta || {};
      var sub = e.section === 'journal' ? 'practice' : (m.sub || 'goal');
      return {
        image: e.image_url,
        alt: (e.title || '학교생활') + ' 사진',
        badge: e.section === 'journal' ? '월별 실습' : (track === '전체' ? schoolSubTrack(sub) : schoolSubMeta(sub).label),
        title: e.title || '학교생활',
        sem: m.semester || '1-1',
        sub: sub
      };
    });
  }

  function sgItemHtml(s, clone) {
    return '<a class="pm-item sg-item" href="#school" data-goto-page="school" data-sem="' + esc(s.sem) + '" data-sub="' + esc(s.sub) + '"' +
      (clone ? ' aria-hidden="true" tabindex="-1"' : ' aria-label="' + esc(s.title + ' · 학교생활로 이동') + '"') + '>' +
      '<span class="pm-photo"><img src="' + esc(s.image) + '" alt="' + (clone ? '' : esc(s.alt)) + '" width="960" height="720" loading="lazy" decoding="async"></span>' +
      '<span class="pm-cap"><span class="badge">' + esc(s.badge) + '</span><span class="pm-title">' + esc(s.title) + '</span></span>' +
    '</a>';
  }

  function sgSampleItemHtml(s, clone) {
    var img = '<picture>' +
      (s.imageFallback ? '<source srcset="' + esc(s.image) + '" type="image/webp">' : '') +
      '<img src="' + esc(s.imageFallback || s.image) + '" alt="' + (clone ? '' : esc(s.title + ' 예시 이미지')) + '" width="960" height="720" loading="lazy" decoding="async">' +
      '</picture>';
    return '<figure class="pm-item sg-item sg-sample"' + (clone ? ' aria-hidden="true"' : '') + '>' +
      '<span class="pm-photo">' + img + '<span class="wc-sample-badge">예시 이미지</span></span>' +
      '<span class="pm-cap"><span class="badge">' + esc(s.badge || '예시') + '</span><span class="pm-title">' + esc(s.title) + '</span></span>' +
    '</figure>';
  }

  /* 탭별 사진 목록 — 분류마다 실제 사진이 1장이라도 있으면 그 분류는 실제 사진만,
     없으면 토끼 예시로 채우고, 전체 탭은 세 분류를 합쳐 같은 사진을 한 번만 보여 줍니다 */
  function sgSlidesFor(track) {
    track = track || '전체';
    var tracks = (track === '전체') ? SG_TRACKS : [track];
    var out = [], seen = {};
    tracks.forEach(function (tk) {
      var real = schoolPhotoSlides(tk);
      if (real.length) {
        real.forEach(function (s) {
          var key = 'r|' + (s.image || '');
          if (seen[key]) return;
          seen[key] = 1;
          /* 전체 탭에서는 배지를 탭 분류(학교생활 · 동아리 · 봉사활동)로 통일 */
          var item = (track === '전체') ? { image: s.image, alt: s.alt, badge: tk, title: s.title, sem: s.sem, sub: s.sub } : s;
          out.push({ kind: 'real', s: item });
        });
      } else {
        bunnyExampleList(bunnyExampleKeys('school', tk)).forEach(function (it) {
          var key = 's|' + (it.image || '');
          if (seen[key]) return;
          seen[key] = 1;
          out.push({ kind: 'sample', s: { image: it.image, imageFallback: it.imageFallback, title: it.title, badge: tk } });
        });
      }
    });
    return out;
  }

  function sgInnerHtml(track) {
    track = track || viewState.sgTrack || '전체';
    var items = sgSlidesFor(track);
    if (!items.length) {
      return '<a class="hlib-empty" href="#school" data-goto-page="school">' + esc(track) + ' 사진이 올라오면 여기 자동으로 흘러요 · 학교생활 보기 →</a>';
    }
    var one = items.map(function (it) { return it.kind === 'real' ? sgItemHtml(it.s, false) : sgSampleItemHtml(it.s, false); }).join('');
    var two = items.map(function (it) { return it.kind === 'real' ? sgItemHtml(it.s, true) : sgSampleItemHtml(it.s, true); }).join('');
    var count = items.length;
    var dur = Math.max(16, count * 5.2);
    var hasSample = items.some(function (it) { return it.kind === 'sample'; });
    var hint = hasSample
      ? (track === '전체'
          ? '<p class="pm-hint pm-hint--sample">토끼 예시 이미지 · 가족 관리에서 ‘학교생활 · 동아리 · 봉사활동’ 중 사진을 1장 올리면 그 분류는 실제 사진만 보여요</p>'
          : '<p class="pm-hint pm-hint--sample">토끼 예시 이미지 · 가족 관리에서 ‘' + esc(track) + '’에 사진을 1장 올리면 실제 사진만 보여요</p>')
      : '';
    return '<div class="pm-wrap" id="schoolGalleryMarquee" data-sg-track="' + esc(track) + '">' +
      '<button type="button" class="pm-arrow pm-prev" data-pm="prev" aria-label="이전 사진">' + WC_ARROW_L + '</button>' +
      '<div class="pm-viewport" tabindex="0" aria-label="학교생활 사진 흐름">' +
        '<div class="pm-track pm-track--school" id="sgTrack" style="--pm-dur:' + dur + 's">' + one + two + '</div>' +
      '</div>' +
      '<button type="button" class="pm-arrow pm-next" data-pm="next" aria-label="다음 사진">' + WC_ARROW_R + '</button>' +
    '</div>' +
    hint;
  }

  function sgTabsHtml() {
    return '<div class="pm-tabs sg-tabs" role="tablist" aria-label="학교생활 사진 분류">' + SG_TABS.map(function (t) {
      var on = viewState.sgTrack === t;
      return '<button type="button" class="pm-tab' + (on ? ' is-active' : '') + '" role="tab" data-sg-tab="' + t + '" aria-selected="' + on + '">' + t + '</button>';
    }).join('') + '</div>';
  }

  function schoolGallerySection() {
    return '<section class="lb lb-schoolphoto" id="sec-schoolphoto" aria-labelledby="sgTitle">' +
      '<div class="wrap">' +
        '<div class="lb-wide-head">' +
          chapterLine('Chapter 04', 'School Photos') +
          '<h2 class="display lb-title" id="sgTitle">' + lines(['학교생활', '사진']) + '</h2>' +
        '</div>' +
        sgTabsHtml() +
        '<div id="schoolGallerySlot">' + sgInnerHtml(viewState.sgTrack) + '</div>' +
      '</div>' +
    '</section>';
  }

  /* =========================================================
     5. #sec-homelib — Chapter 05 · 내 서재 (사진만)
     ========================================================= */
  function readingBooks() {
    return familyEntriesOf('reading').slice().sort(function (a, b) {
      return String(b.entry_date || b.created_at || '').localeCompare(String(a.entry_date || a.created_at || ''));
    });
  }

  function hlibSampleStripHtml(samples, ariaLabel) {
    return '<div class="hlib-strip hlib-strip--sample" role="list" aria-label="' + esc(ariaLabel) + '">' + samples.map(function (it) {
      return '<figure class="hlib-book hlib-sample" role="listitem">' +
        '<span class="hlib-sample-photo">' +
          '<picture>' +
            (it.imageFallback ? '<source srcset="' + esc(it.image) + '" type="image/webp">' : '') +
            '<img src="' + esc(it.imageFallback || it.image) + '" alt="' + esc(it.title + ' 예시 이미지') + '" width="960" height="720" loading="lazy" decoding="async">' +
          '</picture>' +
          '<span class="wc-sample-badge">예시 이미지</span>' +
        '</span>' +
        '<figcaption class="hlib-sample-cap">' + esc(it.title) + '</figcaption>' +
      '</figure>';
    }).join('') + '</div>';
  }

  function homeLibStripHtml() {
    var books = readingBooks().filter(function (e) { return !!e.image_url; });
    if (!books.length) {
      var samples = bunnyExampleList(bunnyExampleKeys('library'));
      if (!samples.length) {
        return '<a class="hlib-empty" href="#library" data-goto-page="library">아직 등록된 책이 없습니다 · 내 서재에서 추가 →</a>';
      }
      return hlibSampleStripHtml(samples, '내 서재 예시 이미지') +
        '<a class="hlib-empty hlib-empty--sample" href="#library" data-goto-page="library">아직 등록된 책이 없어요 · 토끼 예시로 책장을 채워 두었어요 · 내 서재에서 추가 →</a>';
    }
    return '<div class="hlib-strip" role="list">' + books.map(function (e) {
      return '<a class="hlib-book" role="listitem" href="#library" data-goto-page="library" aria-label="' + esc((e.title || '책') + ' · 내 서재로 이동') + '">' +
        '<img src="' + esc(e.image_url) + '" alt="' + esc((e.title || '책') + ' 표지') + '" loading="lazy"></a>';
    }).join('') + '</div>';
  }

  function homeLibrarySection() {
    return '<section class="lb lb-homelib" id="sec-homelib" aria-labelledby="homelibTitle">' +
      '<div class="wrap">' +
        '<div class="lb-wide-head">' +
          chapterLine('Chapter 05', 'My Library') +
          '<h2 class="display lb-title" id="homelibTitle">' + lines(['내 서재', '책 표지']) + '</h2>' +
        '</div>' +
        '<div id="homeLibSlot">' + homeLibStripHtml() + '</div>' +
        '<a class="more-link hlib-more" href="#library" data-goto-page="library">내 서재 전체 보기 <span class="arrow">→</span></a>' +
      '</div>' +
    '</section>';
  }

  /* =========================================================
     5-b. 베이커리 탐방 — 홈 사진-only 스트립 + #tours 전용 페이지
     (seoyul_entries section 'tour' · 레거시 'bakery' 호환)
     ========================================================= */
  function tourEntries() {
    return (FAMILY.entries || []).filter(function (e) {
      return e.section === 'tour' || e.section === 'bakery';
    }).slice().sort(function (a, b) {
      return String(b.entry_date || b.created_at || '').localeCompare(String(a.entry_date || a.created_at || ''));
    });
  }

  function homeTourStripHtml() {
    var rows = tourEntries().filter(function (e) { return !!e.image_url; });
    if (!rows.length) {
      var samples = bunnyExampleList(bunnyExampleKeys('tours'));
      if (!samples.length) {
        return '<a class="hlib-empty" href="#tours" data-goto-page="tours">아직 등록된 탐방 기록이 없습니다 · 베이커리 탐방에서 추가 →</a>';
      }
      return hlibSampleStripHtml(samples, '베이커리 탐방 예시 이미지') +
        '<a class="hlib-empty hlib-empty--sample" href="#tours" data-goto-page="tours">아직 등록된 탐방 기록이 없어요 · 토끼 예시로 자리를 채워 두었어요 · 베이커리 탐방에서 추가 →</a>';
    }
    return '<div class="hlib-strip" role="list">' + rows.map(function (e) {
      return '<a class="hlib-book" role="listitem" href="#tours" data-goto-page="tours" aria-label="' + esc((e.title || '탐방') + ' · 베이커리 탐방으로 이동') + '">' +
        '<img src="' + esc(e.image_url) + '" alt="' + esc((e.title || '탐방') + ' 사진') + '" loading="lazy"></a>';
    }).join('') + '</div>';
  }

  function homeToursSection() {
    return '<section class="lb lb-homelib lb-hometour" id="sec-hometour" aria-labelledby="hometourTitle">' +
      '<div class="wrap">' +
        '<div class="lb-wide-head">' +
          chapterLine('Chapter 06', 'Bakery Tour') +
          '<h2 class="display lb-title" id="hometourTitle">' + lines(['베이커리', '탐방 사진']) + '</h2>' +
        '</div>' +
        '<div id="homeTourSlot">' + homeTourStripHtml() + '</div>' +
        '<a class="more-link hlib-more" href="#tours" data-goto-page="tours">베이커리 탐방 전체 보기 <span class="arrow">→</span></a>' +
      '</div>' +
    '</section>';
  }

  function toursListHtml() {
    var list = tourEntries();
    var ex = exampleEntriesOf('tour').slice().sort(function (a, b) {
      return String(b.entry_date || '').localeCompare(String(a.entry_date || ''));
    });
    if (!list.length && !ex.length) return '<p class="slim-empty">아직 등록된 탐방 기록이 없습니다 · 가족 관리에서 ‘베이커리 탐방’으로 추가해 주세요</p>';
    return vmCollectionHtml('tours', list.concat(ex).map(tourViewItem));
  }

  function toursPageHtml() {
    var p = D.bakery;
    return '<div class="page-view" id="page-tours" data-page="tours" hidden>' +
      '<header class="pg-head"><div class="wrap">' +
        '<p class="pg-eyebrow">' + esc(p.eyebrow || 'Bakery Tour') + '</p>' +
        '<h1 class="display pg-title">' + lines(p.title) + '</h1>' +
      '</div></header>' +
      '<section class="lb lb-tourspage"><div class="wrap">' +
        '<div id="toursViewBar">' + toursBarHtml() + '</div>' +
        '<div id="toursList">' + toursListHtml() + '</div>' +
      '</div></section>' +
    '</div>';
  }

  /* =========================================================
     3. #sec-calendar — Chapter 02 · 루티너 스타일 월간 기록 캘린더
     ========================================================= */
  var CAL_CATS = {
    cook: { label: '요리', color: '#E05A5A' },
    reading: { label: '독서', color: '#F2994A' },
    movie: { label: '영화', color: '#EAB308' },
    school: { label: '학교생활', color: '#34A853' },
    diary: { label: '일기', color: '#3B82F6' },
    birthday: { label: '생일', color: '#F06292' },
    timetree: { label: '한서율', color: '#B38BDC' }
  };
  var CAL_ORDER = ['cook', 'reading', 'movie', 'school', 'diary'];

  /* 가족이 직접 등록하는 일정 색상 칩 — 기본 하늘색 #5EA2D6 */
  var SCHED_DEFAULT_COLOR = '#5EA2D6';
  var SCHED_COLORS = [
    { key: 'sky', label: '하늘색', color: '#5EA2D6', legend: '일정' },
    { key: 'lavender', label: '연보라', color: '#B38BDC', legend: '일정·연보라' },
    { key: 'coral', label: '코랄·요리', color: '#E85D75', legend: '일정·코랄' },
    { key: 'gold', label: '골드', color: '#C59B57', legend: '일정·골드' },
    { key: 'mint', label: '민트', color: '#4BA392', legend: '일정·민트' }
  ];
  SCHED_COLORS.forEach(function (sc) { CAL_CATS['sched_' + sc.key] = { label: '일정', color: sc.color, sched: true }; });

  function schedColorMeta(color) {
    var c = String(color || '').toUpperCase();
    for (var i = 0; i < SCHED_COLORS.length; i++) if (SCHED_COLORS[i].color.toUpperCase() === c) return SCHED_COLORS[i];
    return SCHED_COLORS[0];
  }
  function schedEndKey(e) {
    var s = parseDateKey(e && e.entry_date);
    if (!s) return '';
    var end = parseDateKey(e && e.meta && e.meta.endDate);
    return (end && end >= s) ? end : s;
  }
  function schedColorOf(e) {
    return schedColorMeta(e && e.meta && e.meta.color).color;
  }
  function schedRangeLabel(startKey, endKey) {
    if (!startKey || !endKey || endKey === startKey) return '';
    var sk = krDateFromKey(startKey), ek = krDateFromKey(endKey);
    return sk.m + '/' + sk.day + '~' + (ek.y !== sk.y ? ek.y + '/' : '') + ek.m + '/' + ek.day;
  }

  /* 매년 양력 반복 가족 생일 — 월·일만 표기 (출생연도·나이 비공개) */
  function familyBirthdays() {
    var list = D.FAMILY_BIRTHDAYS || window.FAMILY_BIRTHDAYS || [];
    return Array.isArray(list) ? list : [];
  }

  /* 한서율 TimeTree 일정 — 가족 캘린더의 '한서율' 멤버 라벨 일정 (연보라 #B38BDC) */
  function familyTimetreeEvents() {
    var list = D.SEOYUL_TIMETREE_EVENTS || window.SEOYUL_TIMETREE_EVENTS || [];
    return Array.isArray(list) ? list : [];
  }

  function calEntryCategory(e) {
    if (!e) return null;
    if (e.section === 'works') return 'cook';
    if (e.section === 'journal') return 'cook';
    if (e.section === 'reading') return 'reading';
    if (e.section === 'movie') return 'movie';
    if (e.section === 'diary') return 'diary';
    if (e.section === 'school') {
      var sub = (e.meta && e.meta.sub) || '';
      if (sub === 'practice' || sub === 'contest' || sub === 'club') return 'cook';
      return 'school';
    }
    return null;
  }

  function calEntryTarget(e, cat) {
    if (e.section === 'works') return { page: 'home', scroll: 'sec-portfolio' };
    if (e.section === 'reading') return { page: 'library' };
    if (e.section === 'movie') return { page: 'movies' };
    if (e.section === 'diary') return { page: 'diary' };
    if (e.section === 'school' || e.section === 'journal') {
      var m = e.meta || {};
      return { page: 'school', sem: m.semester || '1-1', sub: (e.section === 'journal' ? 'practice' : (m.sub || 'goal')) };
    }
    return { page: 'home' };
  }

  function calendarMap() {
    var map = {};
    (FAMILY.entries || []).forEach(function (e) {
      var cat = calEntryCategory(e);
      if (!cat) return;
      var key = parseDateKey(e.entry_date);
      if (!key) return;
      var title = e.title || '기록';
      if (e.section === 'diary' && !e.title) title = '일기';
      (map[key] = map[key] || []).push({ cat: cat, title: title, target: calEntryTarget(e, cat), id: e.id });
    });
    /* 가족 생일 4건: 보여 주는 해의 앞뒤 해까지 생성해 주별·일별의 월 경계까지 커버 */
    var tt = todayKst();
    var baseY = viewState.calY || tt.y;
    [baseY - 1, baseY, baseY + 1].forEach(function (yy) {
      familyBirthdays().forEach(function (b, i) {
        var md = String((b && (b.md || b.date)) || '').trim();
        if (!/^\d{2}-\d{2}$/.test(md)) return;
        var key = yy + '-' + md;
        (map[key] = map[key] || []).push({
          cat: 'birthday', title: (b.label || '생일'),
          target: { page: 'home', scroll: 'sec-calendar' }, id: 'bday-' + key + '-' + i, isBirthday: true
        });
      });
    });
    /* 한서율 TimeTree 일정: date ~ endDate(하루면 같은 날)까지 펼쳐 표시 */
    familyTimetreeEvents().forEach(function (ev, i) {
      if (!ev) return;
      var startKey = parseDateKey(ev.date || ev.start || '');
      if (!startKey) return;
      var endKey = parseDateKey(ev.endDate || ev.end_date || ev.date || '');
      if (!endKey || endKey < startKey) endKey = startKey;
      var sp = startKey.split('-');
      for (var n = 0; n < 62; n++) {
        var dk = calKeyFromDate(new Date(+sp[0], +sp[1] - 1, +sp[2] + n));
        if (dk > endKey) break;
        (map[dk] = map[dk] || []).push({
          cat: 'timetree', title: ev.title || '일정',
          target: { page: 'home', scroll: 'sec-calendar' }, id: 'tt-' + dk + '-' + i,
          isTimetree: true, label: ev.label || CAL_CATS.timetree.label
        });
      }
    });
    /* 가족이 직접 등록한 일정: entry_date ~ meta.endDate(하루면 같은 날)까지 펼쳐 표시 */
    familyEntriesOf('schedule').forEach(function (e) {
      var startKey = parseDateKey(e.entry_date);
      if (!startKey) return;
      var endKey = schedEndKey(e);
      var sc = schedColorMeta(e.meta && e.meta.color);
      var rangeLabel = schedRangeLabel(startKey, endKey);
      var memo = String(e.body || '').trim();
      var sp = startKey.split('-');
      for (var n = 0; n < 367; n++) {
        var dk = calKeyFromDate(new Date(+sp[0], +sp[1] - 1, +sp[2] + n));
        if (dk > endKey) break;
        (map[dk] = map[dk] || []).push({
          cat: 'sched_' + sc.key, title: e.title || '일정',
          target: { page: 'home', scroll: 'sec-calendar' }, id: 'sched-' + e.id + '-' + dk,
          isSchedule: true, schedColor: sc.color, schedKey: sc.key, schedRange: rangeLabel, memo: memo
        });
      }
    });
    function calItemRank(it) {
      if (it.isBirthday) return 0;
      if (it.isTimetree) return 1;
      if (it.isSchedule) return 2;
      var i = CAL_ORDER.indexOf(it.cat);
      return i === -1 ? 99 : 3 + i;
    }
    Object.keys(map).forEach(function (k) {
      map[k].sort(function (a, b) {
        var ra = calItemRank(a), rb = calItemRank(b);
        if (ra !== rb) return ra - rb;
        if (a.isSchedule && b.isSchedule) return String(a.title).localeCompare(String(b.title));
        return 0;
      });
    });
    return map;
  }

  /* ── 캘린더 보기 전환 : 월별 · 주별(고정 달력 주차 일~토) · 일별(하루) ── */
  function calKeyOf(y, m, d) { return y + '-' + pad2(m) + '-' + pad2(d); }
  function calKeyFromDate(dt) { return calKeyOf(dt.getFullYear(), dt.getMonth() + 1, dt.getDate()); }
  function calMonthInfo(y, m) {
    var first = new Date(y, m - 1, 1).getDay();
    var days = new Date(y, m, 0).getDate();
    return { first: first, days: days, rows: Math.ceil((first + days) / 7) };
  }
  function calWeekStart(y, m, n) {
    var info = calMonthInfo(y, m);
    return new Date(y, m - 1, 1 - info.first + (n - 1) * 7);
  }
  function calCatsOf(items) {
    var cats = [];
    items.forEach(function (it) { if (cats.indexOf(it.cat) === -1) cats.push(it.cat); });
    return cats.slice(0, 5);
  }
  function calDotsHtml(cats) {
    return '<span class="cal-dots">' + cats.map(function (c) {
      if (c === 'birthday') return '<span class="cal-bday" aria-hidden="true">🎂</span>';
      if (c === 'timetree') return '<span class="cal-tt-dot" style="--c:' + CAL_CATS.timetree.color + '" aria-hidden="true"></span>';
      return '<i style="--c:' + CAL_CATS[c].color + '"></i>';
    }).join('') + '</span>';
  }
  function calEntryLiHtml(it) {
    if (it.isSchedule) {
      var scMeta = CAL_CATS[it.cat] || { color: it.schedColor || SCHED_DEFAULT_COLOR };
      return '<li><div class="cal-entry cal-entry--sched" style="--sc:' + scMeta.color + '">' +
        '<i class="cal-bullet" style="--c:' + scMeta.color + '"></i>' +
        (it.dateLabel ? '<span class="cal-entry-date">' + esc(it.dateLabel) + '</span>' : (it.schedRange ? '<span class="cal-entry-date">' + esc(it.schedRange) + '</span>' : '')) +
        '<span class="cal-entry-cat cal-entry-cat--sched">일정</span>' +
        '<span class="cal-entry-body"><span class="cal-entry-title">' + esc(it.title) + '</span>' +
          (it.memo ? '<span class="cal-entry-memo">' + esc(it.memo) + '</span>' : '') +
        '</span>' +
      '</div></li>';
    }
    if (it.isBirthday) {
      return '<li><div class="cal-entry cal-entry--bday">' +
        (it.dateLabel ? '<span class="cal-entry-date">' + esc(it.dateLabel) + '</span>' : '') +
        '<span class="cal-bday-mark" aria-hidden="true">🎂</span>' +
        '<span class="cal-entry-title">' + esc(it.title) + '</span>' +
        '<span class="cal-entry-cat cal-entry-cat--bday">생일</span>' +
      '</div></li>';
    }
    if (it.isTimetree) {
      return '<li><div class="cal-entry cal-entry--tt">' +
        (it.dateLabel ? '<span class="cal-entry-date">' + esc(it.dateLabel) + '</span>' : '') +
        '<i class="cal-bullet" style="--c:' + CAL_CATS.timetree.color + '"></i>' +
        '<span class="cal-entry-title">' + esc(it.title) + '</span>' +
        '<span class="cal-entry-cat cal-entry-cat--tt">' + esc(it.label || CAL_CATS.timetree.label) + '</span>' +
      '</div></li>';
    }
    return '<li><a class="cal-entry" href="#' + it.target.page + '" data-goto-page="' + it.target.page + '"' +
      (it.target.scroll ? ' data-scroll="' + it.target.scroll + '"' : '') +
      (it.target.sem ? ' data-sem="' + esc(it.target.sem) + '" data-sub="' + esc(it.target.sub) + '"' : '') + '>' +
      '<i class="cal-bullet" style="--c:' + CAL_CATS[it.cat].color + '"></i>' +
      (it.dateLabel ? '<span class="cal-entry-date">' + esc(it.dateLabel) + '</span>' : '') +
      '<span class="cal-entry-cat">' + CAL_CATS[it.cat].label + '</span>' +
      '<span class="cal-entry-title">' + esc(it.title) + '</span>' +
      '<span class="cal-go">보기 →</span></a></li>';
  }
  function calEntryListHtml(items) {
    return '<ul class="cal-detail-list">' + items.map(calEntryLiHtml).join('') + '</ul>';
  }
  function calSchedLegendHtml() {
    var used = [];
    familyEntriesOf('schedule').forEach(function (e) {
      if (!parseDateKey(e.entry_date)) return;
      var sc = schedColorMeta(e.meta && e.meta.color);
      if (used.indexOf(sc.key) === -1) used.push(sc.key);
    });
    return used.map(function (k) {
      var sc = schedColorMeta(SCHED_COLORS.filter(function (x) { return x.key === k; })[0].color);
      return '<li class="cal-legend-sched"><i style="--c:' + sc.color + '"></i>' + esc(sc.legend) + '</li>';
    }).join('');
  }
  function calLegendHtml() {
    var extra = familyTimetreeEvents().length
      ? '<li class="cal-legend-tt"><i style="--c:' + CAL_CATS.timetree.color + '"></i>' + CAL_CATS.timetree.label + '</li>'
      : '';
    return '<ul class="cal-legend" aria-label="색깔 안내">' + CAL_ORDER.map(function (k) {
      return '<li><i style="--c:' + CAL_CATS[k].color + '"></i>' + CAL_CATS[k].label + '</li>';
    }).join('') + extra + calSchedLegendHtml() + '</ul>';
  }
  function calTabsHtml() {
    var v = viewState.calView || 'month';
    var tabs = [{ k: 'month', l: '월별' }, { k: 'week', l: '주별' }, { k: 'day', l: '일별' }];
    return '<div class="cal-views" role="tablist" aria-label="캘린더 보기 전환">' + tabs.map(function (t) {
      var on = v === t.k;
      return '<button type="button" class="cal-view-tab' + (on ? ' is-active' : '') + '" role="tab" aria-selected="' + on + '" data-cal-view="' + t.k + '">' + t.l + '</button>';
    }).join('') + '</div>';
  }

  function calMonthHtml(t, map) {
    var y = viewState.calY, m = viewState.calM;
    var hasAny = Object.keys(map).some(function (k) { return map[k].some(function (it) { return !it.isBirthday && !it.isTimetree; }); });
    var first = new Date(y, m - 1, 1).getDay();
    var days = new Date(y, m, 0).getDate();
    var todayKey = calKeyOf(t.y, t.m, t.d);
    var cells = '';
    for (var i = 0; i < first; i++) cells += '<span class="cal-cell is-blank" aria-hidden="true"></span>';
    for (var d = 1; d <= days; d++) {
      var key = calKeyOf(y, m, d);
      var items = map[key] || [];
      var cats = calCatsOf(items);
      var cls = 'cal-cell cal-day' + (key === todayKey ? ' is-today' : '') + (key === viewState.calSel ? ' is-sel' : '') + (items.length ? ' has-rec' : '');
      cells += '<button type="button" class="' + cls + '" data-day="' + key + '" aria-label="' + (m + '월 ' + d + '일' + (items.length ? ', 기록 ' + items.length + '개' : '')) + '"' + (key === todayKey ? ' aria-current="date"' : '') + '>' +
        '<span class="cal-num">' + d + '</span>' +
        calDotsHtml(cats) +
      '</button>';
    }
    var tail = (7 - ((first + days) % 7)) % 7;
    for (var j = 0; j < tail; j++) cells += '<span class="cal-cell is-blank" aria-hidden="true"></span>';

    var detail = '';
    if (viewState.calSel && map[viewState.calSel] && map[viewState.calSel].length) {
      var sel = krDateFromKey(viewState.calSel);
      detail = '<div class="cal-detail" role="status">' +
        '<p class="cal-detail-date">' + sel.m + '월 ' + sel.day + '일 (' + sel.wd + ') 기록</p>' +
        calEntryListHtml(map[viewState.calSel]) + '</div>';
    }
    var hint = hasAny ? '' : '<p class="cal-hint">기록이 올라오면 날짜 아래 색깔 동그라미가 켜져요</p>';
    return '<div class="cal-head">' +
        '<button type="button" class="cal-nav" data-cal="prev" aria-label="이전 달">' + WC_ARROW_L + '</button>' +
        '<p class="cal-title"><span class="cal-year">' + y + '년</span> <b>' + m + '월</b></p>' +
        '<button type="button" class="cal-nav" data-cal="next" aria-label="다음 달">' + WC_ARROW_R + '</button>' +
      '</div>' +
      calLegendHtml() +
      '<div class="cal-wds" aria-hidden="true"><span class="is-sun">일</span><span>월</span><span>화</span><span>수</span><span>목</span><span>금</span><span class="is-sat">토</span></div>' +
      '<div class="cal-grid" role="group" aria-label="' + y + '년 ' + m + '월 기록 캘린더">' + cells + '</div>' +
      detail + hint;
  }

  function calWeekHtml(t, map) {
    var y = viewState.calY, m = viewState.calM;
    var info = calMonthInfo(y, m);
    if (!viewState.calWeek) {
      var baseKey = viewState.calDay || viewState.calSel;
      var bk = baseKey ? krDateFromKey(baseKey) : null;
      if (bk && bk.y === y && bk.m === m) viewState.calWeek = Math.floor((info.first + bk.day - 1) / 7) + 1;
      else if (y === t.y && m === t.m) viewState.calWeek = Math.floor((info.first + t.d - 1) / 7) + 1;
      else viewState.calWeek = 1;
    }
    var wk = Math.min(Math.max(1, viewState.calWeek), info.rows);
    viewState.calWeek = wk;
    var start = calWeekStart(y, m, wk);
    var todayKey = calKeyOf(t.y, t.m, t.d);
    var pick = viewState.calDay || todayKey;
    var cells = '';
    var weekItems = [];
    var firstKey = '', lastKey = '';
    for (var i = 0; i < 7; i++) {
      var dt = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
      var key = calKeyFromDate(dt);
      if (i === 0) firstKey = key;
      if (i === 6) lastKey = key;
      var items = map[key] || [];
      var cats = calCatsOf(items);
      var outMonth = dt.getMonth() + 1 !== m;
      cells += '<button type="button" class="cal-wcell cal-day' + (key === todayKey ? ' is-today' : '') + (key === pick ? ' is-sel' : '') + (outMonth ? ' is-out' : '') + '" data-cal-pick="' + key + '" aria-label="' + (dt.getMonth() + 1) + '월 ' + dt.getDate() + '일 ' + KR_WEEKDAYS[i] + (items.length ? ', 기록 ' + items.length + '개' : '') + '"' + (key === todayKey ? ' aria-current="date"' : '') + '>' +
        '<span class="cal-wcell-wd">' + KR_WEEKDAYS[i] + '</span>' +
        '<span class="cal-num">' + dt.getDate() + '</span>' +
        calDotsHtml(cats) +
      '</button>';
      items.forEach(function (it) {
        weekItems.push({ cat: it.cat, title: it.title, target: it.target, id: it.id, isBirthday: !!it.isBirthday, isTimetree: !!it.isTimetree, label: it.label, dateLabel: (dt.getMonth() + 1) + '/' + dt.getDate(), isSchedule: !!it.isSchedule, schedColor: it.schedColor || '', schedRange: it.isSchedule ? '' : (it.schedRange || ''), memo: it.memo || '' });
      });
    }
    var chipHtml = '';
    for (var n = 1; n <= info.rows; n++) {
      var on = n === wk;
      chipHtml += '<button type="button" class="cal-wchip' + (on ? ' is-active' : '') + '" data-cal-week="' + n + '" aria-pressed="' + on + '">' + n + '주</button>';
    }
    var sk = krDateFromKey(firstKey), ek = krDateFromKey(lastKey);
    var range = sk.m + '월 ' + sk.day + '일 (' + sk.wd + ') ~ ' + ek.m + '월 ' + ek.day + '일 (' + ek.wd + ')';
    var detail = '<div class="cal-detail" role="status">' +
      '<p class="cal-detail-date">' + esc(range) + (weekItems.length ? ' 기록 · ' + weekItems.length + '개' : '') + '</p>' +
      (weekItems.length ? calEntryListHtml(weekItems) : '<p class="cal-empty">이 주에는 아직 기록이 없어요</p>') +
    '</div>';
    return '<div class="cal-head">' +
        '<button type="button" class="cal-nav" data-cal="prev" aria-label="이전 주">' + WC_ARROW_L + '</button>' +
        '<p class="cal-title"><span class="cal-year">' + y + '년</span> <b>' + m + '월 · ' + wk + '주</b></p>' +
        '<button type="button" class="cal-nav" data-cal="next" aria-label="다음 주">' + WC_ARROW_R + '</button>' +
      '</div>' +
      '<div class="cal-weekchips" role="group" aria-label="주차 선택">' + chipHtml + '</div>' +
      '<div class="cal-weekstrip" role="group" aria-label="' + y + '년 ' + m + '월 ' + wk + '주 7일">' + cells + '</div>' +
      detail;
  }

  function calDayHtml(t, map) {
    var todayKey = calKeyOf(t.y, t.m, t.d);
    var key = viewState.calDay || viewState.calSel || todayKey;
    var k = krDateFromKey(key);
    var items = map[key] || [];
    return '<div class="cal-daynav-row">' +
        '<button type="button" class="cal-daynav" data-cal="prev-day">' + WC_ARROW_L + '<span>전날</span></button>' +
        '<p class="cal-title cal-title--day"><span class="cal-year">' + k.y + '년</span> <b>' + k.m + '월 ' + k.day + '일 (' + k.wd + ')</b></p>' +
        '<button type="button" class="cal-daynav" data-cal="next-day"><span>다음날</span>' + WC_ARROW_R + '</button>' +
      '</div>' +
      calLegendHtml() +
      '<div class="cal-detail cal-detail--day" role="status">' +
        '<p class="cal-detail-date">' + k.m + '월 ' + k.day + '일 (' + k.wd + ') 기록' + (items.length ? ' · ' + items.length + '개' : '') + '</p>' +
        (items.length ? calEntryListHtml(items) : '<p class="cal-empty">이 날에는 아직 기록이 없어요</p>') +
      '</div>';
  }

  function calendarHtml() {
    var t = todayKst();
    if (!viewState.calY) { viewState.calY = t.y; viewState.calM = t.m; }
    var map = calendarMap();
    var v = viewState.calView || 'month';
    var inner = v === 'week' ? calWeekHtml(t, map) : (v === 'day' ? calDayHtml(t, map) : calMonthHtml(t, map));
    return '<div class="cal-card cal-card--' + v + '">' + calTabsHtml() + inner + '</div>';
  }

  function calendarSection() {
    return '<section class="lb lb-cal" id="sec-calendar" aria-labelledby="calTitle">' +
      '<div class="wrap">' +
        '<div class="lb-wide-head">' +
          chapterLine('Chapter 02', 'Routine Calendar') +
          '<h2 class="display lb-title" id="calTitle">' + lines(['한 달의 기록', '캘린더']) + '</h2>' +
        '</div>' +
        '<div id="calendarSlot">' + calendarHtml() + '</div>' +
      '</div>' +
    '</section>';
  }

  /* =========================================================
     7. 페이지 조립 — 홈(한 흐름) · 학교생활 · 내 서재 · 영화 · 일기
     ========================================================= */
  function homePageHtml() {
    return '<div class="page-view" id="page-home" data-page="home">' +
      coverSection() +
      aboutSection() +
      calendarSection() +
      portfolioSection() +
      schoolGallerySection() +
      homeLibrarySection() +
      homeToursSection() +
    '</div>';
  }

  /* =========================================================
     9. #sec-journal — (레거시) 실습일지 데이터 함수는 보존
     ========================================================= */

  /* =========================================================
     4. #sec-journal — Chapter 03 · 실습일지
     ========================================================= */
  function journalSection() {
    var p = D.journal;
    var entries = p.entries || [];
    var body = entries.length
      ? journalTimeline(entries)
      : emptyState(p.emptyTitle, p.emptyDesc, 'whisk');
    var flow = D.home.waiting.flow.map(function (s, i) {
      return (i ? '<li class="lb-flow-arrow" aria-hidden="true">&rarr;</li>' : '') +
        '<li class="lb-flow-step"><span class="lb-flow-no">' + pad2(i + 1) + '</span><span class="lb-flow-name">' + s + '</span></li>';
    }).join('');
    return '<section class="lb lb-journal" id="sec-journal" aria-labelledby="journalTitle">' +
      '<div class="wrap">' +
        '<div class="lb-wide-head">' +
          chapterLine('Chapter 03', 'Baking Journal') +
          '<h2 class="display lb-title" id="journalTitle">' + lines(p.title) + '</h2>' +
          '<p class="lb-lead">' + p.lead + '</p>' +
        '</div>' +
        body +
        '<div class="family-entries" id="journalFamilySlot"></div>' +
        '<div class="lb-flow-block">' +
          '<p class="lb-flow-eyebrow">A record, step by step</p>' +
          '<p class="lb-flow-title">기록의 순서</p>' +
          '<ol class="lb-flow">' + flow + '</ol>' +
        '</div>' +
      '</div>' +
    '</section>';
  }

  /* =========================================================
     5. #sec-reading — Chapter 04 · 독서 기록
     ========================================================= */
  function readingSection() {
    var p = D.reading;
    return '<section class="lb lb-reading" id="sec-reading" aria-labelledby="readingTitle">' +
      '<div class="wrap">' +
        '<div class="lb-split">' +
          '<div class="lb-split-copy">' +
            chapterLine('Chapter 04', 'Reading Notes') +
            '<h2 class="display lb-title" id="readingTitle">' + lines(p.title) + '</h2>' +
            '<p class="lb-lead">' + plainLead(p.lead) + '</p>' +
          '</div>' +
          '<div class="lb-split-body">' +
            '<p class="lb-mini-label">' + p.homeLabel + '</p>' +
            '<div id="readingShelfSlot">' + readingShelf() + '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</section>';
  }

  /* =========================================================
     6. #sec-bakery — Chapter 05 · 베이커리 탐방
     ========================================================= */
  function bakerySection() {
    var p = D.bakery;
    return '<section class="lb lb-bakery" id="sec-bakery" aria-labelledby="bakeryTitle">' +
      '<div class="wrap">' +
        '<div class="lb-wide-head">' +
          chapterLine('Chapter 05', 'Bakery Tour') +
          '<h2 class="display lb-title" id="bakeryTitle">' + lines(p.title) + '</h2>' +
          '<p class="lb-lead">' + plainLead(p.lead) + '</p>' +
        '</div>' +
        '<p class="lb-mini-label">' + p.homeLabel + '</p>' +
        '<div id="bakerySlot">' + bakeryNotes() + '</div>' +
      '</div>' +
    '</section>';
  }

  /* =========================================================
     7. #sec-cheers — Chapter 07 · 응원 방명록 To. 서율
     ========================================================= */
  var CHEERS = {
    api: 'https://gvnbfvzuzkckostorusn.supabase.co/rest/v1',
    key: 'sb_publishable_jc_KTTHEcS_OFJ_KTbOsqg_2dHomqw3',
    stickers: ['💛', '🍰', '🎉', '🌸', '👏', '🍓'],
    stickerNames: ['하트', '케이크', '축하', '꽃', '박수', '딸기'],
    errors: {
      invalid_author_name: '이름을 1~20자로 적어 주세요.',
      invalid_relation: '관계를 1~20자로 적어 주세요.',
      invalid_message: '응원 메시지를 2~300자로 적어 주세요.',
      invalid_sticker: '스티커를 골라 주세요.',
      invalid_pin_format: '비밀번호는 4~12자로 정해 주세요.',
      invalid_pin: '비밀번호가 맞지 않아요',
      not_found: '응원 글을 찾을 수 없어요'
    }
  };

  var cheersState = { items: [], loaded: false, loading: false, error: null };

  function cheerHeaders() {
    return {
      'apikey': CHEERS.key,
      'Authorization': 'Bearer ' + CHEERS.key,
      'Content-Type': 'application/json'
    };
  }

  function cheerRequest(path, options) {
    return fetch(CHEERS.api + path, options).then(function (res) {
      return res.text().then(function (txt) {
        var data = null;
        try { data = txt ? JSON.parse(txt) : null; } catch (e) { data = null; }
        if (!res.ok) {
          var code = (data && (data.message || data.error_description || data.msg || data.error)) || ('http_' + res.status);
          var err = new Error(String(code));
          err.code = String(code);
          err.status = res.status;
          throw err;
        }
        return data;
      });
    });
  }

  function fetchCheers() {
    return cheerRequest('/seoyul_cheers?select=id,author_name,relation,message,sticker,created_at,updated_at&order=created_at.desc', {
      method: 'GET', headers: cheerHeaders(), cache: 'no-store'
    });
  }

  function createCheer(payload) {
    return cheerRequest('/rpc/create_seoyul_cheer', {
      method: 'POST', headers: cheerHeaders(), body: JSON.stringify(payload)
    });
  }

  function updateCheer(payload) {
    return cheerRequest('/rpc/update_seoyul_cheer', {
      method: 'POST', headers: cheerHeaders(), body: JSON.stringify(payload)
    });
  }

  function mapCheerError(err) {
    var code = err && err.code ? String(err.code) : '';
    if (CHEERS.errors[code]) return CHEERS.errors[code];
    return '잠시 문제가 생겼어요. 조금 뒤에 다시 시도해 주세요.';
  }

  function formatCheerDate(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    try {
      var parts = new Intl.DateTimeFormat('ko-KR', { timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(d);
      var y = '', m = '', dd = '';
      parts.forEach(function (p) {
        if (p.type === 'year') y = p.value;
        if (p.type === 'month') m = p.value;
        if (p.type === 'day') dd = p.value;
      });
      return y + '.' + m + '.' + dd;
    } catch (e) {
      return '';
    }
  }

  function isEdited(item) {
    if (!item.updated_at || !item.created_at) return false;
    var a = new Date(item.updated_at).getTime();
    var b = new Date(item.created_at).getTime();
    if (isNaN(a) || isNaN(b)) return false;
    return Math.abs(a - b) > 1500;
  }

  function stickerRowHtml(name, selected) {
    return CHEERS.stickers.map(function (s, i) {
      return '<label class="sticker-option">' +
        '<input type="radio" name="' + name + '" value="' + s + '"' + (s === selected ? ' checked' : '') + '>' +
        '<span class="sticker-face" aria-hidden="true">' + s + '</span>' +
        '<span class="sr-only">' + CHEERS.stickerNames[i] + '</span>' +
      '</label>';
    }).join('');
  }

  /* 홈에서 빠진 응원 방명록은 전용 페이지(#cheers, 상단 탭 '방명록')로 분리 */
  function cheersPageHtml() {
    return '<div class="page-view" id="page-cheers" data-page="cheers" hidden>' +
      '<header class="pg-head"><div class="wrap">' +
        '<p class="pg-eyebrow">Cheers for Seoyul</p>' +
        '<h1 class="display pg-title" id="cheersTitle"><span>To. 서율</span></h1>' +
      '</div></header>' +
      '<section class="lb lb-cheers lb-cheerspage" id="sec-cheers" aria-labelledby="cheersTitle">' +
        '<div class="wrap">' +
          cheersLayoutHtml() +
        '</div>' +
      '</section>' +
    '</div>';
  }

  function cheersLayoutHtml() {
    return '<div class="cheers-layout">' +
          '<form class="cheers-form" id="cheersForm" novalidate>' +
            '<h3 class="sr-only">응원 한 마디 남기기</h3>' +
            '<div class="cheer-pair">' +
              '<div class="cheer-field">' +
                '<input id="cheerName" name="author_name" type="text" maxlength="20" autocomplete="name" placeholder="이름 (예: 할머니)" aria-label="이름" required>' +
              '</div>' +
              '<div class="cheer-field">' +
                '<input id="cheerRelation" name="relation" type="text" maxlength="20" placeholder="관계 (예: 엄마/이모)" aria-label="관계" required>' +
              '</div>' +
            '</div>' +
            '<fieldset class="cheer-field cheer-stickers">' +
              '<legend class="sr-only">스티커</legend>' +
              '<div class="sticker-row">' + stickerRowHtml('cheerSticker', '💛') + '</div>' +
            '</fieldset>' +
            '<div class="cheer-field cheer-message-field">' +
              '<textarea id="cheerMessage" name="message" rows="2" maxlength="300" placeholder="서율아, 늘 응원해!" aria-label="응원 메시지" required></textarea>' +
              '<p class="cheer-counter"><span id="cheerCounter">0</span> / 300</p>' +
            '</div>' +
            '<p class="cheers-error" id="cheersFormError" role="alert"></p>' +
            '<div class="cheers-submit-row">' +
              '<div class="cheer-field cheer-pin-field">' +
                '<input id="cheerPin" name="pin" type="password" inputmode="numeric" maxlength="12" autocomplete="new-password" placeholder="비밀번호 4자리+" aria-label="수정용 비밀번호 (4자리 이상)" required>' +
              '</div>' +
              '<button class="btn btn-primary cheers-submit" id="cheersSubmit" type="submit">응원 남기기</button>' +
            '</div>' +
          '</form>' +
          '<div class="cheers-list-wrap">' +
            '<div class="cheers-list-top">' +
              '<p class="lb-mini-label">남겨 주신 응원</p>' +
              '<p class="cheers-count" id="cheersCount" aria-live="polite"></p>' +
            '</div>' +
            '<p class="cheers-status" id="cheersStatus" role="status" aria-live="polite"></p>' +
            '<div class="cheers-list" id="cheersList" aria-busy="true"></div>' +
          '</div>' +
        '</div>';
  }

  function setCheersStatus(text) {
    var el = document.getElementById('cheersStatus');
    if (!el) return;
    el.textContent = text || '';
    el.classList.toggle('is-ok', !!text);
  }

  function setFormError(id, msg) {
    var el = document.getElementById(id);
    if (el) el.textContent = msg || '';
  }

  function selectedRadioValue(form, name) {
    var checked = form.querySelector('input[name="' + name + '"]:checked');
    return checked ? checked.value : '';
  }

  function buildEditForm(item) {
    var form = document.createElement('form');
    form.className = 'cheer-edit';
    form.noValidate = true;

    var msgField = document.createElement('div');
    msgField.className = 'cheer-field';
    var msgLabel = document.createElement('label');
    msgLabel.textContent = '응원 메시지';
    var msgId = 'cheerEditMsg-' + item.id;
    msgLabel.setAttribute('for', msgId);
    var msgArea = document.createElement('textarea');
    msgArea.id = msgId;
    msgArea.rows = 3;
    msgArea.maxLength = 300;
    msgArea.value = item.message || '';
    msgField.appendChild(msgLabel);
    msgField.appendChild(msgArea);

    var stickerField = document.createElement('fieldset');
    stickerField.className = 'cheer-field cheer-stickers';
    var legend = document.createElement('legend');
    legend.textContent = '스티커';
    var row = document.createElement('div');
    row.className = 'sticker-row';
    var radioName = 'cheerEditSticker-' + item.id;
    CHEERS.stickers.forEach(function (s, i) {
      var label = document.createElement('label');
      label.className = 'sticker-option';
      var input = document.createElement('input');
      input.type = 'radio';
      input.name = radioName;
      input.value = s;
      if (s === (item.sticker || '💛')) input.checked = true;
      var face = document.createElement('span');
      face.className = 'sticker-face';
      face.setAttribute('aria-hidden', 'true');
      face.textContent = s;
      var sr = document.createElement('span');
      sr.className = 'sr-only';
      sr.textContent = CHEERS.stickerNames[i];
      label.appendChild(input);
      label.appendChild(face);
      label.appendChild(sr);
      row.appendChild(label);
    });
    stickerField.appendChild(legend);
    stickerField.appendChild(row);

    var pinField = document.createElement('div');
    pinField.className = 'cheer-field';
    var pinId = 'cheerEditPin-' + item.id;
    var pinLabel = document.createElement('label');
    pinLabel.setAttribute('for', pinId);
    pinLabel.textContent = '수정용 비밀번호';
    var pinInput = document.createElement('input');
    pinInput.id = pinId;
    pinInput.type = 'password';
    pinInput.inputMode = 'numeric';
    pinInput.maxLength = 12;
    pinInput.autocomplete = 'off';
    pinInput.placeholder = '작성할 때 정한 비밀번호';
    pinField.appendChild(pinLabel);
    pinField.appendChild(pinInput);

    var error = document.createElement('p');
    error.className = 'cheers-error';
    error.setAttribute('role', 'alert');

    var actions = document.createElement('div');
    actions.className = 'cheer-edit-actions';
    var saveBtn = document.createElement('button');
    saveBtn.type = 'submit';
    saveBtn.className = 'btn btn-primary';
    saveBtn.textContent = '저장';
    var cancelBtn = document.createElement('button');
    cancelBtn.type = 'button';
    cancelBtn.className = 'btn btn-ghost';
    cancelBtn.textContent = '취소';
    actions.appendChild(saveBtn);
    actions.appendChild(cancelBtn);

    form.appendChild(msgField);
    form.appendChild(stickerField);
    form.appendChild(pinField);
    form.appendChild(error);
    form.appendChild(actions);

    cancelBtn.addEventListener('click', function () {
      var card = form.closest('.cheer-card');
      var editBtn = card ? card.querySelector('.cheer-edit-btn') : null;
      form.hidden = true;
      error.textContent = '';
      if (editBtn) {
        editBtn.setAttribute('aria-expanded', 'false');
        editBtn.textContent = '수정';
      }
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var message = msgArea.value.trim();
      var pin = pinInput.value.trim();
      var sticker = selectedRadioValue(form, radioName) || item.sticker || '💛';
      if (message.length < 2) { error.textContent = '응원 메시지를 2자 이상 적어 주세요.'; msgArea.focus(); return; }
      if (message.length > 300) { error.textContent = '응원 메시지는 300자까지 쓸 수 있어요.'; msgArea.focus(); return; }
      if (pin.length < 4 || pin.length > 12) { error.textContent = '비밀번호는 4자리 이상 12자 이하로 입력해 주세요.'; pinInput.focus(); return; }
      error.textContent = '';
      saveBtn.disabled = true;
      saveBtn.textContent = '저장 중…';
      updateCheer({ p_id: item.id, p_pin: pin, p_message: message, p_sticker: sticker })
        .then(function () {
          setCheersStatus('응원 글이 수정되었어요!');
          return reloadCheers();
        })
        .catch(function (err) {
          error.textContent = mapCheerError(err);
        })
        .then(function () {
          saveBtn.disabled = false;
          saveBtn.textContent = '저장';
        });
    });

    return form;
  }

  function buildCheerCard(item) {
    var card = document.createElement('article');
    card.className = 'cheer-card';
    card.setAttribute('data-id', item.id || '');

    var top = document.createElement('div');
    top.className = 'cheer-card-top';

    var sticker = document.createElement('span');
    sticker.className = 'cheer-sticker';
    sticker.setAttribute('aria-hidden', 'true');
    sticker.textContent = item.sticker || '💛';

    var meta = document.createElement('div');
    meta.className = 'cheer-meta';
    var author = document.createElement('span');
    author.className = 'cheer-author';
    author.textContent = item.author_name || '';
    var authorText = (item.author_name || '').trim();
    var relationText = (item.relation || '').trim();
    meta.appendChild(author);
    if (relationText && relationText !== authorText) {
      var relation = document.createElement('span');
      relation.className = 'cheer-relation';
      relation.textContent = relationText;
      meta.appendChild(relation);
    }

    var date = document.createElement('time');
    date.className = 'cheer-date';
    if (item.created_at) date.setAttribute('datetime', item.created_at);
    date.textContent = formatCheerDate(item.created_at);

    top.appendChild(sticker);
    top.appendChild(meta);
    top.appendChild(date);

    var msg = document.createElement('p');
    msg.className = 'cheer-message';
    msg.textContent = item.message || '';

    var foot = document.createElement('div');
    foot.className = 'cheer-card-foot';
    if (isEdited(item)) {
      var edited = document.createElement('span');
      edited.className = 'cheer-edited';
      edited.textContent = '수정됨';
      foot.appendChild(edited);
    }
    var editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'cheer-edit-btn';
    editBtn.textContent = '수정';
    editBtn.setAttribute('aria-expanded', 'false');
    foot.appendChild(editBtn);

    var editForm = buildEditForm(item);
    editForm.hidden = true;

    editBtn.addEventListener('click', function () {
      var willOpen = editForm.hidden;
      editForm.hidden = !willOpen;
      editBtn.setAttribute('aria-expanded', String(willOpen));
      editBtn.textContent = willOpen ? '닫기' : '수정';
      if (willOpen) {
        var area = editForm.querySelector('textarea');
        if (area) area.focus();
      }
    });

    card.appendChild(top);
    card.appendChild(msg);
    card.appendChild(foot);
    card.appendChild(editForm);
    return card;
  }

  function renderCheersList() {
    var list = document.getElementById('cheersList');
    if (!list) return;
    var count = document.getElementById('cheersCount');
    var items = cheersState.items || [];
    list.setAttribute('aria-busy', String(!!cheersState.loading));
    list.textContent = '';

    if (count) {
      count.textContent = items.length ? '지금까지 ' + items.length + '개의 응원' : '';
    }

    if (!cheersState.loaded && cheersState.loading) {
      var loading = document.createElement('p');
      loading.className = 'cheers-loading';
      loading.textContent = '응원을 불러오는 중…';
      list.appendChild(loading);
      return;
    }

    if (cheersState.error && !items.length) {
      var box = document.createElement('div');
      box.className = 'cheers-error-box';
      var p = document.createElement('p');
      p.textContent = '응원을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.';
      var retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'btn btn-ghost';
      retry.textContent = '다시 불러오기';
      retry.addEventListener('click', function () { reloadCheers(); });
      box.appendChild(p);
      box.appendChild(retry);
      list.appendChild(box);
      return;
    }

    if (!items.length) {
      var empty = document.createElement('div');
      empty.className = 'cheers-empty';
      var art = document.createElement('div');
      art.innerHTML = emptyArt('heart');
      empty.appendChild(art.firstChild);
      var text = document.createElement('p');
      text.className = 'cheers-empty-text';
      text.textContent = '할머니·할아버지, 가족들의 첫 번째 응원을 기다리고 있어요.';
      empty.appendChild(text);
      list.appendChild(empty);
      return;
    }

    items.forEach(function (item) {
      list.appendChild(buildCheerCard(item));
    });
  }

  function reloadCheers() {
    cheersState.loading = true;
    renderCheersList();
    return fetchCheers()
      .then(function (rows) {
        cheersState.items = Array.isArray(rows) ? rows : [];
        cheersState.loaded = true;
        cheersState.loading = false;
        cheersState.error = null;
        renderCheersList();
      })
      .catch(function (err) {
        cheersState.loading = false;
        cheersState.loaded = true;
        cheersState.error = err;
        renderCheersList();
      });
  }

  function validateCheerForm(v) {
    if (!v.name) return { field: 'cheerName', msg: '이름을 적어 주세요.' };
    if (v.name.length > 20) return { field: 'cheerName', msg: '이름은 20자까지 쓸 수 있어요.' };
    if (!v.relation) return { field: 'cheerRelation', msg: '관계를 적어 주세요. (예: 외할머니, 할아버지, 엄마)' };
    if (v.relation.length > 20) return { field: 'cheerRelation', msg: '관계는 20자까지 쓸 수 있어요.' };
    if (v.message.length < 2) return { field: 'cheerMessage', msg: '응원 메시지를 2자 이상 적어 주세요.' };
    if (v.message.length > 300) return { field: 'cheerMessage', msg: '응원 메시지는 300자까지 쓸 수 있어요.' };
    if (CHEERS.stickers.indexOf(v.sticker) === -1) return { field: null, msg: '스티커를 골라 주세요.' };
    if (v.pin.length < 4 || v.pin.length > 12) return { field: 'cheerPin', msg: '수정용 비밀번호는 4자리 이상 12자 이하로 정해 주세요.' };
    return null;
  }

  function initCheers() {
    var form = document.getElementById('cheersForm');
    if (!form) return;
    var nameInput = document.getElementById('cheerName');
    var relationInput = document.getElementById('cheerRelation');
    var messageInput = document.getElementById('cheerMessage');
    var pinInput = document.getElementById('cheerPin');
    var counter = document.getElementById('cheerCounter');
    var submitBtn = document.getElementById('cheersSubmit');

    function updateCounter() {
      if (counter) counter.textContent = String((messageInput.value || '').length);
    }
    messageInput.addEventListener('input', updateCounter);
    updateCounter();

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = {
        name: (nameInput.value || '').trim(),
        relation: (relationInput.value || '').trim(),
        message: (messageInput.value || '').trim(),
        sticker: selectedRadioValue(form, 'cheerSticker') || '💛',
        pin: (pinInput.value || '').trim()
      };
      var invalid = validateCheerForm(v);
      if (invalid) {
        setFormError('cheersFormError', invalid.msg);
        var focusEl = invalid.field ? document.getElementById(invalid.field) : null;
        if (focusEl) focusEl.focus();
        return;
      }
      setFormError('cheersFormError', '');
      setCheersStatus('');
      submitBtn.disabled = true;
      submitBtn.textContent = '전하는 중…';
      createCheer({
        p_author_name: v.name,
        p_relation: v.relation,
        p_message: v.message,
        p_sticker: v.sticker,
        p_pin: v.pin
      })
        .then(function () {
          form.reset();
          updateCounter();
          setFormError('cheersFormError', '');
          setCheersStatus('서율이에게 응원이 전해졌어요!');
          return reloadCheers();
        })
        .catch(function (err) {
          setFormError('cheersFormError', mapCheerError(err));
        })
        .then(function () {
          submitBtn.disabled = false;
          submitBtn.textContent = '응원 남기기';
        });
    });

    reloadCheers();
  }

  /* =========================================================
     8. #sec-schools — Chapter 07 · 대학·유학 탐색 12곳
     ========================================================= */
  function schoolsDirectoryHtml() {
    var p = D.schools;
    var list = schoolList();
    var c = schoolCounts();
    var chips = [
      { key: 'all', label: '전체 ' + c.total },
      { key: 'domestic', label: '국내 ' + c.domestic },
      { key: 'overseas', label: '해외 ' + c.overseas }
    ].map(function (f, i) {
      return '<button type="button" class="filter-chip' + (i === 0 ? ' is-active' : '') + '" data-region="' + f.key + '" aria-pressed="' + (i === 0) + '">' + f.label + '</button>';
    }).join('');
    return list.length
      ? '<div class="school-bar">' +
          '<div class="filter-bar school-filters" id="schoolFilters" role="group" aria-label="국내·해외 학교 필터">' + chips + '</div>' +
          '<p class="school-updated">공식 홈페이지 확인 · ' + esc((p.official && p.official.updated) || '') + '</p>' +
        '</div>' +
        '<div class="school-grid" id="schoolGrid">' + schoolCardsHtml('all') + '</div>' +
        ((p.official && p.official.note) ? '<p class="school-footnote">' + escBr(p.official.note) + '</p>' : '')
      : emptyState(p.emptyTitle, p.emptyDesc, 'cap');
  }

  /* 대학 전용 페이지 (#schools) — 12곳 접힘 없이 전부 펼침 + 비교 가이드 하단 */
  function schoolsPageHtml() {
    var p = D.schools;
    return '<div class="page-view" id="page-schools" data-page="schools" hidden>' +
      '<header class="pg-head"><div class="wrap">' +
        '<p class="pg-eyebrow">' + esc(p.eyebrow || 'Career & Schools') + '</p>' +
        '<h1 class="display pg-title">' + lines(p.title) + '</h1>' +
      '</div></header>' +
      '<section class="lb lb-schools lb-schoolpage">' +
        '<div class="wrap">' +
          schoolsDirectoryHtml() +
          formGuide(p.formTitle, p.form) +
        '</div>' +
      '</section>' +
    '</div>';
  }

  /* =========================================================
     v3 — 기록 5개 탭(학교 · 서재 · 영화 · 일기 · 탐방) 3가지 보기 방식 전환
     · 네이버 블로그처럼 건수 줄 우측 끝 아이콘 3개 (바둑판 · 목록 · 큰 카드)
     · localStorage 'seoyul_view_mode_v2' — 탭별 JSON { school, library, movies, diary, tours }
       기본: 학교·탐방 = list(목록형 ☰), 서재·영화 = card(큰 카드형 ▤), 일기 = grid(바둑판 ⊞) · 페이지를 옮겨도 유지
     · grid 타일 · list 줄 · card 를 누르면 상세 모달(#viewModal)이 열린다
     ========================================================= */
  var VIEW_MODES = ['grid', 'list', 'card'];
  var VIEW_MODE_KEY = 'seoyul_view_mode_v2';
  var VIEW_MODE_DEFAULTS = { school: 'list', library: 'card', movies: 'card', diary: 'grid', tours: 'list' };
  var VIEW_MODE_LABEL = { grid: '바둑판 보기', list: '목록 보기', card: '큰 카드 보기' };
  var VIEW_ITEMS = {};
  var vmLastFocus = null;

  function readViewModes() {
    var stored = null;
    try {
      var raw = window.localStorage.getItem(VIEW_MODE_KEY);
      if (raw) {
        try { stored = JSON.parse(raw); } catch (e) { stored = null; }
        if (!stored || typeof stored !== 'object' || Array.isArray(stored)) stored = null;
      }
    } catch (e) { stored = null; }
    var next = {};
    Object.keys(VIEW_MODE_DEFAULTS).forEach(function (k) {
      var v = stored && stored[k];
      next[k] = (v && VIEW_MODES.indexOf(v) !== -1) ? v : VIEW_MODE_DEFAULTS[k];
    });
    try { window.localStorage.setItem(VIEW_MODE_KEY, JSON.stringify(next)); } catch (e) { /* 저장소를 못 쓰는 환경이면 기본값 */ }
    return next;
  }
  function viewModeOf(section) {
    return viewModes[section] || VIEW_MODE_DEFAULTS[section] || 'list';
  }
  function saveViewModes() {
    try { window.localStorage.setItem(VIEW_MODE_KEY, JSON.stringify(viewModes)); } catch (e) { /* noop */ }
  }
  var viewModes = readViewModes();

  var VM_ICONS = {
    grid: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="8" height="8" rx="1.8"/><rect x="13" y="3" width="8" height="8" rx="1.8"/><rect x="3" y="13" width="8" height="8" rx="1.8"/><rect x="13" y="13" width="8" height="8" rx="1.8"/></svg>',
    list: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="6.2" height="4.4" rx="1.3"/><rect x="11.6" y="5.3" width="9.4" height="2.6" rx="1.3"/><rect x="3" y="9.8" width="6.2" height="4.4" rx="1.3"/><rect x="11.6" y="11.1" width="9.4" height="2.6" rx="1.3"/><rect x="3" y="15.6" width="6.2" height="4.4" rx="1.3"/><rect x="11.6" y="16.9" width="9.4" height="2.6" rx="1.3"/></svg>',
    card: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="7.1" rx="1.8"/><rect x="3" y="12.9" width="18" height="7.1" rx="1.8"/></svg>'
  };

  function vmKey(section, id) { return section + ':' + (id || ''); }

  function vmBarHtml(section, label) {
    var btns = VIEW_MODES.map(function (m) {
      var on = m === viewModeOf(section);
      return '<button type="button" class="vm-btn' + (on ? ' is-active' : '') + '" data-view-mode="' + m + '" aria-pressed="' + on + '" aria-label="' + VIEW_MODE_LABEL[m] + '" title="' + VIEW_MODE_LABEL[m] + '">' + VM_ICONS[m] + '</button>';
    }).join('');
    return '<div class="vm-bar" data-vm-bar="' + section + '">' +
      '<p class="vm-bar-label">' + esc(label) + '</p>' +
      '<div class="vm-switch" role="group" aria-label="보기 방식">' + btns + '</div>' +
    '</div>';
  }

  function vmTone(item) {
    var s = String(item.id || item.title || '');
    var n = 0;
    for (var i = 0; i < s.length; i++) n = (n * 31 + s.charCodeAt(i)) % 9973;
    return n % 3;
  }

  function vmChipsHtml(item, cls) {
    return (item.tags || []).map(function (t) {
      return '<span class="' + (cls || 'vm-chip') + (t === item.sem ? ' vm-chip--sem' : '') + '">' + esc(t) + '</span>';
    }).join('');
  }

  function vmDateText(item) { return item.dateLabel || item.date || ''; }

  function vmTitleHtml(item) {
    return esc(item.title) + (item.year ? ' <span class="mv-year">(' + esc(item.year) + ')</span>' : '');
  }

  function vmPlaceholderHtml(item, cls) {
    var date = vmDateText(item);
    return '<span class="vm-ph ' + cls + ' vm-tone-' + vmTone(item) + '">' +
      '<span class="vm-ph-glyph" aria-hidden="true">' + icon(item.icon || 'sparkle') + '</span>' +
      '<span class="vm-ph-title">' + esc(item.title) + '</span>' +
      (date ? '<span class="vm-ph-date">' + esc(date) + '</span>' : '') +
    '</span>';
  }

  function vmGridTileHtml(section, item) {
    var key = vmKey(section, item.id);
    var media = item.img
      ? '<img src="' + esc(item.img) + '" alt="' + esc(item.alt || item.title) + '" loading="lazy">'
      : vmPlaceholderHtml(item, 'vm-tile-ph');
    return '<button type="button" class="vm-tile' + (item.isExample ? ' is-example' : '') + '" data-vm-open="' + esc(key) + '" aria-label="' + esc(item.title + ' 자세히 보기') + '">' +
      media +
      (item.isExample ? '<span class="vm-tile-badge ex-badge">예시</span>' : '') +
    '</button>';
  }

  function vmListRowHtml(section, item) {
    var key = vmKey(section, item.id);
    var date = vmDateText(item);
    var thumb = item.img
      ? '<img src="' + esc(item.img) + '" alt="' + esc(item.alt || item.title) + '" loading="lazy">'
      : '<span class="vm-row-ph vm-tone-' + vmTone(item) + '" aria-hidden="true">' + icon(item.icon || 'sparkle') + '</span>';
    var chips = vmChipsHtml(item, 'vm-chip');
    return '<button type="button" class="vm-row' + (item.isExample ? ' is-example' : '') + '" data-vm-open="' + esc(key) + '">' +
      '<span class="vm-row-main">' +
        (item.isExample ? '<span class="vm-row-top">' + exBadgeHtml(item) + '</span>' : '') +
        '<span class="vm-row-title">' + vmTitleHtml(item) + '</span>' +
        (item.sub ? '<span class="vm-row-sub">' + esc(item.sub) + '</span>' : '') +
        (item.body ? '<span class="vm-row-text">' + esc(item.body) + '</span>' : '') +
        ((chips || date) ? '<span class="vm-row-meta">' + chips + (date ? '<span class="vm-row-date">' + esc(date) + '</span>' : '') + '</span>' : '') +
      '</span>' +
      '<span class="vm-row-thumb">' + thumb + '</span>' +
    '</button>';
  }

  function vmCardHtml(section, item) {
    var key = vmKey(section, item.id);
    var date = vmDateText(item);
    var chips = vmChipsHtml(item, 'vm-chip');
    var hasMeta = item.isExample || chips || date;
    var media = item.img
      ? '<figure class="vm-card-media"><img src="' + esc(item.img) + '" alt="' + esc(item.alt || item.title) + '" loading="lazy"></figure>'
      : '<figure class="vm-card-media vm-card-media--ph">' + vmPlaceholderHtml(item, 'vm-card-ph') + '</figure>';
    return '<article class="vm-card' + (item.isExample ? ' is-example' : '') + '" data-vm-open="' + esc(key) + '" role="button" tabindex="0" aria-label="' + esc(item.title + ' 자세히 보기') + '">' +
      media +
      '<div class="vm-card-body">' +
        (hasMeta ? '<div class="vm-card-meta">' + exBadgeHtml(item) + chips + (date ? '<span class="vm-card-date">' + esc(date) + '</span>' : '') + '</div>' : '') +
        '<h3 class="vm-card-title">' + vmTitleHtml(item) + '</h3>' +
        (item.sub ? '<p class="vm-card-sub">' + esc(item.sub) + '</p>' : '') +
        (item.body ? '<p class="vm-card-text' + (item.full ? ' is-full' : '') + (item.isDiary ? ' is-diary' : '') + '">' + esc(item.body) + '</p>' : '') +
        (item.teacher ? '<blockquote class="diary-teacher"><p class="diary-teacher-who">' + esc(item.teacherWho || '선생님') + ' 한마디</p><p class="prose">' + esc(item.teacher) + '</p></blockquote>' : '') +
        (!item.full ? '<span class="vm-card-more" aria-hidden="true">전체 보기 <span class="arrow">→</span></span>' : '') +
      '</div>' +
    '</article>';
  }

  function viewItemHtml(section, item) {
    if (!item.id) item.id = '_auto_' + section + '_' + Math.random().toString(36).slice(2, 8);
    VIEW_ITEMS[vmKey(section, item.id)] = item;
    var mode = viewModeOf(section);
    if (mode === 'grid') return vmGridTileHtml(section, item);
    if (mode === 'list') return vmListRowHtml(section, item);
    return vmCardHtml(section, item);
  }

  function vmCollectionHtml(section, items) {
    items.forEach(function (it, i) { if (!it.id) it.id = 'auto-' + section + '-' + i; });
    var inner = items.map(function (it) { return viewItemHtml(section, it); }).join('');
    var mode = viewModeOf(section);
    if (mode === 'grid') return '<div class="vm-grid" data-vm-section="' + section + '">' + inner + '</div>';
    if (mode === 'list') return '<div class="vm-rows" data-vm-section="' + section + '">' + inner + '</div>';
    return '<div class="vm-cards" data-vm-section="' + section + '">' + inner + '</div>';
  }

  /* 항목 정규화 — 각 탭의 기록을 바둑판 · 목록 · 카드 · 모달이 같이 쓴다 */
  function schoolViewItem(e, showSem) {
    var semLabel = showSem ? ((e.meta && e.meta.semester) || '1-1') : '';
    var tags = [];
    if (semLabel) tags.push(semLabel);
    if (e.subtitle) tags.push(e.subtitle);
    return {
      id: e.id || '', title: e.title || '기록', sub: '', tags: tags, sem: semLabel,
      date: e.entry_date || '', body: e.body || '', img: e.image_url || '',
      alt: (e.title || '기록') + (e.isExample ? ' 예시 이미지' : ' 사진'),
      isExample: !!e.isExample, icon: 'whisk'
    };
  }
  function libraryViewItem(e) {
    return {
      id: e.id || '', title: e.title || '책', sub: e.subtitle || '', tags: [],
      date: e.entry_date || '', body: e.body || '', img: e.image_url || '',
      alt: (e.title || '책') + (e.isExample ? ' 예시 이미지' : ' 표지'),
      isExample: !!e.isExample, icon: 'book'
    };
  }
  function movieViewItem(e) {
    var year = (e.meta && e.meta.year) || '';
    return {
      id: e.id || '', title: e.title || '영화', year: year, sub: e.subtitle || '', tags: [],
      date: e.entry_date || '', body: e.body || '', img: e.image_url || '',
      alt: (e.title || '영화') + (e.isExample ? ' 예시 이미지' : ' 포스터'),
      isExample: !!e.isExample, icon: 'sparkle'
    };
  }
  function diaryViewItem(e) {
    var meta = e.meta || {};
    var label = diaryDateLabel(e);
    var title = (e.title && e.title !== label) ? e.title : label;
    var hasT = !!(meta.teacher && String(meta.teacher).trim());
    return {
      id: e.id || '', title: title, sub: '', tags: [],
      date: e.entry_date || '', dateLabel: (title === label) ? '' : label, body: e.body || '', img: e.image_url || '',
      alt: (e.title || label) + (e.isExample ? ' 예시 이미지' : ' 사진'),
      isExample: !!e.isExample, icon: 'pen', full: true, isDiary: true,
      teacher: hasT ? String(meta.teacher) : '', teacherWho: meta.teacherWho || '선생님'
    };
  }
  function tourViewItem(e) {
    return {
      id: e.id || '', title: e.title || '탐방 기록', sub: e.subtitle || '', tags: [],
      date: e.entry_date || '', body: e.body || '', img: e.image_url || '',
      alt: (e.title || '탐방') + (e.isExample ? ' 예시 이미지' : ' 사진'),
      isExample: !!e.isExample, icon: 'cake'
    };
  }

  /* 건수 라벨 + 보기 방식 버튼 줄 */
  function schoolBarHtml() {
    var sem = viewState.schoolSem;
    var n = 0;
    SCHOOL.sections.forEach(function (s) { n += schoolEntriesFor(sem, s.key).length; });
    return vmBarHtml('school', '학교 기록 ' + n + '개');
  }
  function libraryBarHtml() {
    var n = readingBooks().length + exampleEntriesOf('reading').length;
    return vmBarHtml('library', '전체 ' + n + '권');
  }
  function moviesBarHtml() {
    var n = familyEntriesOf('movie').length + exampleEntriesOf('movie').length;
    return vmBarHtml('movies', '전체 ' + n + '편');
  }
  function diaryBarHtml() {
    var n = familyEntriesOf('diary').length + exampleEntriesOf('diary').length;
    return vmBarHtml('diary', '전체 ' + n + '편');
  }
  function toursBarHtml() {
    var n = tourEntries().length + exampleEntriesOf('tour').length;
    return vmBarHtml('tours', '전체 ' + n + '곳');
  }

  /* 상세 모달 — 바둑판 타일 · 목록 줄 · 카드를 눌렀을 때 전체 사진 + 본문 + 날짜 + 메타 */
  function openViewModal(section, id) {
    var item = VIEW_ITEMS[vmKey(section, id)];
    if (!item) return;
    var modal = document.getElementById('viewModal');
    var body = document.getElementById('vmSheetBody');
    if (!modal || !body) return;
    var date = vmDateText(item);
    var chips = vmChipsHtml(item, 'vm-chip');
    var html = '';
    if (item.img) html += '<figure class="vm-modal-photo"><img src="' + esc(item.img) + '" alt="' + esc(item.alt || item.title) + '"></figure>';
    html += '<div class="vm-modal-meta">' + exBadgeHtml(item) + chips + (date ? '<span class="vm-modal-date">' + esc(date) + '</span>' : '') + '</div>';
    html += '<h2 class="vm-modal-title" id="vmTitle">' + vmTitleHtml(item) + '</h2>';
    if (item.sub) html += '<p class="vm-modal-sub">' + esc(item.sub) + '</p>';
    if (item.body) html += '<div class="vm-modal-text prose' + (item.isDiary ? ' is-diary' : '') + '">' + esc(item.body) + '</div>';
    if (item.teacher) html += '<blockquote class="diary-teacher"><p class="diary-teacher-who">' + esc(item.teacherWho || '선생님') + ' 한마디</p><p class="prose">' + esc(item.teacher) + '</p></blockquote>';
    body.innerHTML = html;
    body.scrollTop = 0;
    vmLastFocus = document.activeElement;
    modal.hidden = false;
    document.body.classList.add('vm-open');
    var sheet = document.getElementById('viewSheet');
    if (sheet) { try { sheet.focus({ preventScroll: true }); } catch (e) { sheet.focus(); } }
  }

  function closeViewModal() {
    var modal = document.getElementById('viewModal');
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove('vm-open');
    if (vmLastFocus && vmLastFocus.focus) {
      try { vmLastFocus.focus({ preventScroll: true }); } catch (e) { /* noop */ }
    }
    vmLastFocus = null;
  }

  function syncViewButtons() {
    Array.prototype.forEach.call(document.querySelectorAll('.vm-bar[data-vm-bar]'), function (bar) {
      var mode = viewModeOf(bar.getAttribute('data-vm-bar'));
      Array.prototype.forEach.call(bar.querySelectorAll('[data-view-mode]'), function (b) {
        var on = b.getAttribute('data-view-mode') === mode;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
    });
  }

  function renderViewSection(section) {
    if (section === 'school') renderSchoolBody();
    else if (section === 'library') renderLibraryPage();
    else if (section === 'movies') renderMoviesPage();
    else if (section === 'diary') renderDiaryPage();
    else if (section === 'tours') renderToursPage();
  }

  function renderViewPages() {
    renderSchoolBody();
    renderLibraryPage();
    renderMoviesPage();
    renderDiaryPage();
    renderToursPage();
  }

  function setViewMode(section, m) {
    if (VIEW_MODES.indexOf(m) === -1 || !VIEW_MODE_DEFAULTS[section]) return;
    viewModes[section] = m;
    saveViewModes();
    syncViewButtons();
    renderViewSection(section);
  }

  /* =========================================================
     v2 페이지 — 학교생활 (#school) · 내 서재 (#library) · 영화 (#movies) · 일기 (#diary)
     ========================================================= */
  var SCHOOL = D.pages.school;
  /* 학기 칩 맨 앞 = 전체 (1-1 ~ 3-2 모든 학기의 기록을 모아서 보여 줌) */
  var SCHOOL_SEM_ALL = '전체';

  function schoolSemKeys() {
    return SCHOOL.semesters.map(function (s) { return s.key; });
  }

  function semChipsHtml() {
    var chips = [{ key: SCHOOL_SEM_ALL, label: SCHOOL_SEM_ALL }].concat(SCHOOL.semesters);
    return '<div class="sem-chips" role="group" aria-label="학기 선택">' + chips.map(function (s) {
      var on = s.key === viewState.schoolSem;
      return '<button type="button" class="sem-chip' + (on ? ' is-active' : '') + '" data-sem-chip="' + s.key + '" aria-pressed="' + on + '">' + s.label + '</button>';
    }).join('') + '</div>';
  }

  function schoolSemMeta(key) {
    return SCHOOL.semesters.filter(function (s) { return s.key === key; })[0] || SCHOOL.semesters[0];
  }

  function allSemMonths() {
    var out = [];
    SCHOOL.semesters.forEach(function (sd) {
      (sd.months || []).forEach(function (m) { if (out.indexOf(m) === -1) out.push(m); });
    });
    return out;
  }

  function schoolSubMeta(key) {
    return SCHOOL.sections.filter(function (s) { return s.key === key; })[0] || SCHOOL.sections[0];
  }

  /* 학기(sem) + 세부항목(sub)에 해당하는 기록 — 레거시 journal 은 월별 실습 기록으로 이어 준다
     sem 이 '전체' 이면 모든 학기의 기록을 학기 순서대로 모은다 */
  function schoolEntriesFor(sem, sub) {
    var all = (sem === SCHOOL_SEM_ALL);
    var out = [];
    (FAMILY.entries || []).forEach(function (e) {
      var meta = e.meta || {};
      if (e.section === 'school') {
        if ((all || (meta.semester || '1-1') === sem) && (meta.sub || 'goal') === sub) out.push(e);
      } else if (e.section === 'journal' && sub === 'practice') {
        if (all || (meta.semester || '1-1') === sem) out.push(e);
      }
    });
    /* 창작 예시 기록도 같은 학기 · 항목이면 함께 보여 준다 (실제 기록 뒤 · '예시' 배지) */
    exampleEntriesOf('school').forEach(function (e) {
      var meta = e.meta || {};
      if ((all || (meta.semester || '1-1') === sem) && (meta.sub || 'goal') === sub) out.push(e);
    });
    out.sort(function (a, b) {
      var ea = a.isExample ? 1 : 0, eb = b.isExample ? 1 : 0;
      if (ea !== eb) return ea - eb;
      if (all) {
        var sa = schoolSemKeys().indexOf((a.meta || {}).semester || '1-1');
        var sb = schoolSemKeys().indexOf((b.meta || {}).semester || '1-1');
        if (sa !== sb) return sa - sb;
      }
      return String(a.entry_date || '9999').localeCompare(String(b.entry_date || '9999')) ||
        String(a.created_at || '').localeCompare(String(b.created_at || ''));
    });
    return out;
  }

  function schoolEntryCard(e, showSem) {
    return viewItemHtml('school', schoolViewItem(e, !!showSem));
  }

  function monthOfEntry(e) {
    var k = parseDateKey(e.entry_date);
    if (k) return +k.split('-')[1];
    var m = String(e.entry_date || '').match(/(\d{1,2})\s*월/);
    if (m) return +m[1];
    var m2 = String(e.entry_date || '').match(/^\d{4}[.\-/](\d{1,2})/);
    return m2 ? +m2[1] : 0;
  }

  function practiceHtml(semKey, entries) {
    var sem = schoolSemMeta(semKey);
    var groups = sem.months.map(function (label) { return { label: label, n: parseInt(label, 10), list: [] }; });
    var other = [];
    entries.forEach(function (e) {
      var mn = monthOfEntry(e);
      var g = groups.filter(function (x) { return x.n === mn; })[0];
      if (g) g.list.push(e); else other.push(e);
    });
    var html = '';
    groups.forEach(function (g) {
      if (!g.list.length) return;
      html += '<div class="sc-month"><p class="sc-month-label">' + g.label + '</p>' + vmCollectionHtml('school', g.list.map(function (e) { return schoolViewItem(e, false); })) + '</div>';
    });
    if (other.length) html += '<div class="sc-month"><p class="sc-month-label">날짜 미정</p>' + vmCollectionHtml('school', other.map(function (e) { return schoolViewItem(e, false); })) + '</div>';
    return html;
  }

  /* 전체 학기 월별 실습 — 학기 제목 아래에 그 학기의 달을 붙여 줍니다 */
  function practiceAllHtml(entries) {
    var html = '';
    SCHOOL.semesters.forEach(function (sd) {
      var list = entries.filter(function (e) { return (((e.meta || {}).semester) || '1-1') === sd.key; });
      if (!list.length) return;
      html += '<p class="sc-sem-sub">' + esc(sd.name) + '</p>' + practiceHtml(sd.key, list);
    });
    return html;
  }

  function schoolBodyHtml() {
    var sem = viewState.schoolSem;
    var isAll = (sem === SCHOOL_SEM_ALL);
    var semDef = schoolSemMeta(sem);
    var firstSem = SCHOOL.semesters[0], lastSem = SCHOOL.semesters[SCHOOL.semesters.length - 1];
    var note = isAll
      ? '전체 학기 · ' + firstSem.name + ' ~ ' + lastSem.name
      : semDef.name + ' · ' + semDef.months[0] + ' ~ ' + semDef.months[semDef.months.length - 1];
    var html = '<p class="sc-sem-note">' + note + '</p>' +
      SCHOOL.sections.map(function (s, i) {
        var list = schoolEntriesFor(sem, s.key);
        var open = viewState.schoolOpen.indexOf(s.key) !== -1;
        var body;
        if (list.length) {
          body = s.monthly
            ? (isAll ? practiceAllHtml(list) : practiceHtml(sem, list))
            : vmCollectionHtml('school', list.map(function (e) { return schoolViewItem(e, isAll); }));
        } else if (!isAll && semDef.key !== '1-1') {
          /* 1-2 ~ 3-2: 빈 칸 대신 짧은 안내 한 줄 (1-1 처럼 입학 후 채워 갑니다) */
          body = '<p class="sc-guide sc-guide--future">1-1처럼 입학 후 기록을 채워 가는 칸이에요</p>';
        } else if (s.monthly) {
          body = '<p class="sc-guide">' + esc(s.guide) + '</p><p class="sc-months">' + (isAll ? allSemMonths() : semDef.months).join(' · ') + '</p>';
        } else {
          body = '<p class="sc-guide">' + esc(s.guide) + '</p>';
        }
        return '<details class="sc-card" data-sub="' + s.key + '"' + (open ? ' open' : '') + '>' +
          '<summary class="sc-summary">' +
            '<span class="sc-no" aria-hidden="true">' + pad2(i + 1) + '</span>' +
            '<span class="sc-name">' + esc(s.label) + '</span>' +
            (list.length ? '<span class="sc-count">' + list.length + '</span>' : '') +
            '<svg class="sc-chevron" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 6l5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>' +
          '</summary>' +
          '<div class="sc-body">' + body + '</div>' +
        '</details>';
      }).join('');
    return html;
  }

  function schoolPageHtml() {
    var p = SCHOOL;
    return '<div class="page-view" id="page-school" data-page="school" hidden>' +
      '<header class="pg-head"><div class="wrap">' +
        '<p class="pg-eyebrow">' + p.eyebrow + '</p>' +
        '<h1 class="display pg-title">' + lines(p.title) + '</h1>' +
      '</div></header>' +
      '<section class="lb lb-schoolpage">' +
        '<div class="wrap">' +
          '<div class="sem-bar">' + semChipsHtml() + '</div>' +
          '<div id="schoolViewBar">' + schoolBarHtml() + '</div>' +
          '<div id="schoolBody">' + schoolBodyHtml() + '</div>' +
          '<p class="slim-guide">가족 관리에서 ‘학교생활’을 고르고 학기 · 세부 항목을 지정해 기록을 올릴 수 있어요</p>' +
        '</div>' +
      '</section>' +
    '</div>';
  }

  function libraryListHtml() {
    var list = readingBooks();
    var ex = exampleEntriesOf('reading');
    if (!list.length && !ex.length) return '<p class="slim-empty">아직 등록된 책이 없습니다 · 가족 관리에서 ‘내 서재(독서)’로 추가해 주세요</p>';
    return vmCollectionHtml('library', list.concat(ex).map(libraryViewItem));
  }

  function libraryPageHtml() {
    var p = D.pages.library;
    return '<div class="page-view" id="page-library" data-page="library" hidden>' +
      '<header class="pg-head"><div class="wrap">' +
        '<p class="pg-eyebrow">' + p.eyebrow + '</p>' +
        '<h1 class="display pg-title">' + lines(p.title) + '</h1>' +
      '</div></header>' +
      '<section class="lb lb-library"><div class="wrap">' +
        '<div id="libraryViewBar">' + libraryBarHtml() + '</div>' +
        '<div id="libraryList">' + libraryListHtml() + '</div>' +
      '</div></section>' +
    '</div>';
  }

  function moviesListHtml() {
    var list = familyEntriesOf('movie').slice().sort(function (a, b) {
      return String(b.entry_date || b.created_at || '').localeCompare(String(a.entry_date || a.created_at || ''));
    });
    var ex = exampleEntriesOf('movie').slice().sort(function (a, b) {
      return String(b.entry_date || '').localeCompare(String(a.entry_date || ''));
    });
    if (!list.length && !ex.length) return '<p class="slim-empty">아직 등록된 영화가 없습니다 · 가족 관리에서 ‘영화’로 추가해 주세요</p>';
    return vmCollectionHtml('movies', list.concat(ex).map(movieViewItem));
  }

  function moviesPageHtml() {
    var p = D.pages.movies;
    return '<div class="page-view" id="page-movies" data-page="movies" hidden>' +
      '<header class="pg-head"><div class="wrap">' +
        '<p class="pg-eyebrow">' + p.eyebrow + '</p>' +
        '<h1 class="display pg-title">' + lines(p.title) + '</h1>' +
      '</div></header>' +
      '<section class="lb lb-movies"><div class="wrap">' +
        '<div id="moviesViewBar">' + moviesBarHtml() + '</div>' +
        '<div id="moviesList">' + moviesListHtml() + '</div>' +
      '</div></section>' +
    '</div>';
  }

  function diaryListHtml() {
    var list = familyEntriesOf('diary').slice().sort(function (a, b) {
      var ka = parseDateKey(a.entry_date) || '';
      var kb = parseDateKey(b.entry_date) || '';
      return String(kb).localeCompare(String(ka)) || String(b.created_at || '').localeCompare(String(a.created_at || ''));
    });
    var ex = exampleEntriesOf('diary').slice().sort(function (a, b) {
      var ka = parseDateKey(a.entry_date) || '';
      var kb = parseDateKey(b.entry_date) || '';
      return String(kb).localeCompare(String(ka));
    });
    if (!list.length && !ex.length) return '<p class="slim-empty">아직 쓴 일기가 없습니다 · 가족 관리에서 ‘일기’로 추가해 주세요</p>';
    return vmCollectionHtml('diary', list.concat(ex).map(diaryViewItem));
  }

  function diaryPageHtml() {
    var p = D.pages.diary;
    return '<div class="page-view" id="page-diary" data-page="diary" hidden>' +
      '<header class="pg-head"><div class="wrap">' +
        '<p class="pg-eyebrow">' + p.eyebrow + '</p>' +
        '<h1 class="display pg-title">' + lines(p.title) + '</h1>' +
      '</div></header>' +
      '<section class="lb lb-diarypage"><div class="wrap">' +
        '<div id="diaryViewBar">' + diaryBarHtml() + '</div>' +
        '<div id="diaryList">' + diaryListHtml() + '</div>' +
      '</div></section>' +
    '</div>';
  }

  /* =========================================================
     12. 가족 수정 모드 — seoyul_entries 공개 표시 + 관리자 UI
     · 공개 조회: publishable 키로 is_hidden=false 행만 (RLS)
     · 관리자 RPC 는 비밀번호를 메모리에만 잠시 들고 호출
     · 사진은 family@seoyul.local 로그인 후 seoyul-photos 버킷에
       고유 파일명으로 올리고 즉시 로그아웃(토큰 폐기)
     ========================================================= */
  var FAMILY = {
    rest: 'https://gvnbfvzuzkckostorusn.supabase.co/rest/v1',
    auth: 'https://gvnbfvzuzkckostorusn.supabase.co/auth/v1',
    storage: 'https://gvnbfvzuzkckostorusn.supabase.co/storage/v1',
    key: 'sb_publishable_jc_KTTHEcS_OFJ_KTbOsqg_2dHomqw3',
    bucket: 'seoyul-photos',
    photoEmail: 'family@seoyul.local',
    entries: [],
    loaded: false,
    loading: false,
    loadingPromise: null,
    rendered: {},
    pw: null,
    tab: 'form',
    editingId: null,
    schedEditingId: null,
    photo: { file: null, previewUrl: null, existingUrl: '', removedExisting: false, note: '' },
    cheers: [],
    cheersLoading: false,
    lastFocus: null
  };

  var FAMILY_SECTIONS = [
    { key: 'certs', label: '자격증', hint: '예: 한식조리기능사' },
    { key: 'awards', label: '대회·수상', hint: '예: 전국 학생 제과 경연대회' },
    { key: 'works', label: '포트폴리오', hint: '예: 딸기 생크림 케이크' },
    { key: 'school', label: '학교생활', hint: '예: 3월 한식 실습 — 잡채' },
    { key: 'reading', label: '내 서재(독서)', hint: '예: 제과제빵 과학' },
    { key: 'movie', label: '영화', hint: '예: 리틀 포레스트' },
    { key: 'diary', label: '일기', hint: '예: 비 오는 날의 실습' },
    { key: 'story', label: '서율소개', hint: '예: 요리를 시작한 계기' },
    { key: 'tour', label: '베이커리 탐방', hint: '예: 성심당 본점' }
  ];
  var FAMILY_SECTION_LABELS = { certs: '자격증', awards: '대회·수상', works: '포트폴리오', school: '학교생활', reading: '내 서재(독서)', movie: '영화', diary: '일기', story: '서율소개', journal: '실습', bakery: '베이커리 탐방', tour: '베이커리 탐방', schedule: '일정' };
  var FAMILY_SECTION_ORDER = ['certs', 'awards', 'works', 'school', 'reading', 'movie', 'diary', 'story', 'tour', 'journal', 'bakery'];

  /* 기록 유형마다 달라지는 칸 이름 · 안내문 */
  var FAMILY_SECTION_META = {
    certs: { title: '제목', titlePh: '예: 한식조리기능사', subtitle: '부제 · 기관', subtitlePh: '예: 한국산업인력공단 / 기관명', date: '날짜', datePh: '예: 2027.01.15', body: '내용', bodyPh: '취득 점수 · 합격 소감을 적어 주세요', titleRequired: true },
    awards: { title: '대회·수상 이름', titlePh: '예: 전국 학생 제과 경연대회', subtitle: '주관기관 (선택)', subtitlePh: '예: 한국제과협회', date: '날짜', datePh: '예: 2027.05.20', body: '준비 과정 · 결과 · 돌아보기', bodyPh: '준비 과정, 결과, 느낀 점을 자유롭게 적어 주세요', titleRequired: true },
    works: { title: '작품 제목', titlePh: '예: 딸기 생크림 케이크', subtitle: '카테고리 (선택)', subtitlePh: '예: 디저트·케이크', date: '날짜', datePh: '예: 2027-01-15', body: '설명 · 소감', bodyPh: '작품에 대한 설명이나 만든 과정을 적어 주세요', titleRequired: true },
    school: { title: '제목', titlePh: '예: 3월 한식 실습 — 잡채', subtitle: '과목 · 부제 (선택)', subtitlePh: '예: 한식 · 잡채', date: '날짜', datePh: '예: 2027-04-12', body: '내용', bodyPh: '배운 점, 과정, 소감을 자유롭게 적어 주세요', titleRequired: true },
    reading: { title: '책 제목', titlePh: '예: 제과제빵 과학', subtitle: '저자', subtitlePh: '예: 저자 이름', date: '읽은 날짜', datePh: '예: 2027-01-15', body: '감상평', bodyPh: '짧은 감상평도, 여러 단락도 좋아요', titleRequired: true },
    movie: { title: '영화 제목', titlePh: '예: 리틀 포레스트', subtitle: '장르 · 한 줄 소개 (선택)', subtitlePh: '예: 힐링 드라마', date: '기록일', datePh: '예: 2027-01-15', body: '감상평', bodyPh: '인상 깊었던 장면과 감상을 적어 주세요', titleRequired: true },
    diary: { title: '제목 (선택)', titlePh: '예: 비 오는 날의 실습', subtitle: '', subtitlePh: '', date: '날짜', datePh: '예: 2027-04-01', body: '오늘의 일기', bodyPh: '오늘 하루를 길게 적어도 좋아요. 줄바꿈도 그대로 보여요', titleRequired: false },
    story: { title: '제목 (선택)', titlePh: '예: 요리를 시작한 계기', subtitle: '한 줄 소개 (선택)', subtitlePh: '예: 아홉 살, 처음 만든 쿠키', date: '날짜 (선택)', datePh: '예: 2027-01-01', body: '이야기', bodyPh: '요리를 시작한 계기를 자유롭게 적어 주세요', titleRequired: false },
    tour: { title: '베이커리 · 카페 이름', titlePh: '예: 성심당 본점', subtitle: '지역 (선택)', subtitlePh: '예: 대전 · 은행동', date: '방문일', datePh: '예: 2027-01-15', body: '후기', bodyPh: '맛 · 분위기 · 다시 가고 싶은 이유를 적어 주세요', titleRequired: true }
  };
  var FAMILY_CERT_STATUSES = ['준비 중', '합격', '취득'];
  var FAMILY_PHOTO_TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' };
  var FAMILY_PHOTO_MAX = 5 * 1024 * 1024;

  function familyEl(id) { return document.getElementById(id); }

  function familyEntriesOf(section) {
    return (FAMILY.entries || []).filter(function (e) { return e.section === section; });
  }

  /* ───────────── ✏️ 창작 예시 기록 (D.examples · isExample: true) ─────────────
     실제 기록(FAMILY.entries) 뒤에 붙고, 카드에는 항상 '예시' 배지가 붙는다. */
  function exampleEntriesOf(section) {
    return (D.examples || []).filter(function (e) { return e.section === section && e.isExample; });
  }

  function exBadgeHtml(e) {
    return (e && e.isExample) ? '<span class="ex-badge">예시</span>' : '';
  }

  function familyHeaders(extra) {
    var h = { 'apikey': FAMILY.key, 'Authorization': 'Bearer ' + FAMILY.key, 'Content-Type': 'application/json' };
    if (extra) Object.keys(extra).forEach(function (k) { h[k] = extra[k]; });
    return h;
  }

  function familyParse(res) {
    return res.text().then(function (txt) {
      var data = null;
      try { data = txt ? JSON.parse(txt) : null; } catch (e) { data = null; }
      if (!res.ok) {
        var code = (data && (data.message || data.error_description || data.msg || data.error)) || ('http_' + res.status);
        var err = new Error(String(code));
        err.code = String(code);
        err.status = res.status;
        throw err;
      }
      return data;
    });
  }

  function familyRequest(base, path, options) {
    return fetch(base + path, options).then(familyParse);
  }

  function fetchEntries() {
    return familyRequest(FAMILY.rest, '/seoyul_entries?select=*&order=section.asc,sort_order.asc,created_at.desc', {
      method: 'GET', headers: familyHeaders(), cache: 'no-store'
    });
  }

  function mapFamilyError(err) {
    var code = err && err.code ? String(err.code) : '';
    var map = {
      invalid_password: '비밀번호가 맞지 않아요.',
      invalid_section: '어디에 올릴지 골라 주세요.',
      invalid_title: '제목을 1~200자로 적어 주세요.',
      invalid_subtitle: '부제·기관은 300자까지 쓸 수 있어요.',
      invalid_status: '상태는 60자까지 쓸 수 있어요.',
      invalid_entry_date: '날짜는 40자까지 쓸 수 있어요.',
      invalid_body: '내용은 5000자까지 쓸 수 있어요.',
      invalid_image_url: '사진 주소가 올바르지 않아요. 사진을 다시 올려 주세요.',
      invalid_sort_order: '순서 값이 올바르지 않아요.',
      not_found: '기록을 찾을 수 없어요. 이미 삭제되었을 수 있어요.',
      invalid_hidden_flag: '숨김 값을 확인하지 못했어요.',
      invalid_schedule_date: '시작일을 2027-01-15 같은 날짜로 골라 주세요.',
      invalid_schedule_end: '종료일은 시작일과 같거나 뒤여야 해요. (최대 1년)',
      invalid_schedule_color: '색상을 다시 골라 주세요.',
      invalid_meta: '일정 정보를 확인하지 못했어요. 다시 시도해 주세요.'
    };
    if (map[code]) return map[code];
    if (/invalid_credentials|invalid login credentials|invalid_grant/i.test(code)) return '비밀번호가 맞지 않아요.';
    if (/row-level security|unauthorized|jwt/i.test(code)) return '권한을 확인하지 못했어요. 비밀번호를 다시 넣어 주세요.';
    if (code === 'http_401' || code === 'http_403') return '권한을 확인하지 못했어요. 비밀번호를 다시 넣어 주세요.';
    return '잠시 문제가 생겼어요. 조금 뒤에 다시 시도해 주세요.';
  }

  /* ───────────── 공개 화면 표시 (가족이 올린 기록) ───────────── */
  function familyCertCard(e, i) {
    var st = certStatusClass(e.status || '준비 중');
    return '<li class="cert-card is-family ' + st + '">' +
      '<div class="cert-card-top">' +
        '<span class="cert-no" aria-hidden="true">' + pad2(i + 1) + '</span>' +
        '<span class="cert-status ' + st + '">' + esc(e.status || '준비 중') + '</span>' +
      '</div>' +
      '<h3 class="cert-name">' + esc(e.title) + '</h3>' +
      (e.subtitle ? '<p class="cert-when"><span class="cert-label">부제·기관</span><span class="cert-when-val">' + esc(e.subtitle) + '</span></p>' : '') +
      (e.entry_date ? '<p class="cert-when"><span class="cert-label">날짜</span><span class="cert-when-val">' + esc(e.entry_date) + '</span></p>' : '') +
      (e.image_url ? '<figure class="cert-photo"><img src="' + esc(e.image_url) + '" alt="' + esc(e.title) + ' 사진" loading="lazy"></figure>' : '') +
      (e.body ? '<p class="cert-memo">' + escLines(e.body) + '</p>' : '') +
    '</li>';
  }

  function renderFamilyCerts() {
    var sec = document.getElementById('sec-certs');
    if (!sec) return;
    var base = D.challenge.certificates || [];
    var fam = familyEntriesOf('certs').filter(function (e) { return !awardKindOf(e); });
    var summary = document.getElementById('certSummarySlot');
    if (summary) {
      summary.innerHTML = miniCertSummary(base.concat(fam.map(function (e) { return { status: e.status || '준비 중' }; })));
    }
    var slot = document.getElementById('certFamilySlot');
    if (slot) {
      if (fam.length) {
        slot.hidden = false;
        slot.innerHTML = '<ol class="cert-board cert-board--home">' + fam.map(function (e, i) { return familyCertCard(e, base.length + i); }).join('') + '</ol>';
      } else {
        slot.hidden = true;
        slot.innerHTML = '';
      }
    }
    renderAwards();
  }

  function renderFamilyWorks() {
    var grid = document.getElementById('galleryGrid');
    if (!grid) return;
    var bar = document.getElementById('galleryFilters');
    var active = bar ? bar.querySelector('.filter-chip.is-active') : null;
    var filter = active ? (active.getAttribute('data-filter') || '전체') : '전체';
    grid.innerHTML = galleryContent(filter);
    initCarousel();
  }

  function familyMonthLabel(m) {
    if (!m || m === '날짜 미정') return '날짜 미정';
    var parts = String(m).replace(/\./g, '-').split('-');
    if (parts.length < 2) return m;
    return parts[0] + '년 ' + Number(parts[1]) + '월';
  }

  function familyJournalCard(e) {
    return '<article class="journal-card is-family">' +
      '<div class="journal-head"><h3>' + esc(e.title) + '</h3>' + (e.entry_date ? '<span class="journal-date">' + esc(e.entry_date) + '</span>' : '') + '</div>' +
      (e.subtitle ? '<p class="journal-row"><strong>부제·기관</strong> ' + esc(e.subtitle) + '</p>' : '') +
      (e.image_url ? '<figure class="journal-photo"><img src="' + esc(e.image_url) + '" alt="' + esc(e.title) + ' 사진" loading="lazy"></figure>' : '') +
      (e.body ? '<p class="journal-row journal-text">' + escLines(e.body) + '</p>' : '') +
    '</article>';
  }

  function familyJournalTimeline() {
    var fam = familyEntriesOf('journal');
    if (!fam.length) return '';
    var groups = [];
    fam.forEach(function (e) {
      var m = String(e.entry_date || '').slice(0, 7) || '날짜 미정';
      var g = null;
      for (var i = 0; i < groups.length; i++) if (groups[i].m === m) { g = groups[i]; break; }
      if (!g) { g = { m: m, list: [] }; groups.push(g); }
      g.list.push(e);
    });
    return '<ol class="timeline-list">' + groups.map(function (g) {
      return '<li class="timeline-month">' +
        '<div class="month-label"><span class="month-dot" aria-hidden="true"></span><span>' + familyMonthLabel(g.m) + '</span></div>' +
        '<div class="month-entries">' + g.list.map(familyJournalCard).join('') + '</div>' +
      '</li>';
    }).join('') + '</ol>';
  }

  function renderFamilyJournal() {
    var sec = document.getElementById('sec-journal');
    if (!sec) return;
    var slot = document.getElementById('journalFamilySlot');
    if (!slot) return;
    var fam = familyEntriesOf('journal');
    slot.innerHTML = fam.length ? familyJournalTimeline() : '';
    var empty = sec.querySelector('.empty-card');
    if (empty) {
      if (fam.length) empty.setAttribute('hidden', '');
      else empty.removeAttribute('hidden');
    }
  }

  function renderFamilyReading() {
    var slot = document.getElementById('readingShelfSlot');
    if (slot) slot.innerHTML = readingShelf();
  }

  function renderFamilyBakery() {
    var slot = document.getElementById('bakerySlot');
    if (slot) slot.innerHTML = bakeryNotes();
  }

  /* ───────────── v2 동적 슬롯 다시 그리기 ───────────── */
  function renderFamilyCertsOnly() { renderFamilyCerts(); }
  function renderStory() { var s = document.getElementById('storySlot'); if (s) s.innerHTML = storySlotHtml(); }
  function renderHomeLibrary() { var s = document.getElementById('homeLibSlot'); if (s) s.innerHTML = homeLibStripHtml(); }
  function renderHomeTours() { var s = document.getElementById('homeTourSlot'); if (s) s.innerHTML = homeTourStripHtml(); }
  function renderToursPage() { var b = document.getElementById('toursViewBar'); if (b) b.innerHTML = toursBarHtml(); var s = document.getElementById('toursList'); if (s) s.innerHTML = toursListHtml(); }
  function renderCalendar() { var s = document.getElementById('calendarSlot'); if (s) s.innerHTML = calendarHtml(); }
  function renderLibraryPage() { var b = document.getElementById('libraryViewBar'); if (b) b.innerHTML = libraryBarHtml(); var s = document.getElementById('libraryList'); if (s) s.innerHTML = libraryListHtml(); }
  function renderMoviesPage() { var b = document.getElementById('moviesViewBar'); if (b) b.innerHTML = moviesBarHtml(); var s = document.getElementById('moviesList'); if (s) s.innerHTML = moviesListHtml(); }
  function renderDiaryPage() { var b = document.getElementById('diaryViewBar'); if (b) b.innerHTML = diaryBarHtml(); var s = document.getElementById('diaryList'); if (s) s.innerHTML = diaryListHtml(); }

  function renderPmTabs() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-pm-tab]'), function (b) {
      var on = b.getAttribute('data-pm-tab') === viewState.pmTrack;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', String(on));
    });
  }
  function renderPortfolioMarquee() {
    renderPmTabs();
    var stage = document.getElementById('pmStage');
    if (stage) stage.innerHTML = pmMarqueeInnerHtml(viewState.pmTrack);
  }
  function renderSgTabs() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-sg-tab]'), function (b) {
      var on = b.getAttribute('data-sg-tab') === viewState.sgTrack;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-selected', String(on));
    });
  }
  function renderSchoolGallery() {
    renderSgTabs();
    var s = document.getElementById('schoolGallerySlot');
    if (s) s.innerHTML = sgInnerHtml(viewState.sgTrack);
  }
  function renderSchoolBody() {
    Array.prototype.forEach.call(document.querySelectorAll('[data-sem-chip]'), function (b) {
      var on = b.getAttribute('data-sem-chip') === viewState.schoolSem;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });
    var bar = document.getElementById('schoolViewBar');
    if (bar) bar.innerHTML = schoolBarHtml();
    var box = document.getElementById('schoolBody');
    if (box) box.innerHTML = schoolBodyHtml();
  }

  function applyFamilyDisplay() {
    renderFamilyCerts();
    renderStory();
    renderPortfolioMarquee();
    renderSchoolGallery();
    renderHomeLibrary();
    renderHomeTours();
    renderToursPage();
    renderCalendar();
    renderSchoolBody();
    renderLibraryPage();
    renderMoviesPage();
    renderDiaryPage();
  }

  function loadFamilyEntries() {
    if (FAMILY.loadingPromise) return FAMILY.loadingPromise;
    FAMILY.loading = true;
    FAMILY.loadingPromise = fetchEntries().then(function (rows) {
      FAMILY.entries = Array.isArray(rows) ? rows : [];
      FAMILY.loaded = true;
      FAMILY.loading = false;
      FAMILY.loadingPromise = null;
      applyFamilyDisplay();
      if (FAMILY.pw) { renderFamilyRecordList(); renderFamilyScheduleList(); }
      return FAMILY.entries;
    }).catch(function () {
      FAMILY.loading = false;
      FAMILY.loaded = true;
      FAMILY.loadingPromise = null;
      return FAMILY.entries;
    });
    return FAMILY.loadingPromise;
  }

  /* ───────────── 관리자 UI — 메시지·탭·세션 ───────────── */
  function setFamilyMsg(id, text, kind) {
    var el = familyEl(id);
    if (!el) return;
    el.textContent = text || '';
    el.classList.toggle('is-error', kind === 'error');
    el.classList.toggle('is-ok', kind === 'ok');
  }

  function setFamilyTab(tab) {
    FAMILY.tab = tab;
    var tabs = [
      ['form', 'familyTabBtnForm', 'familyPanelForm'],
      ['schedule', 'familyTabBtnSchedule', 'familyPanelSchedule'],
      ['list', 'familyTabBtnList', 'familyPanelList'],
      ['cheers', 'familyTabBtnCheers', 'familyPanelCheers']
    ];
    tabs.forEach(function (t) {
      var btn = familyEl(t[1]);
      var panel = familyEl(t[2]);
      var on = t[0] === tab;
      if (btn) {
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-selected', String(on));
        btn.tabIndex = on ? 0 : -1;
      }
      if (panel) panel.hidden = !on;
    });
    if (tab === 'schedule') renderFamilyScheduleList();
    if (tab === 'list') renderFamilyRecordList();
    if (tab === 'cheers' && FAMILY.pw) loadFamilyCheers();
  }

  function syncFamilyModal() {
    var locked = !FAMILY.pw;
    var gate = familyEl('familyGate');
    var body = familyEl('familyBody');
    if (gate) gate.hidden = !locked;
    if (body) body.hidden = locked;
    if (!locked) {
      renderFamilySectionPicker();
      selectFamilySection(currentFamilySection());
      renderFamilyRecordList();
      renderFamilyScheduleList();
    }
  }

  function openFamilyModal(focusTarget) {
    var modal = familyEl('familyModal');
    if (!modal) return;
    if (modal.hidden) FAMILY.lastFocus = document.activeElement;
    modal.hidden = false;
    document.body.classList.add('family-open');
    syncFamilyModal();
    setTimeout(function () {
      var target = null;
      if (FAMILY.pw) target = (focusTarget === 'title' || FAMILY.tab === 'form') ? familyEl('familyTitle') : familyEl('familyClose');
      else target = familyEl('familyPw');
      if (!target) target = familyEl('familyPw') || familyEl('familyClose');
      if (target && target.focus) target.focus();
    }, 30);
  }

  function closeFamilyModal() {
    var modal = familyEl('familyModal');
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove('family-open');
    lockFamilySession();
    syncFamilyModal();
    if (location.hash === '#admin') {
      try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* noop */ }
    }
    if (FAMILY.lastFocus && FAMILY.lastFocus.focus) {
      try { FAMILY.lastFocus.focus(); } catch (e) { /* noop */ }
    }
    FAMILY.lastFocus = null;
  }

  function lockFamilySession() {
    FAMILY.pw = null;
    FAMILY.cheers = [];
    FAMILY.cheersLoading = false;
    resetFamilyForm();
    resetFamilyScheduleForm();
    var pw = familyEl('familyPw');
    if (pw) pw.value = '';
    setFamilyMsg('familyGateError', '');
    setFamilyMsg('familyFormMsg', '');
    setFamilyMsg('familyFormError', '');
    setFamilyMsg('familyListMsg', '');
    setFamilyMsg('familyCheersMsg', '');
    setFamilyMsg('familyScheduleMsg', '');
    setFamilyMsg('familyScheduleError', '');
    if (familyEl('familyCheerList')) familyEl('familyCheerList').innerHTML = '';
    if (familyEl('familyRecordList')) familyEl('familyRecordList').innerHTML = '';
    if (familyEl('familySchedList')) familyEl('familySchedList').innerHTML = '';
    if (familyEl('familySchedAuto')) familyEl('familySchedAuto').innerHTML = '';
    setFamilyTab('form');
  }

  /* ───────────── 섹션 선택 · 폼 ───────────── */
  function renderFamilySectionPicker() {
    var wrap = familyEl('familySectionPick');
    if (!wrap || wrap.childElementCount) return;
    wrap.innerHTML = FAMILY_SECTIONS.map(function (s, i) {
      return '<button type="button" class="filter-chip family-sec-chip' + (i === 0 ? ' is-active' : '') + '" data-family-section="' + s.key + '" aria-pressed="' + (i === 0) + '">' + s.label + '</button>';
    }).join('');
    wrap.addEventListener('click', function (ev) {
      var btn = ev.target.closest('button[data-family-section]');
      if (!btn) return;
      selectFamilySection(btn.getAttribute('data-family-section'));
    });
  }

  function currentFamilySection() {
    var wrap = familyEl('familySectionPick');
    var active = wrap ? wrap.querySelector('.family-sec-chip.is-active') : null;
    return active ? active.getAttribute('data-family-section') : 'certs';
  }

  function populateFamilySchoolSelects() {
    var semSel = familyEl('familySemester');
    if (semSel && !semSel.options.length) {
      semSel.innerHTML = SCHOOL.semesters.map(function (s) {
        return '<option value="' + s.key + '">' + s.key + ' · ' + s.name + '</option>';
      }).join('');
    }
    var subSel = familyEl('familySub');
    if (subSel && !subSel.options.length) {
      subSel.innerHTML = SCHOOL.sections.map(function (s) {
        return '<option value="' + s.key + '">' + esc(s.label) + '</option>';
      }).join('');
    }
  }

  function selectFamilySection(key) {
    if (!FAMILY_SECTION_META[key]) key = 'certs';
    var wrap = familyEl('familySectionPick');
    if (wrap) {
      Array.prototype.forEach.call(wrap.querySelectorAll('.family-sec-chip'), function (b) {
        var on = b.getAttribute('data-family-section') === key;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
    }
    var stField = familyEl('familyStatusField');
    if (stField) stField.hidden = key !== 'certs';
    var kindField = familyEl('familyKindField');
    if (kindField) kindField.hidden = key !== 'awards';
    var schoolField = familyEl('familySchoolField');
    if (schoolField) schoolField.hidden = key !== 'school';
    var yearField = familyEl('familyYearField');
    if (yearField) yearField.hidden = key !== 'movie';
    var teacherField = familyEl('familyTeacherField');
    if (teacherField) teacherField.hidden = key !== 'diary';
    var featuredField = familyEl('familyFeaturedField');
    if (featuredField) featuredField.hidden = key !== 'works';
    if (key === 'school') populateFamilySchoolSelects();

    var m = FAMILY_SECTION_META[key];
    var sec = FAMILY_SECTIONS.filter(function (s) { return s.key === key; })[0];
    var title = familyEl('familyTitle');
    if (title) {
      title.placeholder = sec ? sec.hint : '';
      title.required = !!m.titleRequired;
    }
    var subField = familyEl('familySubtitleField');
    if (subField) subField.hidden = !m.subtitle;
    var map = [
      ['familyTitleLabel', m.title], ['familySubtitleLabel', m.subtitle],
      ['familyDateLabel', m.date], ['familyBodyLabel', m.body]
    ];
    map.forEach(function (p) { var el = familyEl(p[0]); if (el) el.textContent = p[1]; });
    var ph = [
      ['familySubtitle', m.subtitlePh], ['familyDate', m.datePh], ['familyBodyText', m.bodyPh]
    ];
    ph.forEach(function (p) { var el = familyEl(p[0]); if (el) el.placeholder = p[1]; });
  }

  function resetFamilyPhoto(existingUrl) {
    if (FAMILY.photo && FAMILY.photo.previewUrl) {
      try { URL.revokeObjectURL(FAMILY.photo.previewUrl); } catch (e) { /* noop */ }
    }
    FAMILY.photo = { file: null, previewUrl: null, existingUrl: existingUrl || '', removedExisting: false, note: '' };
    syncFamilyPhotoPreview();
  }

  function syncFamilyPhotoPreview() {
    var box = familyEl('familyPhotoPreview');
    var img = familyEl('familyPhotoImg');
    var hint = familyEl('familyPhotoHint');
    var src = FAMILY.photo.previewUrl || (!FAMILY.photo.removedExisting ? FAMILY.photo.existingUrl : '');
    if (box && img) {
      if (src) {
        img.src = src;
        img.alt = '선택한 사진 미리보기';
        box.hidden = false;
      } else {
        img.removeAttribute('src');
        box.hidden = true;
      }
    }
    if (hint) {
      if (FAMILY.photo.note) hint.textContent = FAMILY.photo.note;
      else if (src && !FAMILY.photo.previewUrl) hint.textContent = '지금 올라가 있는 사진이에요 · 바꾸려면 사진 고르기';
      else hint.textContent = 'JPG · PNG · WEBP · GIF · 5MB까지';
    }
  }

  function resetFamilyForm() {
    FAMILY.editingId = null;
    if (familyEl('familyEditId')) familyEl('familyEditId').value = '';
    if (familyEl('familyTitle')) familyEl('familyTitle').value = '';
    if (familyEl('familySubtitle')) familyEl('familySubtitle').value = '';
    if (familyEl('familyStatus')) familyEl('familyStatus').value = FAMILY_CERT_STATUSES[0];
    if (familyEl('familyDate')) familyEl('familyDate').value = '';
    if (familyEl('familyBodyText')) familyEl('familyBodyText').value = '';
    if (familyEl('familyYear')) familyEl('familyYear').value = '';
    if (familyEl('familyFeatured')) familyEl('familyFeatured').checked = false;
    if (familyEl('familyTrack')) familyEl('familyTrack').value = '작품';
    if (familyEl('familyTeacherWho')) familyEl('familyTeacherWho').value = '';
    if (familyEl('familyTeacher')) familyEl('familyTeacher').value = '';
    if (familyEl('familySemester')) {
      var semPick = viewState.schoolSem;
      if (!SCHOOL.semesters.some(function (s) { return s.key === semPick; })) semPick = '1-1';
      familyEl('familySemester').value = semPick;
    }
    if (familyEl('familySub')) familyEl('familySub').value = 'goal';
    if (familyEl('familyKind')) familyEl('familyKind').value = '대회';
    if (familyEl('familyPhotoInput')) familyEl('familyPhotoInput').value = '';
    var cancelBtn = familyEl('familyCancelEdit');
    if (cancelBtn) cancelBtn.hidden = true;
    resetFamilyPhoto('');
    selectFamilySection(currentFamilySection());
  }

  /* ───────────── 사진 준비·업로드 ───────────── */
  function prepareFamilyPhoto(file) {
    return new Promise(function (resolve, reject) {
      var type = String(file.type || '').toLowerCase();
      if (!FAMILY_PHOTO_TYPES[type]) { reject(new Error('photo_type')); return; }
      if (file.size <= FAMILY_PHOTO_MAX) { resolve({ file: file, note: '' }); return; }
      if (type === 'image/gif') { reject(new Error('photo_size')); return; }

      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        try {
          var scale = Math.min(1, 1800 / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
          var w = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
          var h = Math.max(1, Math.round((img.naturalHeight || 1) * scale));
          var canvas = document.createElement('canvas');
          canvas.width = w; canvas.height = h;
          var ctx = canvas.getContext('2d');
          ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          var quality = 0.86;
          var pass = 0;
          function attempt() {
            canvas.toBlob(function (blob) {
              if (!blob) { URL.revokeObjectURL(url); reject(new Error('photo_size')); return; }
              if (blob.size > FAMILY_PHOTO_MAX && quality > 0.6) {
                quality -= 0.1; attempt(); return;
              }
              if (blob.size > FAMILY_PHOTO_MAX) {
                if (pass >= 2 || w < 360) { URL.revokeObjectURL(url); reject(new Error('photo_size')); return; }
                pass += 1;
                w = Math.round(w * 0.72); h = Math.round(h * 0.72);
                canvas.width = w; canvas.height = h;
                ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, w, h);
                ctx.drawImage(img, 0, 0, w, h);
                quality = 0.82; attempt(); return;
              }
              URL.revokeObjectURL(url);
              var out = new File([blob], 'photo.jpg', { type: 'image/jpeg' });
              resolve({ file: out, note: '큰 사진을 줄여서 준비했어요 · ' + Math.round(out.size / 1024) + 'KB' });
            }, 'image/jpeg', quality);
          }
          attempt();
        } catch (e) {
          URL.revokeObjectURL(url);
          reject(new Error('photo_size'));
        }
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('photo_type')); };
      img.src = url;
    });
  }

  function uploadFamilyPhoto(file, section) {
    var signIn = fetch(FAMILY.auth + '/token?grant_type=password', {
      method: 'POST',
      headers: { 'apikey': FAMILY.key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: FAMILY.photoEmail, password: FAMILY.pw })
    }).then(familyParse).then(function (session) {
      var token = session && session.access_token;
      if (!token) { var noTok = new Error('no_session'); noTok.code = 'no_session'; throw noTok; }
      var ext = FAMILY_PHOTO_TYPES[file.type] || 'jpg';
      var rand = Math.random().toString(36).slice(2, 8);
      var path = section + '/' + Date.now() + '-' + rand + '.' + ext;

      function signOut() {
        return fetch(FAMILY.auth + '/logout', {
          method: 'POST',
          headers: { 'apikey': FAMILY.key, 'Authorization': 'Bearer ' + token }
        }).catch(function () { /* 폐기 실패해도 토큰은 메모리에서 버린다 */ });
      }

      return fetch(FAMILY.storage + '/object/' + FAMILY.bucket + '/' + path, {
        method: 'POST',
        headers: {
          'apikey': FAMILY.key,
          'Authorization': 'Bearer ' + token,
          'Content-Type': file.type || 'application/octet-stream',
          'cache-control': '3600',
          'x-upsert': 'false'
        },
        body: file
      }).then(function (res) {
        return res.text().then(function (txt) {
          if (!res.ok) {
            var data = null;
            try { data = txt ? JSON.parse(txt) : null; } catch (e) { data = null; }
            var msg = (data && (data.message || data.error)) || ('http_' + res.status);
            var err = new Error(String(msg));
            err.code = String(msg);
            err.status = res.status;
            throw err;
          }
          return FAMILY.storage + '/object/public/' + FAMILY.bucket + '/' + path;
        });
      }).then(function (publicUrl) {
        return signOut().then(function () { return publicUrl; });
      }, function (err) {
        return signOut().then(function () { throw err; });
      });
    });
    return signIn;
  }

  /* ───────────── 기록 추가 / 수정 / 삭제 ───────────── */
  function familyFormValues() {
    var formSection = currentFamilySection();
    /* 대회·수상은 DB 허용 섹션인 'certs' + meta.kind 로 저장합니다 */
    var section = formSection === 'awards' ? 'certs' : formSection;
    var v = {
      section: section,
      title: (familyEl('familyTitle').value || '').trim(),
      subtitle: (familyEl('familySubtitle').value || '').trim(),
      status: formSection === 'certs' ? (familyEl('familyStatus').value || FAMILY_CERT_STATUSES[0]) : '',
      entry_date: (familyEl('familyDate').value || '').trim(),
      body: (familyEl('familyBodyText').value || '').replace(/\r\n/g, '\n').trim(),
      meta: {}
    };
    if (formSection === 'awards') {
      v.meta.kind = (familyEl('familyKind') && familyEl('familyKind').value) || '대회';
    }
    if (section === 'works') {
      if (familyEl('familyFeatured')) v.meta.featured = !!familyEl('familyFeatured').checked;
      if (familyEl('familyTrack')) v.meta.track = familyEl('familyTrack').value || '작품';
    }
    if (section === 'school') {
      v.meta.semester = (familyEl('familySemester') && familyEl('familySemester').value) || '1-1';
      v.meta.sub = (familyEl('familySub') && familyEl('familySub').value) || 'goal';
    }
    if (section === 'movie') {
      var y = (familyEl('familyYear').value || '').trim();
      if (y) v.meta.year = y;
    }
    if (section === 'diary') {
      var who = familyEl('familyTeacherWho') ? (familyEl('familyTeacherWho').value || '') : '';
      var tt = (familyEl('familyTeacher').value || '').trim();
      if (tt) { v.meta.teacher = tt; v.meta.teacherWho = who || '선생님'; }
    }
    if (section === 'diary' && !v.title) {
      v.title = v.entry_date ? diaryDateLabel({ entry_date: v.entry_date }) : '';
    }
    if (section === 'story' && !v.title) v.title = '요리를 시작한 계기';
    return v;
  }

  function validateFamilyValues(v) {
    if (!v.title) {
      return { field: 'familyTitle', msg: v.section === 'diary' ? '날짜를 적어 주세요. (예: 2027-04-01)' : '제목을 적어 주세요.' };
    }
    if (v.title.length > 200) return { field: 'familyTitle', msg: '제목은 200자까지 쓸 수 있어요.' };
    if (v.subtitle.length > 300) return { field: 'familySubtitle', msg: '부제·기관은 300자까지 쓸 수 있어요.' };
    if (v.entry_date.length > 40) return { field: 'familyDate', msg: '날짜는 40자까지 쓸 수 있어요.' };
    if (v.section === 'diary' && v.entry_date && !parseDateKey(v.entry_date)) {
      return { field: 'familyDate', msg: '날짜는 2027-04-01 같은 형식으로 적어 주세요. (달력에 표시돼요)' };
    }
    if (v.body.length > 200000) return { field: 'familyBodyText', msg: '내용이 너무 길어요. 나눠서 저장해 주세요.' };
    if (v.section === 'diary' && v.meta.teacher && v.meta.teacher.length > 300) {
      return { field: 'familyTeacher', msg: '선생님 한마디는 300자까지 쓸 수 있어요.' };
    }
    return null;
  }

  function onFamilySubmit(ev) {
    ev.preventDefault();
    if (!FAMILY.pw) return;
    setFamilyMsg('familyFormError', '');
    var v = familyFormValues();
    var invalid = validateFamilyValues(v);
    if (invalid) {
      setFamilyMsg('familyFormError', invalid.msg, 'error');
      var f = familyEl(invalid.field);
      if (f) f.focus();
      return;
    }
    var editing = FAMILY.editingId;
    var existing = editing ? (FAMILY.entries || []).filter(function (e) { return e.id === editing; })[0] : null;
    var sortOrder = (existing && typeof existing.sort_order === 'number') ? existing.sort_order : 0;
    var saveBtn = familyEl('familySave');
    var cancelBtn = familyEl('familyCancelEdit');
    if (saveBtn) { saveBtn.disabled = true; saveBtn.textContent = '저장 중…'; }

    var imageUrl = (existing && existing.image_url) ? existing.image_url : '';
    if (FAMILY.photo.removedExisting && !FAMILY.photo.file) imageUrl = '';

    var flow = Promise.resolve(imageUrl);
    if (FAMILY.photo.file) {
      setFamilyMsg('familyFormMsg', '사진 업로드 중…', '');
      if (saveBtn) saveBtn.textContent = '사진 올리는 중…';
      flow = uploadFamilyPhoto(FAMILY.photo.file, v.section);
    }
    flow.then(function (url) {
      if (saveBtn) saveBtn.textContent = '저장 중…';
      setFamilyMsg('familyFormMsg', '저장 중…', '');
      return familyRequest(FAMILY.rest, '/rpc/upsert_seoyul_entry', {
        method: 'POST',
        headers: familyHeaders(),
        body: JSON.stringify({
          p_pw: FAMILY.pw,
          p_id: editing || null,
          p_section: v.section,
          p_title: v.title,
          p_subtitle: v.subtitle,
          p_status: v.status,
          p_entry_date: v.entry_date,
          p_body: v.body,
          p_image_url: url,
          p_sort_order: sortOrder,
          p_meta: v.meta || {}
        })
      });
    }).then(function () {
      if (v.section === 'school' && v.meta && v.meta.semester) {
        viewState.schoolSem = v.meta.semester;
        var subKey = v.meta.sub || 'goal';
        if (viewState.schoolOpen.indexOf(subKey) === -1) viewState.schoolOpen.push(subKey);
      }
      resetFamilyForm();
      setFamilyMsg('familyFormMsg', '저장되었어요!', 'ok');
      return loadFamilyEntries().then(function () { renderFamilyRecordList(); });
    }).catch(function (err) {
      setFamilyMsg('familyFormMsg', '');
      setFamilyMsg('familyFormError', mapFamilyError(err), 'error');
    }).then(function () {
      if (saveBtn) { saveBtn.disabled = false; saveBtn.textContent = '저장하기'; }
      if (cancelBtn) cancelBtn.hidden = !FAMILY.editingId;
    });
  }

  function renderFamilyRecordList() {
    var box = familyEl('familyRecordList');
    if (!box) return;
    var list = (FAMILY.entries || []).filter(function (e) { return e.section !== 'schedule'; }).slice().sort(function (a, b) {
      var sa = FAMILY_SECTION_ORDER.indexOf(a.section);
      var sb = FAMILY_SECTION_ORDER.indexOf(b.section);
      if (sa !== sb) return sa - sb;
      var oa = typeof a.sort_order === 'number' ? a.sort_order : 0;
      var ob = typeof b.sort_order === 'number' ? b.sort_order : 0;
      if (oa !== ob) return oa - ob;
      return String(b.created_at || '').localeCompare(String(a.created_at || ''));
    });
    box.innerHTML = '';
    if (!list.length) {
      var empty = document.createElement('p');
      empty.className = 'family-empty';
      empty.textContent = '아직 가족이 올린 기록이 없어요. 「기록 추가/수정」에서 첫 기록을 남겨 보세요.';
      box.appendChild(empty);
      return;
    }
    list.forEach(function (e) {
      var card = document.createElement('article');
      card.className = 'family-record';
      card.setAttribute('data-id', e.id);

      var top = document.createElement('div');
      top.className = 'family-record-top';
      var sec = document.createElement('span');
      sec.className = 'family-record-sec';
      var isAward = e.section === 'certs' && !!awardKindOf(e);
      sec.textContent = isAward ? '대회·수상' : (FAMILY_SECTION_LABELS[e.section] || e.section);
      top.appendChild(sec);
      if (e.section === 'school' && e.meta) {
        var sm = document.createElement('span');
        sm.className = 'family-record-status';
        sm.textContent = (e.meta.semester || '1-1') + ' · ' + schoolSubMeta(e.meta.sub || 'goal').label;
        top.appendChild(sm);
      }
      if (e.section === 'movie' && e.meta && e.meta.year) {
        var ym = document.createElement('span');
        ym.className = 'family-record-status';
        ym.textContent = e.meta.year;
        top.appendChild(ym);
      }
      if (e.section === 'diary' && e.meta && e.meta.teacher) {
        var tm = document.createElement('span');
        tm.className = 'family-record-status';
        tm.textContent = (e.meta.teacherWho || '선생님') + ' 한마디';
        top.appendChild(tm);
      }
      if (e.section === 'works' && e.meta && e.meta.track) {
        var wm = document.createElement('span');
        wm.className = 'family-record-status';
        wm.textContent = e.meta.track + (e.meta.featured ? ' · 대표' : '');
        top.appendChild(wm);
      }
      if (isAward) {
        var ak = document.createElement('span');
        ak.className = 'family-record-status';
        ak.textContent = awardKindOf(e);
        top.appendChild(ak);
      } else if (e.section === 'certs' && e.status) {
        var st = document.createElement('span');
        st.className = 'family-record-status';
        st.textContent = e.status;
        top.appendChild(st);
      }
      if (e.entry_date) {
        var dt = document.createElement('span');
        dt.className = 'family-record-date';
        dt.textContent = e.entry_date;
        top.appendChild(dt);
      }

      var title = document.createElement('h3');
      title.className = 'family-record-title';
      title.textContent = e.title || '';

      var sub = document.createElement('p');
      sub.className = 'family-record-sub';
      sub.textContent = [e.subtitle, e.body ? String(e.body).split('\n')[0].slice(0, 60) : ''].filter(Boolean).join(' · ');

      var acts = document.createElement('div');
      acts.className = 'family-record-actions';
      var edit = document.createElement('button');
      edit.type = 'button';
      edit.className = 'family-mini-btn';
      edit.textContent = '수정';
      edit.setAttribute('data-family-edit', e.id);
      var del = document.createElement('button');
      del.type = 'button';
      del.className = 'family-mini-btn is-danger';
      del.textContent = '삭제';
      del.setAttribute('data-family-del', e.id);
      acts.appendChild(edit);
      acts.appendChild(del);

      card.appendChild(top);
      card.appendChild(title);
      if (sub.textContent) card.appendChild(sub);
      card.appendChild(acts);
      box.appendChild(card);
    });
  }

  function startFamilyEdit(id) {
    var e = (FAMILY.entries || []).filter(function (x) { return x.id === id; })[0];
    if (!e) {
      setFamilyMsg('familyListMsg', '기록을 찾을 수 없어요. 다시 불러와 주세요.', 'error');
      return;
    }
    FAMILY.editingId = e.id;
    if (familyEl('familyEditId')) familyEl('familyEditId').value = e.id;
    var mm = e.meta || {};
    var sectionKey = (e.section === 'certs' && awardKindOf(e)) ? 'awards'
      : (FAMILY_SECTION_META[e.section] ? e.section
        : (e.section === 'journal' ? 'school' : (e.section === 'bakery' ? 'tour' : 'certs')));
    selectFamilySection(sectionKey);
    if (familyEl('familyTitle')) familyEl('familyTitle').value = e.title || '';
    if (familyEl('familySubtitle')) familyEl('familySubtitle').value = e.subtitle || '';
    if (familyEl('familyStatus')) {
      familyEl('familyStatus').value = (e.section === 'certs' && FAMILY_CERT_STATUSES.indexOf(e.status || '') !== -1)
        ? e.status : FAMILY_CERT_STATUSES[0];
    }
    if (familyEl('familyDate')) familyEl('familyDate').value = e.entry_date || '';
    if (familyEl('familyBodyText')) familyEl('familyBodyText').value = e.body || '';
    if (familyEl('familyKind')) familyEl('familyKind').value = mm.kind === '수상' ? '수상' : '대회';
    if (familyEl('familySemester')) familyEl('familySemester').value = mm.semester || (e.section === 'journal' ? '1-1' : '1-1');
    if (familyEl('familySub')) familyEl('familySub').value = e.section === 'journal' ? 'practice' : (mm.sub || 'goal');
    if (familyEl('familyYear')) familyEl('familyYear').value = mm.year || '';
    if (familyEl('familyFeatured')) familyEl('familyFeatured').checked = !!mm.featured;
    if (familyEl('familyTrack')) familyEl('familyTrack').value = mm.track || workTrack(e);
    if (familyEl('familyTeacherWho')) familyEl('familyTeacherWho').value = mm.teacherWho || '';
    if (familyEl('familyTeacher')) familyEl('familyTeacher').value = mm.teacher || '';
    resetFamilyPhoto(e.image_url || '');
    var cancelBtn = familyEl('familyCancelEdit');
    if (cancelBtn) cancelBtn.hidden = false;
    setFamilyTab('form');
    setFamilyMsg('familyFormMsg', '기록을 고치는 중이에요. 고친 뒤 저장하기를 눌러 주세요.', 'ok');
    setFamilyMsg('familyFormError', '');
    var sheet = document.querySelector('.family-sheet');
    if (sheet) sheet.scrollTop = 0;
    var title = familyEl('familyTitle');
    if (title) title.focus();
  }

  function confirmFamilyDelete(id, card) {
    if (!FAMILY.pw) return;
    setFamilyMsg('familyListMsg', '삭제하는 중…', '');
    if (card) {
      Array.prototype.forEach.call(card.querySelectorAll('button'), function (b) { b.disabled = true; });
    }
    familyRequest(FAMILY.rest, '/rpc/delete_seoyul_entry', {
      method: 'POST',
      headers: familyHeaders(),
      body: JSON.stringify({ p_pw: FAMILY.pw, p_id: id })
    }).then(function (ok) {
      if (ok === true) {
        setFamilyMsg('familyListMsg', '기록을 삭제했어요.', 'ok');
        if (FAMILY.editingId === id) resetFamilyForm();
      } else {
        setFamilyMsg('familyListMsg', '이미 삭제된 기록이에요.', '');
      }
      return loadFamilyEntries().then(function () { renderFamilyRecordList(); });
    }).catch(function (err) {
      setFamilyMsg('familyListMsg', mapFamilyError(err), 'error');
      renderFamilyRecordList();
    });
  }

  /* ───────────── 가족 일정 (등록 · 수정 · 삭제) ───────────── */
  function renderFamilySchedColors() {
    var wrap = familyEl('familySchedColors');
    if (!wrap) return;
    wrap.innerHTML = SCHED_COLORS.map(function (sc) {
      var on = sc.color === SCHED_DEFAULT_COLOR;
      return '<button type="button" class="family-color-chip' + (on ? ' is-active' : '') + '" style="--c:' + sc.color + '" data-sched-color="' + sc.color + '" aria-pressed="' + on + '"><i style="--c:' + sc.color + '" aria-hidden="true"></i>' + esc(sc.label) + '</button>';
    }).join('');
  }

  function currentSchedColor() {
    var wrap = familyEl('familySchedColors');
    var active = wrap ? wrap.querySelector('.family-color-chip.is-active') : null;
    return active ? active.getAttribute('data-sched-color') : SCHED_DEFAULT_COLOR;
  }

  function setSchedColor(color) {
    var sc = schedColorMeta(color);
    var wrap = familyEl('familySchedColors');
    if (!wrap) return;
    Array.prototype.forEach.call(wrap.querySelectorAll('.family-color-chip'), function (b) {
      var on = b.getAttribute('data-sched-color') === sc.color;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });
  }

  function schedDateLabel(e) {
    var s = parseDateKey(e && e.entry_date);
    if (!s) return (e && e.entry_date) || '날짜 미정';
    var end = schedEndKey(e);
    var sk = krDateFromKey(s), ek = krDateFromKey(end);
    var head = sk.y + '.' + pad2(sk.m) + '.' + pad2(sk.day) + ' (' + sk.wd + ')';
    if (end === s) return head;
    return head + ' ~ ' + (ek.y !== sk.y ? ek.y + '.' : '') + pad2(ek.m) + '.' + pad2(ek.day) + ' (' + ek.wd + ')';
  }

  function renderFamilyScheduleList() {
    var box = familyEl('familySchedList');
    if (box) {
      var list = familyEntriesOf('schedule').slice().sort(function (a, b) {
        var ka = parseDateKey(a.entry_date) || '9999-12-31';
        var kb = parseDateKey(b.entry_date) || '9999-12-31';
        return ka.localeCompare(kb) || String(a.created_at || '').localeCompare(String(b.created_at || ''));
      });
      if (!list.length) {
        box.innerHTML = '<p class="family-empty">아직 직접 등록한 일정이 없어요. 위에서 첫 일정을 등록해 보세요.</p>';
      } else {
        box.innerHTML = list.map(function (e) {
          var sc = schedColorMeta(e.meta && e.meta.color);
          var memo = String(e.body || '').trim();
          return '<article class="family-sched-item" data-id="' + esc(e.id) + '" style="--sc:' + sc.color + '">' +
            '<div class="family-sched-item-top">' +
              '<i class="family-sched-dot" aria-hidden="true"></i>' +
              '<span class="family-sched-date">' + esc(schedDateLabel(e)) + '</span>' +
              '<span class="family-sched-color">' + esc(sc.label) + '</span>' +
            '</div>' +
            '<h3 class="family-sched-title">' + esc(e.title || '일정') + '</h3>' +
            (memo ? '<p class="family-sched-memo">' + esc(memo) + '</p>' : '') +
            '<div class="family-sched-actions">' +
              '<button type="button" class="family-mini-btn" data-sched-edit="' + esc(e.id) + '">수정</button>' +
              '<button type="button" class="family-mini-btn is-danger" data-sched-del="' + esc(e.id) + '">삭제</button>' +
            '</div>' +
          '</article>';
        }).join('');
      }
    }
    var auto = familyEl('familySchedAuto');
    if (auto) {
      var evs = familyTimetreeEvents();
      if (!evs.length) {
        auto.innerHTML = '<p class="family-empty">연동된 타임트리 일정이 없어요.</p>';
      } else {
        auto.innerHTML = evs.map(function (ev) {
          var s = parseDateKey(ev.date || ev.start || '');
          var en = parseDateKey(ev.endDate || ev.end_date || ev.date || '') || s;
          var label = '';
          if (s) {
            var sk = krDateFromKey(s), ek = en ? krDateFromKey(en) : sk;
            label = schedRangeLabel(s, en) ? sk.m + '/' + sk.day + ' ~ ' + ek.m + '/' + ek.day
              : sk.m + '/' + sk.day + ' (' + sk.wd + ')';
          }
          return '<article class="family-sched-item is-auto">' +
            '<div class="family-sched-item-top">' +
              '<i class="family-sched-dot" style="--sc:' + esc(ev.color || CAL_CATS.timetree.color) + '" aria-hidden="true"></i>' +
              '<span class="family-sched-date">' + esc(label || ev.date || '') + '</span>' +
              '<span class="family-sched-badge">자동</span>' +
            '</div>' +
            '<h3 class="family-sched-title">' + esc(ev.title || '일정') + '</h3>' +
            '<p class="family-sched-auto-desc">' + esc(ev.label || CAL_CATS.timetree.label) + ' · 타임트리 연동 (읽기 전용)</p>' +
          '</article>';
        }).join('');
      }
    }
  }

  function resetFamilyScheduleForm() {
    FAMILY.schedEditingId = null;
    if (familyEl('familySchedId')) familyEl('familySchedId').value = '';
    if (familyEl('familySchedTitle')) familyEl('familySchedTitle').value = '';
    var t = todayKst();
    if (familyEl('familySchedStart')) familyEl('familySchedStart').value = calKeyOf(t.y, t.m, t.d);
    if (familyEl('familySchedEnd')) familyEl('familySchedEnd').value = '';
    if (familyEl('familySchedMemo')) familyEl('familySchedMemo').value = '';
    setSchedColor(SCHED_DEFAULT_COLOR);
    var cancelBtn = familyEl('familySchedCancel');
    if (cancelBtn) cancelBtn.hidden = true;
    var saveBtn = familyEl('familySchedSave');
    if (saveBtn && !saveBtn.disabled) saveBtn.textContent = '일정 등록';
  }

  function onScheduleSubmit(ev) {
    ev.preventDefault();
    if (!FAMILY.pw) return;
    setFamilyMsg('familyScheduleError', '');
    var title = (familyEl('familySchedTitle').value || '').trim();
    var startRaw = (familyEl('familySchedStart').value || '').trim();
    var endRaw = (familyEl('familySchedEnd').value || '').trim();
    var memo = (familyEl('familySchedMemo').value || '').replace(/\r\n/g, '\n').trim();
    var color = currentSchedColor();
    var startKey = /^\d{4}-\d{2}-\d{2}$/.test(startRaw) ? startRaw : '';
    var endKey = endRaw ? (/^\d{4}-\d{2}-\d{2}$/.test(endRaw) ? endRaw : '') : '';
    if (!title) { setFamilyMsg('familyScheduleError', '제목을 적어 주세요. (예: 베이커리 체험)', 'error'); if (familyEl('familySchedTitle')) familyEl('familySchedTitle').focus(); return; }
    if (title.length > 200) { setFamilyMsg('familyScheduleError', '제목은 200자까지 쓸 수 있어요.', 'error'); if (familyEl('familySchedTitle')) familyEl('familySchedTitle').focus(); return; }
    if (!startKey) { setFamilyMsg('familyScheduleError', '시작일을 골라 주세요.', 'error'); if (familyEl('familySchedStart')) familyEl('familySchedStart').focus(); return; }
    if (endRaw && !endKey) { setFamilyMsg('familyScheduleError', '종료일을 다시 골라 주세요.', 'error'); if (familyEl('familySchedEnd')) familyEl('familySchedEnd').focus(); return; }
    if (endKey && endKey < startKey) { setFamilyMsg('familyScheduleError', '종료일은 시작일과 같거나 뒤여야 해요.', 'error'); if (familyEl('familySchedEnd')) familyEl('familySchedEnd').focus(); return; }
    if (memo.length > 120) { setFamilyMsg('familyScheduleError', '메모는 120자까지 쓸 수 있어요.', 'error'); if (familyEl('familySchedMemo')) familyEl('familySchedMemo').focus(); return; }

    var editing = FAMILY.schedEditingId;
    var existing = editing ? (FAMILY.entries || []).filter(function (e) { return e.id === editing; })[0] : null;
    var meta = { color: color };
    if (endKey && endKey !== startKey) meta.endDate = endKey;
    var saveBtn = familyEl('familySchedSave');
    if (saveBtn) { saveBtn.disabled = true; saveBtn.textContent = '저장 중…'; }
    setFamilyMsg('familyScheduleMsg', '저장 중…', '');

    familyRequest(FAMILY.rest, '/rpc/upsert_seoyul_entry', {
      method: 'POST',
      headers: familyHeaders(),
      body: JSON.stringify({
        p_pw: FAMILY.pw,
        p_id: editing || null,
        p_section: 'schedule',
        p_title: title,
        p_subtitle: '',
        p_status: '',
        p_entry_date: startKey,
        p_body: memo,
        p_image_url: '',
        p_sort_order: (existing && typeof existing.sort_order === 'number') ? existing.sort_order : 0,
        p_meta: meta
      })
    }).then(function () {
      resetFamilyScheduleForm();
      var sk = krDateFromKey(startKey);
      viewState.calY = sk.y; viewState.calM = sk.m; viewState.calSel = startKey; viewState.calDay = startKey; viewState.calWeek = null;
      return loadFamilyEntries().then(function () {
        renderFamilyRecordList(); renderFamilyScheduleList();
        setFamilyMsg('familyScheduleMsg', editing ? '일정을 고쳤어요!' : '일정을 등록했어요!', 'ok');
      });
    }).catch(function (err) {
      setFamilyMsg('familyScheduleMsg', '');
      setFamilyMsg('familyScheduleError', mapFamilyError(err), 'error');
    }).then(function () {
      if (saveBtn) { saveBtn.disabled = false; saveBtn.textContent = FAMILY.schedEditingId ? '수정 저장' : '일정 등록'; }
      var cancelBtn = familyEl('familySchedCancel');
      if (cancelBtn) cancelBtn.hidden = !FAMILY.schedEditingId;
    });
  }

  function startScheduleEdit(id) {
    var e = (FAMILY.entries || []).filter(function (x) { return x.id === id; })[0];
    if (!e || e.section !== 'schedule') {
      setFamilyMsg('familyScheduleMsg', '일정을 찾을 수 없어요. 다시 불러와 주세요.', 'error');
      return;
    }
    FAMILY.schedEditingId = e.id;
    if (familyEl('familySchedId')) familyEl('familySchedId').value = e.id;
    if (familyEl('familySchedTitle')) familyEl('familySchedTitle').value = e.title || '';
    var startKey = parseDateKey(e.entry_date) || '';
    if (familyEl('familySchedStart')) familyEl('familySchedStart').value = startKey;
    var endKey = schedEndKey(e);
    if (familyEl('familySchedEnd')) familyEl('familySchedEnd').value = (endKey && endKey !== startKey) ? endKey : '';
    if (familyEl('familySchedMemo')) familyEl('familySchedMemo').value = String(e.body || '').trim();
    setSchedColor(schedColorOf(e));
    var cancelBtn = familyEl('familySchedCancel');
    if (cancelBtn) cancelBtn.hidden = false;
    var saveBtn = familyEl('familySchedSave');
    if (saveBtn) saveBtn.textContent = '수정 저장';
    setFamilyMsg('familyScheduleMsg', '일정을 고치는 중이에요. 고친 뒤 「수정 저장」을 눌러 주세요.', 'ok');
    setFamilyMsg('familyScheduleError', '');
    var sheet = document.querySelector('.family-sheet');
    if (sheet) sheet.scrollTop = 0;
    if (familyEl('familySchedTitle')) familyEl('familySchedTitle').focus();
  }

  function confirmScheduleDelete(id, card) {
    if (!FAMILY.pw) return;
    setFamilyMsg('familyScheduleMsg', '삭제하는 중…', '');
    if (card) Array.prototype.forEach.call(card.querySelectorAll('button'), function (b) { b.disabled = true; });
    familyRequest(FAMILY.rest, '/rpc/delete_seoyul_entry', {
      method: 'POST',
      headers: familyHeaders(),
      body: JSON.stringify({ p_pw: FAMILY.pw, p_id: id })
    }).then(function (ok) {
      var deleted = ok === true;
      if (deleted && FAMILY.schedEditingId === id) resetFamilyScheduleForm();
      return loadFamilyEntries().then(function () {
        renderFamilyRecordList(); renderFamilyScheduleList();
        if (deleted) setFamilyMsg('familyScheduleMsg', '일정을 삭제했어요.', 'ok');
        else setFamilyMsg('familyScheduleMsg', '이미 삭제된 일정이에요.', '');
      });
    }).catch(function (err) {
      setFamilyMsg('familyScheduleMsg', mapFamilyError(err), 'error');
      renderFamilyScheduleList();
    });
  }

  /* ───────────── 응원 관리 ───────────── */
  function loadFamilyCheers() {
    if (!FAMILY.pw) return;
    var box = familyEl('familyCheerList');
    if (box && !FAMILY.cheers.length) box.innerHTML = '<p class="family-empty">응원을 불러오는 중…</p>';
    FAMILY.cheersLoading = true;
    familyRequest(FAMILY.rest, '/rpc/admin_list_seoyul_cheers', {
      method: 'POST',
      headers: familyHeaders(),
      body: JSON.stringify({ p_pw: FAMILY.pw })
    }).then(function (rows) {
      FAMILY.cheers = Array.isArray(rows) ? rows : [];
      FAMILY.cheersLoading = false;
      renderFamilyCheerList();
    }).catch(function (err) {
      FAMILY.cheersLoading = false;
      if (box) box.innerHTML = '';
      setFamilyMsg('familyCheersMsg', mapFamilyError(err), 'error');
    });
  }

  function renderFamilyCheerList() {
    var box = familyEl('familyCheerList');
    if (!box) return;
    box.innerHTML = '';
    var list = FAMILY.cheers || [];
    if (!list.length) {
      var p = document.createElement('p');
      p.className = 'family-empty';
      p.textContent = '아직 응원이 없어요.';
      box.appendChild(p);
      return;
    }
    list.forEach(function (c) {
      var card = document.createElement('article');
      card.className = 'family-cheer' + (c.is_hidden ? ' is-hidden' : '');
      card.setAttribute('data-id', c.id);

      var top = document.createElement('div');
      top.className = 'family-cheer-top';
      var who = document.createElement('span');
      who.className = 'family-cheer-who';
      who.textContent = (c.author_name || '') + (c.relation && c.relation !== c.author_name ? ' · ' + c.relation : '');
      var date = document.createElement('span');
      date.className = 'family-cheer-date';
      date.textContent = formatCheerDate(c.created_at);
      top.appendChild(who);
      top.appendChild(date);

      var msg = document.createElement('p');
      msg.className = 'family-cheer-msg';
      msg.textContent = c.message || '';

      var foot = document.createElement('div');
      foot.className = 'family-cheer-foot';
      var badge = document.createElement('span');
      badge.className = 'family-cheer-badge';
      badge.textContent = c.is_hidden ? '숨김됨' : '보임';
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'family-mini-btn';
      btn.textContent = c.is_hidden ? '복원' : '숨김';
      btn.setAttribute('data-family-cheer-toggle', c.id);
      btn.setAttribute('data-hidden', c.is_hidden ? '1' : '0');
      foot.appendChild(badge);
      foot.appendChild(btn);

      card.appendChild(top);
      card.appendChild(msg);
      card.appendChild(foot);
      box.appendChild(card);
    });
  }

  /* ───────────── 이벤트 연결 ───────────── */
  function initFamilyGate() {
    var form = familyEl('familyGateForm');
    if (!form) return;
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var input = familyEl('familyPw');
      var pw = (input && input.value ? input.value : '').trim();
      if (!pw) { setFamilyMsg('familyGateError', '비밀번호를 넣어 주세요.', 'error'); if (input) input.focus(); return; }
      setFamilyMsg('familyGateError', '');
      var btn = familyEl('familyGateSubmit');
      if (btn) { btn.disabled = true; btn.textContent = '확인 중…'; }
      familyRequest(FAMILY.rest, '/rpc/verify_seoyul_admin', {
        method: 'POST',
        headers: familyHeaders(),
        body: JSON.stringify({ p_pw: pw })
      }).then(function (ok) {
        if (ok === true) {
          FAMILY.pw = pw;
          if (input) input.value = '';
          syncFamilyModal();
          setFamilyMsg('familyFormMsg', '');
          setFamilyTab('form');
          return loadFamilyEntries().then(function () { renderFamilyRecordList(); });
        }
        setFamilyMsg('familyGateError', '비밀번호가 맞지 않아요.', 'error');
      }).catch(function (err) {
        setFamilyMsg('familyGateError', mapFamilyError(err), 'error');
      }).then(function () {
        if (btn) { btn.disabled = false; btn.textContent = '들어가기'; }
        if (FAMILY.pw) {
          var t = familyEl('familyTitle');
          if (t) t.focus();
        }
      });
    });
  }

  function initFamilyAdmin() {
    renderFamilySectionPicker();
    renderFamilySchedColors();
    resetFamilyForm();
    resetFamilyScheduleForm();

    var openBtn = familyEl('familyAdminOpen');
    if (openBtn) openBtn.addEventListener('click', function () { openFamilyModal(); });

    var closeBtn = familyEl('familyClose');
    if (closeBtn) closeBtn.addEventListener('click', closeFamilyModal);

    var modal = familyEl('familyModal');
    if (modal) {
      Array.prototype.forEach.call(modal.querySelectorAll('[data-family-close]'), function (el) {
        el.addEventListener('click', closeFamilyModal);
      });
    }

    var lockBtn = familyEl('familyLock');
    if (lockBtn) {
      lockBtn.addEventListener('click', function () {
        lockFamilySession();
        syncFamilyModal();
        var pw = familyEl('familyPw');
        if (pw) pw.focus();
      });
    }

    var tabMap = [
      ['familyTabBtnForm', 'form'],
      ['familyTabBtnSchedule', 'schedule'],
      ['familyTabBtnList', 'list'],
      ['familyTabBtnCheers', 'cheers']
    ];
    tabMap.forEach(function (t) {
      var btn = familyEl(t[0]);
      if (btn) btn.addEventListener('click', function () { setFamilyTab(t[1]); });
    });

    var form = familyEl('familyForm');
    if (form) form.addEventListener('submit', onFamilySubmit);

    var cancelBtn = familyEl('familyCancelEdit');
    if (cancelBtn) {
      cancelBtn.addEventListener('click', function () {
        resetFamilyForm();
        setFamilyMsg('familyFormMsg', '');
        setFamilyMsg('familyFormError', '');
      });
    }

    var photoInput = familyEl('familyPhotoInput');
    if (photoInput) {
      photoInput.addEventListener('change', function () {
        var file = photoInput.files && photoInput.files[0];
        if (!file) return;
        setFamilyMsg('familyFormError', '');
        prepareFamilyPhoto(file).then(function (prepared) {
          if (FAMILY.photo.previewUrl) {
            try { URL.revokeObjectURL(FAMILY.photo.previewUrl); } catch (e) { /* noop */ }
          }
          FAMILY.photo.file = prepared.file;
          FAMILY.photo.previewUrl = URL.createObjectURL(prepared.file);
          FAMILY.photo.note = prepared.note || '';
          syncFamilyPhotoPreview();
        }).catch(function (err) {
          photoInput.value = '';
          var msg = (err && err.message === 'photo_size')
            ? '사진은 5MB까지 올릴 수 있어요. 더 작은 사진을 골라 주세요.'
            : 'JPG · PNG · WEBP · GIF 사진만 올릴 수 있어요.';
          setFamilyMsg('familyFormError', msg, 'error');
        });
      });
    }

    var photoRemove = familyEl('familyPhotoRemove');
    if (photoRemove) {
      photoRemove.addEventListener('click', function () {
        if (FAMILY.photo.previewUrl) {
          try { URL.revokeObjectURL(FAMILY.photo.previewUrl); } catch (e) { /* noop */ }
        }
        FAMILY.photo.file = null;
        FAMILY.photo.previewUrl = null;
        FAMILY.photo.note = '';
        if (FAMILY.photo.existingUrl) FAMILY.photo.removedExisting = true;
        var input = familyEl('familyPhotoInput');
        if (input) input.value = '';
        syncFamilyPhotoPreview();
      });
    }

    var recordList = familyEl('familyRecordList');
    if (recordList) {
      recordList.addEventListener('click', function (ev) {
        var editBtn = ev.target.closest('button[data-family-edit]');
        if (editBtn) {
          startFamilyEdit(editBtn.getAttribute('data-family-edit'));
          return;
        }
        var delBtn = ev.target.closest('button[data-family-del]');
        if (!delBtn) return;
        var id = delBtn.getAttribute('data-family-del');
        if (delBtn.getAttribute('data-confirm') === '1') {
          confirmFamilyDelete(id, delBtn.closest('.family-record'));
          return;
        }
        var acts = delBtn.parentNode;
        if (!acts) return;
        acts.innerHTML = '';
        var ask = document.createElement('span');
        ask.className = 'family-confirm-text';
        ask.textContent = '이 기록을 삭제할까요?';
        var yes = document.createElement('button');
        yes.type = 'button';
        yes.className = 'family-mini-btn is-danger';
        yes.textContent = '네, 삭제';
        yes.setAttribute('data-family-del', id);
        yes.setAttribute('data-confirm', '1');
        var no = document.createElement('button');
        no.type = 'button';
        no.className = 'family-mini-btn';
        no.textContent = '취소';
        no.addEventListener('click', function () { renderFamilyRecordList(); });
        acts.appendChild(ask);
        acts.appendChild(yes);
        acts.appendChild(no);
      });
    }

    /* ── 일정 탭: 색상 칩 · 폼 · 목록(수정/삭제) ── */
    var colorWrap = familyEl('familySchedColors');
    if (colorWrap) {
      colorWrap.addEventListener('click', function (ev) {
        var btn = ev.target.closest('button[data-sched-color]');
        if (!btn) return;
        setSchedColor(btn.getAttribute('data-sched-color'));
      });
    }
    var schedForm = familyEl('familyScheduleForm');
    if (schedForm) schedForm.addEventListener('submit', onScheduleSubmit);
    var schedCancel = familyEl('familySchedCancel');
    if (schedCancel) {
      schedCancel.addEventListener('click', function () {
        resetFamilyScheduleForm();
        setFamilyMsg('familyScheduleMsg', '');
        setFamilyMsg('familyScheduleError', '');
      });
    }
    var schedList = familyEl('familySchedList');
    if (schedList) {
      schedList.addEventListener('click', function (ev) {
        var editBtn = ev.target.closest('button[data-sched-edit]');
        if (editBtn) { startScheduleEdit(editBtn.getAttribute('data-sched-edit')); return; }
        var delBtn = ev.target.closest('button[data-sched-del]');
        if (!delBtn) return;
        var sid = delBtn.getAttribute('data-sched-del');
        if (delBtn.getAttribute('data-confirm') === '1') {
          confirmScheduleDelete(sid, delBtn.closest('.family-sched-item'));
          return;
        }
        var acts = delBtn.parentNode;
        if (!acts) return;
        acts.innerHTML = '';
        var ask = document.createElement('span');
        ask.className = 'family-confirm-text';
        ask.textContent = '이 일정을 삭제할까요?';
        var yes = document.createElement('button');
        yes.type = 'button';
        yes.className = 'family-mini-btn is-danger';
        yes.textContent = '네, 삭제';
        yes.setAttribute('data-sched-del', sid);
        yes.setAttribute('data-confirm', '1');
        var no = document.createElement('button');
        no.type = 'button';
        no.className = 'family-mini-btn';
        no.textContent = '취소';
        no.addEventListener('click', function () { renderFamilyScheduleList(); });
        acts.appendChild(ask);
        acts.appendChild(yes);
        acts.appendChild(no);
      });
    }

    var cheerList = familyEl('familyCheerList');
    if (cheerList) {
      cheerList.addEventListener('click', function (ev) {
        var btn = ev.target.closest('button[data-family-cheer-toggle]');
        if (!btn || !FAMILY.pw) return;
        var id = btn.getAttribute('data-family-cheer-toggle');
        var makeHidden = btn.getAttribute('data-hidden') !== '1';
        btn.disabled = true;
        btn.textContent = makeHidden ? '숨기는 중…' : '복원하는 중…';
        setFamilyMsg('familyCheersMsg', '');
        familyRequest(FAMILY.rest, '/rpc/admin_hide_seoyul_cheer', {
          method: 'POST',
          headers: familyHeaders(),
          body: JSON.stringify({ p_pw: FAMILY.pw, p_id: id, p_hidden: makeHidden })
        }).then(function (ok) {
          if (ok === true) {
            setFamilyMsg('familyCheersMsg', makeHidden ? '응원을 숨겼어요.' : '응원을 복원했어요.', 'ok');
          } else {
            setFamilyMsg('familyCheersMsg', '응원을 찾을 수 없어요.', 'error');
          }
          loadFamilyCheers();
          if (typeof reloadCheers === 'function') reloadCheers();
        }).catch(function (err) {
          setFamilyMsg('familyCheersMsg', mapFamilyError(err), 'error');
          btn.disabled = false;
          btn.textContent = makeHidden ? '숨김' : '복원';
        });
      });
    }

    initFamilyGate();

    document.addEventListener('keydown', function (ev) {
      if (ev.key !== 'Escape') return;
      var m = familyEl('familyModal');
      if (m && !m.hidden) closeFamilyModal();
    });

    loadFamilyEntries();

    if (location.hash.replace(/^#\/?/, '').trim() === 'admin') openFamilyModal();
  }

  /* ───────────── 섹션 필터 (작품 · 대학) ───────────── */
  function bindGallery() {
    var bar = document.getElementById('galleryFilters');
    var grid = document.getElementById('galleryGrid');
    if (!bar || !grid) return;
    bar.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-filter]');
      if (!btn) return;
      bar.querySelectorAll('.filter-chip').forEach(function (b) {
        var on = b === btn;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      grid.innerHTML = galleryContent(btn.dataset.filter);
      initCarousel();
    });
    grid.addEventListener('click', function (e) {
      var arrow = e.target.closest('[data-wc]');
      if (arrow) { wcStep(arrow.getAttribute('data-wc') === 'next' ? 1 : -1); return; }
      var dot = e.target.closest('[data-wc-dot]');
      if (dot) wcGo(parseInt(dot.getAttribute('data-wc-dot'), 10) || 0);
    });
    grid.addEventListener('keydown', function (e) {
      if (!e.target.closest || !e.target.closest('.wc-viewport')) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); wcStep(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); wcStep(-1); }
    });
  }

  function bindSchools() {
    var bar = document.getElementById('schoolFilters');
    var grid = document.getElementById('schoolGrid');
    if (!bar || !grid) return;
    bar.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-region]');
      if (!btn) return;
      bar.querySelectorAll('.filter-chip').forEach(function (b) {
        var on = b === btn;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      grid.innerHTML = schoolCardsHtml(btn.dataset.region);
    });
  }

  /* ───────────── 7페이지 전환 · 해시 라우터 (#home #school #library #movies #diary #tours #schools) ───────────── */
  var PAGE_KEYS = ['home', 'school', 'library', 'movies', 'diary', 'tours', 'schools', 'cheers'];
  var LEGACY_HASH = {
    'sec-top': 'home', 'sec-about': 'home', 'sec-growth': 'home', 'sec-certs': 'home', 'sec-works': 'home',
    'sec-portfolio': 'home', 'sec-homelib': 'home', 'sec-hometour': 'home', 'sec-calendar': 'home', 'sec-cheers': 'cheers',
    'sec-schools': 'schools', cheers: 'cheers', guestbook: 'cheers',
    about: 'home', growth: 'home', challenge: 'home', works: 'home', gallery: 'home', bakery: 'tours',
    journal: 'school', school: 'school', reading: 'library', library: 'library',
    movie: 'movies', movies: 'movies', diary: 'diary', tour: 'tours', tours: 'tours'
  };
  var SCROLL_TARGETS = { 'sec-about': 'home', 'sec-certs': 'home', 'sec-portfolio': 'home', 'sec-schoolphoto': 'home', 'sec-homelib': 'home', 'sec-hometour': 'home', 'sec-calendar': 'home' };

  var viewState = { page: 'home', schoolSem: '전체', schoolOpen: [], calY: null, calM: null, calSel: null, calView: 'month', calWeek: null, calDay: null, pmTrack: '전체', sgTrack: '전체', awardTab: '전체' };

  function navItems() { return (D.onepageNav && D.onepageNav.length) ? D.onepageNav : []; }

  function buildNav() {
    navList.innerHTML = navItems().map(function (n) {
      return '<li><a href="#' + n.id + '" data-page="' + n.id + '"' + (n.ariaLabel ? ' aria-label="' + esc(n.ariaLabel) + '"' : '') + '>' + n.label + '</a></li>';
    }).join('');
  }

  function setActivePage(key) {
    Array.prototype.forEach.call(navList.querySelectorAll('a[data-page]'), function (a) {
      var on = a.getAttribute('data-page') === key;
      a.classList.toggle('is-active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }

  function navOffset() {
    var nav = document.getElementById('primaryNav');
    var h = nav ? nav.getBoundingClientRect().height : 0;
    return Math.round(h) + 14;
  }

  function scrollToSection(id, smooth) {
    var el = document.getElementById(id);
    if (!el) return;
    var top = el.getBoundingClientRect().top + window.pageYOffset - navOffset();
    window.scrollTo({ top: Math.max(0, top), behavior: smooth ? 'smooth' : 'auto' });
  }

  function showPage(key, opts) {
    opts = opts || {};
    if (PAGE_KEYS.indexOf(key) === -1) key = 'home';
    closeViewModal();
    viewState.page = key;
    PAGE_KEYS.forEach(function (k) {
      var view = document.getElementById('page-' + k);
      if (!view) return;
      if (k === key) view.removeAttribute('hidden'); else view.setAttribute('hidden', '');
    });
    setActivePage(key);
    if (key === 'school') renderSchoolBody();
    if (key === 'home') renderCalendar();
    if (opts.hash !== false) {
      var want = '#' + key;
      if (location.hash !== want) {
        try { history.replaceState(null, '', location.pathname + location.search + want); } catch (e) { location.hash = key; }
      }
    }
    if (opts.keepScroll !== true) {
      window.scrollTo({ top: 0, behavior: opts.smooth ? 'smooth' : 'auto' });
    }
    requestAnimationFrame(function () {
      syncChromeVar();
      updateNavTheme();
      if (opts.scrollTo) scrollToSection(opts.scrollTo, !!opts.smooth);
    });
  }

  function routeFromHash(smooth) {
    var raw = location.hash.replace(/^#\/?/, '').trim();
    if (!raw) { showPage('home'); return; }
    if (raw === 'admin') { showPage('home', { hash: false }); openFamilyModal(); return; }
    if (raw.indexOf('sec-') === 0 && SCROLL_TARGETS[raw]) {
      showPage('home', { hash: false, scrollTo: raw, smooth: !!smooth });
      return;
    }
    var key = (PAGE_KEYS.indexOf(raw) !== -1) ? raw : (LEGACY_HASH[raw] || 'home');
    showPage(key, { hash: false });
  }

  /* ───────────── 커버(딥 네이비) 높이·네비 테마 동기화 ───────────── */
  function syncChromeVar() {
    var header = document.querySelector('.site-header');
    var nav = document.getElementById('primaryNav');
    if (!header) return;
    var h = header.offsetHeight + (nav ? nav.offsetHeight : 0);
    document.documentElement.style.setProperty('--chrome-h', h + 'px');
  }

  function updateNavTheme() {
    var nav = document.getElementById('primaryNav');
    if (!nav) return;
    var hero = (viewState.page === 'home') ? document.getElementById('coverHero') : null;
    if (!hero) { document.body.classList.add('is-past-cover'); return; }
    var navH = nav.getBoundingClientRect().height;
    var past = hero.getBoundingClientRect().bottom <= navH + 1;
    document.body.classList.toggle('is-past-cover', past);
  }

  function watchCoverChrome() {
    syncChromeVar();
    updateNavTheme();
    var brand = document.querySelector('.brand');
    if (brand) {
      brand.addEventListener('click', function (e) {
        e.preventDefault();
        showPage('home');
      });
    }
    var ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () { ticking = false; updateNavTheme(); });
    }, { passive: true });
    window.addEventListener('resize', function () {
      syncChromeVar();
      updateNavTheme();
    });
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(function () { syncChromeVar(); updateNavTheme(); });
    }
  }

  /* ───────────── 캘린더 달 이동 · 마퀴 넘기기 ───────────── */
  function shiftMonth(delta) {
    var t = todayKst();
    if (!viewState.calY) { viewState.calY = t.y; viewState.calM = t.m; }
    var m = viewState.calM + delta, y = viewState.calY;
    if (m < 1) { m = 12; y--; }
    if (m > 12) { m = 1; y++; }
    viewState.calM = m; viewState.calY = y; viewState.calSel = null;
    renderCalendar();
  }

  function shiftCal(delta) {
    var v = viewState.calView || 'month';
    if (v === 'week') shiftWeek(delta);
    else if (v === 'day') shiftDay(delta);
    else shiftMonth(delta);
  }

  /* 주별: 고정 달력 주차(그 주 일~토) 안에서만 이동 */
  function shiftWeek(delta) {
    var y = viewState.calY, m = viewState.calM, wk = viewState.calWeek || 1;
    var info = calMonthInfo(y, m);
    var n = wk + delta;
    if (n >= 1 && n <= info.rows) { viewState.calWeek = n; renderCalendar(); return; }
    var start = calWeekStart(y, m, wk);
    var nd = new Date(start.getFullYear(), start.getMonth(), start.getDate() + delta * 7);
    var ny = nd.getFullYear(), nm = nd.getMonth() + 1;
    var ni = calMonthInfo(ny, nm);
    var row = Math.floor((ni.first + nd.getDate() - 1) / 7) + 1;
    viewState.calY = ny; viewState.calM = nm; viewState.calWeek = row;
    renderCalendar();
  }

  /* 일별: 딱 하루만. 전날/다음날 이동 */
  function shiftDay(delta) {
    var t = todayKst();
    var key = viewState.calDay || viewState.calSel || calKeyOf(t.y, t.m, t.d);
    var p = key.split('-');
    var d = new Date(+p[0], +p[1] - 1, +p[2] + delta);
    viewState.calDay = calKeyFromDate(d);
    viewState.calY = d.getFullYear(); viewState.calM = d.getMonth() + 1;
    viewState.calSel = viewState.calDay;
    renderCalendar();
  }

  function pmStep(wrap, dir) {
    if (!wrap) return;
    var vp = wrap.querySelector('.pm-viewport');
    var item = wrap.querySelector('.pm-item');
    if (!vp || !item) return;
    var w = item.getBoundingClientRect().width + 14;
    try { vp.scrollBy({ left: dir * w, behavior: 'smooth' }); } catch (e) { vp.scrollLeft += dir * w; }
    wrap.classList.add('is-paused');
    if (wrap._pmResume) clearTimeout(wrap._pmResume);
    wrap._pmResume = setTimeout(function () { wrap.classList.remove('is-paused'); }, 2600);
  }

  /* ───────────── 전역 이벤트 위임 ───────────── */
  function bindGlobalEvents() {
    document.addEventListener('click', function (ev) {
      var t = ev.target;
      if (!t || !t.closest) return;

      var vmBtn = t.closest('[data-view-mode]');
      if (vmBtn) {
        var vmBar = vmBtn.closest('[data-vm-bar]');
        setViewMode(vmBar ? vmBar.getAttribute('data-vm-bar') : '', vmBtn.getAttribute('data-view-mode'));
        return;
      }

      var vmClose = t.closest('[data-vm-close]');
      if (vmClose) { closeViewModal(); return; }

      var vmOpen = t.closest('[data-vm-open]');
      if (vmOpen) {
        var vk = vmOpen.getAttribute('data-vm-open') || '';
        var ci = vk.indexOf(':');
        openViewModal(ci === -1 ? '' : vk.slice(0, ci), ci === -1 ? vk : vk.slice(ci + 1));
        return;
      }

      var navA = t.closest('a[data-page]');
      if (navA) { ev.preventDefault(); showPage(navA.getAttribute('data-page')); return; }

      var gotoA = t.closest('[data-goto-page]');
      if (gotoA) {
        ev.preventDefault();
        var pg = gotoA.getAttribute('data-goto-page');
        var sem = gotoA.getAttribute('data-sem');
        var sub = gotoA.getAttribute('data-sub');
        if (sem) {
          viewState.schoolSem = sem;
          if (sub && viewState.schoolOpen.indexOf(sub) === -1) viewState.schoolOpen.push(sub);
          renderSchoolBody();
        }
        if (gotoA.getAttribute('data-open-family') === '1') { openFamilyModal(); return; }
        var sc = gotoA.getAttribute('data-scroll');
        showPage(pg, { scrollTo: sc || null });
        return;
      }

      var scrollBtn = t.closest('[data-scroll]');
      if (scrollBtn) { ev.preventDefault(); scrollToSection(scrollBtn.getAttribute('data-scroll'), true); return; }

      var semChip = t.closest('[data-sem-chip]');
      if (semChip) {
        viewState.schoolSem = semChip.getAttribute('data-sem-chip');
        renderSchoolBody();
        return;
      }

      var pmTab = t.closest('[data-pm-tab]');
      if (pmTab) {
        var tr = pmTab.getAttribute('data-pm-tab');
        if (PM_TABS.indexOf(tr) !== -1) { viewState.pmTrack = tr; renderPortfolioMarquee(); }
        return;
      }

      var sgTab = t.closest('[data-sg-tab]');
      if (sgTab) {
        var st = sgTab.getAttribute('data-sg-tab');
        if (SG_TABS.indexOf(st) !== -1) { viewState.sgTrack = st; renderSchoolGallery(); }
        return;
      }

      var awardTab = t.closest('[data-award-tab]');
      if (awardTab) {
        var at = awardTab.getAttribute('data-award-tab');
        if (AWARD_TABS.indexOf(at) !== -1) { viewState.awardTab = at; renderAwards(); }
        return;
      }

      var calPick = t.closest('[data-cal-pick]');
      if (calPick) {
        viewState.calDay = calPick.getAttribute('data-cal-pick');
        viewState.calSel = viewState.calDay;
        renderCalendar();
        return;
      }

      var calWeekBtn = t.closest('[data-cal-week]');
      if (calWeekBtn) {
        viewState.calWeek = parseInt(calWeekBtn.getAttribute('data-cal-week'), 10) || 1;
        renderCalendar();
        return;
      }

      var calViewBtn = t.closest('[data-cal-view]');
      if (calViewBtn) {
        var cv = calViewBtn.getAttribute('data-cal-view');
        if (['month', 'week', 'day'].indexOf(cv) !== -1) {
          viewState.calView = cv;
          var tt = todayKst();
          var tk = calKeyOf(tt.y, tt.m, tt.d);
          if (cv === 'day' && !viewState.calDay) viewState.calDay = viewState.calSel || tk;
          if (cv === 'week') {
            var bkey = viewState.calDay || viewState.calSel;
            var bk = bkey ? krDateFromKey(bkey) : null;
            if (bk && bk.y === viewState.calY && bk.m === viewState.calM) {
              var wi = calMonthInfo(viewState.calY, viewState.calM);
              viewState.calWeek = Math.floor((wi.first + bk.day - 1) / 7) + 1;
            } else if (viewState.calY === tt.y && viewState.calM === tt.m) {
              var wi2 = calMonthInfo(tt.y, tt.m);
              viewState.calWeek = Math.floor((wi2.first + tt.d - 1) / 7) + 1;
            } else if (!viewState.calWeek) {
              viewState.calWeek = 1;
            }
          }
          renderCalendar();
        }
        return;
      }

      var calBtn = t.closest('[data-cal]');
      if (calBtn) {
        var act = calBtn.getAttribute('data-cal');
        if (act === 'prev-day' || act === 'next-day') shiftDay(act === 'next-day' ? 1 : -1);
        else shiftCal(act === 'next' ? 1 : -1);
        return;
      }

      var dayBtn = t.closest('[data-day]');
      if (dayBtn) {
        var dk = dayBtn.getAttribute('data-day');
        var map = calendarMap();
        viewState.calSel = (viewState.calSel === dk) ? null : (map[dk] ? dk : null);
        if (viewState.calSel) {
          viewState.calDay = viewState.calSel;
          var sk = krDateFromKey(viewState.calSel);
          var si = calMonthInfo(sk.y, sk.m);
          viewState.calWeek = Math.floor((si.first + sk.day - 1) / 7) + 1;
        }
        renderCalendar();
        return;
      }

      var pmBtn = t.closest('[data-pm]');
      if (pmBtn) {
        pmStep(pmBtn.closest('.pm-wrap'), pmBtn.getAttribute('data-pm') === 'next' ? 1 : -1);
        return;
      }
    });

    /* 상세 모달 — Esc 닫기 · 카드(role=button) Enter/Space 열기 */
    document.addEventListener('keydown', function (ev) {
      var modal = document.getElementById('viewModal');
      if (modal && !modal.hidden) {
        if (ev.key === 'Escape' || ev.key === 'Esc') { ev.preventDefault(); closeViewModal(); }
        return;
      }
      var card = (ev.target && ev.target.closest) ? ev.target.closest('.vm-card[data-vm-open]') : null;
      if (card && (ev.key === 'Enter' || ev.key === ' ' || ev.key === 'Spacebar')) {
        ev.preventDefault();
        var vk = card.getAttribute('data-vm-open') || '';
        var ci = vk.indexOf(':');
        openViewModal(ci === -1 ? '' : vk.slice(0, ci), ci === -1 ? vk : vk.slice(ci + 1));
      }
    });

    /* details(toggle) — 학교생활 아코디언 열림 상태 기억 (toggle 은 버블하지 않아 캡처로 듣는다) */
    document.addEventListener('toggle', function (ev) {
      var d = ev.target;
      if (!d || !d.matches || !d.matches('.sc-card')) return;
      var sub = d.getAttribute('data-sub');
      var i = viewState.schoolOpen.indexOf(sub);
      if (d.open && i === -1) viewState.schoolOpen.push(sub);
      if (!d.open && i !== -1) viewState.schoolOpen.splice(i, 1);
    }, true);

    /* 손가락으로 잡고 있는 동안은 마퀴를 멈춘다 (hover/focus 는 CSS 로 멈춤) */
    document.addEventListener('touchstart', function (ev) {
      var w = ev.target && ev.target.closest ? ev.target.closest('.pm-wrap') : null;
      if (!w) return;
      w.classList.add('is-paused');
      if (w._pmResume) { clearTimeout(w._pmResume); w._pmResume = null; }
    }, { passive: true });
    function resumeTouched() {
      Array.prototype.forEach.call(document.querySelectorAll('.pm-wrap.is-paused'), function (w) {
        if (w._pmResume) clearTimeout(w._pmResume);
        w._pmResume = setTimeout(function () { w.classList.remove('is-paused'); }, 2200);
      });
    }
    document.addEventListener('touchend', resumeTouched, { passive: true });
    document.addEventListener('touchcancel', resumeTouched, { passive: true });

    window.addEventListener('hashchange', function () { routeFromHash(false); });
  }

  /* ───────────── 시작 ───────────── */
  function boot() {
    main.innerHTML =
      homePageHtml() +
      schoolPageHtml() +
      libraryPageHtml() +
      moviesPageHtml() +
      diaryPageHtml() +
      toursPageHtml() +
      schoolsPageHtml() +
      cheersPageHtml();

    var slot = document.getElementById('heroArtSlot');
    if (slot && heroTpl) {
      slot.textContent = '';
      slot.appendChild(heroTpl.content.cloneNode(true));
    }

    document.title = D.site.name + ' · ' + D.site.tagline;

    buildNav();
    bindSchools();
    initCheers();
    watchCoverChrome();
    initFamilyAdmin();
    bindGlobalEvents();

    showPage('home', { hash: false, keepScroll: true });
    routeFromHash(false);

    requestAnimationFrame(function () { syncChromeVar(); updateNavTheme(); });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
