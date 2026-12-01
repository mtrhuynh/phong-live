/* Phong Live service worker: cache the app shell and models on first visit
   so the hall reopens fast and full-screen from the home screen. */
const CACHE = 'phong-live-cache-50'; /* v0.1.47 (ticket #79, Anita via Cuu comments 7279559453 + 7280332827, 2026-11-30 — eye check of v0.1.46: whole rows empty + names read as random; QUEUE_CHAIN column-major -> ROW-major from the altar down, carpet outward to both sides, row by row; LEFT_WING_ORDER follows (G01,G02,G03,...); conversion / reading row / 120 s clock / max 1 standing / fortune privacy unchanged; base v0.1.46). */ /* v0.1.46 (ticket #79, Trang 2026-11-28 'Sửa luôn thành bản mới theo luật này' — front-seat promotion rule: dynamic head-most-free conversion incl. G01, never displace the next performer, pinned names ride the advance forward; base v0.1.45). */ /* v0.1.45 (ticket #79, Trang 2026-11-28 'Làm luôn đi'; Anita's DESIGN RULING comments 7238183934 + 7238187070 + 7238224850): real-guest seat conversion, LEFT WING ONLY (guest takes over a front-left fake body, pinned; displaced fake name swaps to the would-be seat; right wing never converts — phase 2); pump tail-first only (point 5 — never inserts mid-chain); canonical snapshot + heal-back on last guest exit (point 6). Base v0.1.44. */ /* v0.1.44 (ticket #79, Trang 2026-11-28 'Làm #79 luôn đi'; plan docs/phuong-an-sua/79-phong-live.md — Anita via Cừu, comment 7232708987: outer-ring cushions ARE real seats): fix 4 faults Anita found on v0.1.43 — (1) ONE shared router (centre axis + reader lane + side aisles + row gaps; no walk through seated guests); (2) march-turn deleted (straight-in arrivals, no walk clip at velocity 0) + idle wait at WAITER_SPOTS; (3) nearest-to-altar seat (empty first, else yield nearest fake; outer-ring seats now IN QUEUE_CHAIN, 36 seats); (4) CLOSED name ring (return FIFO, no spare pumping mid-session). Base v0.1.43. */ /* v0.1.43 (Trang, 2026-11-26 20:25, no ticket): fix 3 motion bugs — (1) moonwalk: reading-row return walks FORWARD then turns AT the seat (faceToward, idle) then sits, no endFace on the final legs; (2) sideways slide: reading-row shift-up glide REMOVED (readers stay put, newcomers take the first free seat); (3) clump: aisle waiters claim distinct WAITER_SPOTS instead of stacking on [0, 10.15]. Base v0.1.42. */ /* v0.1.42 (Trang, 2026-11-25 ~21:12 — 'Làm cả hai luôn', no ticket): REMOVE the 10 s post-draw wait beat (DEMO_WAIT_MS deleted) — after bowing + drawing the performer goes STRAIGHT to the reading row; the next performer comes in immediately while the previous walks out; the state gate demoStageClearForRise() is UNCHANGED. Base v0.1.41 (#75). */ /* v0.1.40 (#65 fix, Cừu FAIL verdict on v0.1.39 comment 7080315663 — handover leak): ONE state-based gate (demoStageClearForRise) for EVERY stand-up — the next person stands only when the previous performer is observed walking away (walk clip + moving + clear of the stage area). v0.1.39 was the #65 fix (ONE person standing-still, name-swap REMOVED, real guest FIFO) — Cừu FAIL: handover leak ~1-2 s (guest rising at G01 during the performer's 0.4 s turn; yielded fake rising at G02/G03 during the bow/wait beat). */ /* v0.1.37 (#64 follow-up): name-swap queue — a real raLay takes over the nearest in-flight demo performer (already en route) instead of waiting ~74 s for the pipeline to drain; nearest-seat-first picking. v0.1.36 was the #64 livelier idle rhythm (15 s demo pipeline, ambient 30-45 s, carpet restored to 2.4 m, cushions 0.40 m x 0.01 m) on the v0.1.35 #62 base. */
const CORE = [
  'index.html', 'control.html', 'dai-phat.html', 'guest.html', 'xam-data.js', /* v0.1.38: guest.html (A10 test-only guest entry + A7 private fortune panel) must be cached too */
  'playlist.json', 'audio/bed.mp3',
  'ARTWORK_tranh-nen-ban-tho_v3.webp',
  'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png',
  'vendor/three.module.js',
  'vendor/supabase.min.js', /* v0.1.27: Supabase JS client (Realtime channel) */
  'vendor/addons/controls/OrbitControls.js',
  'vendor/addons/environments/RoomEnvironment.js',
  'vendor/addons/loaders/GLTFLoader.js',
  'vendor/addons/utils/BufferGeometryUtils.js',
  'vendor/addons/utils/meshopt_decoder.mjs', /* v0.1.26: meshopt decoder */
  'vendor/addons/utils/SkeletonUtils.js', /* v0.1.34: clone skinned girl actors */
  'models/buddha.glb', 'models/co-gai.glb', 'models/burner.glb', /* v0.1.34: monk2.glb removed (unused after the girl swap); co-gai.glb added */
  'models/xam-set.glb', 'models/temple.glb',
];
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) =>
    Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  /* v0.1.25 (#29): media elements fetch with a Range header. Serving a
     cached FULL response to a range request stalls <audio> forever
     (verified headless: bed.mp3 stuck at readyState 0 under the SW,
     loads in ~1 s with this bypass). Ranges always go to the network. */
  if (e.request.headers.get('range')) return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => {
    if (hit) return hit;
    return fetch(e.request).then((res) => {
      const copy = res.clone();
      caches.open(CACHE).then((c) => c.put(e.request, copy)).catch(() => {});
      return res;
    });
  }));
});
