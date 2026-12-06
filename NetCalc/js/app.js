var $ = function(id){ return document.getElementById(id); };
var deferredInstall = null;
var challengeType = null;
var practiceState = null, quizState = null, quizTimer = null, challengeState = null, examTimer = null;

/* ============ NAVIGATION & LAYOUT ============ */
function showPage(id){
  document.querySelectorAll(".page").forEach(function(p){ p.classList.toggle("active", p.id === id); });
  document.querySelectorAll(".nav-item").forEach(function(b){ b.classList.toggle("active", b.dataset.page === id); });
  document.querySelectorAll(".mbn-item").forEach(function(b){ b.classList.toggle("active", b.dataset.page === id); });
  window.scrollTo({top:0, behavior:"smooth"});
  
  if(id === "reference" && !window.refReady) initReference();
  if(id === "home") updateHomeStats();
  if(id === "mastery") renderMastery();
}
window.showPage = showPage;

window.addEventListener("beforeinstallprompt", function(e){
  e.preventDefault(); deferredInstall = e; 
  var ib = $("installBtn"); if(ib) ib.classList.remove("hidden");
});

document.addEventListener("DOMContentLoaded", function(){
  var ib = $("installBtn");
  if(ib) ib.onclick = async function(){
    if(deferredInstall){ deferredInstall.prompt(); deferredInstall = null; ib.classList.add("hidden"); }
  };
  
  var dark = STORE.get("netcalc_dark", "0") === "1";
  document.body.classList.toggle("dark", dark);
  var tb = $("themeBtn");
  if(tb){
    tb.setAttribute("aria-checked", dark ? "true" : "false");
    tb.onclick = function(){
      var isDark = !document.body.classList.contains("dark");
      document.body.classList.toggle("dark", isDark);
      STORE.set("netcalc_dark", isDark ? "1" : "0");
      tb.setAttribute("aria-checked", isDark ? "true" : "false");
    };
  }

  var ci = $("calcInput");
  if(ci) ci.addEventListener("keydown", function(e){ if(e.key === "Enter") runCalculator(); });
  
  readHash();
  runCalculator(true);
  runSubnet();
  runVLSM();
  runCIDR();
  updateHomeStats();
  
  if("serviceWorker" in navigator) navigator.serviceWorker.register("service-worker.js").catch(function(){});
  
  document.addEventListener("click", function(e){
    var m = e.target.closest(".metric[data-copy]");
    if(m) copyMetric(m);
  });
  
  document.querySelectorAll(".table-wrap").forEach(function(w){ w.addEventListener("click", onTableClick); });
  if(!STORE.get("netcalc_onboarded", "")) showOnboarding();
});

document.addEventListener("keydown", function(e) {
  if(e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA" || e.target.tagName === "SELECT") return;
  if(e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === "?") { e.preventDefault(); showHelp(); }
  if (e.key === "Escape") { 
    var m = document.querySelector(".modal-back"); if(m) m.remove(); 
    var d = document.getElementById("drawerBack"); if(d && d.classList.contains("show")) d.click();
  }
  if (e.shiftKey && e.key.toLowerCase() === "c") { e.preventDefault(); showCheatSheet(); }
  if (e.key >= "1" && e.key <= "9") {
    var opt = document.querySelectorAll(".option");
    var idx = parseInt(e.key, 10) - 1;
    if (opt[idx] && (practiceState || quizState || (EXAM && EXAM.state))) { e.preventDefault(); opt[idx].click(); }
  }
});

function readHash(){
  var h = location.hash.slice(1);
  if(h.indexOf("calc=") === 0){ 
    var ci = $("calcInput"); 
    if(ci) { ci.value = decodeURIComponent(h.slice(5)); runCalculator(); } 
  }
}

function showOnboarding(){
  var d = document.createElement("div");
  d.className = "onboarding";
  d.innerHTML = '<div class="onboarding-card"><h2>Welcome to NetCalc</h2><p>New to subnetting? Start with the Reference chapters, then try the Calculator, then Practice, then Exam.</p><div class="actions"><button class="primary" onclick="startTour()">Start Guide</button><button class="secondary" onclick="dismissOnboard()">Skip</button></div></div>';
  document.body.appendChild(d);
}
window.startTour = function(){ STORE.set("netcalc_onboarded", "1"); var d = document.querySelector(".onboarding"); if(d) d.remove(); showPage("reference"); };
window.dismissOnboard = function(){ STORE.set("netcalc_onboarded", "1"); var d = document.querySelector(".onboarding"); if(d) d.remove(); };

window.showHelp = function(){
  var d = document.createElement("div");
  d.className = "modal-back";
  d.innerHTML = '<div class="modal"><button class="modal-close" onclick="this.closest(\'.modal-back\').remove()">✕</button><h2>Help & Shortcuts</h2><h4>Keyboard Navigation</h4><div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:20px"><div><span class="kbd">/</span> Focus search</div><div><span class="kbd">1</span>-<span class="kbd">9</span> Pick quiz answer</div><div><span class="kbd">?</span> Open help</div><div><span class="kbd">Esc</span> Close modal</div><div><span class="kbd">Shift+C</span> Cheat Sheet</div></div><h4>Quick Jump</h4><div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px"><div><span class="kbd">H</span> Home</div><div><span class="kbd">S</span> Subnet</div><div><span class="kbd">V</span> VLSM</div><div><span class="kbd">C</span> CIDR</div><div><span class="kbd">O</span> Overlap</div><div><span class="kbd">W</span> Workspace</div><div><span class="kbd">P</span> Practice</div><div><span class="kbd">Q</span> Quiz</div><div><span class="kbd">E</span> Exam</div><div><span class="kbd">M</span> Mastery</div><div><span class="kbd">R</span> Reference</div></div></div>';
  document.body.appendChild(d);
  d.addEventListener("click", function(e){ if(e.target === d) d.remove(); });
};

function copyMetric(m){
  var v = m.getAttribute("data-copy");
  if(!v) return;
  var done = function(){ m.classList.add("copied"); setTimeout(function(){ m.classList.remove("copied"); }, 1200); toast("Copied: " + v); };
  if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(v).then(done).catch(function(){ fallbackCopy(v); done(); });
  } else { fallbackCopy(v); done(); }
}
function fallbackCopy(v){
  var t = document.createElement("textarea"); t.value = v; t.style.position = "fixed"; t.style.left = "-9999px";
  document.body.appendChild(t); t.select(); try { document.execCommand("copy"); } catch(e){} document.body.removeChild(t);
}
function toast(msg){
  var t = document.getElementById("toast");
  if(!t){ t = document.createElement("div"); t.id = "toast"; t.className = "toast"; document.body.appendChild(t); }
  t.textContent = msg; t.classList.add("show");
  clearTimeout(t._t); t._t = setTimeout(function(){ t.classList.remove("show"); }, 1600);
}
function updateHomeStats(){
  var best = STORE.get("netcalcBestQuiz", "-");
  var bsh = $("bestScoreHome");
  if(bsh) bsh.textContent = best === "-" ? "—" : best + "%";
  
  var p = STORE.getProgress();
  var hTotal = $("histTotal"), hAcc = $("histAcc"), hBest = $("histBest"), hStreak = $("histStreak");
  
  if(hTotal) hTotal.textContent = p.total;
  if(hAcc) hAcc.textContent = p.total ? Math.round((p.correct/p.total)*100) + "%" : "—";
  if(hBest) hBest.textContent = best === "-" ? "—" : best + "%";
  if(hStreak) hStreak.textContent = MASTERY.getStreak() + " days";
  
  var hist = STORE.getHistory(); var list = $("historyList");
  if(list){
    list.innerHTML = hist.length
      ? hist.map(function(x){ return '<li><button onclick="reuseHistory(\'' + esc(x.input) + '\')">' + esc(x.input) + '</button></li>'; }).join("")
      : '<li class="muted">No calculations yet. Try the calculator above!</li>';
  }
}
window.reuseHistory = function(input){ showPage("calculator"); var ci = $("calcInput"); if(ci) ci.value = input; runCalculator(); };
window.esc = RENDER.esc;

