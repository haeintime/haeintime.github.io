/* =========================================================
   서율의 파티세리 여정 — 원페이지(단일 스크롤) 매거진 룩북
   · 모든 섹션을 한 페이지에 그리고, 상단 메뉴는 스무스 스크롤 앵커
   · #sec-top → #sec-about → #sec-growth → #sec-certs → #sec-dream
     → #sec-works → #sec-journal → #sec-reading → #sec-bakery
     → #sec-cheers → #sec-schools
   · #sec-cheers 는 Supabase public.seoyul_cheers 실시간 연동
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

  function emptyArt(name) {
    return '<div class="empty-art" aria-hidden="true">' +
      '<svg viewBox="0 0 120 120">' +
        '<circle cx="60" cy="60" r="58" fill="#F2F6FA"/>' +
        '<circle cx="60" cy="60" r="50" fill="#FAFBFD" stroke="#C9DEEE" stroke-width="1"/>' +
        '<circle cx="60" cy="60" r="44" fill="none" stroke="#CFDCE7" stroke-width=".8" stroke-dasharray="1 5" stroke-linecap="round"/>' +
        '<circle cx="98" cy="30" r="2.6" fill="#B4534D"/>' +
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

  /* ───────────── 성장 타임라인 ───────────── */
  function timelineItems(timeline, markLatest) {
    var total = timeline.length;
    return timeline.map(function (t, i) {
      var latest = markLatest && i === total - 1 && total > 1;
      return '<li class="tl-item' + (latest ? ' is-latest' : '') + '">' +
        '<div class="tl-rail"><span class="tl-no" aria-hidden="true">' + pad2(i + 1) + '</span><span class="tl-dot" aria-hidden="true"></span></div>' +
        '<div class="tl-content">' +
          '<span class="tl-year-line"><span class="tl-year">' + t.year + '</span>' + (latest ? '<span class="tl-flag">Latest</span>' : '') + '</span>' +
          '<h3>' + t.title + '</h3>' +
          '<p>' + t.desc + '</p>' +
        '</div>' +
      '</li>';
    }).join('');
  }

  /* ───────────── 자격증 로드맵 ───────────── */
  function certStatusClass(status) {
    if (status === '취득 완료') return 'is-done';
    if (status === '필기 합격') return 'is-passed';
    if (String(status || '').indexOf('준비') !== -1) return 'is-prep';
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

  function certSummaryBar(certs) {
    var s = certSummary(certs);
    var parts = [
      { key: 'prep', label: '준비 중', n: s.prep },
      { key: 'passed', label: '필기 합격', n: s.passed },
      { key: 'planned', label: '예정', n: s.planned },
      { key: 'done', label: '취득', n: s.done }
    ].filter(function (p) { return p.key !== 'passed' || p.n > 0; });
    return '<div class="cert-summary" role="group" aria-label="자격증 현황 요약">' +
      '<span class="cert-summary-title">자격증 현황</span>' +
      '<ul class="cert-summary-list">' +
        parts.map(function (p) {
          return '<li class="cert-summary-item is-' + p.key + '"><span class="cert-summary-label">' + p.label + '</span><span class="cert-summary-num">' + p.n + '</span></li>';
        }).join('') +
      '</ul>' +
    '</div>';
  }

  function certCard(c, i) {
    var st = certStatusClass(c.status);
    var hasRecord = !!(c.acquired || c.licenseNo);
    var rec = hasRecord ? [c.acquired, c.licenseNo].filter(Boolean).join(' · ') : '취득 후 기록';
    return '<li class="cert-card ' + st + '">' +
      '<div class="cert-card-top">' +
        '<span class="cert-no" aria-hidden="true">' + pad2(i + 1) + '</span>' +
        '<span class="cert-status ' + st + '">' + (c.status || '예정') + '</span>' +
      '</div>' +
      '<h3 class="cert-name">' + c.name + '</h3>' +
      (c.when ? '<p class="cert-when"><span class="cert-label">목표·시기</span><span class="cert-when-val">' + c.when + '</span></p>' : '') +
      (c.memo ? '<p class="cert-memo">' + c.memo + '</p>' : '') +
      '<p class="cert-record"><span class="cert-label">취득일 / 자격번호</span><span class="cert-record-slot' + (hasRecord ? '' : ' is-empty') + '">' + rec + '</span></p>' +
    '</li>';
  }

  function certBoard(certs, variant) {
    return '<ol class="cert-board cert-board--' + variant + '">' + (certs || []).map(certCard).join('') + '</ol>';
  }

  function competitionSection() {
    var p = D.challenge;
    var items = p.competitions || [];
    if (!items.length) return emptyState(p.competitionsEmptyTitle, p.competitionsEmptyDesc, 'medal');
    var fields = [['name', '대회·자격증'], ['organizer', '주관기관'], ['date', '응시일'], ['prep', '준비 과정'], ['result', '결과'], ['review', '돌아보기']];
    return '<div class="work-grid">' + items.map(function (it) {
      var rows = fields.slice(1).filter(function (f) { return it[f[0]]; });
      return '<article class="work-card"><div class="work-body">' +
        '<span class="badge">' + fields[0][1] + '</span>' +
        '<h3 class="work-title">' + (it.name || '기록') + '</h3>' +
        rows.map(function (f) { return '<p class="work-row"><strong>' + f[1] + '</strong> ' + it[f[0]] + '</p>'; }).join('') +
      '</div></article>';
    }).join('') + '</div>';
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

  function galleryContent(filter) {
    var all = D.gallery.items || [];
    var items = (!filter || filter === '전체') ? all : all.filter(function (it) {
      var cat = it.category || '';
      return cat === filter || cat.split(/\s*[·/]\s*/).indexOf(filter) !== -1;
    });
    if (!items.length) {
      var desc = (all.length && filter !== '전체')
        ? '‘' + filter + '’ 카테고리의 첫 작품을 기다리고 있습니다.'
        : D.gallery.emptyDesc;
      return emptyState(D.gallery.emptyTitle, desc, 'cake');
    }
    return '<div class="work-grid">' + items.map(workCard).join('') + '</div>';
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
    var items = latestByKey(p.items, 3, 'period');
    if (items.length) {
      return '<ol class="shelf">' + items.map(function (it, i) {
        return '<li class="shelf-slot is-filled">' +
          '<span class="shelf-slot-no" aria-hidden="true">' + pad2(i + 1) + '</span>' +
          '<h3 class="shelf-book-title">' + (it.title || '책') + '</h3>' +
          '<p class="shelf-book-meta">' + [it.author, it.period].filter(Boolean).join(' · ') + '</p>' +
          (it.summary ? '<p class="shelf-book-note">' + it.summary + '</p>' : '') +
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
    var items = latestByDate(p.items, 3);
    if (items.length) {
      return '<ol class="note-slots">' + items.map(function (it, i) {
        return '<li class="note-slot is-filled">' +
          '<div class="note-slot-top"><span class="note-slot-no" aria-hidden="true">' + pad2(i + 1) + '</span>' + (it.date ? '<span class="note-slot-date">' + it.date + '</span>' : '') + '</div>' +
          '<h3 class="note-slot-title">' + (it.name || '탐방 기록') + '</h3>' +
          (it.menu ? '<p class="note-slot-row"><strong>선택한 메뉴</strong> ' + it.menu + '</p>' : '') +
          (it.taste || it.found ? '<p class="note-slot-note">' + (it.found || it.taste) + '</p>' : '') +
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
    var chevron = '<svg class="school-chevron" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 6l5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    return '<details class="school-card" data-region="' + esc(s.region) + '">' +
      '<summary class="school-summary">' +
        '<span class="school-no" aria-hidden="true">' + pad2(i + 1) + '</span>' +
        '<h3 class="school-name">' + esc(s.summaryName || s.name) + '</h3>' +
        '<span class="school-badge">' + esc(s.badge) + '</span>' +
        chevron +
      '</summary>' +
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
    '</details>';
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
              '<a class="btn btn-primary" href="#sec-about">서율 소개 보기</a>' +
              '<a class="btn btn-ghost" href="#sec-cheers">응원 남기기</a>' +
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
      '<div class="statement">' +
        '<div class="wrap statement-inner">' +
          '<span class="quote-mark" aria-hidden="true">“</span>' +
          '<h2 class="display statement-title">' + h.statement.title.join('<br>') + '</h2>' +
          '<p class="statement-desc">' + h.statement.desc.join('<br>') + '</p>' +
        '</div>' +
      '</div>' +
    '</section>';
  }

  /* =========================================================
     2. #sec-about — Chapter 01 · 서율 소개
     ========================================================= */
  function aboutSection() {
    var p = D.about;
    var milestone = (p.desc && p.desc.length)
      ? '<p class="lb-milestone"><span class="lb-milestone-mark" aria-hidden="true"></span><span>' + p.desc.join(' · ') + '</span></p>'
      : '';
    var glance = p.cards.map(function (c, i) {
      return '<li>' +
        '<span class="g-no">' + pad2(i + 1) + '</span>' +
        '<span class="icon-tile g-icon">' + icon(c.icon) + '</span>' +
        '<span class="g-title">' + c.title + '</span>' +
      '</li>';
    }).join('');
    var cards = p.cards.map(function (c) {
      return '<article class="info-card">' +
        '<span class="icon-tile">' + icon(c.icon) + '</span>' +
        '<h3>' + c.title + '</h3>' +
        (c.desc ? '<p>' + c.desc + '</p>' : '') +
        (c.items ? '<ul class="item-chips">' + c.items.map(function (i) { return '<li>' + i + '</li>'; }).join('') + '</ul>' : '') +
        (c.note ? '<p class="note">' + c.note + '</p>' : '') +
      '</article>';
    }).join('');
    return '<section class="lb lb-about" id="sec-about" aria-labelledby="aboutTitle">' +
      '<div class="wrap">' +
        '<div class="lb-about-grid">' +
          '<div class="lb-about-copy">' +
            chapterLine('Chapter 01', 'About Seoyul') +
            '<h2 class="display lb-title" id="aboutTitle">' + lines(p.title) + '</h2>' +
            '<p class="lb-lead">' + p.lead + '</p>' +
            milestone +
          '</div>' +
          '<aside class="lb-about-aside" aria-label="한서율 한눈에 보기">' +
            '<p class="lb-aside-label">Seoyul at a glance</p>' +
            '<ul class="lb-glance">' + glance + '</ul>' +
          '</aside>' +
        '</div>' +
        '<div class="about-grid lb-about-cards">' + cards + '</div>' +
      '</div>' +
    '</section>';
  }

  /* =========================================================
     3. #sec-growth — Chapter 02 · 성장 타임라인
     ========================================================= */
  function growthSection() {
    var p = D.growth;
    var months = (p.months && p.months.length)
      ? '<ol class="month-review-list">' + p.months.map(function (m) {
          return '<li class="journal-card">' +
            '<div class="journal-head"><h3>' + monthLabel(m.month) + ' 돌아보기</h3></div>' +
            (m.learned ? '<p class="journal-row"><strong>새롭게 배운 것</strong> ' + m.learned + '</p>' : '') +
            (m.hardest ? '<p class="journal-row"><strong>어려움에서 얻은 것</strong> ' + m.hardest + '</p>' : '') +
            (m.next ? '<p class="journal-row"><strong>다음 달의 도전</strong> ' + m.next + '</p>' : '') +
          '</li>';
        }).join('') + '</ol>'
      : '';
    var qs = p.questions.map(function (q, i) {
      return '<li><span class="q-no">Q' + (i + 1) + '</span><span>' + q + '</span></li>';
    }).join('');
    return '<section class="lb lb-growth" id="sec-growth" aria-labelledby="growthTitle">' +
      '<div class="wrap">' +
        '<div class="lb-growth-grid">' +
          '<div class="lb-growth-copy">' +
            chapterLine('Chapter 02', 'My Growth') +
            '<h2 class="display lb-title" id="growthTitle">' + lines(p.title) + '</h2>' +
            '<p class="lb-lead">' + p.lead + '</p>' +
          '</div>' +
          '<div class="lb-growth-tl">' +
            '<p class="lb-mini-label">' + p.timelineTitle + '</p>' +
            '<ol class="growth-timeline lb-timeline">' + timelineItems(p.timeline, true) + '</ol>' +
          '</div>' +
        '</div>' +
        months +
        '<div class="growth-pair">' +
          '<div class="info-card">' +
            '<span class="icon-tile">' + icon('pen') + '</span>' +
            '<h3>' + p.nextTitle + '</h3>' +
            '<p>' + p.nextDesc + '</p>' +
          '</div>' +
          '<div class="info-card">' +
            '<span class="icon-tile">' + icon('sparkle') + '</span>' +
            '<h3>' + p.questionsTitle + '</h3>' +
            '<ul class="question-list">' + qs + '</ul>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</section>';
  }

  /* =========================================================
     4. #sec-certs — Chapter 03 · 자격증 & 도전
     ========================================================= */
  function certsSection() {
    var p = D.challenge;
    var certs = p.certificates || [];
    return '<section class="lb lb-certs" id="sec-certs" aria-labelledby="certsTitle">' +
      '<div class="wrap">' +
        '<div class="lb-certs-head">' +
          '<div class="lb-certs-copy">' +
            chapterLine('Chapter 03', 'Certificates &amp; Challenge') +
            '<h2 class="display lb-title" id="certsTitle"><span>' + p.homeTitle + '</span></h2>' +
            '<p class="lb-lead">' + p.certificatesLead + '</p>' +
          '</div>' +
          certSummaryBar(certs) +
        '</div>' +
        certBoard(certs, 'home') +
        '<div class="lb-subblock">' +
          '<p class="lb-mini-label">' + p.competitionsTitle + '</p>' +
          competitionSection() +
        '</div>' +
      '</div>' +
    '</section>';
  }

  /* =========================================================
     5. #sec-dream — Chapter 04 · 나의 꿈
     ========================================================= */
  function dreamSection() {
    var p = D.dream;
    var steps = p.steps.map(function (s) {
      return '<article class="step-card">' +
        '<span class="step-no">' + s.no + '</span>' +
        '<h3>' + s.title + '</h3>' +
        '<p>' + s.desc + '</p>' +
      '</article>';
    }).join('');
    var note = '<div class="note-card">' +
      '<h3>' + icon('pen') + '<span>' + p.note.title + '</span></h3>' +
      '<ul class="item-chips rose">' + p.note.items.map(function (i) { return '<li>' + i + '</li>'; }).join('') + '</ul>' +
    '</div>';
    return '<section class="lb lb-dream" id="sec-dream" aria-labelledby="dreamTitle">' +
      '<div class="wrap">' +
        '<div class="lb-center-head">' +
          chapterLine('Chapter 04', 'My Dream') +
          '<h2 class="display lb-title" id="dreamTitle">' + lines(p.title) + '</h2>' +
          '<p class="lb-lead">' + p.lead + '</p>' +
        '</div>' +
        '<div class="dream-steps lb-dream-steps">' + steps + '</div>' +
        note +
      '</div>' +
    '</section>';
  }

  /* =========================================================
     6. #sec-works — Chapter 05 · 작품 갤러리
     ========================================================= */
  function worksSection() {
    var p = D.gallery;
    var chips = p.filters.map(function (f, i) {
      return '<button type="button" class="filter-chip' + (i === 0 ? ' is-active' : '') + '" data-filter="' + f + '" aria-pressed="' + (i === 0) + '">' + f + '</button>';
    }).join('');
    return '<section class="lb lb-works" id="sec-works" aria-labelledby="worksTitle">' +
      '<div class="wrap">' +
        '<div class="lb-wide-head">' +
          chapterLine('Chapter 05', 'My Baking') +
          '<h2 class="display lb-title" id="worksTitle">' + lines(p.title) + '</h2>' +
          '<p class="lb-lead">' + p.lead + '</p>' +
        '</div>' +
        '<div class="filter-bar" id="galleryFilters" role="group" aria-label="작품 카테고리">' + chips + '</div>' +
        '<div id="galleryGrid">' + galleryContent(p.filters[0]) + '</div>' +
        formGuide(p.formTitle, p.form) +
      '</div>' +
    '</section>';
  }

  /* =========================================================
     7. #sec-journal — Chapter 06 · 실습일지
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
          chapterLine('Chapter 06', 'Baking Journal') +
          '<h2 class="display lb-title" id="journalTitle">' + lines(p.title) + '</h2>' +
          '<p class="lb-lead">' + p.lead + '</p>' +
        '</div>' +
        body +
        '<div class="lb-flow-block">' +
          '<p class="lb-flow-eyebrow">A record, step by step</p>' +
          '<p class="lb-flow-title">기록의 순서</p>' +
          '<ol class="lb-flow">' + flow + '</ol>' +
        '</div>' +
      '</div>' +
    '</section>';
  }

  /* =========================================================
     8. #sec-reading — Chapter 07 · 독서 기록
     ========================================================= */
  function readingSection() {
    var p = D.reading;
    return '<section class="lb lb-reading" id="sec-reading" aria-labelledby="readingTitle">' +
      '<div class="wrap">' +
        '<div class="lb-split">' +
          '<div class="lb-split-copy">' +
            chapterLine('Chapter 07', 'Reading Notes') +
            '<h2 class="display lb-title" id="readingTitle">' + lines(p.title) + '</h2>' +
            '<p class="lb-lead">' + plainLead(p.lead) + '</p>' +
          '</div>' +
          '<div class="lb-split-body">' +
            '<p class="lb-mini-label">' + p.homeLabel + '</p>' +
            readingShelf() +
          '</div>' +
        '</div>' +
      '</div>' +
    '</section>';
  }

  /* =========================================================
     9. #sec-bakery — Chapter 08 · 베이커리 탐방
     ========================================================= */
  function bakerySection() {
    var p = D.bakery;
    return '<section class="lb lb-bakery" id="sec-bakery" aria-labelledby="bakeryTitle">' +
      '<div class="wrap">' +
        '<div class="lb-wide-head">' +
          chapterLine('Chapter 08', 'Bakery Tour') +
          '<h2 class="display lb-title" id="bakeryTitle">' + lines(p.title) + '</h2>' +
          '<p class="lb-lead">' + plainLead(p.lead) + '</p>' +
        '</div>' +
        '<p class="lb-mini-label">' + p.homeLabel + '</p>' +
        bakeryNotes() +
      '</div>' +
    '</section>';
  }

  /* =========================================================
     10. #sec-cheers — Chapter 09 · 응원 방명록 To. 서율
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

  function cheersSection() {
    return '<section class="lb lb-cheers" id="sec-cheers" aria-labelledby="cheersTitle">' +
      '<div class="wrap">' +
        '<div class="lb-cheers-head">' +
          chapterLine('Chapter 09', 'Cheers for Seoyul') +
          '<h2 class="display lb-title" id="cheersTitle"><span>To. 서율</span></h2>' +
          '<p class="lb-lead">가족의 응원을 남겨 주세요. 서율이에게 바로 전해져요.</p>' +
        '</div>' +
        '<div class="cheers-layout">' +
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
        '</div>' +
      '</div>' +
    '</section>';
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
     11. #sec-schools — Chapter 10 · 대학·유학 탐색 12곳
     ========================================================= */
  function schoolsSection() {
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
    var directory = list.length
      ? '<div class="school-bar">' +
          '<div class="filter-bar school-filters" id="schoolFilters" role="group" aria-label="국내·해외 학교 필터">' + chips + '</div>' +
          '<p class="school-updated">공식 홈페이지 확인 · ' + esc((p.official && p.official.updated) || '') + '</p>' +
        '</div>' +
        '<div class="school-grid" id="schoolGrid">' + schoolCardsHtml('all') + '</div>' +
        ((p.official && p.official.note) ? '<p class="school-footnote">' + escBr(p.official.note) + '</p>' : '')
      : emptyState(p.emptyTitle, p.emptyDesc, 'cap');
    return '<section class="lb lb-schools" id="sec-schools" aria-labelledby="schoolsTitle">' +
      '<div class="wrap">' +
        '<div class="lb-wide-head">' +
          chapterLine('Chapter 10', 'Career &amp; Schools') +
          '<h2 class="display lb-title" id="schoolsTitle">' + lines(p.title) + '</h2>' +
          '<p class="lb-lead">' + plainLead(p.lead) + '</p>' +
          (p.desc && p.desc.length ? '<p class="lb-body">' + p.desc.join('<br>') + '</p>' : '') +
        '</div>' +
        directory +
        formGuide(p.formTitle, p.form) +
      '</div>' +
    '</section>';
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

  /* ───────────── 상단 메뉴 · 스무스 스크롤 · 현재 섹션 표시 ───────────── */
  var LEGACY_HASH = {
    home: 'sec-top', about: 'sec-about', growth: 'sec-growth', challenge: 'sec-certs',
    dream: 'sec-dream', gallery: 'sec-works', journal: 'sec-journal', reading: 'sec-reading',
    bakery: 'sec-bakery', schools: 'sec-schools'
  };

  function navItems() {
    return (D.onepageNav && D.onepageNav.length) ? D.onepageNav : [];
  }

  function buildNav() {
    navList.innerHTML = navItems().map(function (n) {
      return '<li><a href="#' + n.id + '" data-section="' + n.id + '">' + n.label + '</a></li>';
    }).join('');
  }

  function scrollActiveChip(a) {
    var ul = navList;
    if (!ul || ul.scrollWidth <= ul.clientWidth + 2) return;
    var ar = a.getBoundingClientRect();
    var ur = ul.getBoundingClientRect();
    if (ar.left >= ur.left && ar.right <= ur.right) return;
    var delta = (ar.left - ur.left) - (ur.width - ar.width) / 2;
    try { ul.scrollTo({ left: Math.max(0, ul.scrollLeft + delta), behavior: 'smooth' }); }
    catch (e) { ul.scrollLeft = Math.max(0, ul.scrollLeft + delta); }
  }

  function setActive(id) {
    var links = navList.querySelectorAll('a[data-section]');
    Array.prototype.forEach.call(links, function (a) {
      var on = !!id && a.getAttribute('data-section') === id;
      a.classList.toggle('is-active', on);
      if (on) {
        a.setAttribute('aria-current', 'location');
        scrollActiveChip(a);
      } else {
        a.removeAttribute('aria-current');
      }
    });
  }

  function setupSpy() {
    var ids = navItems().map(function (n) { return n.id; });
    var sections = ids.map(function (id) { return document.getElementById(id); }).filter(Boolean);
    if (!sections.length || !('IntersectionObserver' in window)) return;
    var inBand = {};
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) inBand[en.target.id] = true;
        else delete inBand[en.target.id];
      });
      var active = null;
      for (var i = 0; i < ids.length; i++) {
        if (inBand[ids[i]]) { active = ids[i]; break; }
      }
      if (active) setActive(active);
      else {
        // 맨 위 커버(#sec-top)를 보고 있을 때는 어떤 메뉴도 켜지 않게
        var atTop = window.pageYOffset < (document.getElementById('sec-top') || {}).offsetHeight - window.innerHeight * 0.4;
        if (atTop) setActive(null);
      }
    }, { rootMargin: '-40% 0px -52% 0px', threshold: 0 });
    sections.forEach(function (s) { io.observe(s); });
  }

  function navOffset() {
    var nav = document.getElementById('primaryNav');
    var h = nav ? nav.getBoundingClientRect().height : 0;
    return Math.round(h) + 22;
  }

  function scrollToSection(id, smooth) {
    var el = document.getElementById(id);
    if (!el) return;
    if (id === 'sec-top') {
      window.scrollTo({ top: 0, behavior: smooth ? 'smooth' : 'auto' });
    } else {
      var top = el.getBoundingClientRect().top + window.pageYOffset - navOffset();
      window.scrollTo({ top: Math.max(0, top), behavior: smooth ? 'smooth' : 'auto' });
    }
  }

  function handleLoadHash() {
    var raw = location.hash.replace(/^#\/?/, '').trim();
    if (!raw) return;
    var id = LEGACY_HASH[raw] || raw;
    if (!document.getElementById(id)) return;
    if (id !== raw) {
      try { history.replaceState(null, '', '#' + id); } catch (e) { /* noop */ }
    }
    requestAnimationFrame(function () {
      scrollToSection(id, false);
      if (id !== 'sec-top' && id.indexOf('sec-') === 0) setActive(id);
      updateNavTheme();
    });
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
    var hero = document.getElementById('coverHero');
    if (!nav || !hero) return;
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
        try { history.replaceState(null, '', '#sec-top'); } catch (err) { /* noop */ }
        scrollToSection('sec-top', true);
        setActive(null);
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

  /* ───────────── 시작 ───────────── */
  function boot() {
    main.innerHTML =
      coverSection() +
      aboutSection() +
      growthSection() +
      certsSection() +
      dreamSection() +
      worksSection() +
      journalSection() +
      readingSection() +
      bakerySection() +
      cheersSection() +
      schoolsSection();

    var slot = document.getElementById('heroArtSlot');
    if (slot && heroTpl) {
      slot.textContent = '';
      slot.appendChild(heroTpl.content.cloneNode(true));
    }

    document.title = D.site.name + ' · ' + D.site.tagline;

    buildNav();
    bindGallery();
    bindSchools();
    initCheers();
    setupSpy();
    watchCoverChrome();

    window.addEventListener('hashchange', function () {
      var raw = location.hash.replace(/^#\/?/, '').trim();
      if (!raw) return;
      if (LEGACY_HASH[raw]) {
        var mapped = LEGACY_HASH[raw];
        try { history.replaceState(null, '', '#' + mapped); } catch (e) { /* noop */ }
        scrollToSection(mapped, true);
        if (mapped !== 'sec-top') setActive(mapped);
      }
    });

    handleLoadHash();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
