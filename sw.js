var CACHE = 'week-workbench-v6-green7';
var ASSETS = [
  '/', '/index.html', '/manifest.webmanifest?v=6',
  '/icon-192.png', '/icon-512.png', '/icon-maskable-512.png',
  '/apple-touch-icon.png', '/favicon-32.png', '/favicon-64.png', '/favicon.ico'
];

self.addEventListener('install', function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){ return c.addAll(ASSETS); }).then(function(){ return self.skipWaiting(); }));
});

self.addEventListener('activate', function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.map(function(k){ return k === CACHE ? null : caches.delete(k); }));
    }).then(function(){ return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function(e){
  var req = e.request, url = new URL(req.url);
  if (url.origin !== self.location.origin) return;   // 跨域不缓存
  if (req.method !== 'GET') return;

  // manifest：必须始终走网络。吃旧清单会让浏览器安装状态与实际不一致
  if (url.pathname === '/manifest.webmanifest'){
    e.respondWith(
      fetch(req).then(function(res){
        if (res && res.status === 200){
          var copy = res.clone();
          caches.open(CACHE).then(function(c){ c.put(req, copy); });
        }
        return res;
      }).catch(function(){ return caches.match(req); })
    );
    return;
  }

  // 页面 / 导航：网络优先，离线回退缓存
  var isDoc = req.mode === 'navigate' || /\.html?$/.test(url.pathname) || url.pathname.endsWith('/');
  if (isDoc){
    e.respondWith(
      fetch(req).then(function(res){
        if (res && res.status === 200){
          var copy = res.clone();
          caches.open(CACHE).then(function(c){ c.put(req, copy); });
        }
        return res;
      }).catch(function(){
        return caches.match(req).then(function(r){ return r || caches.match('/index.html'); });
      })
    );
    return;
  }
  // 静态资源：缓存优先
  e.respondWith(
    caches.match(req).then(function(cached){
      var net = fetch(req).then(function(res){
        if (res && res.status === 200){
          var copy = res.clone();
          caches.open(CACHE).then(function(c){ c.put(req, copy); });
        }
        return res;
      });
      return cached || net;
    })
  );
});