/* ============ CALCULATOR ============ */
function runCalculator(silent){
  var ce = $("calcError"), cr = $("calcResults"), cb = $("calcBinary");
  if(ce) ce.textContent = ""; if(cr) cr.innerHTML = ""; if(cb) cb.classList.add("hidden");
  var ci = $("calcInput"); if(!ci) return;
  var input = ci.value;
  if(!silent && !input.trim()){ if(ce) ce.textContent = "Enter an IPv4/CIDR like 192.168.1.75/26."; return; }
  
  try {
    var p = IPV4.parseCIDR(input);
    var hosts = IPV4.hostCount(p.prefix), total = IPV4.totalCount(p.prefix);
    var first = IPV4.intToIp(IPV4.firstUsable(p.prefix, p.network));
    var last = IPV4.intToIp(IPV4.lastUsable(p.prefix, p.broadcast));
    var block = IPV4.blockSize(p.prefix);
    var ipStr = IPV4.intToIp(p.ip);
    
    var rows = [
      RENDER.metric("IP Address", ipStr),
      RENDER.metric("Prefix", "/" + p.prefix),
      RENDER.metric("Subnet Mask", IPV4.intToIp(p.mask)),
      RENDER.metric("Wildcard Mask", IPV4.intToIp(p.wildcard)),
      RENDER.metric("Network Address", IPV4.intToIp(p.network)),
      RENDER.metric("Broadcast", IPV4.intToIp(p.broadcast)),
      RENDER.metric("First Usable", first),
      RENDER.metric("Last Usable", last),
      RENDER.metric("Total Addresses", total.toLocaleString()),
      RENDER.metric("Usable Hosts", hosts.toLocaleString()),
      RENDER.metric("Block Size", block.toLocaleString()),
      RENDER.metric("Address Class", IPV4.classify(p.ip)),
      RENDER.metric("Scope", IPV4.scope(p.ip)),
      RENDER.metric("Network Bits", p.prefix),
      RENDER.metric("Host Bits", 32 - p.prefix)
    ];
    
    if(cr) cr.innerHTML = rows.join("");
    if(cb){
      cb.innerHTML = '<h3>Binary View</h3><div class="binary-editor">' + binaryEditorHTML(ipStr, p.prefix) + '</div><div class="callout">Click a bit to move the /' + p.prefix + ' boundary and re-calculate.</div><h3>Show Your Work</h3><div class="formula">' + showWorkHTML(p) + '</div>';
      cb.classList.remove("hidden");
    }
    
    if(!silent){
      STORE.pushHistory({input: input, ts: Date.now()});
      location.hash = "calc=" + encodeURIComponent(input);
      updateHomeStats();
    }
  } catch(e){ if(ce) ce.textContent = e.message; }
}
window.runCalculator = runCalculator;

function binaryEditorHTML(ipStr, prefix){
  var bits = ipStr.split(".").map(function(o){ return Number(o).toString(2).padStart(8,"0"); }).join("");
  var out = "";
  for(var i=0;i<32;i++){
    if(i && i%8 === 0) out += ".";
    var cls = i < prefix ? "net" : "host";
    out += '<span class="bit ' + cls + '" onclick="moveBoundary(' + (i+1) + ')" title="Set prefix to /' + (i+1) + '">' + bits[i] + '</span>';
  }
  return out;
}
window.moveBoundary = function(prefix){
  var ci = $("calcInput");
  var p = IPV4.parseCIDR(ci.value);
  ci.value = IPV4.intToIp(p.ip) + "/" + prefix;
  runCalculator();
};
function showWorkHTML(p){
  if(p.prefix === 32) return "/32 is a host route - no block to compute.";
  var maskOctets = IPV4.intToIp(p.mask).split(".").map(Number);
  var ipOctets = IPV4.intToIp(p.ip).split(".").map(Number);
  var idx = -1;
  for(var i=0;i<4;i++) if(maskOctets[i] !== 255){ idx = i; break; }
  if(idx === -1) return "All 32 bits are network - single host.";
  var block = 256 - maskOctets[idx];
  var ipO = ipOctets[idx];
  var start = Math.floor(ipO / block) * block;
  var end = start + block - 1;
  var lines = [
    "1. Interesting octet: " + (idx+1) + " (mask value " + maskOctets[idx] + ")",
    "2. Block size: 256 - " + maskOctets[idx] + " = " + block,
    "3. Subnets start at: " + (block <= 16 ? subnetsList(block) : "every " + block + " addresses"),
    "4. " + ipO + " falls in " + start + "-" + end,
    "5. Network ends in ." + start + "  |  Broadcast ends in ." + end
  ];
  return lines.join("<br>");
}
function subnetsList(block){
  var out = []; for(var i=0;i<256;i+=block) out.push("." + i); return out.join(", ");
}

/* ============ WILDCARD MASK & IPv6 ============ */
window.runWildcard = function(){
  var we = $("wcError"), wr = $("wcResult");
  if(we) we.textContent = ""; if(wr) wr.innerHTML = "";
  try {
    var input = $("wcInput").value.trim();
    var p;
    if(input.indexOf("/") > -1 || input.split(".").length !== 4){
      p = IPV4.parseCIDR(input); // If they entered /26
    } else {
      var pref = IPV4.dottedMaskToPrefix(input); // If they entered 255.255.255.192
      p = { mask: IPV4.ipToInt(input), wildcard: IPV4.maskToWildcard(IPV4.ipToInt(input)), prefix: pref };
    }
    if(wr) wr.innerHTML = '<div class="summary">' + RENDER.metric("Subnet Mask", IPV4.intToIp(p.mask)) + RENDER.metric("Wildcard Mask", IPV4.intToIp(p.wildcard)) + '</div><div class="callout" style="margin-top:20px"><b>What is this?</b> A wildcard mask is the exact inverse of a subnet mask. Instead of matching 1s (network) and ignoring 0s (host), it matches 0s and ignores 1s. Used heavily in Cisco Access Control Lists (ACLs).</div>';
  } catch(e){ if(we) we.textContent = e.message; }
};

