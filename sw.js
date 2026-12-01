/* Phong Live service worker: cache the heavy 3D assets (models/vendor) for a
   fast, full-screen reopen — but ALWAYS fetch the app code fresh so a redeploy
   shows up immediately.
   v0.1.48 (Anita 01/12/2026): FIX the "fixes never appear" loop. The old SW
   (cache 'phong-live-cache-50') was cache-FIRST for everything, so index.html
   was pinned in the cache forever — every code fix (Koda's and mine) was masked
   by the stale cached copy, even after Ctrl+F5. Now: app code (HTML / xam-data.js
   / playlist.json / navigations) is NETWORK-FIRST (fresh every load, cache only
   as offline fallback); heavy static assets (models, vendor, audio, images) stay
   cache-first for speed. Cache name bumped to force one clean re-install. */
const CACHE = 'phong-live-cache-51';
const CORE = [
  'index.html', 'control.html', 'dai-phat.html', 'guest.html', 'xam-data.js',
  'playlist.json', 'audio/bed.mp3',
  'ARTWORK_tranh-nen-ban-tho_v3.webp',
  'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png',
  'vendor/three.module.js',
  'vendor/supabase.min.js',
  'vendor/addons/controls/OrbitControls.js',
  'vendor/addons/environments/RoomEnvironment.js',
  'vendor/addons/loaders/GLTFLoader.js',
  'vendor/addons/utils/BufferGeometryUtils.js',
  'vendor/addons/utils/meshopt_decoder.mjs',
  'vendor/addons/utils/SkeletonUtils.js',
  'models/buddha.glb', 'models/co-gai.glb', 'models/burner.glb',
  'models/xam-set.glb', 'models/temple.glb',
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) =>
    Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
/* App code that changes between builds -> always try the network first. */
const NET_FIRST = /(\.html$|xam-data\.js$|playlist\.json$)/i;
function putInCache(req, res) {
  const copy = res.clone();
  caches.open(CACHE).then((c) => c.put(req, copy)).catch(() => {});
}
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  /* Range requests (audio) always go to the network — a cached full
     response stalls <audio> forever. */
  if (e.request.headers.get('range')) return;
  const path = new URL(e.request.url).pathname;
  const netFirst = e.request.mode === 'navigate' || NET_FIRST.test(path);
  if (netFirst) {
    /* network-first: fresh code every load; cache is only the offline fallback. */
    e.respondWith(
      fetch(e.request).then((res) => { putInCache(e.request, res); return res; })
        .catch(() => caches.match(e.request, { ignoreSearch: true }))
    );
    return;
  }
  /* cache-first for heavy static assets (models / vendor / audio / images). */
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((hit) =>
      hit || fetch(e.request).then((res) => { putInCache(e.request, res); return res; }))
  );
});
