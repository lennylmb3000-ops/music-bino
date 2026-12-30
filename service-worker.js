const prefix = 'music-bingo:' + self.registration.scope + ':'
const version = prefix + '3'
const files = ['./','./index.html','./styles.css','./card.svg','./jsQR.js','./app.js','./scanner.js',
  './quiz.html','./quiz.css','./quiz.js','./deck.js','./catalog.js','./qrcode.js','./beispiel.csv',
  './charts.js','./classics.js','./CDLA-Sharing-1.0.txt',
  './manifest.webmanifest','./icons/180.png','./icons/192.png','./icons/512.png']
self.addEventListener('install', event => {
  event.waitUntil(caches.open(version).then(cache => cache.addAll(files)))
})
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(prefix) && key !== version) await caches.delete(key)
    }
    await self.clients.claim()
  })())
})
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url)
  url.search = ''
  if (event.request.method !== 'GET' || !files.some(path => new URL(path,self.registration.scope).href === url.href)) return
  event.respondWith(caches.open(version).then(cache => cache.match(url.href)).then(response => response || fetch(event.request)))
})
