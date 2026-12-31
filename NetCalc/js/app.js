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
  
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
    navigator.serviceWorker.register("./service-worker.js", {scope:"./"}).catch(function(err){
      console.warn("NetCalc offline setup could not start:", err);
    });
  }
  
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
    if(ss) ss.innerHTML = '<div class="summary">' + RENDER.metric("Parent", IPV4.intToIp(r.parent.network) + "/" + r.parent.prefix, {copyable:false}) + RENDER.metric("Subnets", r.count, {copyable:false}) + RENDER.metric("New Prefix", "/" + r.rows[0].prefix, {copyable:false}) + RENDER.metric("Usable/Subnet", r.rows[0].usable, {copyable:false}) + '</div><div style="margin-top:12px"><button class="secondary" onclick="exportCSV(\'subnet\')">Export CSV</button></div><div class="callout" style="margin-top:20px"><b>How this works:</b><ol><li>The parent prefix is the number of network bits you already have.</li><li>Subtract the old prefix from the new prefix. That is the number of borrowed host bits.</li><li>Number of equal subnets = 2<sup>borrowed bits</sup>.</li><li>Addresses in each subnet = 2<sup>remaining host bits</sup>.</li><li>For a normal subnet, usable hosts = total addresses - 2 (network and broadcast).</li></ol><p><b>Example:</b> /24 changed to /26 borrows 2 bits. 2² = 4 equal subnets. Each /26 has 6 host bits, so 2⁶ = 64 total addresses and 62 usable hosts.</p></div>';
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
    if(vs) vs.innerHTML = '<div class="summary">' + RENDER.metric("Parent", IPV4.intToIp(r.parent.network) + "/" + r.parent.prefix, {copyable:false}) + RENDER.metric("Allocated", r.used.toLocaleString(), {copyable:false}) + RENDER.metric("Remaining", r.remaining.toLocaleString(), {copyable:false}) + RENDER.metric("Capacity", r.capacity.toLocaleString(), {copyable:false}) + '</div><div style="margin-top:12px"><button class="secondary" onclick="exportCSV(\'vlsm\')">Export CSV</button></div><div class="callout" style="margin-top:20px"><b>How VLSM works - step by step:</b><ol><li>Sort host requirements from largest to smallest. This prevents a large subnet from being blocked by small allocations.</li><li>For each requirement, add 2 addresses for the network ID and broadcast address (for ordinary IPv4 LAN subnets).</li><li>Round that total up to the next power of 2. That is the subnet&#39;s address block.</li><li>Find the prefix: 32 minus the number of host bits. Example: 64 addresses need 6 host bits, so the prefix is /26.</li><li>Place the subnet on a valid block boundary, record its network/first/last/broadcast addresses, then continue with the next requirement.</li></ol><p><b>Example:</b> 50 hosts need at least 52 addresses. The next power of 2 is 64, so use /26 (62 usable hosts). 25 hosts need 27 addresses; round to 32, so use /27 (30 usable hosts).</p><p><b>Waste</b> below means usable host slots left over after the requested devices are counted.</p></div>' + '<div class="card" style="margin-top:16px"><h3>How each VLSM subnet was sized</h3>' + r.rows.map(function(x){ var total=IPV4.totalCount(x.prefix), hostBits=32-x.prefix, need=x.hosts+2; return '<div class="callout" style="margin:10px 0"><b>Requirement '+x.hosts+' hosts - '+x.network+'/'+x.prefix+'</b><ol><li>Add network and broadcast addresses: '+x.hosts+' + 2 = '+need+'.</li><li>Round up to the next power of 2: '+total+' addresses.</li><li>Host bits = log₂('+total+') = '+hostBits+'.</li><li>Prefix = 32 - '+hostBits+' = /'+x.prefix+'.</li><li>Usable hosts = '+x.usable+'. Spare usable slots = '+x.waste+'.</li><li>Allocated range: '+x.network+' to '+x.broadcast+'.</li></ol></div>'; }).join('') + '</div>';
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
var refs = [["How to use this book","<h3>How to study with NetCalc</h3><p>This is a learning reference, not a list of definitions to memorise. Read a chapter, inspect its diagram or example, try the commands in a safe lab, and then explain the result in your own words. Networking becomes clear when you connect the idea to what a computer actually does.</p><div class=\"lesson-example\"><b>A useful learning cycle</b><ol><li><b>Understand:</b> identify the problem a technology solves.</li><li><b>Visualise:</b> draw the devices, links, addresses and direction of traffic.</li><li><b>Configure:</b> make one small change in a lab.</li><li><b>Observe:</b> use commands or packet captures to see what happened.</li><li><b>Break and repair:</b> introduce one controlled fault and troubleshoot it.</li><li><b>Document:</b> record expected output, actual output and the lesson.</li></ol></div><p><b>Safety rule:</b> use isolated virtual labs or equipment you own or have permission to administer. Do not experiment with firewall, routing or DHCP changes on a live network that other people depend on.</p><p><b>Notation:</b> examples use documentation-only address ranges where practical. Replace them with your own lab addresses when practising.</p>"],["1. What a computer network is","<h3>Devices, links and rules</h3><p>A computer network is a group of devices connected so they can exchange information or share resources. A device might be a laptop, phone, printer, server, camera, access point or router. A connection may use copper cable, fibre, radio or a virtual link.</p><p>A network needs three basic ingredients: <b>devices</b> that send or receive information, a <b>medium</b> that carries signals, and <b>protocols</b> that define how the devices communicate. A protocol is an agreed set of rules: how a message is formatted, addressed, sent and handled when something goes wrong.</p><h4>Network sizes</h4><ul><li><b>PAN:</b> a personal-area network, such as a phone connected to earbuds over Bluetooth.</li><li><b>LAN:</b> a local-area network in a home, office, lab or building.</li><li><b>WLAN:</b> a LAN whose client access is wireless.</li><li><b>MAN:</b> a metropolitan-area network connecting sites across a city or metro area.</li><li><b>WAN:</b> a wide-area network connecting distant sites. An organisation may use a carrier WAN or the internet with VPNs.</li><li><b>Internet:</b> a global network of independently operated networks using common protocols. It is not the same thing as Wi-Fi.</li></ul><div class=\"lesson-example\"><b>Home example</b><p>Your phone and laptop join the same Wi-Fi LAN. The access point provides radio access, the switch function connects local wired/wireless devices, and the router forwards traffic to other IP networks such as your ISP. The Wi-Fi link is the access method; the LAN is the network.</p></div><h4>Questions to ask when examining a network</h4><p>Who needs to communicate? Which applications do they use? How much traffic is expected? What must be protected? What happens if a cable, access point, power supply or internet link fails?</p>"],["2. OSI and TCP/IP models","<h3>Models help us reason about communication</h3><p>The OSI model divides communication into seven conceptual layers. The TCP/IP model is a practical internet architecture commonly described with four layers. Neither model is a literal stack of seven or four physical boxes. They are ways to organise responsibilities and troubleshoot faults.</p><table><tr><th>OSI layer</th><th>Main responsibility</th><th>Examples</th></tr><tr><td>7 Application</td><td>Network services used by applications</td><td>HTTP, DNS, SMTP</td></tr><tr><td>6 Presentation</td><td>Data representation, encoding, encryption</td><td>TLS concepts, character encoding</td></tr><tr><td>5 Session</td><td>Dialog and session coordination</td><td>Session management concepts, RPC</td></tr><tr><td>4 Transport</td><td>Process-to-process delivery, ports, reliability</td><td>TCP, UDP</td></tr><tr><td>3 Network</td><td>Logical addressing and routing between networks</td><td>IPv4, IPv6, ICMP</td></tr><tr><td>2 Data Link</td><td>Local-link framing and MAC addressing</td><td>Ethernet, Wi-Fi MAC, VLAN</td></tr><tr><td>1 Physical</td><td>Signals and bits over a medium</td><td>Copper, fibre, radio</td></tr></table><p>The TCP/IP four-layer view groups OSI application/session/presentation into <b>Application</b>, keeps <b>Transport</b>, maps network to <b>Internet</b>, and groups data-link/physical into <b>Link</b>.</p><h4>Encapsulation</h4><p>When an application sends data, each lower layer adds information it needs. A simplified path is: application data → TCP segment or UDP datagram → IP packet → Ethernet/Wi-Fi frame → bits/signals. At the receiver, the process is reversed (decapsulation).</p><div class=\"callout\"><b>Troubleshooting clue:</b> if a cable is unplugged, investigate Layer 1. If the local IP and gateway are wrong, investigate Layer 3 configuration. If an application cannot connect to a service port, inspect transport and application layers too. A layer model is a guide, not proof that every fault belongs to exactly one layer.</div>"],["3. Ethernet, frames and MAC addresses","<h3>Local delivery on an Ethernet LAN</h3><p>Ethernet defines framing and media-access behaviour for wired LANs. An Ethernet frame carries source and destination MAC addresses, a type/length field, payload and an error-checking field (FCS). Switches normally forward frames based on destination MAC addresses.</p><p>A MAC address is a link-layer identifier, commonly written as six hexadecimal octets, for example <code>02:11:22:33:44:55</code>. The first part often identifies an assigned vendor prefix, while the remaining bits identify an interface. Locally administered and randomised MAC addresses are also common, especially on Wi-Fi, so a MAC is not a dependable permanent identity for a person or device.</p><h4>How a switch learns</h4><ol><li>A frame enters a switch port.</li><li>The switch records the source MAC and the port it arrived on, associated with the relevant VLAN.</li><li>If the destination MAC is known, the switch forwards the frame toward that port.</li><li>If the destination is unknown, the switch floods the frame within that VLAN (except the incoming port).</li><li>Broadcast frames are also flooded within the VLAN.</li></ol><p>Switches learn from source addresses; they do not need a preloaded list of every device.</p><h4>Useful Linux commands</h4><pre><code>ip link show\nip -s link show dev wlp0s20f3\nip neigh show</code></pre><p><code>ip link</code> displays interfaces and link-layer addresses. <code>ip -s link</code> includes counters. <code>ip neigh</code> shows the IP neighbour cache, including ARP entries for IPv4 and neighbour-discovery entries for IPv6.</p>"],["4. ARP and neighbour discovery","<h3>Finding the next-hop link address</h3><p>IP addresses identify logical interfaces. On an Ethernet LAN, a host also needs the destination MAC address for the next local hop. IPv4 uses <b>ARP (Address Resolution Protocol)</b> to map a local IPv4 address to a MAC address.</p><p>Suppose PC-A is 192.0.2.10/24 and PC-B is 192.0.2.20/24. PC-A knows PC-B is on the same subnet but does not know its MAC. It broadcasts an ARP request asking who has 192.0.2.20. PC-B replies with its MAC, and PC-A caches the mapping for a period of time.</p><p>If the destination is outside PC-A's subnet, PC-A does <b>not</b> ARP for the remote server. It resolves the MAC of its default gateway and sends the Ethernet frame to the router. The IP packet still has the remote server as its destination; the local frame is addressed to the gateway.</p><p>IPv6 does not use ARP. It uses <b>Neighbor Discovery Protocol (NDP)</b>, which relies on ICMPv6 messages including Neighbor Solicitation and Neighbor Advertisement.</p><h4>Inspect and test</h4><pre><code>ip neigh show\nsudo tcpdump -ni any arp\nping -c 1 192.0.2.20\nip neigh show</code></pre><p>In an isolated lab, compare the neighbour table before and after a ping. A missing neighbour entry can mean the peer is unreachable at Layer 2, but also check VLANs, interface state and address configuration.</p>"],["5. IPv4 addressing and address types","<h3>32 bits, four octets</h3><p>IPv4 addresses contain 32 bits. They are normally written as four decimal octets separated by dots. Each octet represents eight bits and ranges from 0 to 255. For example, <code>192.168.10.25</code> is four octets: 192, 168, 10 and 25.</p><p>An IP address is not meaningful by itself: a prefix length or subnet mask tells us which bits identify the network and which bits identify the interface within that network. <code>192.168.10.25/24</code> means the first 24 bits are the network prefix and the remaining 8 bits are host bits.</p><h4>Important IPv4 ranges</h4><table><tr><th>Range</th><th>Meaning</th></tr><tr><td>10.0.0.0/8</td><td>Private-use address space</td></tr><tr><td>172.16.0.0/12</td><td>Private-use address space</td></tr><tr><td>192.168.0.0/16</td><td>Private-use address space</td></tr><tr><td>127.0.0.0/8</td><td>Loopback; 127.0.0.1 is commonly localhost</td></tr><tr><td>169.254.0.0/16</td><td>IPv4 link-local addressing</td></tr><tr><td>100.64.0.0/10</td><td>Shared address space often used by carrier-grade NAT</td></tr><tr><td>224.0.0.0/4</td><td>Multicast</td></tr><tr><td>255.255.255.255</td><td>Limited broadcast</td></tr></table><p>Private addresses are not globally routed on the public internet. They can still communicate between private sites through suitable routing or VPNs. NAT is common at internet edges, but private addressing and NAT are separate concepts.</p><h4>Classful addressing: historical context</h4><p>Classes A, B and C used fixed default network sizes. Modern networks use CIDR and variable prefix lengths, not classful boundaries. Class D is multicast space; Class E is reserved. Classful ranges remain useful for historical exams, but do not use them to design modern networks.</p>"],["6. Subnet masks and CIDR","<h3>What the prefix means</h3><p>A subnet mask marks the network bits with 1s and host bits with 0s. CIDR writes the number of leading 1 bits as a slash prefix. For example, <code>/24</code> is <code>255.255.255.0</code>.</p><table><tr><th>Prefix</th><th>Mask</th><th>Total addresses</th><th>Usable hosts*</th></tr><tr><td>/24</td><td>255.255.255.0</td><td>256</td><td>254</td></tr><tr><td>/25</td><td>255.255.255.128</td><td>128</td><td>126</td></tr><tr><td>/26</td><td>255.255.255.192</td><td>64</td><td>62</td></tr><tr><td>/27</td><td>255.255.255.224</td><td>32</td><td>30</td></tr><tr><td>/28</td><td>255.255.255.240</td><td>16</td><td>14</td></tr><tr><td>/29</td><td>255.255.255.248</td><td>8</td><td>6</td></tr><tr><td>/30</td><td>255.255.255.252</td><td>4</td><td>2</td></tr><tr><td>/31</td><td>255.255.255.254</td><td>2</td><td>2 on supported point-to-point links</td></tr><tr><td>/32</td><td>255.255.255.255</td><td>1</td><td>One address/host route</td></tr></table><p>*The familiar total-minus-two rule applies to ordinary IPv4 subnets with separate network and directed-broadcast addresses. /31 point-to-point links and /32 host routes are special cases.</p><h4>How to calculate host capacity</h4><div class=\"formula\">Host bits = 32 − prefix<br>Total addresses = 2^(host bits)<br>Ordinary usable hosts = total − 2</div><p>For a /26: host bits = 32 − 26 = 6. Total addresses = 2⁶ = 64. Ordinary usable hosts = 64 − 2 = 62.</p><p>Longer prefixes create smaller networks. A /28 is smaller than a /24 and has fewer host addresses.</p>"],["7. Subnetting step by step","<h3>Find the network that contains an IP</h3><p>Subnetting divides a larger address block into smaller networks. The network address identifies the subnet; the broadcast address is the directed broadcast for that subnet; the usable host range lies between them for ordinary IPv4 subnets.</p><div class=\"lesson-example\"><b>Worked example: 192.168.1.75/26</b><ol><li>Convert /26 to mask: <b>255.255.255.192</b>.</li><li>The changing (interesting) octet is the fourth, whose mask value is 192.</li><li>Block size = 256 − 192 = <b>64</b>.</li><li>Subnet boundaries in the fourth octet are 0, 64, 128 and 192.</li><li>75 falls in the interval 64–127.</li><li>Network = <b>192.168.1.64</b>; broadcast = <b>192.168.1.127</b>.</li><li>First host = <b>192.168.1.65</b>; last host = <b>192.168.1.126</b>.</li><li>There are 64 total addresses and 62 ordinary usable host addresses.</li></ol></div><h4>Why block size works</h4><p>In the changing octet, each subnet advances by a fixed amount. For a mask value of 224, block size is 256 − 224 = 32. The boundaries are 0, 32, 64, 96, 128, 160, 192 and 224.</p><h4>Binary method</h4><p>For any address, the network address is the bitwise AND of the IP address and subnet mask. The broadcast address is the network address with all host bits set to 1. NetCalc can show the binary values so you can verify the shortcut.</p><p><b>Common mistake:</b> confusing the subnet increment with the number of usable hosts. A /26 has a block size of 64 addresses but normally 62 usable hosts.</p>"],["8. FLSM: equal-size subnets","<h3>Fixed Length Subnet Masking</h3><p>FLSM divides a parent network into equal-size subnets. Every resulting subnet uses the same prefix and has the same address capacity. It is easy to plan when departments or links have similar requirements.</p><div class=\"lesson-example\"><b>Example: divide 192.168.10.0/24 into at least six equal subnets</b><ol><li>Find the smallest number of borrowed bits that gives six subnets. 2² = 4 is too few; 2³ = 8 is enough.</li><li>Borrow 3 bits from the host portion: /24 + 3 = <b>/27</b>.</li><li>Each /27 contains 2⁵ = 32 addresses, normally 30 usable hosts.</li><li>The eight networks are 192.168.10.0/27, .32/27, .64/27, .96/27, .128/27, .160/27, .192/27 and .224/27.</li></ol></div><div class=\"formula\">Borrowed bits = ceiling(log₂(required subnets))<br>New prefix = old prefix + borrowed bits</div><p>FLSM is simple but can waste address space if one department needs 100 hosts and another needs only 8. Use VLSM when different subnet sizes are required.</p>"],["9. VLSM: right-sized subnets","<h3>Variable Length Subnet Masking</h3><p>VLSM allows different subnet sizes inside one parent address block. The goal is to allocate enough addresses for each requirement without overlapping networks or wasting large blocks.</p><div class=\"lesson-example\"><b>Example: allocate 192.168.20.0/24 for 100, 50, 25 and 10 hosts</b><p>Sort requirements from largest to smallest. For each requirement, add two addresses for network and broadcast, then choose the smallest power-of-two block that fits.</p><table><tr><th>Need</th><th>Block</th><th>Prefix</th><th>Usable</th><th>Allocation</th></tr><tr><td>100</td><td>128</td><td>/25</td><td>126</td><td>192.168.20.0–127</td></tr><tr><td>50</td><td>64</td><td>/26</td><td>62</td><td>192.168.20.128–191</td></tr><tr><td>25</td><td>32</td><td>/27</td><td>30</td><td>192.168.20.192–223</td></tr><tr><td>10</td><td>16</td><td>/28</td><td>14</td><td>192.168.20.224–239</td></tr></table><p>The remaining .240–.255 is a /28 block still available for another subnet. Each allocation begins on a valid boundary for its prefix.</p></div><h4>VLSM planning checklist</h4><ol><li>List all subnets and required host counts, including gateways, printers, phones and infrastructure.</li><li>Sort from largest to smallest.</li><li>Choose the smallest block that satisfies each requirement.</li><li>Allocate from an aligned network boundary.</li><li>Record network, prefix, mask, usable range, broadcast and purpose.</li><li>Check for overlap and confirm the parent block has enough space.</li></ol><p>Do not assume every subnet needs two reserved addresses: point-to-point /31 links are a special case. Follow the platform and design requirements.</p>"],["10. IPv6 fundamentals","<h3>128-bit addressing</h3><p>IPv6 was designed to provide a vastly larger address space and improve modern IP operation. An IPv6 address contains 128 bits and is written as eight groups of hexadecimal digits separated by colons.</p><div class=\"formula\">2001:0db8:0000:0000:0000:0000:0000:0010</div><p>Leading zeros inside a group may be omitted. One consecutive run of all-zero groups may be compressed to <code>::</code>, but only once in an address. The example above can be written as <code>2001:db8::10</code>.</p><h4>Common IPv6 address types</h4><ul><li><b>Global unicast:</b> globally routable unicast address space, commonly from 2000::/3.</li><li><b>Unique local:</b> private-like local addressing from fc00::/7 (normally fd00::/8 in locally generated use).</li><li><b>Link-local:</b> fe80::/10, used on a local link and not routed across routers.</li><li><b>Multicast:</b> ff00::/8, one-to-many delivery.</li><li><b>Loopback:</b> ::1.</li><li><b>Unspecified:</b> ::, meaning no address.</li></ul><p>IPv6 has no broadcast. Multicast and anycast support the required delivery patterns. A /64 is the common subnet size for ordinary IPv6 LANs, though other prefix lengths appear in routing and special designs.</p><h4>Neighbour discovery and configuration</h4><p>IPv6 uses NDP rather than ARP. Hosts may use SLAAC, DHCPv6 or manual configuration depending on network policy. A default router is commonly learned through Router Advertisements.</p><pre><code>ip -6 addr show\nip -6 route show\nping -6 -c 3 2001:db8::1</code></pre>"],["11. Switching, VLANs and STP","<h3>Segmenting a LAN</h3><p>A Layer 2 switch forwards frames inside a LAN using MAC addresses. A VLAN creates a separate logical Layer 2 broadcast domain. Devices in different VLANs generally need a Layer 3 router or switch to communicate.</p><ul><li><b>Access port:</b> carries one untagged client VLAN in a typical design.</li><li><b>Trunk port:</b> carries multiple VLANs between network devices, commonly with IEEE 802.1Q tags.</li><li><b>Native VLAN:</b> the VLAN associated with untagged traffic on an 802.1Q trunk; configure consistently and avoid relying on defaults.</li><li><b>Inter-VLAN routing:</b> Layer 3 forwarding between VLAN subnets.</li></ul><div class=\"lesson-example\"><b>Small office example</b><p>VLAN 10 Staff — 10.10.10.0/24<br>VLAN 20 Voice — 10.10.20.0/24<br>VLAN 30 Guest — 10.10.30.0/24<br>VLAN 99 Management — 10.10.99.0/24</p><p>Guest users should normally be denied access to staff and management networks while still receiving required internet access.</p></div><h4>Why spanning tree exists</h4><p>Redundant Layer 2 links can create loops. A loop can cause broadcast storms, duplicate frames and unstable MAC address learning. STP builds a loop-free logical topology by selecting a root bridge and blocking selected redundant paths. Rapid STP variants converge faster. Do not disable spanning tree on a switched network simply to make links forward.</p><h4>Design habits</h4><p>Use deliberate VLAN IDs and names, document trunks and allowed VLANs, restrict unused ports, protect management access, and test failover before production use.</p>"],["12. Routing and default gateways","<h3>Moving packets between IP networks</h3><p>A router or Layer 3 switch forwards IP packets between networks. A host compares the destination IP with its local prefix. If the destination is local, it sends directly to the peer using ARP or IPv6 NDP. If the destination is remote, it sends the packet to a configured default gateway.</p><p>A router examines its routing table and uses <b>longest-prefix match</b>: among matching routes, the most specific prefix wins. A route may be connected, static, dynamically learned or a default route.</p><table><tr><th>Route type</th><th>Meaning</th></tr><tr><td>Connected</td><td>Network directly attached to an active configured interface</td></tr><tr><td>Static</td><td>Manually configured route to a destination</td></tr><tr><td>Default</td><td>Fallback route when no more specific route matches; IPv4 0.0.0.0/0</td></tr><tr><td>Dynamic</td><td>Learned through a routing protocol</td></tr></table><div class=\"lesson-example\"><b>Example</b><p>PC 192.168.10.25/24 wants to reach 198.51.100.20. That destination is not in 192.168.10.0/24, so the PC sends the frame to its default gateway, for example 192.168.10.1. The router then makes its own routing decision.</p></div><pre><code>ip route show\nip route get 1.1.1.1\ntraceroute 1.1.1.1</code></pre><p>On Linux, <code>ip route get</code> shows the route the kernel would use for a destination. A traceroute shows responses from hops where available; firewalls and routing policies may hide some hops.</p>"],["13. Dynamic routing: OSPF and BGP","<h3>When routers learn routes automatically</h3><p>Dynamic routing protocols allow routers to exchange reachability information and adapt when topology changes. They do not replace good addressing, interface configuration or network design.</p><h4>OSPF</h4><p>Open Shortest Path First is a link-state Interior Gateway Protocol used within an organisation or autonomous system. Routers exchange link-state information, build a topology database and calculate shortest paths. OSPF commonly uses areas to scale a design; Area 0 is the backbone area. Neighbour relationships depend on matching settings such as area, timers, authentication and network type.</p><h4>BGP</h4><p>Border Gateway Protocol is a path-vector protocol used to exchange routes between autonomous systems and in large internal routing designs. BGP decisions use attributes and policy, not simply the shortest physical path. Important concepts include AS numbers, prefixes, next hop, local preference, AS path and route filtering.</p><h4>Static vs dynamic</h4><p>Static routes are predictable and simple for small stable networks, but require manual changes. Dynamic protocols add operational complexity but help larger or redundant networks respond to topology changes.</p><div class=\"callout\"><b>Learning sequence:</b> understand connected and static routes first, then practise OSPF in an isolated multi-router lab. Study BGP after you understand routing tables, prefixes, next hops and policy. Never experiment with live internet BGP announcements without an authorised lab and proper safeguards.</div>"],["14. TCP, UDP and ports","<h3>Transport between applications</h3><p>IP delivers packets between interfaces. The transport layer helps deliver data to the correct application process on a host. TCP and UDP use port numbers to identify application endpoints.</p><table><tr><th>TCP</th><th>UDP</th></tr><tr><td>Connection-oriented</td><td>Connectionless datagrams</td></tr><tr><td>Sequence numbers, acknowledgements and retransmission</td><td>No built-in delivery acknowledgement or retransmission</td></tr><tr><td>Provides ordered byte stream</td><td>Preserves datagram boundaries</td></tr><tr><td>Common for web, SSH, email and file services</td><td>Common for DNS queries, voice, streaming, DHCP and NTP</td></tr></table><p>UDP is not automatically faster in every real application; application design, network conditions and congestion control matter. Modern protocols such as QUIC run over UDP and implement reliability and security at a higher layer.</p><h4>Port ranges</h4><ul><li><b>0–1023:</b> well-known ports.</li><li><b>1024–49151:</b> registered ports.</li><li><b>49152–65535:</b> dynamic/private ports, often used as temporary client source ports.</li></ul><p>A connection is identified by source IP, source port, destination IP, destination port and transport protocol. This combination is often called a five-tuple.</p><h4>Inspect sockets on Linux</h4><pre><code>ss -tuln\nss -tpn\nsudo ss -tulpn</code></pre><p>Listening services should be limited to the interfaces and networks that need them. A port number alone does not prove which software is listening or whether the service is safe.</p>"],["15. Common network services","<h3>Services that make networks usable</h3><p>Most networks rely on several infrastructure services. When one fails, users may report that “the internet is down” even when the physical link and routing still work.</p><ul><li><b>DNS:</b> translates names such as example.com into records including IP addresses. It can also provide mail routing (MX), aliases (CNAME), service records (SRV) and other data.</li><li><b>DHCP:</b> leases IP configuration such as address, prefix, default gateway and DNS servers. IPv4 DHCP commonly uses UDP ports 67 and 68.</li><li><b>NTP:</b> synchronises clocks. Correct time matters for logs, certificates, authentication and incident investigation.</li><li><b>HTTP/HTTPS:</b> application protocols for web communication. HTTPS protects HTTP with TLS.</li><li><b>SSH:</b> encrypted remote administration and tunnelling.</li><li><b>SNMP:</b> monitoring and management of network equipment; secure deployments use SNMPv3 rather than old community-string-only approaches.</li></ul><h4>DNS troubleshooting sequence</h4><pre><code>ip route\ndig example.com\ndig @1.1.1.1 example.com\ngetent hosts example.com</code></pre><p>First check whether an IP address is configured, then test the resolver configured on the device, and compare with a known resolver if policy permits. A successful DNS answer does not prove the destination service is reachable.</p><h4>DHCP troubleshooting sequence</h4><p>Check link state, VLAN, DHCP server availability, address pool exhaustion, relay configuration and client lease. On Linux, use <code>nmcli device show</code> and your DHCP client or NetworkManager logs. Do not run a second DHCP server on a live LAN without authorisation; rogue DHCP can disrupt every client.</p>"],["16. NAT and internet edge design","<h3>Address translation at network boundaries</h3><p>Network Address Translation changes address information as traffic crosses a device. Many home and small-office routers use source NAT with port translation (often called PAT or masquerading) so multiple private IPv4 clients can share one public IPv4 address.</p><p>NAT is not the same as a firewall. NAT changes addresses; a firewall applies security policy. Many devices perform both, but a translated connection is not automatically secure. Inbound services may require explicit port forwarding, and exposing them increases risk.</p><h4>Common forms</h4><ul><li><b>SNAT:</b> changes the source address, often for outbound traffic.</li><li><b>DNAT:</b> changes the destination address, often for published services or port forwarding.</li><li><b>PAT/NAPT:</b> also translates transport ports to distinguish many connections.</li><li><b>CGNAT:</b> carrier-grade NAT performed by an ISP, often using shared address space 100.64.0.0/10.</li></ul><p>IPv6 generally supports globally unique addresses without requiring NAT for address conservation, but stateful firewalls and access controls remain important. Do not assume a globally addressed IPv6 device should be reachable from the internet.</p>"],["17. Wireless LANs and Wi-Fi","<h3>Radio access to a network</h3><p>Wi-Fi is a family of IEEE 802.11 wireless LAN standards. An access point (AP) connects wireless stations to a distribution system, commonly bridging them into a wired LAN or VLAN. A home router often combines router, switch and AP functions in one box.</p><h4>Key design factors</h4><ul><li><b>Band:</b> 2.4 GHz often reaches farther but has fewer non-overlapping channels and more interference; 5 GHz and 6 GHz can offer more capacity but have different range and device-support characteristics.</li><li><b>Channel width:</b> wider channels can increase peak throughput but consume more spectrum and may increase interference.</li><li><b>Channel planning:</b> select channels based on local RF conditions, not just a fixed rule.</li><li><b>Coverage:</b> walls, metal, distance, antenna placement and client capability affect signal quality.</li><li><b>Security:</b> prefer WPA3 where supported, or WPA2-AES where compatibility requires it. Use strong unique credentials and disable obsolete insecure modes.</li><li><b>Guest access:</b> place guests in a separate VLAN or isolated network with restricted access to internal devices.</li></ul><p>Signal bars are not the whole story. Interference, airtime contention, retries, client capabilities and backhaul capacity all affect performance. A strong signal can still be slow when the channel is congested.</p><h4>Useful checks</h4><pre><code>nmcli dev wifi list\nnmcli connection show\nip -s link</code></pre><p>On Linux, NetworkManager can display nearby networks and connection state. Use local RF survey tools only where permitted and understand their limitations.</p>"],["18. Firewalls, ACLs and VPNs","<h3>Control what is allowed to communicate</h3><p>A firewall enforces traffic policy between hosts or network zones. An Access Control List (ACL) is a set of permit/deny rules, commonly applied on routers, switches or firewalls. Rules may match source, destination, protocol, ports, direction and connection state.</p><h4>Good firewall practice</h4><ol><li>Write the required communication flows before writing rules.</li><li>Use a default-deny approach where practical, then explicitly allow required traffic.</li><li>Limit management services to trusted administration networks.</li><li>Log meaningful denied or suspicious traffic without flooding logs.</li><li>Review rule order and shadowed rules.</li><li>Back up the current configuration and have a rollback plan before changes.</li><li>Test both allowed and denied flows from the correct network locations.</li></ol><p><b>VPN</b> creates an encrypted tunnel across an untrusted network. Remote-access VPNs connect individual users; site-to-site VPNs connect networks. A VPN protects traffic between tunnel endpoints, but it does not automatically secure compromised endpoints or grant safe access to every internal service.</p><h4>Linux nftables awareness</h4><pre><code>sudo nft list ruleset\nsudo nft list tables</code></pre><p>These commands inspect rules. Do not flush or replace the ruleset on a machine you are using remotely or on a network you depend on. A mistaken firewall rule can disconnect you.</p>"],["19. Troubleshooting method","<h3>Work from evidence, not guesses</h3><p>Good troubleshooting is a repeatable process. Define the symptom, identify what changed, determine the scope, test from the nearest layer outward, and change one thing at a time.</p><h4>A practical sequence</h4><ol><li><b>Clarify:</b> one user or everyone? one app or all apps? wired or wireless? when did it start?</li><li><b>Physical/link:</b> power, cable, link light, Wi-Fi association, interface state.</li><li><b>Addressing:</b> IP, prefix, gateway, DNS server, DHCP lease.</li><li><b>Local path:</b> ping loopback, local address and gateway where ICMP is allowed.</li><li><b>Routing:</b> inspect route table and next hop.</li><li><b>Name resolution:</b> query DNS and compare with direct IP access.</li><li><b>Transport/application:</b> check whether the service is listening and whether the correct port is reachable.</li><li><b>Capture:</b> use packet capture to verify requests and responses.</li><li><b>Fix and verify:</b> confirm the original symptom is gone and unrelated services still work.</li><li><b>Document:</b> record root cause, evidence, fix and prevention.</li></ol><div class=\"lesson-example\"><b>Example: a laptop has Wi-Fi but cannot open websites</b><p>Check the interface and IP. If it has a valid address, inspect the default route. Test the gateway. If the gateway works, test a known external IP. If IP connectivity works but names fail, investigate DNS. If DNS works but one site fails, investigate that destination or application. This avoids randomly rebooting every device.</p></div><p>A failed ping alone does not prove a host is down; ICMP may be filtered. Combine tests and understand what each result proves.</p>"],["20. Linux network administration toolkit","<h3>Observe before changing</h3><p>Linux exposes network configuration through the kernel and utilities. On Debian, <code>iproute2</code> provides the main <code>ip</code> command. NetworkManager may manage desktop connections, while servers may use other network configuration systems.</p><table><tr><th>Command</th><th>What it tells you</th></tr><tr><td><code>ip addr</code></td><td>Addresses and interface state</td></tr><tr><td><code>ip link</code></td><td>Link state, MTU and MAC</td></tr><tr><td><code>ip route</code></td><td>Routing table</td></tr><tr><td><code>ip neigh</code></td><td>ARP/NDP neighbour cache</td></tr><tr><td><code>nmcli</code></td><td>NetworkManager status and profiles</td></tr><tr><td><code>resolvectl</code></td><td>Resolver status when systemd-resolved is in use</td></tr><tr><td><code>ss</code></td><td>Listening sockets and connections</td></tr><tr><td><code>ping</code></td><td>ICMP reachability/round-trip observations</td></tr><tr><td><code>tracepath</code> / <code>traceroute</code></td><td>Path discovery</td></tr><tr><td><code>dig</code></td><td>DNS queries</td></tr><tr><td><code>tcpdump</code></td><td>Packet capture</td></tr><tr><td><code>ethtool</code></td><td>Ethernet link and driver information</td></tr></table><h4>Safe first inspection</h4><pre><code>ip -br addr\nip route\nip neigh\nnmcli general status\nnmcli device status\nss -tulpn</code></pre><p>Start with read-only inspection. Commands such as <code>ip addr add</code>, <code>ip route replace</code>, <code>nft</code> changes and connection-profile edits modify the system. Learn them in an isolated lab first.</p>"],["21. Packet capture and monitoring","<h3>See the traffic, not just the symptoms</h3><p>Packet capture records traffic visible to an interface. It helps answer questions such as: did the DNS query leave? Did a reply return? Did a TCP handshake complete? Was a retransmission observed? A capture is evidence, but it must be interpreted in context.</p><h4>Useful tcpdump examples</h4><pre><code>sudo tcpdump -ni wlp0s20f3\nsudo tcpdump -ni any 'icmp'\nsudo tcpdump -ni any 'port 53'\nsudo tcpdump -ni any 'host 192.0.2.10'\nsudo tcpdump -ni any -w lab-capture.pcap</code></pre><p>Use the correct interface and filters. Captures may contain usernames, addresses, browsing metadata or other sensitive information. Capture only traffic you are authorised to inspect, store files securely and avoid sharing raw captures publicly.</p><h4>Monitoring metrics</h4><ul><li><b>Availability:</b> can the service be reached?</li><li><b>Latency:</b> how long does a request take?</li><li><b>Packet loss:</b> what proportion of probes or packets fail to arrive?</li><li><b>Throughput:</b> how much data moves per second?</li><li><b>Jitter:</b> how much packet delay varies, important for real-time media.</li><li><b>Interface errors:</b> drops, CRC errors, collisions on legacy links and other counters.</li><li><b>Capacity:</b> utilisation and remaining headroom.</li></ul><p>One ping is not a monitoring system. Collect time-series data, define thresholds, retain logs and distinguish an alert from a confirmed outage.</p>"],["22. Network security foundations","<h3>Protect confidentiality, integrity and availability</h3><p>Network security is not one device or one product. It is a set of technical and operational controls that reduce the likelihood and impact of misuse, compromise and outages.</p><ul><li><b>Asset inventory:</b> know what devices and services exist, who owns them and how they are maintained.</li><li><b>Segmentation:</b> separate users, guests, servers, management and sensitive systems where appropriate.</li><li><b>Least privilege:</b> allow users and services only the access they need.</li><li><b>Secure management:</b> use SSH/HTTPS, strong authentication, MFA where supported, and restrict management sources.</li><li><b>Patch management:</b> update operating systems, firmware and applications through a tested process.</li><li><b>Backups:</b> retain protected configuration backups and test restoration.</li><li><b>Logging and monitoring:</b> collect useful events and protect them from tampering.</li><li><b>Physical security:</b> protect network rooms, switches, access points and cabling.</li><li><b>Incident response:</b> know how to isolate, investigate, restore and communicate during an incident.</li></ul><p>IDS tools detect suspicious activity; IPS tools can block it inline. Neither replaces patching, segmentation, good credentials or incident response. Avoid scanning or testing networks without permission.</p>"],["23. WAN, cellular and multi-WAN","<h3>Connecting beyond the local network</h3><p>WAN connectivity may use fibre, cable, fixed wireless, leased circuits, satellite or cellular networks. LTE and 5G provide mobile broadband through a modem or phone tether. A computer without a SIM slot can still use cellular service through USB tethering, Wi-Fi hotspot or an external cellular modem/router.</p><h4>Multi-WAN design</h4><p>A multi-WAN gateway has more than one upstream connection. It may use failover (switch to a backup link when the primary fails), load balancing (distribute sessions across links), or policy routing (send selected traffic over a chosen link). Load balancing does not necessarily combine two links into one faster single download; session handling and provider behaviour matter.</p><h4>What to measure</h4><ul><li>Uptime and time to detect an outage</li><li>Failover and failback time</li><li>Latency, jitter, packet loss and throughput</li><li>Data caps, fair-use policies and cost</li><li>CGNAT/public-address availability and inbound reachability</li><li>Signal quality, antenna placement and power backup</li></ul><p>For a multi-WAN lab, start with one WAN and a stable routed LAN. Add a second upstream only after routing, firewall policy, DNS behaviour and monitoring are understood. Test failure safely before relying on automatic failover.</p>"],["24. Cloud and data-centre networking","<h3>Networks beyond a single building</h3><p>Cloud networking applies familiar concepts—subnets, routes, gateways, firewalls, DNS and load balancing—to virtual infrastructure. A virtual private cloud or virtual network is an isolated logical environment. Subnets divide it into address ranges; route tables determine paths; security groups or network ACLs restrict traffic.</p><p>Data centres use high-speed switching fabrics, redundant links, structured cabling, power and cooling systems, and careful capacity planning. Common concepts include leaf-spine topologies, overlay networks, virtualisation, load balancers, storage networks and out-of-band management.</p><h4>Resilience principles</h4><ul><li>Remove single points of failure where availability requirements justify it.</li><li>Use diverse paths and power sources where possible.</li><li>Monitor links, devices, services and environmental conditions.</li><li>Test backup restoration and failover rather than assuming they work.</li><li>Document dependencies: a redundant switch is not useful if both switches share one failed power source.</li></ul><p>Redundancy adds cost and complexity. Design it around business impact and recovery objectives, not merely because more devices look impressive.</p>"],["25. Network architecture and documentation","<h3>Design for requirements, not for boxes</h3><p>A network architect translates user and business needs into a design that is secure, supportable, scalable and affordable. Start by asking what must work, for whom, from where, with what performance and availability.</p><h4>Design workflow</h4><ol><li>Gather users, applications, sites, growth expectations, budget and support constraints.</li><li>Define security zones and required communication flows.</li><li>Create an IP plan, VLAN plan and device naming standard.</li><li>Draw a logical topology showing subnets, routing, security zones and WAN links.</li><li>Draw a physical topology showing devices, ports, cable paths, racks and power.</li><li>Choose equipment based on throughput, interface count, features, support and lifecycle.</li><li>Plan monitoring, backups, change control and incident response.</li><li>Write acceptance tests for coverage, performance, failover and access restrictions.</li><li>Review the design with stakeholders before implementation.</li></ol><h4>Keep documentation useful</h4><p>Maintain diagrams, address tables, VLAN tables, circuit details, device inventory, configuration backups, firmware records and a change log. Record device model, location, management address, role and owner. Store credentials in an approved password manager, not in diagrams or plain-text notes.</p>"],["26. Practical lab roadmap and capstone","<h3>Build skills in a controlled sequence</h3><ol><li><b>Two hosts:</b> create two Linux network namespaces, connect them with a virtual Ethernet pair, assign IPv4 addresses and test ping.</li><li><b>Bridge and switching:</b> add a Linux bridge and observe MAC learning.</li><li><b>Routing:</b> create a third namespace as a router between two subnets.</li><li><b>Services:</b> practise DNS and DHCP in an isolated environment.</li><li><b>Segmentation:</b> explore VLANs with virtual interfaces or authorised managed switch equipment.</li><li><b>Security:</b> apply firewall rules and verify allowed and denied traffic.</li><li><b>Packet analysis:</b> capture ARP, DNS, ICMP and TCP handshakes.</li><li><b>Monitoring:</b> collect uptime, latency, loss and interface counters.</li><li><b>Architecture:</b> design a small office or training-centre network with an address plan and security zones.</li><li><b>Capstone:</b> implement the design, introduce controlled faults, troubleshoot, restore and document it.</li></ol><h4>What a good lab report contains</h4><p>Objective, topology, equipment, addressing table, commands, expected output, actual output, screenshots or packet evidence, fault introduced, root cause, fix, verification and lessons learned. Never include passwords, private keys or personal data in a report.</p><div class=\"callout\"><b>Assessment standard:</b> you should be able to explain why a configuration works, predict what will happen if one part fails, and prove the result with evidence—not merely copy commands.</div>"]];