window.runIPv6 = function(){
  var ve = $("v6Error"), vr = $("v6Result");
  if(ve) ve.textContent = ""; if(vr) vr.innerHTML = "";
  try {
    var input = $("v6Input").value.trim();
    if(!input) throw new Error("Enter an IPv6 address like 2001:db8::/32");
    // Basic validation for IPv6 (since JS lacks a built-in parser for this specific output)
    if(input.indexOf(":") === -1) throw new Error("Not a valid IPv6 address.");
    var parts = input.split("/");
    var prefix = parts.length > 1 ? parseInt(parts[1], 10) : 64;
    if(prefix < 0 || prefix > 128) throw new Error("IPv6 prefix must be 0-128.");
    
    // Calculate subnet bits
    var hostBits = 128 - prefix;
    var subnets = Math.pow(2, hostBits);
    
    // Format the result. We use BigInt for massive IPv6 numbers.
    var subnetsStr = subnets > Number.MAX_SAFE_INTEGER ? "2^" + hostBits : subnets.toLocaleString();
    
    if(vr) vr.innerHTML = '<div class="card"><div class="summary">' + 
      RENDER.metric("Network", parts[0]) + 
      RENDER.metric("Prefix", "/" + prefix) + 
      RENDER.metric("Host Bits", hostBits) + 
      RENDER.metric("Total /64 Subnets", subnetsStr) + 
      '</div><div class="callout" style="margin-top:20px"><b>How IPv6 works:</b> An IPv6 address is 128 bits. A typical LAN uses a /64 prefix, which leaves 64 host bits. The math is identical to IPv4, but the numbers are astronomically larger. There is no broadcast in IPv6.</div></div>';
  } catch(e){ if(ve) ve.textContent = e.message; }
};

