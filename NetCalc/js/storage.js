window.STORE = (function(){
  var ok = true;
  try { localStorage.setItem("__t","1"); localStorage.removeItem("__t"); } catch(e){ ok = false; }
  function get(k, fallback){
    if(!ok) return fallback;
    try { var v = localStorage.getItem(k); return v === null ? fallback : v; } catch(e){ return fallback; }
  }
  function set(k, v){
    if(!ok) return false;
    try { localStorage.setItem(k, String(v)); return true; } catch(e){ return false; }
  }
  function getJSON(k, fallback){
    var raw = get(k, null);
    if(raw === null) return fallback;
    try { return JSON.parse(raw); } catch(e){ return fallback; }
  }
  function setJSON(k, v){ return set(k, JSON.stringify(v)); }
  function pushHistory(entry, max){
    max = max || 10;
    var list = getJSON("netcalc_history", []);
    list = list.filter(function(x){ return x.input !== entry.input; });
    list.unshift(entry);
    if(list.length > max) list = list.slice(0, max);
    setJSON("netcalc_history", list);
    return list;
  }
  function getHistory(){ return getJSON("netcalc_history", []); }
  function recordAnswer(correct){
    var s = getJSON("netcalc_progress", {total:0, correct:0});
    s.total += 1; if(correct) s.correct += 1;
    setJSON("netcalc_progress", s);
    return s;
  }
  function getProgress(){ return getJSON("netcalc_progress", {total:0, correct:0}); }
  return {get:get, set:set, getJSON:getJSON, setJSON:setJSON, pushHistory:pushHistory, getHistory:getHistory, recordAnswer:recordAnswer, getProgress:getProgress};
})();