var currentRefIndex = 0;
function initReference(){
  window.refReady = true;
  var rn = $("refNav");
  if(rn) rn.innerHTML = refs.map(function(r,i){ var label = i===0 ? "Study guide · " + r[0] : r[0]; return '<button type="button" class="' + (i===0 ? "active" : "") + '" aria-current="' + (i===0 ? "page" : "false") + '" onclick="openRef(' + i + ')">' + label + '</button>'; }).join("");
  openRef(0);
}
window.printReferenceBook = function(){
  var d = document.createElement("div");
  d.className = "modal-back cheat-modal-back";
  d.innerHTML = '<div class="modal cheat-modal"><div class="cheat-titlebar"><div><p class="eyebrow">99LABS NETWORKING LIBRARY</p><h2>NetCalc Networking Reference Book</h2><p class="muted">A practical guide to networking foundations, administration and design.</p></div><button class="modal-close" aria-label="Close book">✕</button></div><div class="cheat-actions"><button class="secondary" onclick="window.print()">Print / Save PDF</button><button class="secondary" onclick="this.closest(\'.modal-back\').remove()">Close</button></div>' + refs.map(function(r,i){return '<section class="cheat-section"><p class="ref-chapter-meta">'+(i===0?'Study guide':'Chapter '+i+' of '+(refs.length-1))+'</p>'+r[1]+'</section>';}).join('') + '<div class="cheat-footer">NetCalc · Built by 99Labs · Learn • Practise • Verify</div></div>';
  document.body.appendChild(d);
  d.querySelector('.modal-close').addEventListener('click',function(){d.remove();});
  d.addEventListener('click',function(e){if(e.target===d)d.remove();});
};

