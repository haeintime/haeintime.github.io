// 해인 AI 사무실 — 서비스 워커
// · status.json: 네트워크 우선(실패 시 캐시)
// · 그 외 셸(HTML·이미지·status.js): 캐시 우선 + 뒤에서 갱신
const VERSION = "haein-office-shell-v1";
const SHELL = [
  "./",
  "./index.html",
  "./status.js",
  "./status.json",
  "./manifest.json",
  "./office-5f.png",
  "./boss-tiger.png",
  "./av_ahnhyoseop.png",
  "./av_choisan.png",
  "./av_heonamjun.png",
  "./av_jangkiyong.png",
  "./av_jinyoung.png",
  "./av_leejaewook.png",
  "./av_namjuhyuk.png",
  "./av_parkbogum.png",
  "./av_seokangjun.png",
  "./av_songkang.png",
  "./av_wooseok.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(VERSION)
      .then((cache) => cache.addAll(SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== VERSION && k.startsWith("haein-office-")).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (!url.pathname.includes("/office-ad7utv/")) return;

  // status.json — 네트워크 우선
  if (url.pathname.endsWith("/status.json")) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(VERSION).then((cache) => cache.put(req, copy));
          return res;
        })
        .catch(() => caches.match(req).then((hit) => hit || new Response("{}", {
          status: 503,
          headers: { "Content-Type": "application/json; charset=utf-8" }
        })))
    );
    return;
  }

  // 페이지 이동 — 캐시 우선, 없으면 네트워크, 그래도 실패하면 index.html
  if (req.mode === "navigate") {
    event.respondWith(
      caches.match(req).then((hit) =>
        hit || fetch(req).then((res) => {
          const copy = res.clone();
          caches.open(VERSION).then((cache) => cache.put(req, copy));
          return res;
        }).catch(() => caches.match("./index.html"))
      )
    );
    return;
  }

  // 그 외 정적 자산 — 캐시 우선 + 백그라운드 갱신
  event.respondWith(
    caches.match(req).then((hit) => {
      const net = fetch(req).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(VERSION).then((cache) => cache.put(req, copy));
        }
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
