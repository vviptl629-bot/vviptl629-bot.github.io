/* 极简 Service Worker：全量网络优先 + 离线兜底。
   不在 install 阶段预缓存 —— 任一资源缺失都不会让 SW 安装失败，页面永远能打开。
   也不做 cache-first —— 永远不会拿旧清单/旧图标把浏览器的安装状态搞乱。 */
var CACHE = 'wb-v7';

self.addEventListener('install', function(e){
  e.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', function(e){
  e.waitUntil(
    caches.keys().then(function(keys){
      return Promise.all(keys.map(function(k){ return k === CACHE ? null : caches.delete(k); }));
    }).then(function(){ return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function(e){
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  e.respondWith(
    fetch(req).then(function(res){
      if (res && res.status === 200 && res.type === 'basic'){
        var copy = res.clone();
        caches.open(CACHE).then(function(c){ c.put(req, copy); });
      }
      return res;
    }).catch(function(){
      return caches.match(req).then(function(r){
        if (r) return r;
        if (req.mode === 'navigate') return caches.match('/index.html');
        return Response.error();
      });
    })
  );
});
