window.SUBNET = (function(){
  var I = window.IPV4;
  function subnetRows(parent, prefix){
    var p = I.parseCIDR(parent), np = Number(prefix);
    if(np < p.prefix) throw new Error("New prefix (/" + np + ") must be equal to or larger than parent (/" + p.prefix + ").");
    if(np > 32) throw new Error("Prefix cannot exceed /32.");
    var count = Math.pow(2, np - p.prefix), size = Math.pow(2, 32 - np), rows = [];
    if(count > 4096) throw new Error("That would create " + count + " subnets - too many to display. Try a shorter new prefix.");
    for(var i=0;i<count;i++){
      var n = (p.network + i*size)>>>0, b = (n + size - 1)>>>0;
      rows.push({id:i+1, prefix:np, network:I.intToIp(n), first:I.intToIp(I.firstUsable(np, n)), last:I.intToIp(I.lastUsable(np, b)), broadcast:I.intToIp(b), usable:I.hostCount(np)});
    }
    return {parent:p, count:count, rows:rows};
  }
  function vlsmAllocate(parent, requirements){
    var p = I.parseCIDR(parent), max = Math.pow(2, 32 - p.prefix);
    var sorted = requirements.map(function(h,i){ return {id:i+1, hosts:Number(h)}; }).sort(function(a,b){ return b.hosts - a.hosts; });
    var cursor = p.network, rows = [];
    for(var k=0;k<sorted.length;k++){
      var r = sorted[k];
      if(!isFinite(r.hosts) || r.hosts < 1) throw new Error("Requirement #" + r.id + ' ("' + r.hosts + '") must be a positive number.');
      var needed = r.hosts + 2;
      var size = I.nextPowerTwo(needed);
      var prefix = 32 - Math.round(Math.log(size) / Math.LN2);
      if(prefix < p.prefix) throw new Error("Requirement #" + r.id + " (" + r.hosts + " hosts) needs a /" + prefix + ", larger than the parent /" + p.prefix + ".");
      var offset = cursor - p.network;
      var aligned = Math.ceil(offset / size) * size;
      cursor = (p.network + aligned)>>>0;
      var end = cursor + size - 1;
      if(end > p.broadcast) throw new Error("Requirements exceed the parent network at requirement #" + r.id + ".");
      rows.push({id:r.id, hosts:r.hosts, prefix:prefix, network:I.intToIp(cursor), first:I.intToIp(cursor+1), last:I.intToIp(end-1), broadcast:I.intToIp(end), usable:I.hostCount(prefix), waste:I.hostCount(prefix) - r.hosts});
      cursor = (end + 1)>>>0;
    }
    return {parent:p, rows:rows, used:(cursor - p.network), capacity:max, remaining:max - (cursor - p.network)};
  }
  function summarizeCIDR(inputs){
    if(!inputs.length) throw new Error("Enter at least two networks.");
    var ps = inputs.map(I.parseCIDR);
    var first = Math.min.apply(null, ps.map(function(x){return x.network}));
    var last = Math.max.apply(null, ps.map(function(x){return x.broadcast}));
    var needed = last - first + 1;
    var superSize = I.nextPowerTwo(needed);
    var prefix = 32 - Math.round(Math.log(superSize) / Math.LN2);
    var superNet = (first & I.cidrToMask(prefix))>>>0;
    var totalIn = ps.reduce(function(s,x){return s + I.totalCount(x.prefix)}, 0);
    var allInside = ps.every(function(x){ return x.network >= superNet && x.broadcast <= ((superNet + superSize - 1)>>>0); });
    if(!allInside || totalIn !== superSize) throw new Error("These networks do not form an exact contiguous aggregate. Summary would be /" + prefix + " covering " + I.intToIp(superNet) + " - " + I.intToIp((superNet + superSize - 1)>>>0) + ".");
    return {prefix:prefix, network:I.intToIp(superNet), mask:I.intToIp(I.cidrToMask(prefix)), capacity:superSize, inputs:ps};
  }
  function overlap(a, b){
    var A = I.parseCIDR(a), B = I.parseCIDR(b);
    return !(A.broadcast < B.network || B.broadcast < A.network);
  }
  return {subnetRows:subnetRows, vlsmAllocate:vlsmAllocate, summarizeCIDR:summarizeCIDR, overlap:overlap};
})();