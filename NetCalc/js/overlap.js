window.OVERLAP = {
  check: function(a, b){
    var A, B;
    try { A = IPV4.parseCIDR(a); } catch(e){ throw new Error("First network: " + e.message); }
    try { B = IPV4.parseCIDR(b); } catch(e){ throw new Error("Second network: " + e.message); }
    var overlap = !(A.broadcast < B.network || B.broadcast < A.network);
    var contained = (A.network <= B.network && A.broadcast >= B.broadcast) ? "A contains B" :
                    (B.network <= A.network && B.broadcast >= A.broadcast) ? "B contains A" : null;
    return {overlap: overlap, a: A, b: B, contained: contained};
  }
};