window.openRef = function(i){
  if(!Number.isInteger(Number(i))) return;
  i = Math.max(0, Math.min(refs.length-1, Number(i)));
  currentRefIndex = i;
  document.querySelectorAll("#refNav button").forEach(function(b,n){ b.classList.toggle("active", n === i); b.setAttribute("aria-current", n === i ? "page" : "false"); });
  var rc = $("refContent");
  if(rc) rc.innerHTML = '<div class="ref-chapter-meta">' + (i===0 ? 'STUDY GUIDE' : 'CHAPTER ' + i + ' OF ' + (refs.length-1)) + '</div>' + refs[i][1] + '<div class="ref-chapter-nav"><button class="secondary" ' + (i===0?'disabled':'') + ' onclick="openRef('+(i-1)+')">← Previous</button><button class="primary" ' + (i===refs.length-1?'disabled':'') + ' onclick="openRef('+(i+1)+')">Next chapter →</button></div>';
  // Reset only the opened-book reading pane after replacing its chapter.
  // Never scroll the page or chapter list when changing chapters.
  if(rc) {
    rc.scrollTop = 0;
    rc.scrollTo({ top: 0, left: 0, behavior: "auto" });
  }
};

/* ============ CHEAT SHEET MODAL ============ */
window.showCheatSheet = function(){
  var d = document.createElement("div");
  d.className = "modal-back cheat-modal-back";
  var maskRows = [
    ['/16','255.255.0.0','0.0.255.255','65,534'],['/17','255.255.128.0','0.0.127.255','32,766'],['/18','255.255.192.0','0.0.63.255','16,382'],['/19','255.255.224.0','0.0.31.255','8,190'],['/20','255.255.240.0','0.0.15.255','4,094'],['/21','255.255.248.0','0.0.7.255','2,046'],['/22','255.255.252.0','0.0.3.255','1,022'],['/23','255.255.254.0','0.0.1.255','510'],['/24','255.255.255.0','0.0.0.255','254'],['/25','255.255.255.128','0.0.0.127','126'],['/26','255.255.255.192','0.0.0.63','62'],['/27','255.255.255.224','0.0.0.31','30'],['/28','255.255.255.240','0.0.0.15','14'],['/29','255.255.255.248','0.0.0.7','6'],['/30','255.255.255.252','0.0.0.3','2'],['/31','255.255.255.254','0.0.0.1','2*'],['/32','255.255.255.255','0.0.0.0','1*']
  ];
  var ports = [
    ['20/21','FTP','TCP','Legacy file transfer; insecure'],['22','SSH / SFTP','TCP','Secure remote shell and file transfer'],['23','Telnet','TCP','Unencrypted remote login; avoid'],['25','SMTP','TCP','Mail transfer between servers'],['53','DNS','UDP/TCP','Name resolution; TCP also used for larger replies/zone transfer'],['67/68','DHCPv4','UDP','Server 67, client 68'],['69','TFTP','UDP','Simple file transfer; no built-in security'],['80','HTTP','TCP','Unencrypted web traffic'],['110','POP3','TCP','Email retrieval'],['123','NTP','UDP','Time synchronisation'],['143','IMAP','TCP','Email access and synchronisation'],['161/162','SNMP','UDP','Queries / traps; prefer SNMPv3'],['389','LDAP','TCP/UDP','Directory access; use protected configuration'],['443','HTTPS','TCP','HTTP over TLS; HTTP/3 uses QUIC over UDP 443'],['445','SMB','TCP','Windows file/printer sharing'],['465','SMTPS','TCP','SMTP submission over implicit TLS'],['514','Syslog','UDP','Traditional syslog; secure alternatives exist'],['587','SMTP Submission','TCP','Client mail submission, usually STARTTLS'],['636','LDAPS','TCP','LDAP over TLS'],['993','IMAPS','TCP','IMAP over TLS'],['995','POP3S','TCP','POP3 over TLS'],['1812/1813','RADIUS','UDP','Authentication / accounting'],['3389','RDP','TCP/UDP','Remote desktop; restrict access']
  ];
  var commands = [
    ['ip -br addr','Brief view of interface addresses'],['ip link','Interface state, MTU and MAC'],['ip route','Routing table'],['ip route get 1.1.1.1','Route selected for a destination'],['ip neigh','ARP/NDP neighbour cache'],['nmcli device status','NetworkManager device state'],['resolvectl status','DNS resolver status when systemd-resolved is used'],['dig example.com','Query DNS'],['ping -c 4 1.1.1.1','Test ICMP reachability/latency'],['tracepath example.com','Explore path toward a destination'],['ss -tulpn','Show listening TCP/UDP sockets'],['sudo tcpdump -ni any','Capture packets on interfaces'],['ethtool eth0','Inspect wired link details'],['nft list ruleset','Read current nftables rules'],['ip -s link','Inspect interface counters']
  ];
  function rows(data){ return data.map(function(r){return '<tr>'+r.map(function(c){return '<td>'+c+'</td>';}).join('')+'</tr>';}).join(''); }
  d.innerHTML = '<div class="modal cheat-modal"><div class="cheat-titlebar"><div><p class="eyebrow">99LABS FIELD NOTES</p><h2>Networking Cheat Book</h2><p class="muted">A practical quick-reference companion to the NetCalc Reference Book.</p></div><button class="modal-close" aria-label="Close cheat book">✕</button></div>'+
  '<div class="cheat-actions"><button class="secondary" onclick="window.print()">Print / Save PDF</button><button class="secondary" onclick="this.closest(\'.modal-back\').remove()">Close</button></div>'+
  '<div class="cheat-section"><h3>1. IPv4 subnet masks and host capacity</h3><p>For ordinary IPv4 subnets, host bits = 32 − prefix; total addresses = 2 to the power of host bits; usable hosts are normally total − 2. /31 is used on supported point-to-point links; /32 represents one address.</p><div class="table-wrap"><table class="cheat-table"><thead><tr><th>Prefix</th><th>Subnet mask</th><th>Wildcard</th><th>Usable hosts</th></tr></thead><tbody>'+rows(maskRows)+'</tbody></table></div><p class="small">*Special cases: /31 has two usable addresses on point-to-point links; /32 is a host route.</p></div>'+
  '<div class="cheat-section"><h3>2. Subnetting formulas</h3><div class="cheat-grid"><div class="cheat-card"><b>Host bits</b><code>32 − prefix</code></div><div class="cheat-card"><b>Total IPv4 addresses</b><code>2^(host bits)</code></div><div class="cheat-card"><b>Ordinary usable hosts</b><code>2^(host bits) − 2</code></div><div class="cheat-card"><b>Borrowed bits</b><code>new prefix − old prefix</code></div><div class="cheat-card"><b>Subnets created</b><code>2^(borrowed bits)</code></div><div class="cheat-card"><b>Block size</b><code>256 − changing mask octet</code></div></div><h4>Worked subnet example: 192.168.1.75/26</h4><ol><li>Mask = 255.255.255.192.</li><li>Block size = 256 − 192 = 64.</li><li>Boundaries = .0, .64, .128, .192.</li><li>.75 belongs to .64–.127.</li><li>Network .64; first host .65; last host .126; broadcast .127.</li><li>64 total addresses; 62 ordinary usable hosts.</li></ol></div>'+
  '<div class="cheat-section"><h3>3. Binary and hexadecimal</h3><p>Each IPv4 octet is 8 bits. The place values from left to right are:</p><div class="bit-values"><span>128</span><span>64</span><span>32</span><span>16</span><span>8</span><span>4</span><span>2</span><span>1</span></div><p><b>Example:</b> 192 = 128 + 64 = <code>11000000</code>. Keep leading zeros so every octet is exactly eight bits: decimal 5 is <code>00000101</code>, not just 101. Hexadecimal groups bits in fours: 1100 = C and 0000 = 0, so 11000000 = <code>C0</code>.</p><table class="cheat-table"><tr><th>Decimal</th><th>Binary</th><th>Hex</th></tr><tr><td>0</td><td>00000000</td><td>00</td></tr><tr><td>10</td><td>00001010</td><td>0A</td></tr><tr><td>127</td><td>01111111</td><td>7F</td></tr><tr><td>128</td><td>10000000</td><td>80</td></tr><tr><td>192</td><td>11000000</td><td>C0</td></tr><tr><td>224</td><td>11100000</td><td>E0</td></tr><tr><td>240</td><td>11110000</td><td>F0</td></tr><tr><td>255</td><td>11111111</td><td>FF</td></tr></table></div>'+
  '<div class="cheat-section"><h3>4. Important IPv4 ranges</h3><table class="cheat-table"><tr><th>Range</th><th>Use</th></tr><tr><td>10.0.0.0/8</td><td>Private-use</td></tr><tr><td>172.16.0.0/12</td><td>Private-use</td></tr><tr><td>192.168.0.0/16</td><td>Private-use</td></tr><tr><td>127.0.0.0/8</td><td>Loopback</td></tr><tr><td>169.254.0.0/16</td><td>IPv4 link-local</td></tr><tr><td>100.64.0.0/10</td><td>Shared address space / CGNAT</td></tr><tr><td>224.0.0.0/4</td><td>Multicast</td></tr><tr><td>0.0.0.0/0</td><td>Default route</td></tr></table><p>Private IPv4 is not globally routed on the public internet. NAT is common but is not itself a security policy.</p></div>'+
  '<div class="cheat-section"><h3>5. Common protocols and ports</h3><div class="table-wrap"><table class="cheat-table"><thead><tr><th>Port</th><th>Service</th><th>Transport</th><th>Purpose / note</th></tr></thead><tbody>'+rows(ports)+'</tbody></table></div><p>Ports are conventional defaults, not proof of which service is running. Firewalls and service configuration can change exposure. Never expose administrative services broadly without a security review.</p></div>'+
  '<div class="cheat-section"><h3>6. Protocol quick guide</h3><table class="cheat-table"><tr><th>Protocol</th><th>Role</th><th>Remember</th></tr><tr><td>ARP</td><td>IPv4-to-MAC resolution on a local link</td><td>Not routed across normal routers</td></tr><tr><td>NDP</td><td>IPv6 neighbour discovery</td><td>Uses ICMPv6</td></tr><tr><td>ICMP</td><td>IP diagnostics and error reporting</td><td>Ping uses ICMP Echo</td></tr><tr><td>TCP</td><td>Reliable ordered byte stream</td><td>Handshake, sequence and acknowledgements</td></tr><tr><td>UDP</td><td>Datagram transport</td><td>No built-in delivery guarantee</td></tr><tr><td>OSPF</td><td>Link-state IGP</td><td>Used within an organisation/AS</td></tr><tr><td>BGP</td><td>Path-vector routing</td><td>Policy and attributes matter</td></tr><tr><td>802.1Q</td><td>VLAN tagging</td><td>Commonly used on trunks</td></tr><tr><td>STP/RSTP</td><td>Layer 2 loop prevention</td><td>Maintains a loop-free topology</td></tr><tr><td>IPsec</td><td>Network-layer security suite</td><td>Used for VPNs</td></tr></table></div>'+
  '<div class="cheat-section"><h3>7. OSI model memory aid</h3><table class="cheat-table"><tr><th>Layer</th><th>Name</th><th>Examples / focus</th></tr><tr><td>7</td><td>Application</td><td>HTTP, DNS, SMTP</td></tr><tr><td>6</td><td>Presentation</td><td>Encoding, encryption, representation</td></tr><tr><td>5</td><td>Session</td><td>Dialog/session coordination</td></tr><tr><td>4</td><td>Transport</td><td>TCP, UDP, ports</td></tr><tr><td>3</td><td>Network</td><td>IP, routing, ICMP</td></tr><tr><td>2</td><td>Data Link</td><td>Ethernet frames, MAC, VLAN</td></tr><tr><td>1</td><td>Physical</td><td>Copper, fibre, radio, signals</td></tr></table><p>TCP/IP commonly groups OSI layers 5–7 as Application and layers 1–2 as Link.</p></div>'+
  '<div class="cheat-section"><h3>8. Linux network commands</h3><div class="table-wrap"><table class="cheat-table"><thead><tr><th>Command</th><th>Purpose</th></tr></thead><tbody>'+rows(commands)+'</tbody></table></div><p>Start with read-only inspection. Be careful with commands that change addresses, routes, firewall rules or NetworkManager profiles.</p></div>'+
  '<div class="cheat-section"><h3>9. Troubleshooting decision path</h3><ol><li>Is the device powered and connected?</li><li>Is the interface up and associated?</li><li>Does it have the correct IP address and prefix?</li><li>Is the default gateway correct and reachable?</li><li>Does the routing table contain a suitable route?</li><li>Can a known IP be reached?</li><li>Does DNS resolve the required name?</li><li>Is the destination service listening and allowed through the firewall?</li><li>Capture packets if the request/reply path is unclear.</li></ol><p>Do not treat one failed ping as conclusive evidence. ICMP may be filtered.</p></div>'+
  '<div class="cheat-section"><h3>10. Network design and security reminders</h3><ul><li>Document IP ranges, VLANs, gateways, DNS and DHCP scopes.</li><li>Separate guest, user, server and management traffic where appropriate.</li><li>Use least privilege and restrict management interfaces.</li><li>Prefer SSH over Telnet and encrypted protocols over plaintext alternatives.</li><li>Back up configurations before changes and test restoration.</li><li>Monitor availability, latency, loss, utilisation and interface errors.</li><li>Test failover and firewall policy in a lab before production.</li><li>Keep firmware and software updated through a planned process.</li></ul></div>'+
  '<div class="cheat-footer">NetCalc · Built by 99Labs · Learn • Practise • Verify</div></div>';
  document.body.appendChild(d);
  d.querySelector('.modal-close').addEventListener('click',function(){d.remove();});
  d.addEventListener('click',function(e){if(e.target===d)d.remove();});
};
