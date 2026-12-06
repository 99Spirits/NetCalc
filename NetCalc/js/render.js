window.RENDER = (function(){
  function esc(s){ return String(s).replace(/[&<>"']/g, function(m){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[m]; }); }
  function metric(label, value, opts){
    opts = opts || {};
    var wide = opts.wide ? "wide" : "";
    var copyable = opts.copyable !== false;
    return '<div class="metric ' + wide + '"' + (copyable ? ' data-copy="' + esc(value) + '" tabindex="0"' : "") + '><small>' + esc(label) + '</small><strong>' + esc(value) + '</strong><span class="copied">COPIED</span></div>';
  }
  function table(headers, rows, opts){
    opts = opts || {};
    var sortable = opts.sortable !== false;
    var ths = headers.map(function(h){ return '<th' + (sortable ? ' role="button" tabindex="0"' : "") + '>' + esc(h) + '</th>'; }).join("");
    var trs = rows.map(function(r){ return '<tr>' + r.map(function(c){ return '<td>' + esc(c) + '</td>'; }).join("") + '</tr>'; }).join("");
    return '<thead><tr>' + ths + '</tr></thead><tbody>' + trs + '</tbody>';
  }
  function questionHTML(q, selected, mode){
    return '<div class="question-card"><span class="pill">' + esc(q.t.toUpperCase()) + '</span><h3>' + esc(q.q) + '</h3><div class="options" role="radiogroup">' + q.a.map(function(x,i){
      return '<button class="option ' + (selected === i ? "selected" : "") + '" role="radio" aria-checked="' + (selected === i) + '" onclick="selectOption(' + i + ')">' + String.fromCharCode(65+i) + '. ' + esc(x) + '</button>';
    }).join("") + '</div></div>';
  }
  function rank(acc){
    return acc >= 95 ? "Network Master" : acc >= 90 ? "Subnet Expert" : acc >= 80 ? "Routing Pro" : acc >= 70 ? "Network Learner" : "Keep Practicing";
  }
  function topicBreakdown(qs, answers){
    var topics = {};
    qs.forEach(function(q,i){
      if(!topics[q.t]) topics[q.t] = {total:0, correct:0};
      topics[q.t].total++;
      if(answers[i] === q.c) topics[q.t].correct++;
    });
    return Object.keys(topics).sort().map(function(t){
      var x = topics[t], pct = Math.round(x.correct/x.total*100);
      return {topic:t, total:x.total, correct:x.correct, pct:pct};
    });
  }
  function resultsHTML(title, total, correct, acc, qs, answers, passMark){
    var r = rank(acc);
    var breakdown = topicBreakdown(qs, answers);
    var bdHTML = breakdown.map(function(b){
      return '<div class="mastery-row"><div class="label"><span>' + esc(b.t.toUpperCase()) + '</span><span>' + b.correct + '/' + b.total + ' (' + b.pct + '%)</span></div><div class="mastery-bar ' + (b.pct>=80?'mastered':b.pct<50?'weak':'') + '"><span style="width:' + b.pct + '%"></span></div></div>';
    }).join("");
    return '<div class="result-hero"><p class="eyebrow">RESULT</p><h2>' + esc(title) + '</h2><div class="result-grid"><div><small>Total</small><strong>' + total + '</strong></div><div><small>Correct</small><strong class="success">' + correct + '</strong></div><div><small>Wrong</small><strong class="danger">' + (total-correct) + '</strong></div><div><small>Accuracy</small><strong>' + acc + '%</strong></div></div><p>Rank: <span class="rank">' + r + '</span>' + (passMark ? ' &bull; <span class="pill ' + (acc >= 80 ? "pass" : "fail") + '">' + (acc >= 80 ? "PASS" : "FAIL") + '</span>' : "") + '</p></div><div class="card"><h3 style="margin-top:0">Topic Breakdown</h3>' + bdHTML + '</div><div class="review"><h3>Answer Review</h3>' + qs.map(function(q,i){
      return '<div class="review-item ' + (answers[i] === q.c ? "correct" : "wrong") + '"><b>' + (i+1) + '. ' + esc(q.q) + '</b><p>Your answer: <strong>' + (answers[i] === undefined ? "No answer" : esc(q.a[answers[i]])) + '</strong></p><p>Correct answer: <strong>' + esc(q.a[q.c]) + '</strong></p><p class="muted">' + esc(q.e) + '</p></div>';
    }).join("") + '</div>';
  }
  return {esc:esc, metric:metric, table:table, questionHTML:questionHTML, resultsHTML:resultsHTML, rank:rank, topicBreakdown:topicBreakdown};
})();