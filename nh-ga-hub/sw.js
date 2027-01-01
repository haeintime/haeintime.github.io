/* NH 충청GA 통합 현장 허브 — PWA 서비스 워커 (v31: network-first) */
var CACHE = 'nh-ga-hub-v31';
var ASSETS = [
  './',
  './index.html',
  './styles.css?v=31',
  './data.js?v=31',
  './app.js?v=31',
  './manifest.json',
  './nhfire-logo.png',
  './icon-192.png',
  './icon-512.png'
];

function abs(path) {
  return new URL(path, self.location.href).href;
}

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      // HTTP 캐시를 건너뛰고(reload) 이번 버전 파일을 그대로 사전 캐시한다
      return Promise.all(ASSETS.map(function (path) {
        return fetch(abs(path), { cache: 'reload' }).then(function (res) {
          if (!res.ok) throw new Error('precache failed: ' + path + ' (' + res.status + ')');
          return c.put(abs(path), res);
        });
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      // 이전 nh-ga-hub 버전 캐시만 삭제 (같은 origin의 다른 앱 캐시는 건드리지 않음)
      var old = keys.filter(function (k) { return k.indexOf('nh-ga-hub-') === 0 && k !== CACHE; });
      // v17부터는 페이지 자체가 controllerchange로 1회 새로고침한다. v16 이하 페이지는 그 리스너가 없다.
      var hadLegacy = old.some(function (k) {
        var n = parseInt(String(k).replace('nh-ga-hub-v', ''), 10);
        return !(n >= 17);
      });
      return Promise.all(old.map(function (k) { return caches.delete(k); })).then(function () { return hadLegacy; });
    }).then(function (hadLegacy) {
      return self.clients.claim().then(function () {
        if (!hadLegacy) return;
        // 구버전(v16 이하) 페이지는 스스로 새로고침하지 못하므로 새 워커가 직접 새로고침시켜 1번에 최신 화면으로 넘긴다
        return self.clients.matchAll({ type: 'window' }).then(function (clients) {
          clients.forEach(function (c) { if (c.navigate) c.navigate(c.url).catch(function () {}); });
        });
      });
    })
  );
});

self.addEventListener('message', function (e) {
  if (e.data && e.data.type === 'SKIP_WAITING') self.skipWaiting();
});

// 응답을 캐시에 최신본으로 저장 (실패해도 응답은 그대로 돌려준다)
function putCache(key, res, event) {
  if (!res || !res.ok || res.type !== 'basic' || res.redirected) return;
  var copy = res.clone();
  var task = caches.open(CACHE).then(function (c) { return c.put(key, copy); }).catch(function () {});
  if (event && event.waitUntil) {
    try { event.waitUntil(task); } catch (err) { /* 이미 종료된 이벤트면 무시 */ }
  }
}

// HTML · JS · CSS · JSON 은 항상 네트워크에서 새로 받는다 (HTTP 캐시도 revalidate)
function isFreshTarget(request, url) {
  if (request.mode === 'navigate' || request.destination === 'document') return true;
  return /\.(?:html?|js|css|json)$/i.test(url.pathname);
}

function networkFirst(request, event) {
  return fetch(request.url, { cache: 'no-cache', credentials: 'same-origin', redirect: 'follow' })
    .then(function (res) {
      putCache(request.url, res, event);
      return res;
    })
    .catch(function () {
      // 오프라인일 때만 캐시 폴백
      return caches.match(request, { ignoreSearch: true }).then(function (cached) {
        if (cached) return cached;
        if (request.mode === 'navigate' || request.destination === 'document') return caches.match(abs('./index.html'));
        return Response.error();
      });
    });
}

// 이미지 등 정적 자산은 캐시 우선(없으면 네트워크)
function cacheFirst(request) {
  return caches.match(request, { ignoreSearch: true }).then(function (cached) {
    if (cached) return cached;
    return fetch(request).then(function (res) {
      putCache(request, res, null);
      return res;
    }).catch(function () { return Response.error(); });
  });
}

self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  var url = new URL(e.request.url);
  // Supabase / CDN(교차 출처) 요청은 서비스 워커가 가로채지 않는다
  if (url.origin !== location.origin) return;
  if (isFreshTarget(e.request, url)) e.respondWith(networkFirst(e.request, e));
  else e.respondWith(cacheFirst(e.request));
});
