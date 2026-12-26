// 항상 네트워크의 최신 파일을 먼저 쓰고, 연결이 안 될 때만 마지막으로 받은 파일을 보여준다.
// 카카오 지도와 항공사진 등 외부 주소는 다루지 않는다.
const CACHE = 'unfi-index-v1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

async function networkFirst(event) {
  const { request } = event;
  // 화면 이동은 주소가 달라도 모두 같은 index.html이다
  const key = request.mode === 'navigate' ? '/' : request;
  try {
    const response = await fetch(request);
    if (response.ok) {
      const copy = response.clone();
      event.waitUntil(caches.open(CACHE).then((cache) => cache.put(key, copy)).catch(() => {}));
    }
    return response;
  } catch (error) {
    const cached = await caches.match(key);
    if (cached) return cached;
    throw error;
  }
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;
  event.respondWith(networkFirst(event));
});
