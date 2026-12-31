/* =========================================================
   서율의 파티세리 여정 — 화면 그리기 & 해시 라우팅
   10개 페이지: #home #about #dream #gallery #journal
                #reading #bakery #schools #challenge #growth
   ========================================================= */
(function () {
  'use strict';

  var D = window.SEOYUL;
  var main = document.getElementById('main');
  var navList = document.getElementById('navList');
  var header = document.getElementById('top');
  var navToggle = document.getElementById('navToggle');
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
    sparkle: '<path d="M12 3l2.2 6.3 6.3 2.2-6.3 2.2L12 20l-2.2-6.3L3.5 11.5l6.3-2.2z"/>'
  };

  function icon(name, cls) {
    return '<svg class="icon' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (ICON[name] || ICON.sparkle) + '</svg>';
  }

  function lines(arr) {
    return (arr || []).map(function (l) { return '<span>' + l + '</span>'; }).join('');
  }

  /* 페이지별 챕터 번호 (홈 = Chapter 00) */
  var CHAPTER = {
    about: '01', dream: '02', gallery: '03', journal: '04', reading: '05',
    bakery: '06', schools: '07', challenge: '08', growth: '09'
  };

  /* 홈 3컬럼 매거진 인덱스 라벨 */
  var INDEX_META = [
    { no: '01', en: 'Make &amp; Learn' },
    { no: '02', en: 'Discover' },
    { no: '03', en: 'Grow' }
  ];

  function pageStamp(name) {
    return '<div class="page-stamp" aria-hidden="true">' +
      '<svg viewBox="0 0 120 120">' +
        '<circle cx="60" cy="60" r="58" fill="none" stroke="#CFDCE7" stroke-width="1"/>' +
        '<circle cx="60" cy="60" r="49" fill="none" stroke="#C9DEEE" stroke-width=".8"/>' +
        '<g class="stamp-glyph" transform="translate(36 36) scale(2)">' + (ICON[name] || ICON.sparkle) + '</g>' +
        '<circle cx="93" cy="31" r="3.2" fill="#B4534D"/>' +
        '<circle cx="22" cy="82" r="1.6" fill="#C9DEEE"/>' +
      '</svg>' +
    '</div>';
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

  function pageHero(page, badgeIcon, chapterNo) {
    var lead = Array.isArray(page.lead) ? page.lead.join('<br>') : (page.lead || '');
    var desc = (page.desc && page.desc.length) ? '<p class="desc">' + page.desc.join('<br>') + '</p>' : '';
    return '<section class="page-hero">' +
      '<div class="wrap page-hero-inner">' +
        '<div class="page-hero-copy">' +
          '<p class="chapter-line"><span class="chapter">Chapter ' + chapterNo + '</span><span class="chapter-rule" aria-hidden="true"></span><span class="eyebrow-en">' + page.eyebrow + '</span></p>' +
          '<h1 class="display page-title">' + lines(page.title) + '</h1>' +
          (lead ? '<p class="lead">' + lead + '</p>' : '') +
          desc +
        '</div>' +
        (badgeIcon ? pageStamp(badgeIcon) : '') +
      '</div>' +
    '</section>';
  }

  function formSection(title, form) {
    var cards = (form || []).map(function (f, i) {
      return '<div class="form-card">' +
        '<span class="form-no">' + String(i + 1).padStart(2, '0') + '</span>' +
        '<div><h3>' + f.label + '</h3><p>' + f.desc + '</p></div>' +
      '</div>';
    }).join('');
    return '<section class="block form-block">' +
      '<div class="wrap">' +
        '<div class="section-head"><h2 class="section-title">' + title + '</h2></div>' +
        '<div class="form-grid">' + cards + '</div>' +
      '</div>' +
    '</section>';
  }

  /* ───────────── 1. 홈 (원스크롤 매거진 룩북) ───────────── */
  function navMeta(id) {
    return D.nav.filter(function (n) { return n.id === id; })[0] || { label: id, en: '' };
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

  function plainLead(lead) {
    return Array.isArray(lead) ? lead.join(' ') : (lead || '');
  }

  function pad2(n) { return String(n).padStart(2, '0'); }

  function moreLink(href, label) {
    return '<a class="more-link" href="' + href + '">' + label + ' <span class="arrow" aria-hidden="true">&rarr;</span></a>';
  }

  function chapterLine(chapter, en) {
    return '<p class="chapter-line"><span class="chapter">' + chapter + '</span><span class="chapter-rule" aria-hidden="true"></span><span class="eyebrow-en">' + en + '</span></p>';
  }

  function timelineItems(timeline, markLatest) {
    var total = timeline.length;
    return timeline.map(function (t, i) {
      var latest = markLatest && i === total - 1 && total > 1;
      return '<li class="tl-item' + (latest ? ' is-latest' : '') + '">' +
        '<div class="tl-rail"><span class="tl-no" aria-hidden="true">' + String(i + 1).padStart(2, '0') + '</span><span class="tl-dot" aria-hidden="true"></span></div>' +
        '<div class="tl-content">' +
          '<span class="tl-year-line"><span class="tl-year">' + t.year + '</span>' + (latest ? '<span class="tl-flag">Latest</span>' : '') + '</span>' +
          '<h3>' + t.title + '</h3>' +
          '<p>' + t.desc + '</p>' +
        '</div>' +
      '</li>';
    }).join('');
  }

  function homeAbout() {
    var p = D.about;
    var milestone = (p.desc && p.desc.length)
      ? '<p class="lb-milestone"><span class="lb-milestone-mark" aria-hidden="true"></span><span>' + p.desc.join(' · ') + '</span></p>'
      : '';
    var core = p.cards.filter(function (c) { return c.icon === 'whisk'; })[0] || p.cards[0];
    var glance = p.cards.map(function (c, i) {
      return '<li>' +
        '<span class="g-no">' + String(i + 1).padStart(2, '0') + '</span>' +
        '<span class="icon-tile g-icon">' + icon(c.icon) + '</span>' +
        '<span class="g-title">' + c.title + '</span>' +
      '</li>';
    }).join('');
    return '<section class="lb lb-about" aria-labelledby="homeAboutTitle">' +
      '<div class="wrap">' +
        chapterLine('Chapter 01', 'About Seoyul') +
        '<div class="lb-about-grid">' +
          '<div class="lb-about-copy">' +
            '<h2 class="display lb-title" id="homeAboutTitle">' + lines(p.title) + '</h2>' +
            '<p class="lb-lead">' + p.lead + '</p>' +
            milestone +
            (core && core.desc ? '<p class="lb-body">' + core.desc + '</p>' : '') +
            moreLink('#about', '서율 소개 전체 보기') +
          '</div>' +
          '<aside class="lb-about-aside" aria-label="한서율 한눈에 보기">' +
            '<p class="lb-aside-label">Seoyul at a glance</p>' +
            '<ul class="lb-glance">' + glance + '</ul>' +
          '</aside>' +
        '</div>' +
      '</div>' +
    '</section>';
  }

  function homeGrowth() {
    var p = D.growth;
    return '<section class="lb lb-growth" aria-labelledby="homeGrowthTitle">' +
      '<div class="wrap">' +
        '<div class="lb-growth-grid">' +
          '<div class="lb-growth-copy">' +
            chapterLine('Chapter 09', 'My Growth') +
            '<h2 class="display lb-title" id="homeGrowthTitle">' + lines(p.title) + '</h2>' +
            '<p class="lb-lead">' + p.lead + '</p>' +
            moreLink('#growth', '성장 기록 더 보기') +
          '</div>' +
          '<div class="lb-growth-tl">' +
            '<p class="lb-mini-label">' + p.timelineTitle + '</p>' +
            '<ol class="growth-timeline lb-timeline">' + timelineItems(p.timeline, true) + '</ol>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</section>';
  }

  function homeDream() {
    var p = D.dream;
    var steps = p.steps.map(function (s) {
      return '<article class="step-card">' +
        '<span class="step-no">' + s.no + '</span>' +
        '<h3>' + s.title + '</h3>' +
        '<p>' + s.desc + '</p>' +
      '</article>';
    }).join('');
    return '<section class="lb lb-dream" aria-labelledby="homeDreamTitle">' +
      '<div class="wrap">' +
        '<div class="lb-center-head">' +
          chapterLine('Chapter 02', 'My Dream') +
          '<h2 class="display lb-title" id="homeDreamTitle">' + lines(p.title) + '</h2>' +
          '<p class="lb-lead">' + p.lead + '</p>' +
        '</div>' +
        '<div class="dream-steps lb-dream-steps">' + steps + '</div>' +
        '<div class="lb-center-foot">' + moreLink('#dream', '나의 꿈 자세히') + '</div>' +
      '</div>' +
    '</section>';
  }

  function homeGalleryPreview() {
    var p = D.gallery;
    var items = latestByDate(p.items, 2);
    if (!items.length) {
      return '<div class="lb-empty">' + emptyArt('cake') +
        '<h4 class="empty-title">' + p.emptyTitle + '</h4>' +
        '<p class="empty-desc">' + p.emptyDesc + '</p></div>';
    }
    return '<div class="lb-mini-list">' + items.map(function (it) {
      return '<a class="lb-mini" href="#gallery">' +
        '<span class="lb-mini-thumb">' + (it.image
          ? '<img src="' + it.image + '" alt="" loading="lazy">'
          : '<span class="work-thumb-empty">' + icon('cake') + '</span>') + '</span>' +
        '<span class="lb-mini-body">' +
          '<span class="work-meta"><span class="badge">' + (it.category || '작품') + '</span><span class="work-date">' + (it.date || '') + '</span></span>' +
          '<span class="lb-mini-title">' + (it.title || '작품') + '</span>' +
          (it.intent || it.observation ? '<span class="lb-mini-desc">' + (it.intent || it.observation) + '</span>' : '') +
        '</span>' +
      '</a>';
    }).join('') + '</div>';
  }

  function homeJournalPreview() {
    var p = D.journal;
    var items = latestByDate(p.entries, 2);
    if (!items.length) {
      return '<div class="lb-empty">' + emptyArt('whisk') +
        '<h4 class="empty-title">' + p.emptyTitle + '</h4>' +
        '<p class="empty-desc">' + p.emptyDesc + '</p></div>';
    }
    return '<div class="lb-mini-list lb-mini-list--text">' + items.map(function (e) {
      return '<a class="lb-mini lb-mini--text" href="#journal">' +
        '<span class="work-meta"><span class="badge">' + navMeta('journal').label + '</span><span class="work-date">' + (e.date || '') + '</span></span>' +
        '<span class="lb-mini-title">' + (e.menu || '실습 기록') + '</span>' +
        (e.goal || e.next ? '<span class="lb-mini-desc">' + (e.goal || e.next) + '</span>' : '') +
      '</a>';
    }).join('') + '</div>';
  }

  function homeWorks() {
    var g = navMeta('gallery'), j = navMeta('journal');
    var w = D.home.waiting;
    var flow = w.flow.map(function (s, i) {
      return (i ? '<li class="lb-flow-arrow" aria-hidden="true">&rarr;</li>' : '') +
        '<li class="lb-flow-step"><span class="lb-flow-no">' + String(i + 1).padStart(2, '0') + '</span><span class="lb-flow-name">' + s + '</span></li>';
    }).join('');
    var hasRecords = (D.gallery.items || []).length || (D.journal.entries || []).length;
    return '<section class="lb lb-works" aria-labelledby="homeWorksTitle">' +
      '<div class="wrap">' +
        chapterLine('Chapter 03 · 04', 'Works &amp; Journal') +
        '<div class="lb-works-head">' +
          '<h2 class="display lb-title" id="homeWorksTitle"><span>' + g.label + ' &amp; ' + j.label + '</span></h2>' +
          '<p class="lb-lead">' + w.desc.join('<br>') + '</p>' +
        '</div>' +
        '<div class="lb-works-grid">' +
          '<article class="lb-panel">' +
            '<header class="lb-panel-head">' +
              '<div><p class="lb-panel-en">' + g.en + '</p><h3 class="lb-panel-title">' + g.label + '</h3></div>' +
              '<span class="lb-panel-no" aria-hidden="true">03</span>' +
            '</header>' +
            '<div class="lb-panel-body">' + homeGalleryPreview() + '</div>' +
            '<footer class="lb-panel-foot">' + moreLink('#gallery', '갤러리로 가기') + '</footer>' +
          '</article>' +
          '<article class="lb-panel">' +
            '<header class="lb-panel-head">' +
              '<div><p class="lb-panel-en">' + j.en + '</p><h3 class="lb-panel-title">' + j.label + '</h3></div>' +
              '<span class="lb-panel-no" aria-hidden="true">04</span>' +
            '</header>' +
            '<div class="lb-panel-body">' + homeJournalPreview() + '</div>' +
            '<footer class="lb-panel-foot">' + moreLink('#journal', '실습일지로 가기') + '</footer>' +
          '</article>' +
        '</div>' +
        '<div class="lb-flow-block">' +
          '<p class="lb-flow-eyebrow">A record, step by step</p>' +
          '<p class="lb-flow-title">' + (hasRecords ? '기록의 순서' : w.title) + '</p>' +
          '<ol class="lb-flow">' + flow + '</ol>' +
        '</div>' +
      '</div>' +
    '</section>';
  }

  /* ───────────── 자격증 로드맵 (홈 · 대회·자격증 페이지 공용) ───────────── */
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

  function homeCerts() {
    var p = D.challenge;
    var certs = p.certificates || [];
    return '<section class="lb lb-certs" aria-labelledby="homeCertsTitle">' +
      '<div class="wrap">' +
        '<div class="lb-certs-head">' +
          '<div class="lb-certs-copy">' +
            chapterLine('Chapter 08', 'Certificates &amp; Challenge') +
            '<h2 class="display lb-title" id="homeCertsTitle"><span>' + p.homeTitle + '</span></h2>' +
            '<p class="lb-lead">' + plainLead(p.lead) + '</p>' +
          '</div>' +
          certSummaryBar(certs) +
        '</div>' +
        certBoard(certs, 'home') +
        '<div class="lb-certs-foot">' + moreLink('#challenge', '대회·자격증 전체 보기') + '</div>' +
      '</div>' +
    '</section>';
  }

  /* ───────────── Chapter 05 · 독서 기록 (나의 책장) ───────────── */
  function homeReading() {
    var p = D.reading;
    var items = latestByKey(p.items, 3, 'period');
    var body;
    if (items.length) {
      body = '<ol class="shelf">' + items.map(function (it, i) {
        return '<li class="shelf-slot is-filled">' +
          '<span class="shelf-slot-no" aria-hidden="true">' + pad2(i + 1) + '</span>' +
          '<h3 class="shelf-book-title">' + (it.title || '책') + '</h3>' +
          '<p class="shelf-book-meta">' + [it.author, it.period].filter(Boolean).join(' · ') + '</p>' +
          (it.summary ? '<p class="shelf-book-note">' + it.summary + '</p>' : '') +
        '</li>';
      }).join('') + '</ol>';
    } else {
      body = '<ol class="shelf" aria-label="' + p.homeLabel + '">' + (p.emptySlots || []).map(function (s, i) {
        return '<li class="shelf-slot">' +
          '<span class="shelf-slot-no" aria-hidden="true">' + pad2(i + 1) + '</span>' +
          '<span class="shelf-slot-icon" aria-hidden="true">' + icon('book') + '</span>' +
          '<span class="shelf-slot-label">' + s + '</span>' +
        '</li>';
      }).join('') + '</ol>';
    }
    return '<section class="lb lb-reading" aria-labelledby="homeReadingTitle">' +
      '<div class="wrap">' +
        '<div class="lb-split">' +
          '<div class="lb-split-copy">' +
            chapterLine('Chapter 05', 'Reading Notes') +
            '<h2 class="display lb-title" id="homeReadingTitle">' + lines(p.title) + '</h2>' +
            '<p class="lb-lead">' + plainLead(p.lead) + '</p>' +
            moreLink('#reading', '독서 기록 전체 보기') +
          '</div>' +
          '<div class="lb-split-body">' +
            '<p class="lb-mini-label">' + p.homeLabel + '</p>' +
            body +
          '</div>' +
        '</div>' +
      '</div>' +
    '</section>';
  }

  /* ───────────── Chapter 06 · 베이커리 탐방 (탐방 노트) ───────────── */
  function homeBakery() {
    var p = D.bakery;
    var items = latestByDate(p.items, 3);
    var body;
    if (items.length) {
      body = '<ol class="note-slots">' + items.map(function (it, i) {
        return '<li class="note-slot is-filled">' +
          '<div class="note-slot-top"><span class="note-slot-no" aria-hidden="true">' + pad2(i + 1) + '</span>' + (it.date ? '<span class="note-slot-date">' + it.date + '</span>' : '') + '</div>' +
          '<h3 class="note-slot-title">' + (it.name || '탐방 기록') + '</h3>' +
          (it.menu ? '<p class="note-slot-row"><strong>선택한 메뉴</strong> ' + it.menu + '</p>' : '') +
          (it.taste || it.found ? '<p class="note-slot-note">' + (it.found || it.taste) + '</p>' : '') +
        '</li>';
      }).join('') + '</ol>';
    } else {
      var hint = (p.form && p.form[0] && p.form[0].desc) || '';
      body = '<ol class="note-slots">' + (p.emptySlots || []).map(function (s, i) {
        return '<li class="note-slot">' +
          '<div class="note-slot-top"><span class="note-slot-no" aria-hidden="true">' + pad2(i + 1) + '</span><span class="note-slot-icon" aria-hidden="true">' + icon('pin') + '</span></div>' +
          '<span class="note-slot-label">' + s + '</span>' +
          (hint ? '<span class="note-slot-hint">' + hint + '</span>' : '') +
        '</li>';
      }).join('') + '</ol>';
    }
    return '<section class="lb lb-bakery" aria-labelledby="homeBakeryTitle">' +
      '<div class="wrap">' +
        '<div class="lb-wide-head">' +
          chapterLine('Chapter 06', 'Bakery Tour') +
          '<h2 class="display lb-title" id="homeBakeryTitle">' + lines(p.title) + '</h2>' +
          '<p class="lb-lead">' + plainLead(p.lead) + '</p>' +
        '</div>' +
        '<p class="lb-mini-label">' + p.homeLabel + '</p>' +
        body +
        '<div class="lb-wide-foot">' + moreLink('#bakery', '베이커리 탐방 전체 보기') + '</div>' +
      '</div>' +
    '</section>';
  }

  /* ───────────── Chapter 07 · 대학·유학 탐색 (공식 정보 12곳) ───────────── */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }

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
    return '<article class="school-card" data-region="' + esc(s.region) + '">' +
      '<div class="school-top">' +
        '<span class="school-badge">' + esc(s.badge) + '</span>' +
        '<span class="school-no" aria-hidden="true">' + pad2(i + 1) + '</span>' +
      '</div>' +
      '<h3 class="school-name">' + esc(s.name) + '</h3>' +
      (s.nameEn ? '<p class="school-en">' + esc(s.nameEn) + '</p>' : '') +
      '<div class="school-dept-block">' +
        '<p class="school-dept">' + esc(s.department) + '</p>' +
        (s.departmentEn ? '<p class="school-dept-en">' + esc(s.departmentEn) + '</p>' : '') +
      '</div>' +
      (s.highlight ? '<p class="school-highlight">' + esc(s.highlight) + '</p>' : '') +
      (s.note ? '<p class="school-note">' + esc(s.note) + '</p>' : '') +
      '<dl class="school-rows">' +
        '<div class="school-row"><dt>주소</dt><dd>' + esc(s.address) + '</dd></div>' +
        '<div class="school-row"><dt>전화</dt><dd class="school-phones">' + schoolPhones(s) + '</dd></div>' +
      '</dl>' +
      '<div class="school-links">' +
        '<a class="school-link" href="' + esc(s.website) + '" target="_blank" rel="noopener noreferrer">공식 홈페이지 ' + ext + '</a>' +
        '<a class="school-link" href="' + esc(s.mapUrl) + '" target="_blank" rel="noopener noreferrer">구글 지도 ' + ext + '</a>' +
        (s.naverMapUrl ? '<a class="school-link" href="' + esc(s.naverMapUrl) + '" target="_blank" rel="noopener noreferrer">네이버 지도 ' + ext + '</a>' : '') +
      '</div>' +
    '</article>';
  }

  function schoolCardsHtml(filter) {
    var list = schoolList().filter(function (s) {
      return !filter || filter === 'all' || s.region === filter;
    });
    return list.map(schoolCard).join('');
  }

  function schoolTally() {
    var c = schoolCounts();
    return '<div class="school-tally">' +
      '<span class="school-tally-main">국내 <strong>' + c.domestic + '</strong> · 해외 <strong>' + c.overseas + '</strong> — 총 <strong>' + c.total + '</strong>곳</span>' +
      '<span class="school-tally-note">공식 홈페이지 확인 · ' + esc((D.schools.official && D.schools.official.updated) || '') + '</span>' +
    '</div>';
  }

  function schoolMini(s) {
    return '<a class="school-mini" href="#schools">' +
      '<span class="school-mini-badge">' + esc(s.badge) + '</span>' +
      '<span class="school-mini-name">' + esc(s.name) + '</span>' +
      '<span class="school-mini-dept">' + esc(s.short || s.department) + '</span>' +
    '</a>';
  }

  function homeSchools() {
    var p = D.schools;
    var list = schoolList();
    var counts = schoolCounts();
    var label = list.length ? counts.total + '곳 전체 보기' : '대학·유학 탐색 전체 보기';
    var body;
    if (list.length) {
      var feat = list.filter(function (s) { return s.featured; });
      if (!feat.length) feat = list.slice(0, 4);
      body = schoolTally() +
        '<div class="school-mini-grid">' + feat.slice(0, 4).map(schoolMini).join('') + '</div>';
    } else {
      var items = latestByKey(p.items, 2, 'checked');
      var criteria = (p.form || []).map(function (f) { return f.label; });
      if (items.length) {
        body = '<div class="compare-grid">' + items.map(function (it, i) {
          var rows = [
            ['국내/해외', it.country], ['과정', it.program], ['알아본 내용', it.notes],
            ['나의 판단', it.judgment], ['확인일', it.checked]
          ].filter(function (r) { return r[1]; });
          return '<article class="compare-slot is-filled">' +
            '<div class="compare-slot-head"><span class="compare-no" aria-hidden="true">' + pad2(i + 1) + '</span><h3 class="compare-title">' + (it.name || '탐색 기록') + '</h3></div>' +
            '<dl class="compare-rows">' + rows.map(function (r) {
              return '<div class="compare-row"><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>';
            }).join('') + '</dl>' +
          '</article>';
        }).join('') + '</div>';
      } else {
        body = '<div class="compare-grid">' + (p.emptySlots || []).map(function (s, i) {
          return '<article class="compare-slot">' +
            '<div class="compare-slot-head"><span class="compare-no" aria-hidden="true">' + pad2(i + 1) + '</span><span class="compare-title">' + s + '</span></div>' +
            '<ul class="compare-rows">' + criteria.map(function (c) {
              return '<li class="compare-row"><span class="compare-key">' + c + '</span><span class="compare-blank" aria-hidden="true"></span></li>';
            }).join('') + '</ul>' +
          '</article>';
        }).join('') + '</div>';
      }
      body = '<p class="lb-mini-label">' + p.homeLabel + '</p>' + body;
    }
    return '<section class="lb lb-schools" aria-labelledby="homeSchoolsTitle">' +
      '<div class="wrap">' +
        '<div class="lb-split">' +
          '<div class="lb-split-copy">' +
            chapterLine('Chapter 07', 'Career &amp; Schools') +
            '<h2 class="display lb-title" id="homeSchoolsTitle">' + lines(p.title) + '</h2>' +
            '<p class="lb-lead">' + plainLead(p.lead) + '</p>' +
            moreLink('#schools', label) +
          '</div>' +
          '<div class="lb-split-body">' +
            body +
          '</div>' +
        '</div>' +
      '</div>' +
    '</section>';
  }

  /* ───────────── 대학·유학 탐색 페이지 (공식 정보 12곳 + 비교 양식) ───────────── */
  function schoolsDirectory() {
    var p = D.schools;
    var list = schoolList();
    if (!list.length) return emptyState(p.emptyTitle, p.emptyDesc, 'cap');
    var c = schoolCounts();
    var chips = [
      { key: 'all', label: '전체 ' + c.total },
      { key: 'domestic', label: '국내 ' + c.domestic },
      { key: 'overseas', label: '해외 ' + c.overseas }
    ].map(function (f, i) {
      return '<button type="button" class="filter-chip' + (i === 0 ? ' is-active' : '') + '" data-region="' + f.key + '" aria-pressed="' + (i === 0) + '">' + f.label + '</button>';
    }).join('');
    return '<div class="school-bar">' +
        '<div class="filter-bar school-filters" id="schoolFilters" role="group" aria-label="국내·해외 학교 필터">' + chips + '</div>' +
        '<p class="school-updated">공식 홈페이지 확인 · ' + esc(p.official.updated || '') + '</p>' +
      '</div>' +
      '<div class="school-grid" id="schoolGrid">' + schoolCardsHtml('all') + '</div>' +
      (p.official.note ? '<p class="school-footnote">' + esc(p.official.note) + '</p>' : '');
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

  function renderSchools() {
    var p = D.schools;
    var list = schoolList();
    var directory = list.length ? schoolsDirectory() : emptyState(p.emptyTitle, p.emptyDesc, 'cap');
    var records = (list.length && (p.items || []).length)
      ? '<section class="block"><div class="wrap">' + recordSection('schools') + '</div></section>'
      : '';
    return '<div class="page">' +
      pageHero(p, 'cap', CHAPTER.schools) +
      '<section class="block"><div class="wrap">' + directory + '</div></section>' +
      records +
      formSection(p.formTitle, p.form) +
    '</div>';
  }

  function renderHome() {
    var h = D.home;
    return '<div class="page home-lookbook">' +
      '<section class="home-cover">' +
        '<div class="wrap home-cover-inner">' +
          '<div class="home-copy">' +
            '<p class="chapter-line"><span class="chapter">Chapter 00</span><span class="chapter-rule" aria-hidden="true"></span><span class="chapter-note">Editorial Note</span></p>' +
            '<p class="cover-eyebrow">' + h.eyebrow + '</p>' +
            '<h1 class="display home-title">' + lines(h.title) + '</h1>' +
            '<p class="home-lead">' + h.lead + '</p>' +
            '<p class="home-desc">' + h.desc.join('<br>') + '</p>' +
            '<div class="hero-actions">' +
              '<a class="btn btn-primary" href="#about">서율 소개 보기</a>' +
              '<a class="btn btn-ghost" href="#gallery">작품 갤러리</a>' +
            '</div>' +
          '</div>' +
          '<div class="home-art" id="heroArtSlot"></div>' +
        '</div>' +
      '</section>' +

      '<section class="statement">' +
        '<div class="wrap statement-inner">' +
          '<span class="quote-mark" aria-hidden="true">“</span>' +
          '<h2 class="display statement-title">' + h.statement.title.join('<br>') + '</h2>' +
          '<p class="statement-desc">' + h.statement.desc.join('<br>') + '</p>' +
        '</div>' +
      '</section>' +

      homeAbout() +
      homeGrowth() +
      homeCerts() +
      homeDream() +
      homeWorks() +
      homeReading() +
      homeBakery() +
      homeSchools() +
    '</div>';
  }

  /* ───────────── 2. 서율 소개 ───────────── */
  function renderAbout() {
    var p = D.about;
    var cards = p.cards.map(function (c) {
      return '<article class="info-card">' +
        '<span class="icon-tile">' + icon(c.icon) + '</span>' +
        '<h3>' + c.title + '</h3>' +
        (c.desc ? '<p>' + c.desc + '</p>' : '') +
        (c.items ? '<ul class="item-chips">' + c.items.map(function (i) { return '<li>' + i + '</li>'; }).join('') + '</ul>' : '') +
        (c.note ? '<p class="note">' + c.note + '</p>' : '') +
      '</article>';
    }).join('');
    return '<div class="page">' +
      pageHero(p, 'drop', CHAPTER.about) +
      '<section class="block"><div class="wrap"><div class="about-grid">' + cards + '</div></div></section>' +
    '</div>';
  }

  /* ───────────── 3. 나의 꿈 ───────────── */
  function renderDream() {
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
    return '<div class="page">' +
      pageHero(p, 'sparkle', CHAPTER.dream) +
      '<section class="block"><div class="wrap"><div class="dream-steps">' + steps + '</div>' + note + '</div></section>' +
    '</div>';
  }

  /* ───────────── 4. 작품 갤러리 ───────────── */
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

  function renderGallery() {
    var p = D.gallery;
    var chips = p.filters.map(function (f, i) {
      return '<button type="button" class="filter-chip' + (i === 0 ? ' is-active' : '') + '" data-filter="' + f + '" aria-pressed="' + (i === 0) + '">' + f + '</button>';
    }).join('');
    return '<div class="page">' +
      pageHero(p, 'cake', CHAPTER.gallery) +
      '<section class="block">' +
        '<div class="wrap">' +
          '<div class="filter-bar" id="galleryFilters" role="group" aria-label="작품 카테고리">' + chips + '</div>' +
          '<div id="galleryGrid">' + galleryContent(p.filters[0]) + '</div>' +
        '</div>' +
      '</section>' +
      formSection(p.formTitle, p.form) +
    '</div>';
  }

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

  /* ───────────── 5. 실습일지 ───────────── */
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

  function renderJournal() {
    var p = D.journal;
    var entries = p.entries || [];
    var body = entries.length
      ? journalTimeline(entries)
      : emptyState(p.emptyTitle, p.emptyDesc, 'whisk');
    return '<div class="page">' +
      pageHero(p, 'whisk', CHAPTER.journal) +
      '<section class="block"><div class="wrap">' + body + '</div></section>' +
      formSection(p.formTitle, p.form) +
    '</div>';
  }

  /* ───────────── 6~9. 기록 페이지 (독서 · 탐방 · 대학 · 대회) ───────────── */
  var EMPTY_ICON = { reading: 'book', bakery: 'pin', schools: 'cap', challenge: 'medal' };
  var RECORD_FIELDS = {
    reading: [['title', '책'], ['author', '저자'], ['period', '읽은 기간'], ['summary', '핵심 내용'], ['thought', '나의 생각'], ['practice', '실습 연결']],
    bakery: [['name', '매장'], ['date', '방문일'], ['menu', '선택한 메뉴'], ['taste', '디저트 관찰'], ['brand', '브랜드 관찰'], ['found', '나의 발견']],
    schools: [['name', '학교·과정'], ['country', '국내/해외'], ['program', '과정'], ['notes', '알아본 내용'], ['judgment', '나의 판단'], ['checked', '확인일']],
    challenge: [['name', '대회·자격증'], ['organizer', '주관기관'], ['date', '응시일'], ['prep', '준비 과정'], ['result', '결과'], ['review', '돌아보기']]
  };

  function recordSection(id) {
    var p = D[id];
    var items = p.items || [];
    if (!items.length) return emptyState(p.emptyTitle, p.emptyDesc, EMPTY_ICON[id]);
    var fields = RECORD_FIELDS[id];
    var titleKey = fields[0][0];
    return '<div class="work-grid">' + items.map(function (it) {
      var rows = fields.slice(1).filter(function (f) { return it[f[0]]; });
      return '<article class="work-card"><div class="work-body">' +
        '<span class="badge">' + fields[0][1] + '</span>' +
        '<h3 class="work-title">' + (it[titleKey] || '기록') + '</h3>' +
        rows.map(function (f) { return '<p class="work-row"><strong>' + f[1] + '</strong> ' + it[f[0]] + '</p>'; }).join('') +
      '</div></article>';
    }).join('') + '</div>';
  }

  function renderRecordPage(id, badgeIcon) {
    var p = D[id];
    return '<div class="page">' +
      pageHero(p, badgeIcon, CHAPTER[id]) +
      '<section class="block"><div class="wrap">' + recordSection(id) + '</div></section>' +
      formSection(p.formTitle, p.form) +
    '</div>';
  }

  /* ───────────── 9. 대회·자격증 (자격증 로드맵이 먼저, 그 밑에 대회·수상 기록) ───────────── */
  function competitionSection() {
    var p = D.challenge;
    var items = p.competitions || [];
    if (!items.length) return emptyState(p.competitionsEmptyTitle, p.competitionsEmptyDesc, 'medal');
    var fields = RECORD_FIELDS.challenge;
    return '<div class="work-grid">' + items.map(function (it) {
      var rows = fields.slice(1).filter(function (f) { return it[f[0]]; });
      return '<article class="work-card"><div class="work-body">' +
        '<span class="badge">' + fields[0][1] + '</span>' +
        '<h3 class="work-title">' + (it.name || '기록') + '</h3>' +
        rows.map(function (f) { return '<p class="work-row"><strong>' + f[1] + '</strong> ' + it[f[0]] + '</p>'; }).join('') +
      '</div></article>';
    }).join('') + '</div>';
  }

  function renderChallenge() {
    var p = D.challenge;
    var certs = p.certificates || [];
    return '<div class="page">' +
      pageHero(p, 'medal', CHAPTER.challenge) +
      '<section class="block cert-block">' +
        '<div class="wrap">' +
          '<div class="cert-head-row">' +
            '<div class="section-head cert-head">' +
              '<p class="eyebrow">Certificates</p>' +
              '<h2 class="section-title">' + p.certificatesTitle + '</h2>' +
              (p.certificatesLead ? '<p class="cert-intro">' + p.certificatesLead + '</p>' : '') +
            '</div>' +
            certSummaryBar(certs) +
          '</div>' +
          certBoard(certs, 'page') +
        '</div>' +
      '</section>' +
      '<section class="block">' +
        '<div class="wrap">' +
          '<div class="section-head"><p class="eyebrow">Competitions &amp; Awards</p><h2 class="section-title">' + p.competitionsTitle + '</h2></div>' +
          competitionSection() +
        '</div>' +
      '</section>' +
      formSection(p.formTitle, p.form) +
    '</div>';
  }

  /* ───────────── 10. 성장 기록 ───────────── */
  function renderGrowth() {
    var p = D.growth;
    var tl = timelineItems(p.timeline, false);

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

    return '<div class="page">' +
      pageHero(p, 'sprout', CHAPTER.growth) +
      '<section class="block">' +
        '<div class="wrap">' +
          '<div class="section-head"><h2 class="section-title">' + p.timelineTitle + '</h2></div>' +
          '<ol class="growth-timeline">' + tl + '</ol>' +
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
      '</section>' +
    '</div>';
  }

  /* ───────────── 라우팅 ───────────── */
  var ROUTES = {
    home: renderHome,
    about: renderAbout,
    dream: renderDream,
    gallery: renderGallery,
    journal: renderJournal,
    reading: function () { return renderRecordPage('reading', 'book'); },
    bakery: function () { return renderRecordPage('bakery', 'pin'); },
    schools: renderSchools,
    challenge: renderChallenge,
    growth: renderGrowth
  };

  function buildNav() {
    navList.innerHTML = D.nav.map(function (n) {
      return '<li><a href="#' + n.id + '" data-route="' + n.id + '">' + n.label + '</a></li>';
    }).join('');
  }

  function currentRoute() {
    var raw = location.hash.replace(/^#\/?/, '').trim();
    return Object.prototype.hasOwnProperty.call(ROUTES, raw) ? raw : 'home';
  }

  function closeMenu() {
    header.classList.remove('nav-open');
    document.body.classList.remove('nav-open');
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', '메뉴 열기');
  }

  function updateNav(route) {
    Array.prototype.forEach.call(navList.querySelectorAll('a'), function (a) {
      var on = a.getAttribute('data-route') === route;
      a.classList.toggle('is-active', on);
      if (on) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
  }

  function render() {
    var route = currentRoute();
    main.innerHTML = ROUTES[route]();
    var meta = D.nav.filter(function (n) { return n.id === route; })[0];
    document.title = route === 'home'
      ? D.site.name + ' · ' + D.site.tagline
      : meta.label + ' · ' + D.site.name;
    updateNav(route);
    if (route === 'home') {
      var slot = document.getElementById('heroArtSlot');
      if (slot && heroTpl) slot.appendChild(heroTpl.content.cloneNode(true));
    }
    if (route === 'gallery') bindGallery();
    if (route === 'schools') bindSchools();
    closeMenu();
    window.scrollTo(0, 0);
  }

  navToggle.addEventListener('click', function () {
    var open = header.classList.toggle('nav-open');
    document.body.classList.toggle('nav-open', open);
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
  });

  navList.addEventListener('click', function (e) {
    if (e.target.closest('a')) closeMenu();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeMenu();
  });

  window.addEventListener('hashchange', render);

  buildNav();
  if (!location.hash) {
    try { history.replaceState(null, '', '#home'); } catch (err) { /* noop */ }
  }
  render();
})();
