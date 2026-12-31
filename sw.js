'use strict';
// Separate cache per GitHub Pages path: never touch the existing scanner or other BTH apps.
const PREFIX = 'bth-privelessen-launcher:' + self.registration.scope + ':';
const CACHE = PREFIX + 'v1';
const ROOT = self.registration.scope;
const HOME = new URL('./index.html', ROOT).href;
const ASSETS = [
  './index.html', './manifest.json', './icon-192.png', './icon-512.png',
  './icon-maskable-512.png', './apple-touch-icon.png', './favicon.png'
].map(path => new URL(path, ROOT).href);
const ASSET_SET = new Set(ASSETS);
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(ASSETS);
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith(PREFIX) && key !== CACHE) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  // No Google requests or login details can be intercepted/cached by this launcher.
  if (!url.href.startsWith(ROOT)) return;
  const navigation = event.request.mode === 'navigate';
  if (!navigation && !ASSET_SET.has(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const response = await fetch(event.request, {cache: 'no-store'});
      if (response.ok && response.type === 'basic') {
        await cache.put(navigation ? HOME : url.href, response.clone());
      }
      return response;
    } catch (error) {
      return (await cache.match(navigation ? HOME : url.href)) || Response.error();
    }
  })());
});
