window.WORKSPACE = {
  compare: function(inputs){
    return inputs.filter(function(x){return x.trim();}).map(function(x, idx){
      try {
        var p = IPV4.parseCIDR(x);
        return {
          idx: idx+1,
          ok: true,
          ip: IPV4.intToIp(p.ip),
          cidr: IPV4.intToIp(p.ip) + "/" + p.prefix,
          network: IPV4.intToIp(p.network),
          broadcast: IPV4.intToIp(p.broadcast),
          first: IPV4.intToIp(IPV4.firstUsable(p.prefix, p.network)),
          last: IPV4.intToIp(IPV4.lastUsable(p.prefix, p.broadcast)),
          prefix: p.prefix,
          usable: IPV4.hostCount(p.prefix),
          netInt: p.network,
          bcInt: p.broadcast
        };
      } catch(e){
        return {idx: idx+1, ok:false, error: e.message, input: x};
      }
    });
  },
  sameSubnet: function(r1, r2){
    if(!r1.ok || !r2.ok) return null;
    return r1.netInt === r2.netInt && r1.bcInt === r2.bcInt;
  }
};