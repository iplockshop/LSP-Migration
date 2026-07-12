self.addEventListener('fetch', (event) => {
  // This ensures the app always talks to your live Cloudflare database
  event.respondWith(fetch(event.request));
});