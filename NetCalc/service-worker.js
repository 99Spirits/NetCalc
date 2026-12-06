var CACHE = "netcalc-v1-cache-1";
var ASSETS = ["./", "./index.html", "./css/style.css", "./js/ipv4.js", "./js/storage.js", "./js/subnet.js", "./js/bank.js", "./js/render.js", "./js/validation.js", "./js/overlap.js", "./js/workspace.js", "./js/exam.js", "./js/mastery.js", "./js/app.js", "./manifest.json", "./icons/icon.svg"];
self.addEventListener("install", function(e){
  e.waitUntil(caches.open(CACHE).then(function(c){ return c.addAll(ASSETS); }));
  self.skipWaiting();
});
self.addEventListener("activate", function(e){
  e.waitUntil(caches.keys().then(function(keys){
    return Promise.all(keys.filter(function(k){ return k !== CACHE; }).map(function(k){ return caches.delete(k); }));
  }));
  self.clients.claim();
});
self.addEventListener("fetch", function(e){
  var req = e.request;
  var isHTML = req.headers.get("accept") && req.headers.get("accept").indexOf("text/html") !== -1;
  if(isHTML){
    e.respondWith(fetch(req).then(function(res){
      var copy = res.clone();
      caches.open(CACHE).then(function(c){ c.put(req, copy); });
      return res;
    }).catch(function(){
      return caches.match(req).then(function(r){ return r || caches.match("./index.html"); });
    }));
  } else {
    e.respondWith(caches.match(req).then(function(r){
      return r || fetch(req).then(function(res){
        var copy = res.clone();
        caches.open(CACHE).then(function(c){ c.put(req, copy); });
        return res;
      });
    }));
  }
});