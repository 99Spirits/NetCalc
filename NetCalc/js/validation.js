window.VALID = {
  ip: function(v){ try { IPV4.ipToInt(v); return true; } catch(e){ return false; } },
  cidr: function(v){ try { IPV4.parseCIDR(v); return true; } catch(e){ return false; } }
};