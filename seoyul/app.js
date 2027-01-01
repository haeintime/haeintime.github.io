/* =========================================================
   서율의 파티세리 여정 — 원페이지(단일 스크롤) 매거진 룩북
   · 모든 섹션을 한 페이지에 그리고, 상단 메뉴는 스무스 스크롤 앵커
   · #sec-top → #sec-about (Chapter 01 · 소개 + 성장 2줄 + 자격증 4줄)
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
    var comps = p.competitions || [];
    return '<div class="lb-merged-block mc-block" id="sec-certs">' +
      '<p class="lb-mini-label">자격증 &amp; 도전</p>' +
      '<div class="mini-cert-head" id="certSummarySlot">' + miniCertSummary(certs) + '</div>' +
      '<ol class="mini-cert-list" id="certListSlot">' + certs.map(certMiniRow).join('') + '</ol>' +
      '<div class="mini-cert-family" id="certFamilySlot" hidden></div>' +
      (comps.length ? '<div class="lb-subblock"><p class="lb-mini-label">' + p.competitionsTitle + '</p>' + competitionSection() + '</div>' : '') +
    '</div>';
  }

  function competitionSection() {
    var p = D.challenge;
    var items = p.competitions || [];
    if (!items.length) return '';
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
    '</section>';
  }

  /* =========================================================
     2. #sec-about — Chapter 01 · 서율 소개 (+ 성장 2줄 · 자격증 4줄)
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
            '<h2 class="display lb-title" id="aboutTitle">' + lines(p.title) + '</h2>' +
            '<p class="lb-lead">' + p.lead + '</p>' +
            milestone +
          '</div>' +
          '<aside class="lb-about-aside" aria-label="한서율 한눈에 보기">' +
            '<p class="lb-aside-label">Seoyul at a glance</p>' +
            '<ul class="lb-glance">' + glance + '</ul>' +
          '</aside>' +
        '</div>' +
        '<div class="lb-about-merged">' +
          miniGrowth() +
          miniCerts() +
        '</div>' +
      '</div>' +
    '</section>';
  }

  /* =========================================================
     3. #sec-works — Chapter 02 · 작품 갤러리
     ========================================================= */
  function worksSection() {
    var p = D.gallery;
    var chips = p.filters.map(function (f, i) {
      return '<button type="button" class="filter-chip' + (i === 0 ? ' is-active' : '') + '" data-filter="' + f + '" aria-pressed="' + (i === 0) + '">' + f + '</button>';
    }).join('');
    return '<section class="lb lb-works" id="sec-works" aria-labelledby="worksTitle">' +
      '<div class="wrap">' +
        '<div class="lb-wide-head">' +
          chapterLine('Chapter 02', 'My Baking') +
          '<h2 class="display lb-title" id="worksTitle">' + lines(p.title) + '</h2>' +
          '<p class="lb-lead">' + p.lead + '</p>' +
        '</div>' +
        '<div class="filter-bar" id="galleryFilters" role="group" aria-label="작품 카테고리">' + chips + '</div>' +
        '<div id="galleryGrid">' + galleryContent(p.filters[0]) + '</div>' +
      '</div>' +
    '</section>';
  }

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
     7. #sec-cheers — Chapter 06 · 응원 방명록 To. 서율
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
          chapterLine('Chapter 06', 'Cheers for Seoyul') +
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
     8. #sec-schools — Chapter 07 · 대학·유학 탐색 12곳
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
          chapterLine('Chapter 07', 'Career &amp; Schools') +
          '<h2 class="display lb-title" id="schoolsTitle">' + lines(p.title) + '</h2>' +
          '<p class="lb-lead">' + plainLead(p.lead) + '</p>' +
          (p.desc && p.desc.length ? '<p class="lb-body">' + p.desc.join('<br>') + '</p>' : '') +
        '</div>' +
        directory +
        formGuide(p.formTitle, p.form) +
      '</div>' +
    '</section>';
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
    photo: { file: null, previewUrl: null, existingUrl: '', removedExisting: false, note: '' },
    cheers: [],
    cheersLoading: false,
    lastFocus: null
  };

  var FAMILY_SECTIONS = [
    { key: 'certs', label: '자격증', hint: '예: 한식조리기능사' },
    { key: 'works', label: '작품', hint: '예: 딸기 생크림 케이크' },
    { key: 'journal', label: '실습', hint: '예: 사과 파이 실습' },
    { key: 'reading', label: '독서', hint: '예: 제과제빵 과학' },
    { key: 'bakery', label: '탐방', hint: '예: 성수동 베이커리 탐방' }
  ];
  var FAMILY_SECTION_LABELS = { certs: '자격증', works: '작품', journal: '실습', reading: '독서', bakery: '탐방' };
  var FAMILY_SECTION_ORDER = ['certs', 'works', 'journal', 'reading', 'bakery'];
  var FAMILY_CERT_STATUSES = ['준비 중', '합격', '취득'];
  var FAMILY_PHOTO_TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif' };
  var FAMILY_PHOTO_MAX = 5 * 1024 * 1024;

  function familyEl(id) { return document.getElementById(id); }

  function familyEntriesOf(section) {
    return (FAMILY.entries || []).filter(function (e) { return e.section === section; });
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
      invalid_hidden_flag: '숨김 값을 확인하지 못했어요.'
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
    var fam = familyEntriesOf('certs');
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

  function applyFamilyDisplay() {
    var count = {};
    (FAMILY.entries || []).forEach(function (e) { count[e.section] = (count[e.section] || 0) + 1; });
    FAMILY_SECTION_ORDER.forEach(function (sec) {
      var hasNow = !!count[sec];
      if (!hasNow && !FAMILY.rendered[sec]) return;
      FAMILY.rendered[sec] = hasNow;
      if (sec === 'certs') renderFamilyCerts();
      else if (sec === 'works') renderFamilyWorks();
      else if (sec === 'journal') renderFamilyJournal();
      else if (sec === 'reading') renderFamilyReading();
      else if (sec === 'bakery') renderFamilyBakery();
    });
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
      if (FAMILY.pw) renderFamilyRecordList();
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
    var pw = familyEl('familyPw');
    if (pw) pw.value = '';
    setFamilyMsg('familyGateError', '');
    setFamilyMsg('familyFormMsg', '');
    setFamilyMsg('familyFormError', '');
    setFamilyMsg('familyListMsg', '');
    setFamilyMsg('familyCheersMsg', '');
    if (familyEl('familyCheerList')) familyEl('familyCheerList').innerHTML = '';
    if (familyEl('familyRecordList')) familyEl('familyRecordList').innerHTML = '';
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

  function selectFamilySection(key) {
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
    var title = familyEl('familyTitle');
    var meta = FAMILY_SECTIONS.filter(function (s) { return s.key === key; })[0];
    if (title && meta) title.placeholder = meta.hint;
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
    var section = currentFamilySection();
    return {
      section: section,
      title: (familyEl('familyTitle').value || '').trim(),
      subtitle: (familyEl('familySubtitle').value || '').trim(),
      status: section === 'certs' ? (familyEl('familyStatus').value || FAMILY_CERT_STATUSES[0]) : '',
      entry_date: (familyEl('familyDate').value || '').trim(),
      body: (familyEl('familyBodyText').value || '').replace(/\r\n/g, '\n').trim()
    };
  }

  function validateFamilyValues(v) {
    if (!v.title) return { field: 'familyTitle', msg: '제목을 적어 주세요.' };
    if (v.title.length > 200) return { field: 'familyTitle', msg: '제목은 200자까지 쓸 수 있어요.' };
    if (v.subtitle.length > 300) return { field: 'familySubtitle', msg: '부제·기관은 300자까지 쓸 수 있어요.' };
    if (v.entry_date.length > 40) return { field: 'familyDate', msg: '날짜는 40자까지 쓸 수 있어요.' };
    if (v.body.length > 5000) return { field: 'familyBodyText', msg: '내용은 5000자까지 쓸 수 있어요.' };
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
          p_sort_order: sortOrder
        })
      });
    }).then(function () {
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
    var list = (FAMILY.entries || []).slice().sort(function (a, b) {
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
      sec.textContent = FAMILY_SECTION_LABELS[e.section] || e.section;
      top.appendChild(sec);
      if (e.section === 'certs' && e.status) {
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
    selectFamilySection(e.section);
    if (familyEl('familyTitle')) familyEl('familyTitle').value = e.title || '';
    if (familyEl('familySubtitle')) familyEl('familySubtitle').value = e.subtitle || '';
    if (familyEl('familyStatus')) {
      familyEl('familyStatus').value = (e.section === 'certs' && FAMILY_CERT_STATUSES.indexOf(e.status || '') !== -1)
        ? e.status : FAMILY_CERT_STATUSES[0];
    }
    if (familyEl('familyDate')) familyEl('familyDate').value = e.entry_date || '';
    if (familyEl('familyBodyText')) familyEl('familyBodyText').value = e.body || '';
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
    resetFamilyForm();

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

  /* ───────────── 상단 메뉴 · 스무스 스크롤 · 현재 섹션 표시 ───────────── */
  var LEGACY_HASH = {
    home: 'sec-top', about: 'sec-about', growth: 'sec-growth', challenge: 'sec-certs',
    dream: 'sec-about', 'sec-dream': 'sec-about', gallery: 'sec-works', journal: 'sec-journal',
    reading: 'sec-reading', bakery: 'sec-bakery', schools: 'sec-schools'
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
    initCarousel();
    bindSchools();
    initCheers();
    setupSpy();
    watchCoverChrome();
    initFamilyAdmin();

    window.addEventListener('hashchange', function () {
      var raw = location.hash.replace(/^#\/?/, '').trim();
      if (!raw) return;
      if (raw === 'admin') {
        openFamilyModal();
        return;
      }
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