/* ============ OTHER TOOLS ============ */
window.runSubnet = function(){
  var se = $("subnetError"), st = $("subnetTable"), ss = $("subnetSummary");
  if(se) se.textContent = ""; if(st) st.innerHTML = ""; if(ss) ss.innerHTML = "";
  try {
    var r = SUBNET.subnetRows($("subnetParent").value, +$("subnetPrefix").value);
    if(ss) ss.innerHTML = '<div class="summary">' + RENDER.metric("Parent", IPV4.intToIp(r.parent.network) + "/" + r.parent.prefix, {copyable:false}) + RENDER.metric("Subnets", r.count, {copyable:false}) + RENDER.metric("New Prefix", "/" + r.rows[0].prefix, {copyable:false}) + RENDER.metric("Usable/Subnet", r.rows[0].usable, {copyable:false}) + '</div><div style="margin-top:12px"><button class="secondary" onclick="exportCSV(\'subnet\')">Export CSV</button></div><div class="callout" style="margin-top:20px"><b>How this works:</b> We take the parent network and borrow bits to create smaller, equal-sized subnets. The formula for the number of subnets is <code>2^(new prefix - old prefix)</code>.</div>';
    var headers = ["#","Prefix","Network","First Host","Last Host","Broadcast","Usable"];
    var rows = r.rows.map(function(x){ return [x.id, "/" + x.prefix, x.network, x.first, x.last, x.broadcast, x.usable]; });
    if(st) st.innerHTML = RENDER.table(headers, rows);
    window._subnetRows = rows; window._subnetHeaders = headers;
  } catch(e){ if(se) se.textContent = e.message; }
};
window.runVLSM = function(){
  var ve = $("vlsmError"), vt = $("vlsmTable"), vs = $("vlsmSummary");
  if(ve) ve.textContent = ""; if(vt) vt.innerHTML = ""; if(vs) vs.innerHTML = "";
  try {
    var req = $("vlsmReq").value.split(/[\n,]+/).map(function(x){return x.trim()}).filter(Boolean);
    var r = SUBNET.vlsmAllocate($("vlsmParent").value, req);
    if(vs) vs.innerHTML = '<div class="summary">' + RENDER.metric("Parent", IPV4.intToIp(r.parent.network) + "/" + r.parent.prefix, {copyable:false}) + RENDER.metric("Allocated", r.used.toLocaleString(), {copyable:false}) + RENDER.metric("Remaining", r.remaining.toLocaleString(), {copyable:false}) + RENDER.metric("Capacity", r.capacity.toLocaleString(), {copyable:false}) + '</div><div style="margin-top:12px"><button class="secondary" onclick="exportCSV(\'vlsm\')">Export CSV</button></div><div class="callout" style="margin-top:20px"><b>How this works:</b> VLSM (Variable Length Subnet Masking) sorts your requirements from largest to smallest. It assigns the smallest possible subnet that fits each requirement, starting from the top of the parent network, leaving as little wasted space as possible.</div>';
    var headers = ["#","Hosts","Prefix","Network","First","Last","Broadcast","Usable","Wasted"];
    var rows = r.rows.map(function(x){ return [x.id, x.hosts, "/" + x.prefix, x.network, x.first, x.last, x.broadcast, x.usable, x.waste]; });
    if(vt) vt.innerHTML = RENDER.table(headers, rows);
    window._vlsmRows = rows; window._vlsmHeaders = headers;
  } catch(e){ if(ve) ve.textContent = e.message; }
};
window.runCIDR = function(){
  var ce = $("cidrError"), cr = $("cidrResult");
  if(ce) ce.textContent = ""; if(cr) cr.innerHTML = "";
  try {
    var arr = $("cidrInputs").value.split(/[\n,]+/).map(function(x){return x.trim()}).filter(Boolean);
    var r = SUBNET.summarizeCIDR(arr);
    if(cr) cr.innerHTML = '<div class="card"><div class="summary">' + RENDER.metric("Summary", r.network + "/" + r.prefix) + RENDER.metric("Mask", r.mask) + RENDER.metric("Capacity", r.capacity.toLocaleString()) + RENDER.metric("Inputs", r.inputs.length) + '</div><div class="callout">These networks form an exact contiguous aggregate. The summary route covers ' + r.capacity.toLocaleString() + ' addresses.</div></div>';
  } catch(e){ if(ce) ce.textContent = e.message; }
};
window.runOverlap = function(){
  var oe = $("overlapError"), or = $("overlapResult");
  if(oe) oe.textContent = ""; if(or) or.innerHTML = "";
  try {
    var r = OVERLAP.check($("overlapA").value, $("overlapB").value);
    var cls = r.overlap ? "yes" : "no";
    var msg = r.overlap ? "YES — networks overlap" + (r.contained ? " (" + r.contained + ")" : "") : "NO — networks do not overlap";
    if(or) or.innerHTML = '<div class="overlap-result ' + cls + '">' + msg + '</div><div class="callout" style="margin-top:20px"><b>How this works:</b> We calculate the Network and Broadcast addresses of both subnets. If Subnet A\'s Broadcast is higher than Subnet B\'s Network, and Subnet B\'s Broadcast is higher than Subnet A\'s Network, they overlap.</div>';
  } catch(e){ if(oe) oe.textContent = e.message; }
};
window.runWorkspace = function(){
  var we = $("wsError"), wr = $("wsResult");
  if(we) we.textContent = ""; if(wr) wr.innerHTML = "";
  try {
    var inputs = [$("wsA").value, $("wsB").value, $("wsC").value];
    var results = WORKSPACE.compare(inputs);
    var html = '<div class="ws-grid">' + results.map(function(r){
      if(!r.ok) return '<div class="ws-col"><h4>IP #' + r.idx + '</h4><div class="error">' + RENDER.esc(r.error) + '</div></div>';
      return '<div class="ws-col"><h4>' + RENDER.esc(r.cidr) + '</h4>' + RENDER.metric("Network", r.network, {copyable:false}) + RENDER.metric("Broadcast", r.broadcast, {copyable:false}) + RENDER.metric("Usable", r.usable.toLocaleString(), {copyable:false}) + '</div>';
    }).join("") + '</div>';
    if(results.length === 3 && results[0].ok && results[1].ok && results[2].ok){
      var same01 = WORKSPACE.sameSubnet(results[0], results[1]);
      var same12 = WORKSPACE.sameSubnet(results[1], results[2]);
      var same02 = WORKSPACE.sameSubnet(results[0], results[2]);
      html += '<div class="callout" style="margin-top:14px"><b>Same subnet?</b> #1 & #2: ' + (same01?'<span class="success">YES</span>':'<span class="danger">NO</span>') + ' &bull; #2 & #3: ' + (same12?'<span class="success">YES</span>':'<span class="danger">NO</span>') + ' &bull; #1 & #3: ' + (same02?'<span class="success">YES</span>':'<span class="danger">NO</span>') + '</div>';
    }
    if(wr) wr.innerHTML = html;
  } catch(e){ if(we) we.textContent = e.message; }
};
window.exportCSV = function(kind){
  var rows = kind === "subnet" ? window._subnetRows : window._vlsmRows;
  var headers = kind === "subnet" ? window._subnetHeaders : window._vlsmHeaders;
  if(!rows){ toast("Nothing to export"); return; }
  var csv = headers.join(",") + "\n" + rows.map(function(r){ return r.map(function(c){ return '"' + String(c).replace(/"/g,'""') + '"'; }).join(","); }).join("\n");
  var blob = new Blob([csv], {type:"text/csv"});
  var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "netcalc-" + kind + ".csv"; a.click();
  setTimeout(function(){ URL.revokeObjectURL(a.href); }, 1000);
};
function onTableClick(e){
  var th = e.target.closest("th[role=button]");
  if(!th) return;
  var table = th.closest("table");
  var idx = Array.prototype.indexOf.call(th.parentNode.children, th);
  var dir = th.classList.contains("sort-asc") ? -1 : 1;
  Array.prototype.forEach.call(th.parentNode.children, function(h){ h.classList.remove("sort-asc","sort-desc"); });
  th.classList.add(dir === 1 ? "sort-asc" : "sort-desc");
  var tbody = table.querySelector("tbody");
  var trs = Array.prototype.slice.call(tbody.children);
  trs.sort(function(a,b){
    var A = a.children[idx].textContent.trim(), B = b.children[idx].textContent.trim();
    var na = parseFloat(A), nb = parseFloat(B);
    if(!isNaN(na) && !isNaN(nb)) return (na - nb) * dir;
    return A.localeCompare(B) * dir;
  });
  trs.forEach(function(tr){ tbody.appendChild(tr); });
}

/* ============ PRACTICE & QUIZ ENGINE ============ */
function makeQuestions(topic, difficulty, count){
  var pool = BANK.filter(function(q){
    var okT = topic === "all" || q.t === topic;
    var okD = difficulty === "all" || q.d === difficulty;
    return okT && okD;
  });
  if(!pool.length) pool = BANK.slice();
  var out = [];
  while(out.length < count){
    var sh = pool.slice().sort(function(){ return Math.random() - 0.5; });
    out = out.concat(sh);
  }
  return out.slice(0, count);
}

window.selectOption = function(i){
  if(practiceState && practiceState.qs && practiceState.qs[practiceState.i]){
    practiceState.answers[practiceState.i] = i; renderPractice();
  } else if(quizState && quizState.qs && quizState.qs[quizState.i]){
    quizState.answers[quizState.i] = i; renderQuiz();
  } else if(EXAM && EXAM.state && !EXAM.state.finished){
    EXAM.select(i); renderExam();
  }
};

window.startPractice = function(){
  var count = $("practiceCount").value === "unlimited" ? Math.min(50, BANK.length) : +$("practiceCount").value;
  practiceState = { qs: makeQuestions($("practiceTopic").value, "all", count), i:0, answers:[] };
  $("practiceSetup").classList.add("hidden"); $("practiceGame").classList.remove("hidden"); renderPractice();
};
function renderPractice(){
  var s = practiceState, q = s.qs[s.i], sel = s.answers[s.i];
  $("practiceGame").innerHTML = '<div class="game"><div class="card"><b>Question ' + (s.i+1) + ' of ' + s.qs.length + '</b><span class="muted"> &bull; ' + s.answers.filter(function(x){return x!==undefined}).length + ' answered</span><div class="progressbar"><span style="width:' + ((s.i+1)/s.qs.length*100) + '%"></span></div></div>' + RENDER.questionHTML(q, sel) + '<div class="game-actions">' + (s.i ? '<button class="secondary" onclick="practicePrev()">Previous</button>' : '<span></span>') + '<button class="primary" onclick="practiceNext()">' + (s.i === s.qs.length-1 ? "Finish Practice" : "Next") + '</button></div></div>';
}
window.practicePrev = function(){ practiceState.i--; renderPractice(); };
window.practiceNext = function(){ if(practiceState.answers[practiceState.i] === undefined){ toast("Choose an answer first."); return; } if(practiceState.i < practiceState.qs.length-1){ practiceState.i++; renderPractice(); } else finishPractice(); };
function finishPractice(){
  var s = practiceState, correct = 0;
  for(var i=0;i<s.qs.length;i++){
    var ok = s.answers[i] === s.qs[i].c; if(ok) correct++;
    MASTERY.recordAnswer(s.qs[i].t, ok);
    STORE.recordAnswer(ok);
  }
  var total = s.qs.length, acc = Math.round(correct/total*100);
  $("practiceGame").innerHTML = RENDER.resultsHTML("Practice Results", total, correct, acc, s.qs, s.answers, false) + '<button class="primary" onclick="showPage(\'practice\');resetPractice()" style="margin-top:12px">Practice Again</button>';
  updateHomeStats();
}
window.resetPractice = function(){ $("practiceSetup").classList.remove("hidden"); $("practiceGame").classList.add("hidden"); $("practiceGame").innerHTML = ""; };

window.startQuiz = function(){
  var level = $("quizLevel").value, count = +$("quizCount").value;
  var minutes = +$("quizTime").value;
  if(minutes !== 5 && minutes !== 10 && minutes !== 30) minutes = 10;
  quizState = { qs: makeQuestions("all", level, count), i:0, answers:[], seconds: minutes*60 };
  $("quizSetup").classList.add("hidden"); $("quizGame").classList.remove("hidden"); renderQuiz();
  clearInterval(quizTimer);
  quizTimer = setInterval(function(){ quizState.seconds--; renderQuizTimer(); if(quizState.seconds <= 0){ clearInterval(quizTimer); finishQuiz(); } }, 1000);
};
function renderQuizTimer(){ var x = $("quizTimer"); if(x) x.textContent = pad(Math.floor(quizState.seconds/60)) + ":" + pad(quizState.seconds%60); }
function pad(n){ return String(n).padStart(2,"0"); }
function renderQuiz(){
  var s = quizState, q = s.qs[s.i], sel = s.answers[s.i];
  $("quizGame").innerHTML = '<div class="game"><div class="card"><b>Question ' + (s.i+1) + ' of ' + s.qs.length + '</b><span class="timer" style="float:right" id="quizTimer"></span><div class="progressbar"><span style="width:' + ((s.i+1)/s.qs.length*100) + '%"></span></div></div>' + RENDER.questionHTML(q, sel) + '<div class="game-actions">' + (s.i ? '<button class="secondary" onclick="quizPrev()">Previous</button>' : '<span></span>') + '<button class="primary" onclick="quizNext()">' + (s.i === s.qs.length-1 ? "Finish Quiz" : "Next") + '</button></div></div>';
  renderQuizTimer();
}
window.quizPrev = function(){ quizState.i--; renderQuiz(); };
window.quizNext = function(){ if(quizState.answers[quizState.i] === undefined){ toast("Choose an answer first."); return; } if(quizState.i < quizState.qs.length-1){ quizState.i++; renderQuiz(); } else finishQuiz(); };
function finishQuiz(){
  if(!quizState) return; clearInterval(quizTimer);
  var s = quizState, correct = 0;
  for(var i=0;i<s.qs.length;i++){
    var ok = s.answers[i] === s.qs[i].c; if(ok) correct++;
    MASTERY.recordAnswer(s.qs[i].t, ok);
    STORE.recordAnswer(ok);
  }
  var total = s.qs.length, acc = Math.round(correct/total*100);
  var best = Number(STORE.get("netcalcBestQuiz", "0"));
  if(acc > best) STORE.set("netcalcBestQuiz", acc);
  $("quizGame").innerHTML = RENDER.resultsHTML("Quiz Results", total, correct, acc, s.qs, s.answers, true) + '<div style="margin-top:12px"><button class="secondary" onclick="resetQuiz()">Take Another Quiz</button></div>';
  updateHomeStats();
}
window.resetQuiz = function(){ $("quizSetup").classList.remove("hidden"); $("quizGame").classList.add("hidden"); $("quizGame").innerHTML = ""; };

/* ============ EXAM MODE ============ */
window.startExam = function(){
  var count = +$("examCount").value, minutes = +$("examTime").value;
  if(minutes !== 10 && minutes !== 20 && minutes !== 30) minutes = 20;
  EXAM.start(count, minutes);
  $("examSetup").classList.add("hidden"); $("examGame").classList.remove("hidden"); renderExam();
  clearInterval(examTimer);
  examTimer = setInterval(function(){
    var t = EXAM.tick();
    var el = $("examTimer");
    if(el){
      el.textContent = EXAM.timeStr();
      el.className = "timer" + (t <= 60 ? " danger" : t <= 300 ? " warn" : "");
    }
    if(t <= 0){ clearInterval(examTimer); finishExam(); }
  }, 1000);
};
function renderExam(){
  var s = EXAM.state, q = s.qs[s.i], sel = s.answers[s.i], flag = s.flags[s.i];
  var grid = s.qs.map(function(_, i){
    var cls = [];
    if(s.answers[i] !== undefined) cls.push("answered");
    if(s.flags[i]) cls.push("flagged");
    if(i === s.i) cls.push("current");
    return '<button class="' + cls.join(" ") + '" onclick="examGoto(' + i + ')">' + (i+1) + '</button>';
  }).join("");
  $("examGame").innerHTML = '<div class="exam-layout"><div><div class="card"><b>Question ' + (s.i+1) + ' of ' + s.qs.length + '</b><span class="timer" style="float:right" id="examTimer">' + EXAM.timeStr() + '</span></div>' + RENDER.questionHTML(q, sel) + '<div class="game-actions"><div><button class="secondary" onclick="examPrev()">Previous</button> <button class="secondary" onclick="examFlag()">' + (flag ? "Unflag" : "Flag") + '</button></div><div>' + (s.i < s.qs.length-1 ? '<button class="primary" onclick="examNext()">Next</button>' : '<button class="primary" onclick="finishExam()">Finish Exam</button>') + '</div></div></div><aside class="card"><h4 style="margin-top:0">Questions</h4><div class="exam-grid">' + grid + '</div><div class="exam-legend"><span class="a">Answered</span><span class="f">Flagged</span><span class="u">Unanswered</span></div><button class="primary full" onclick="finishExam()">Finish Exam</button></aside></div>';
}
window.examPrev = function(){ EXAM.prev(); renderExam(); };
window.examNext = function(){ EXAM.next(); renderExam(); };
window.examFlag = function(){ EXAM.flag(); renderExam(); };
window.examGoto = function(i){ EXAM.goto(i); renderExam(); };
window.finishExam = function(){
  clearInterval(examTimer);
  var r = EXAM.finish();
  $("examGame").innerHTML = '<div class="result-hero"><p class="eyebrow">EXAM COMPLETE</p><h2>Score: ' + r.score1000 + ' / 1000</h2><div class="result-grid"><div><small>Correct</small><strong class="success">' + r.correct + '</strong></div><div><small>Total</small><strong>' + r.total + '</strong></div><div><small>Percent</small><strong>' + r.pct + '%</strong></div><div><small>Rank</small><strong>' + RENDER.rank(r.pct) + '</strong></div></div></div>' + RENDER.resultsHTML("Answer Review", r.total, r.correct, r.pct, r.qs, r.answers, true) + '<div style="margin-top:12px"><button class="secondary" onclick="resetExam()">Take Another Exam</button></div>';
  for(var i=0;i<r.qs.length;i++){
    MASTERY.recordAnswer(r.qs[i].t, r.answers[i] === r.qs[i].c);
    STORE.recordAnswer(r.answers[i] === r.qs[i].c);
  }
  var best = Number(STORE.get("netcalcBestQuiz", "0"));
  if(r.pct > best) STORE.set("netcalcBestQuiz", r.pct);
  updateHomeStats();
};
window.resetExam = function(){ $("examSetup").classList.remove("hidden"); $("examGame").classList.add("hidden"); $("examGame").innerHTML = ""; EXAM.state = null; };

/* ============ SPEED RUN ============ */
var speedState = null;
var speedTimer = null;

window.startSpeedRun = function(){
  var speedSetup = document.getElementById("speedSetup");
  var speedGame = document.getElementById("speedGame");
  if(!speedSetup || !speedGame) return;
  
  speedSetup.classList.add("hidden");
  speedGame.classList.remove("hidden");
  
  speedState = { score: 0, timeLeft: 60, currentQ: null, answered: false };
  
  clearInterval(speedTimer);
  speedTimer = setInterval(function(){
    if(!speedState) return;
    speedState.timeLeft--;
    if(speedState.timeLeft <= 0){
      clearInterval(speedTimer);
      finishSpeedRun();
    } else {
      renderSpeedTimer();
    }
  }, 1000);
  
  nextSpeedQuestion();
};

function renderSpeedTimer(){
  var el = document.getElementById("speedTimer");
  if(el){
    el.textContent = speedState.timeLeft + "s";
    el.className = "timer" + (speedState.timeLeft <= 10 ? " danger" : " warn");
  }
}

function nextSpeedQuestion(){
  if(!speedState) return;
  
  var types = ["network", "broadcast", "first"];
  var t = types[Math.floor(Math.random() * types.length)];
  var prefixes = [24,25,26,27,28,29,30];
  var prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
  
  var a = [10,172,192][Math.floor(Math.random() * 3)];
  var ip = a === 10 ? "10." + Math.floor(Math.random()*10) + "." + Math.floor(Math.random()*250) + "." + Math.floor(Math.random()*250) 
         : a === 172 ? "172." + (16 + Math.floor(Math.random()*16)) + "." + Math.floor(Math.random()*250) + "." + Math.floor(Math.random()*250) 
         : "192.168." + Math.floor(Math.random()*20) + "." + Math.floor(Math.random()*250);
         
  var p = IPV4.parseCIDR(ip + "/" + prefix);
  var correctAnswer = t === "network" ? IPV4.intToIp(p.network) 
                    : t === "broadcast" ? IPV4.intToIp(p.broadcast) 
                    : IPV4.intToIp(IPV4.firstUsable(prefix, p.network));
  
  var wrongs = [];
  var offset = [1, -1, 2, -2, 4, -4][Math.floor(Math.random()*6)] * (prefix > 28 ? 1 : (prefix > 26 ? 4 : 16));
  wrongs.push(IPV4.intToIp((p.network + offset) >>> 0));
  wrongs.push(IPV4.intToIp((p.broadcast + offset) >>> 0));
  wrongs.push(IPV4.intToIp((p.network + (p.prefix === 32 ? 0 : IPV4.blockSize(p.prefix)/2)) >>> 0));
  
  var options = [correctAnswer, wrongs[0], wrongs[1], wrongs[2]]
    .filter(function(v, i, self){ return self.indexOf(v) === i; })
    .slice(0, 4);
  while(options.length < 4) options.push(IPV4.intToIp(Math.floor(Math.random() * 0xFFFFFFFF) >>> 0));
  
  options.sort(function(){ return Math.random() - 0.5; });
  
  speedState.currentQ = { q: ip + "/" + prefix, type: t, options: options, answer: correctAnswer };
  speedState.answered = false;
  renderSpeedGame();
}

function renderSpeedGame(){
  if(!speedState || !speedState.currentQ) return;
  var q = speedState.currentQ;
  var label = q.type === "network" ? "Network Address" : q.type === "broadcast" ? "Broadcast Address" : "First Usable Host";
  
  var optsHTML = q.options.map(function(opt, i){
    return '<button class="option" onclick="submitSpeedAnswer(\'' + opt + '\')">' + String.fromCharCode(65+i) + '. ' + opt + '</button>';
  }).join("");
  
  document.getElementById("speedGame").innerHTML = '<div class="game"><div class="card" style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px"><b style="font-size:1.2rem">Score: <span style="color:#13753e">' + speedState.score + '</span></b><span class="timer danger" id="speedTimer">' + speedState.timeLeft + 's</span></div><div class="question-card"><span class="pill">FIND THE ' + label.toUpperCase() + '</span><h3 style="font-size:2rem;letter-spacing:.05em">' + q.q + '</h3><div class="options">' + optsHTML + '</div></div></div>';
  renderSpeedTimer();
}

window.submitSpeedAnswer = function(ans){
  if(!speedState || speedState.answered) return;
  speedState.answered = true;
  if(ans === speedState.currentQ.answer){
    speedState.score++;
    toast("Correct!");
    setTimeout(nextSpeedQuestion, 200);
  } else {
    toast("Wrong! Answer was " + speedState.currentQ.answer);
    setTimeout(nextSpeedQuestion, 800);
  }
};

function finishSpeedRun(){
  var s = speedState;
  document.getElementById("speedGame").innerHTML = '<div class="result-hero"><p class="eyebrow">TIME IS UP</p><h2>Score: ' + s.score + '</h2><p>You solved ' + s.score + ' questions in 60 seconds.</p></div><div style="margin-top:12px;display:flex;gap:10px"><button class="primary" onclick="startSpeedRun()">Try Again</button><button class="secondary" onclick="showPage(\'home\')">Back to Home</button></div>';
  speedState = null;
}

/* ============ MASTERY DASHBOARD & ANALYTICS ============ */
function renderMastery(){
  var m = MASTERY.get(), weak = MASTERY.weakAreas(), ach = MASTERY.achievements(), streak = MASTERY.getStreak();
  var rows = MASTERY.topics.map(function(t){
    var x = m[t] || {total:0, correct:0};
    var pct = x.total ? Math.round(x.correct/x.total*100) : 0;
    var cls = x.total === 0 ? "" : pct >= 80 ? "mastered" : pct < 50 ? "weak" : "";
    return '<div class="mastery-row"><div class="label"><span>' + MASTERY.labels[t] + '</span><span>' + x.correct + '/' + x.total + ' (' + pct + '%)</span></div><div class="mastery-bar ' + cls + '"><span style="width:' + pct + '%"></span></div></div>';
  }).join("");
  
  var weakHTML = weak.length ? weak.map(function(w){ return '<div class="callout">Focus on <b>' + MASTERY.labels[w.topic] + '</b> — you\'re at ' + w.pct + '%</div>'; }).join("") : '<p class="muted">No weak areas yet. Keep practicing!</p>';
  var achHTML = ach.map(function(a){ return '<span class="achieve ' + (a.earned ? "" : "locked") + '">' + (a.earned ? "★" : "☆") + " " + a.label + '</span>'; }).join("");
  var mc = $("masteryContent");
  
  // Chart Drawing (Simple SVG Radar)
  var chartHtml = '<svg viewBox="0 0 200 200" style="width:100%;max-width:300px;display:block;margin:auto">';
  var points = "";
  var labels = "";
  var i = 0;
  var angleStep = (Math.PI * 2) / MASTERY.topics.length;
  
  MASTERY.topics.forEach(function(t){
    var x = m[t] || {total:0, correct:0};
    var pct = x.total ? (x.correct/x.total) : 0;
    if (pct < 0.1) pct = 0.1; // Minimum visual point
    
    var r = 80 * pct;
    var angle = i * angleStep - Math.PI/2;
    var cx = 100 + r * Math.cos(angle);
    var cy = 100 + r * Math.sin(angle);
    points += cx + "," + cy + " ";
    
    // Label positions
    var lx = 100 + 95 * Math.cos(angle);
    var ly = 100 + 95 * Math.sin(angle);
    labels += '<text x="'+lx+'" y="'+ly+'" font-size="10" fill="#708096" text-anchor="middle" dominant-baseline="middle">' + MASTERY.labels[t].substring(0,3) + '</text>';
    i++;
  });
  
  chartHtml += '<polygon points="100,20 141,59 180,100 141,141 100,180 59,141 20,100 59,59" fill="none" stroke="#24344e" stroke-width="1"/>';
  chartHtml += '<polygon points="' + points + '" fill="rgba(56,189,248,0.3)" stroke="#38bdf8" stroke-width="2"/>';
  chartHtml += labels;
  chartHtml += '</svg>';

  if(mc) mc.innerHTML = '<div class="summary"><div class="metric"><small>Streak</small><strong>' + streak + ' days</strong></div><div class="metric"><small>Achievements</small><strong>' + ach.filter(function(a){return a.earned}).length + ' / ' + ach.length + '</strong></div></div><div class="card" style="margin-top:16px"><h3>Skill Radar</h3>' + chartHtml + '</div><div class="card" style="margin-top:16px"><h3>Per-Topic Mastery</h3>' + rows + '</div><div class="card" style="margin-top:16px"><h3>Weak Areas</h3>' + weakHTML + '</div><div class="card" style="margin-top:16px"><h3>Achievements</h3><div>' + achHTML + '</div></div>';
}

/* ============ REFERENCE BOOK ============ */
var refs = [
  ["IPv4 Addressing", "<h3>IPv4 Addressing</h3><p>IPv4 uses 32 bits in four octets. Each octet is 0-255.</p><div class=\"formula\">32 bits = network bits + host bits</div><h4>The Binary Octet</h4><p>An IP address is usually written in decimal (e.g., 192.168.1.1) for humans, but routers see it in binary.</p><div class=\"formula\">192 = 11000000<br>168 = 10101000<br>1   = 00000001</div><p>We break the 32-bit address into 4 blocks of 8 bits separated by dots.</p>"],
  ["Class A, B, C, D, E", "<h3>Classes</h3><p>Before CIDR, networks were grouped into classes based on the first octet. This is historical but still tested.</p><table><tr><th>Class</th><th>First Octet</th><th>Purpose</th></tr><tr><td>A</td><td>1-126</td><td>Massive networks (16M hosts)</td></tr><tr><td>B</td><td>128-191</td><td>Medium networks (65k hosts)</td></tr><tr><td>C</td><td>192-223</td><td>Small networks (254 hosts)</td></tr><tr><td>D</td><td>224-239</td><td>Multicast</td></tr><tr><td>E</td><td>240-255</td><td>Reserved / Experimental</td></tr></table><p><i>Note: 127.x.x.x is reserved for loopback (localhost) and is not part of Class A.</i></p>"],
  ["Private IPv4", "<h3>Private IPv4 (RFC 1918)</h3><p>Not every IP address can be routed on the internet. These ranges are reserved for private internal use.</p><table><tr><th>Block</th><th>Size</th></tr><tr><td>10.0.0.0/8</td><td>16.7M addresses</td></tr><tr><td>172.16.0.0/12</td><td>1M addresses</td></tr><tr><td>192.168.0.0/16</td><td>65K addresses</td></tr></table><div class=\"callout\">Your home router uses NAT (Network Address Translation) to turn these private IPs into your single public ISP address.</div>"],
  ["CIDR", "<h3>CIDR (Classless Inter-Domain Routing)</h3><p>CIDR tells us how many bits belong to the network. A /24 means 24 bits are for the network, and 8 bits are for hosts.</p><div class=\"formula\">Host bits = 32 - prefix<br>Total IPs = 2^host bits<br>Usable IPs = (2^host bits) - 2</div><h4>Why subtract 2?</h4><p>Because the first address (Network) and the last address (Broadcast) cannot be assigned to devices.</p>"],
  ["Subnetting Math", "<h3>The Magic Number (Subnetting)</h3><p>To split a network quickly, find the \"interesting octet\" (the one that isn't 255 or 0).</p><div class=\"formula\">Block Size = 256 - (Mask Value)</div><p><b>Example: 192.168.1.75/26</b><br>Mask = 255.255.255.192. The 4th octet is interesting.<br>Block Size = 256 - 192 = 64.<br>The subnets start at .0, .64, .128, .192. Since .75 is between .64 and .127, the Network is .64 and Broadcast is .127.</p>"],
  ["Core Formulas", "<h3>Core Formulas</h3><div class=\"formula\">Usable Hosts = 2^(32-prefix) - 2<br>Total Subnets = 2^(new-prefix - old-prefix)</div><h4>Special Cases:</h4><p><b>/31:</b> Point-to-Point links. Both IPs are usable (no network/broadcast).<br><b>/32:</b> A host route (single IP).</p>"],
  ["VLSM", "<h3>VLSM (Variable Length Subnet Masking)</h3><p>If you have a /24 but need three networks of 100, 50, and 10 hosts, equal subnetting wastes space. VLSM assigns exactly what is needed.</p><ol><li>Sort requirements from largest to smallest.</li><li>Assign the smallest subnet that fits the largest requirement.</li><li>Repeat with the next available block.</li></ol>"],
  ["Binary (Like you're 5)", "<h3>Binary & Hex (Explained Simply)</h3><p>Imagine a light switch. It can only be ON (1) or OFF (0). That is binary!</p><p>An IP address has 4 chunks (octets). Each chunk has 8 switches.</p><div class=\"formula\">128 64 32 16 8 4 2 1</div><p>If the switch is ON, you add that number. If OFF, you don't.</p><h4>Dec to Bin: 192</h4><p>Can I fit a 128 into 192? Yes. (192 - 128 = 64 left).<br>Can I fit a 64 into 64? Yes. (64 - 64 = 0 left).<br>Can I fit a 32? No. 16? No. 8? No. 4? No. 2? No. 1? No.</p><div class=\"formula\">128 (ON) 64 (ON) 32 (OFF) 16 (OFF) 8 (OFF) 4 (OFF) 2 (OFF) 1 (OFF)<br>Result: 11000000</div><h4>Bin to Dec: 11000000</h4><p>Just add the numbers where there is a 1.<br>128 + 64 = <b>192</b>.</p><h4>Shortcut to memorize:</h4><table><tr><th>Decimal</th><th>Binary</th></tr><tr><td>128</td><td>10000000</td></tr><tr><td>192</td><td>11000000</td></tr><tr><td>224</td><td>11100000</td></tr><tr><td>240</td><td>11110000</td></tr><tr><td>248</td><td>11111000</td></tr><tr><td>252</td><td>11111100</td></tr><tr><td>254</td><td>11111110</td></tr><tr><td>255</td><td>11111111</td></tr></table><h4>Hex (Base 16)</h4><p>Hex groups 4 bits together. 1100 = 12 = C. 0000 = 0. So 11000000 = C0.</p>"],
  ["CIDR / Supernetting", "<h3>Route Summarization (Supernetting)</h3><p>Combines multiple small networks into one large route. This keeps routing tables small.</p><div class=\"formula\">4 x /24 = /22<br>8 x /24 = /21<br>16 x /24 = /20</div><p>The formula is: <code>Number of Subnets = 2^(new - old)</code>.</p>"],
  ["IPv6", "<h3>IPv6</h3><p>IPv6 uses 128 bits, written in 8 groups of hexadecimal.</p><div class=\"formula\">2001:0db8:85a3:0000:0000:8a2e:0370:7334</div><p><b>Compression:</b> Drop leading zeros in a group. Replace consecutive all-zero groups with `::` (only once).</p><p>No broadcast in IPv6; it uses Multicast.</p>"],
  ["Wildcard Masks", "<h3>Wildcard Masks</h3><p>A wildcard mask is the inverse of a subnet mask. Used heavily in Cisco ACLs and OSPF.</p><div class=\"formula\">Mask:     255.255.255.192<br>Wildcard: 0.0.0.63</div><p>To find the wildcard, subtract each octet from 255.</p>"],
  ["The OSI Model (Kid Friendly)", "<h3>The 7 Layers of Networking</h3><p>Imagine sending a letter to a friend. You write it, put it in an envelope, stamp it, and the mailman drives it there. The OSI model breaks networking into 7 steps like this.</p><p><b>7. Application:</b> The letter itself. (HTTP, DNS, FTP). You interact with this.<br><b>6. Presentation:</b> The language of the letter. Encryption, compression (SSL/TLS).<br><b>5. Session:</b> The conversation. Keeping the connection alive (NetBIOS, RPC).<br><b>4. Transport:</b> The envelope. Does it arrive intact? (TCP, UDP). Segments data.<br><b>3. Network:</b> The address on the envelope. (IP, ICMP, Routers). Finds the path.<br><b>2. Data Link:</b> The mail truck. (MAC addresses, Ethernet, Switches). Moves it to the next hop.<br><b>1. Physical:</b> The road. (Cables, Hubs, Electrical signals). The raw bits.</p><div class=\"callout\"><b>Devices by Layer:</b> Layer 3 = Routers. Layer 2 = Switches. Layer 1 = Hubs & Cables.</div>"],
  ["Exercises", "<h3>Exercises</h3><ol><li>192.168.1.75/26 — find all 7 subnetting values.</li><li>How many usable hosts in a /27?</li><li>Split 10.10.0.0/24 into /28 networks. How many are created?</li><li>Design a VLSM plan for 100, 50, 25, 10 hosts inside 192.168.20.0/24.</li></ol>"]
];

function initReference(){
  window.refReady = true;
  var rn = $("refNav");
  if(rn) rn.innerHTML = refs.map(function(r,i){ return '<button class="' + (i===0 ? "active" : "") + '" onclick="openRef(' + i + ')">' + (i+1) + '. ' + r[0] + '</button>'; }).join("");
  openRef(0);
}
window.openRef = function(i){ 
  document.querySelectorAll("#refNav button").forEach(function(b,n){ b.classList.toggle("active", n === i); }); 
  var rc = $("refContent"); 
  if(rc) rc.innerHTML = refs[i][1]; 
};

/* ============ CHEAT SHEET MODAL ============ */
window.showCheatSheet = function(){
  var d = document.createElement("div");
  d.className = "modal-back";
  
  d.innerHTML = '<div class="modal">' +
    '<button class="modal-close" onclick="this.closest(\'.modal-back\').remove()">✕</button>' +
    '<h2>Networking Cheat Sheet</h2>' +
    
    '<div class="cheat-grid">' +
      
      // SECTION 1: Masks
      '<div class="cheat-col">' +
        '<h4>Prefixes, Masks & Wildcards</h4>' +
        '<table class="cheat-table">' +
          '<tr><th>/</th><th>Mask</th><th>Wildcard</th><th>Hosts</th></tr>' +
          '<tr><td>/24</td><td>255.255.255.0</td><td>0.0.0.255</td><td>254</td></tr>' +
          '<tr><td>/25</td><td>255.255.255.128</td><td>0.0.0.127</td><td>126</td></tr>' +
          '<tr><td>/26</td><td>255.255.255.192</td><td>0.0.0.63</td><td>62</td></tr>' +
          '<tr><td>/27</td><td>255.255.255.224</td><td>0.0.0.31</td><td>30</td></tr>' +
          '<tr><td>/28</td><td>255.255.255.240</td><td>0.0.0.15</td><td>14</td></tr>' +
          '<tr><td>/29</td><td>255.255.255.248</td><td>0.0.0.7</td><td>6</td></tr>' +
          '<tr><td>/30</td><td>255.255.255.252</td><td>0.0.0.3</td><td>2</td></tr>' +
        '</table>' +
      '</div>' +

      // SECTION 2: Formulas
      '<div class="cheat-col">' +
        '<h4>The Magic Number</h4>' +
        '<div class="formula">' +
          '<b>Block Size</b> = 256 - Mask\n\n' +
          '<b>Example:</b> /26\n' +
          'Mask = 192\n' +
          'Block = 256 - 192 = <b>64</b>\n\n' +
          'Subnets start at: <b>.0 .64 .128 .192</b>' +
        '</div>' +
        '<h4>Core Formulas</h4>' +
        '<div class="formula">' +
          'Usable Hosts = 2<sup>(32-prefix)</sup> - 2\n\n' +
          'New Subnets = 2<sup>(new-prefix - old-prefix)</sup>' +
        '</div>' +
      '</div>' +

      // SECTION 3: Conversions
      '<div class="cheat-col">' +
        '<h4>Binary & Conversions</h4>' +
        '<div class="formula" style="text-align:center; letter-spacing:2px; font-weight:bold;">' +
          '128 64 32 16 8 4 2 1' +
        '</div>' +
        '<div class="formula" style="font-size:.85rem">' +
          '<b>Decimal to Binary:</b>\n' +
          'Subtract highest place value.\n' +
          '192 - 128 = 64\n' +
          '64 - 64 = 0\n' +
          '<b>Result: 11000000</b>\n\n' +
          
          '<b>Binary to Decimal:</b>\n' +
          'Add where there is a 1.\n' +
          '11000000 = 128 + 64\n' +
          '<b>Result: 192</b>\n\n' +
          
          '<b>Decimal to Hex:</b>\n' +
          'Split byte into 4 bits.\n' +
          '192 = 1100 and 0000\n' +
          '1100 = 12 (C), 0000 = 0\n' +
          '<b>Result: C0</b>' +
        '</div>' +
      '</div>' +

    '</div>' + 
  '</div>'; 
  
  document.body.appendChild(d);
  d.addEventListener("click", function(e){ if(e.target === d) d.remove(); });
};