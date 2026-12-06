window.EXAM = {
  state: null,
  start: function(count, minutes){
    this.state = {
      qs: this.pick(count),
      answers: [],
      flags: [],
      i: 0,
      seconds: minutes * 60,
      totalSeconds: minutes * 60,
      finished: false
    };
    return this.state;
  },
  pick: function(count){
    var pool = BANK.slice().sort(function(){ return Math.random() - 0.5; });
    var out = [];
    while(out.length < count) out = out.concat(pool.slice().sort(function(){ return Math.random() - 0.5; }));
    return out.slice(0, count);
  },
  current: function(){ return this.state ? this.state.qs[this.state.i] : null; },
  select: function(i){ if(this.state) this.state.answers[this.state.i] = i; },
  flag: function(){ if(this.state) this.state.flags[this.state.i] = !this.state.flags[this.state.i]; },
  next: function(){ if(this.state && this.state.i < this.state.qs.length-1) this.state.i++; },
  prev: function(){ if(this.state && this.state.i > 0) this.state.i--; },
  goto: function(i){ if(this.state && i >= 0 && i < this.state.qs.length) this.state.i = i; },
  tick: function(){ if(this.state && !this.state.finished) this.state.seconds--; return this.state ? this.state.seconds : 0; },
  finish: function(){
    if(!this.state) return null;
    this.state.finished = true;
    var s = this.state, correct = 0;
    for(var i=0;i<s.qs.length;i++) if(s.answers[i] === s.qs[i].c) correct++;
    var pct = Math.round(correct/s.qs.length*100);
    var score1000 = Math.round(correct/s.qs.length*1000);
    return {qs:s.qs, answers:s.answers, correct:correct, total:s.qs.length, pct:pct, score1000:score1000};
  },
  timeStr: function(){
    if(!this.state) return "00:00";
    var m = Math.floor(this.state.seconds/60), s = this.state.seconds%60;
    return String(m).padStart(2,"0") + ":" + String(s).padStart(2,"0");
  }
};