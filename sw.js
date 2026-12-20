// Service worker : usage hors-ligne.
// Change CACHE_VERSION à chaque publication pour que les appareils récupèrent la nouvelle version.
const CACHE_VERSION = 'muscupro-v16';
const ASSETS = [
  './', 'index.html', 'tabata.html', 'css/style.css', 'js/data.js', 'js/body.js', 'js/core.js', 'js/train.js', 'js/library.js',
  'js/analysis.js', 'js/timers.js', 'js/app.js',
  'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE_VERSION).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE_VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Réseau d'abord (toujours la dernière version en ligne), cache en secours hors-ligne.
// Polices Google (utilisées par tabata.html) : mises en cache à la première visite en ligne, pour rester disponibles hors-ligne.
// Les réponses cross-origin sont « opaques » (res.ok est faux) : on les accepte quand même.
const FONT_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];
function fontResponse(req) {
  return caches.open(CACHE_VERSION).then(cache => cache.match(req).then(hit => {
    const net = fetch(req).then(res => {
      if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone());
      return res;
    }).catch(() => null);   // hors-ligne : on garde la copie en cache
    return hit || net.then(res => res || Response.error());
  }));
}

self.addEventListener('fetch', event => {
  const req = event.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  if (FONT_HOSTS.includes(url.hostname)) { event.respondWith(fontResponse(req)); return; }
  if (url.origin !== self.location.origin) return;
  event.respondWith(
    fetch(req, { cache: 'no-cache' })
      .then(res => {
        // on ne met pas en cache une page HTML renvoyée à la place d'un script / style (portail captif, erreur déguisée)
        const html = (res.headers.get('content-type') || '').includes('text/html');
        if (res.ok && (req.mode === 'navigate' || !html)) {
          const copy = res.clone();
          caches.open(CACHE_VERSION).then(c => c.put(req, copy));
        }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }).then(hit => hit || caches.match('index.html')))
  );
});
