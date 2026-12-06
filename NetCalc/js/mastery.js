window.MASTERY = {
  topics: ["ipv4","cidr","subnet","vlsm","binary","ipv6","routing","trouble"],
  labels: {ipv4:"IPv4 Basics",cidr:"CIDR & Masks",subnet:"Subnetting",vlsm:"VLSM",binary:"Binary",ipv6:"IPv6",routing:"Routing",trouble:"Troubleshooting"},
  recordAnswer: function(topic, correct){
    var m = STORE.getJSON("netcalc_mastery", {});
    if(!m[topic]) m[topic] = {total:0, correct:0};
    m[topic].total++;
    if(correct) m[topic].correct++;
    STORE.setJSON("netcalc_mastery", m);
    this.updateStreak();
  },
  updateStreak: function(){
    var last = STORE.get("netcalc_last_study", "");
    var today = new Date().toDateString();
    var streak = parseInt(STORE.get("netcalc_streak", "0"), 10);
    if(last === today) return;
    var yest = new Date(Date.now() - 86400000).toDateString();
    streak = (last === yest) ? streak + 1 : 1;
    STORE.set("netcalc_streak", streak);
    STORE.set("netcalc_last_study", today);
  },
  get: function(){ return STORE.getJSON("netcalc_mastery", {}); },
  getStreak: function(){ return parseInt(STORE.get("netcalc_streak", "0"), 10); },
  weakAreas: function(){
    var m = this.get(), out = [];
    this.topics.forEach(function(t){
      var x = m[t];
      if(x && x.total >= 3 && (x.correct/x.total) < 0.6) out.push({topic:t, pct: Math.round(x.correct/x.total*100)});
    });
    return out.sort(function(a,b){ return a.pct - b.pct; });
  },
  achievements: function(){
    var m = this.get(), prog = STORE.getProgress(), out = [];
    var totals = {};
    this.topics.forEach(function(t){ totals[t] = m[t] || {total:0, correct:0}; });
    var totalAll = Object.keys(totals).reduce(function(s,k){ return s + totals[k].total; }, 0);
    out.push({id:"first10", label:"First 10 questions", earned: totalAll >= 10});
    out.push({id:"q100", label:"100 questions answered", earned: totalAll >= 100});
    out.push({id:"q500", label:"500 questions answered", earned: totalAll >= 500});
    out.push({id:"streak3", label:"3-day streak", earned: this.getStreak() >= 3});
    out.push({id:"streak7", label:"7-day streak", earned: this.getStreak() >= 7});
    var best = parseInt(STORE.get("netcalcBestQuiz", "0"), 10);
    out.push({id:"quiz80", label:"Quiz 80%+", earned: best >= 80});
    out.push({id:"quiz100", label:"Perfect quiz", earned: best >= 100});
    return out;
  }
};