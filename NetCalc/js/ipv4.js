window.IPV4 = (function(){
  var UINT = 0xFFFFFFFF;
  function ipToInt(ip){
    var s = String(ip).trim();
    var p = s.split(".");
    if(p.length !== 4) throw new Error("An IPv4 address must have exactly 4 octets (got " + p.length + ").");
    for(var i=0;i<4;i++){
      if(!/^\d+$/.test(p[i])) throw new Error("Octet " + (i+1) + ' is "' + p[i] + '" - must be a number 0-255.');
      if(+p[i] > 255) throw new Error("Octet " + (i+1) + " is " + p[i] + " - must be 0-255.");
    }
    return (((+p[0]<<24)>>>0) | (+p[1]<<16) | (+p[2]<<8) | +p[3])>>>0;
  }
  function intToIp(n){ n = Number(n)>>>0; return [(n>>>24)&255,(n>>>16)&255,(n>>>8)&255,n&255].join("."); }
  function cidrToMask(prefix){
    prefix = Number(prefix);
    if(prefix<0||prefix>32) throw new Error("Prefix must be 0-32.");
    if(prefix===0) return 0;
    return (UINT << (32-prefix))>>>0;
  }
  function maskToWildcard(mask){ return (~mask)>>>0; }
  function dottedMaskToPrefix(mask){
    var m = ipToInt(mask);
    for(var p=0;p<=32;p++){ if(cidrToMask(p)===m) return p; }
    throw new Error("Subnet mask " + mask + " is not contiguous.");
  }
  function classfulDefault(firstOctet){
    if(firstOctet<128) return 8;
    if(firstOctet<192) return 16;
    return 24;
  }
  function buildParsed(ip, prefix){
    var mask = cidrToMask(prefix);
    var network = (ip & mask)>>>0;
    var wildcard = maskToWildcard(mask);
    var broadcast = (network | wildcard)>>>0;
    return {ip:ip, prefix:prefix, mask:mask, network:network, broadcast:broadcast, wildcard:wildcard};
  }
  function parseCIDR(value){
    var s = String(value).trim();
    var parts = s.split("/");
    if(parts.length !== 2){
      var octets = s.split(".");
      if(octets.length === 4){
        var ipOnly = ipToInt(s);
        var def = classfulDefault(ipOnly>>>24);
        return buildParsed(ipOnly, def);
      }
      throw new Error("Enter IPv4 in CIDR form (e.g. 192.168.1.75/26) or IPv4 + dotted mask.");
    }
    var ipText = parts[0].trim(), prefixText = parts[1].trim();
    if(!/^\d+$/.test(prefixText)) throw new Error('Prefix "' + prefixText + '" must be a number 0-32.');
    var prefix = +prefixText;
    if(prefix<0||prefix>32) throw new Error("Prefix must be 0-32.");
    return buildParsed(ipToInt(ipText), prefix);
  }
  function hostCount(prefix){
    if(prefix === 32) return 1;
    if(prefix === 31) return 2;
    return Math.pow(2, 32-prefix) - 2;
  }
  function totalCount(prefix){ return Math.pow(2, 32-prefix); }
  function firstUsable(prefix, network){ return prefix>=31 ? network : network+1; }
  function lastUsable(prefix, broadcast){ return prefix>=31 ? broadcast : broadcast-1; }
  function classify(ip){
    var x = typeof ip === "number" ? ip : ipToInt(ip);
    var first = x>>>24;
    if(first === 127) return "A (loopback)";
    if(first <= 126) return "A";
    if(first <= 191) return "B";
    if(first <= 223) return "C";
    if(first <= 239) return "D (multicast)";
    return "E (reserved)";
  }
  function scope(ip){
    var x = typeof ip === "number" ? ip : ipToInt(ip);
    var first = x>>>24;
    if(x === 0) return "Unspecified";
    if(first === 127) return "Loopback";
    if(first === 169 && ((x>>>16)&255) === 254) return "Link-local (APIPA)";
    if(first >= 224 && first <= 239) return "Multicast";
    if(first === 10) return "Private (RFC 1918)";
    if(first === 172 && ((x>>>16)&255) >= 16 && ((x>>>16)&255) <= 31) return "Private (RFC 1918)";
    if(first === 192 && ((x>>>16)&255) === 168) return "Private (RFC 1918)";
    if(first === 0) return "Reserved";
    if(first >= 240) return "Reserved";
    return "Public";
  }
  function binaryIP(ip){ return String(ip).split(".").map(function(o){return Number(o).toString(2).padStart(8,"0")}).join("."); }
  function binaryInt(n){ return intToIp(n).split(".").map(function(o){return Number(o).toString(2).padStart(8,"0")}).join("."); }
  function prefixFromHosts(hosts){
    hosts = Number(hosts);
    if(!isFinite(hosts) || hosts < 1) throw new Error("Host count must be a positive number.");
    for(var p=32;p>=0;p--) if(hostCount(p) >= hosts) return p;
    return null;
  }
  function nextPowerTwo(n){ var x=1; while(x<n) x*=2; return x; }
  function blockSize(prefix){ return Math.pow(2, 32-prefix); }
  return {
    ipToInt:ipToInt, intToIp:intToIp, cidrToMask:cidrToMask, maskToWildcard:maskToWildcard,
    dottedMaskToPrefix:dottedMaskToPrefix, parseCIDR:parseCIDR, hostCount:hostCount,
    totalCount:totalCount, firstUsable:firstUsable, lastUsable:lastUsable, classify:classify,
    scope:scope, binaryIP:binaryIP, binaryInt:binaryInt, prefixFromHosts:prefixFromHosts,
    nextPowerTwo:nextPowerTwo, blockSize:blockSize
  };
})();