/* NetCalc 1.0 - teaching tools, FLSM and number-system conversions */
(function(){
  "use strict";
  var $ = function(id){ return document.getElementById(id); };
  var esc = function(s){ return String(s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];}); };
  var lessons = [
    {
      title:"1. What is an IP address?",
      body:`<h3>Think of an IP address as a delivery address</h3><p>A network needs a way to identify devices and deliver data to the correct destination. An <b>IPv4 address</b> is a 32-bit number normally written as four decimal octets separated by dots.</p><div class="lesson-example"><strong>Example: 192.168.1.10</strong><div class="octet-row"><span>192</span><span>168</span><span>1</span><span>10</span></div><small>Each box is one octet (8 bits). Four octets × 8 bits = 32 bits.</small></div><p>Each octet can range from 0 to 255 because 8 bits can represent 256 values: 0 through 255.</p><p><b>Remember:</b> An IP address identifies an interface on an IP network. It is not the same thing as a device's MAC address.</p>`,
      q:"How many bits make up an IPv4 address?", a:["16 bits","32 bits","64 bits","128 bits"], c:1, why:"IPv4 has four octets. Each octet is 8 bits: 4 × 8 = 32 bits."
    },
    {
      title:"2. Binary: the language behind IP addresses",
      body:`<h3>Binary uses only 0 and 1</h3><p>Computers represent data using bits. Each bit position has a value. For one octet, read the values from left to right:</p><div class="bit-values"><span>128</span><span>64</span><span>32</span><span>16</span><span>8</span><span>4</span><span>2</span><span>1</span></div><div class="lesson-example"><b>Convert 192 to binary</b><p>192 = 128 + 64. Switch on the 128 and 64 positions; leave the rest off.</p><div class="bit-values active-bits"><span>1</span><span>1</span><span>0</span><span>0</span><span>0</span><span>0</span><span>0</span><span>0</span></div><p><b>192 = 11000000</b></p></div><p>To convert binary to decimal, add the place values wherever there is a 1. To convert decimal to binary, ask which place values add up to your number.</p>`,
      q:"What is the decimal value of binary 10000000?", a:["64","100","128","255"], c:2, why:"The only 1 is in the 128 position, so the value is 128."
    },
    {
      title:"3. Network part and host part",
      body:`<h3>An IP address has two jobs</h3><p>The <b>network part</b> identifies which network the device belongs to. The <b>host part</b> identifies the device/interface inside that network.</p><p>The subnet mask or CIDR prefix tells us where the network part ends and the host part begins.</p><div class="lesson-example"><b>192.168.1.10/24</b><p>/24 means the first 24 bits are network bits and the remaining 8 bits are host bits.</p><div class="network-bar"><span>24 network bits</span><span>8 host bits</span></div><p>Network bits: 24. Host bits: 32 - 24 = 8.</p></div><p>The slash number is called the <b>CIDR prefix</b>. A bigger prefix means more network bits and fewer host bits.</p>`,
      q:"In /24, how many host bits remain?", a:["8","16","24","32"], c:0, why:"IPv4 has 32 bits. 32 - 24 network bits = 8 host bits."
    },
    {
      title:"4. Subnet masks and CIDR",
      body:`<h3>The mask marks network bits with 1</h3><p>A subnet mask is another way to show the prefix. In binary, network positions are 1s and host positions are 0s.</p><div class="lesson-example"><b>/24</b><p>Binary mask: 11111111.11111111.11111111.00000000</p><p>Decimal mask: <b>255.255.255.0</b></p><p>Why 255? Because 11111111 in binary = 128+64+32+16+8+4+2+1 = 255.</p></div><p>Common masks: /8 = 255.0.0.0, /16 = 255.255.0.0, /24 = 255.255.255.0, /25 = 255.255.255.128, /26 = 255.255.255.192, /27 = 255.255.255.224, /28 = 255.255.255.240.</p>`,
      q:"Which dotted-decimal mask represents /26?", a:["255.255.255.0","255.255.255.128","255.255.255.192","255.255.255.224"], c:2, why:"/26 has 24 full 1-bits plus two more bits in the last octet: 11000000 = 128+64 = 192."
    },
    {
      title:"5. Network, broadcast and usable addresses",
      body:`<h3>Every ordinary IPv4 subnet has special addresses</h3><p>The <b>network address</b> identifies the subnet. The <b>broadcast address</b> is used to reach all hosts on that subnet. The addresses between them are normally assigned to devices.</p><div class="lesson-example"><b>192.168.1.10/24</b><ul><li>Network: <b>192.168.1.0</b></li><li>First usable: <b>192.168.1.1</b></li><li>Last usable: <b>192.168.1.254</b></li><li>Broadcast: <b>192.168.1.255</b></li></ul><p>/24 has 8 host bits. Total addresses = 2⁸ = 256. Usable hosts = 256 - 2 = 254.</p></div><p>The familiar minus 2 rule applies to ordinary IPv4 subnets. Special cases include /31 point-to-point links and /32 host routes.</p>`,
      q:"For 192.168.1.0/24, which address is the broadcast?", a:["192.168.1.0","192.168.1.1","192.168.1.254","192.168.1.255"], c:3, why:"A /24 contains 256 addresses from .0 through .255. The final address, .255, is the broadcast address."
    },
    {
      title:"6. Block size: find the subnet range",
      body:`<h3>Block size tells you where each subnet begins</h3><p>When the mask has a partial octet (not 255 and not 0), find the <b>interesting octet</b>. Block size = 256 - the mask value in that octet.</p><div class="lesson-example"><b>Example: /26</b><p>Mask = 255.255.255.192</p><p>Interesting octet = 4th octet (192).</p><p>Block size = 256 - 192 = <b>64</b>.</p><p>Subnet starts: 0, 64, 128, 192.</p><p>So 192.168.1.75 belongs to 192.168.1.64/26. Its range is .64 to .127.</p><ul><li>Network: .64</li><li>First host: .65</li><li>Last host: .126</li><li>Broadcast: .127</li></ul></div><p>Shortcut: identify the octet that contains the subnet boundary, calculate its block size, then find the multiple of that block that is less than or equal to the IP's value in that octet.</p>`,
      q:"For a /27 mask (255.255.255.224), what is the block size?", a:["16","32","64","128"], c:1, why:"256 - 224 = 32. The subnets begin at .0, .32, .64, .96, .128, .160, .192 and .224."
    },
    {
      title:"7. FLSM: same size for every subnet",
      body:`<h3>Fixed Length Subnet Masking</h3><p>FLSM divides a parent network into equal-sized subnets. Every subnet uses the same prefix and has the same number of addresses.</p><div class="lesson-example"><b>Example: divide 192.168.1.0/24 into 4 equal subnets</b><ol><li>Four subnets need 2 borrowed bits because 2² = 4.</li><li>Old prefix /24 + 2 borrowed bits = new prefix /26.</li><li>Each subnet has 32 - 26 = 6 host bits.</li><li>2⁶ = 64 total addresses per subnet; normally 62 usable hosts.</li></ol><p>The four networks are .0/26, .64/26, .128/26 and .192/26.</p></div><p>FLSM is simple to plan, but it can waste addresses if every department does not need the same number of hosts.</p>`,
      q:"A /24 split into 4 equal subnets becomes which prefix?", a:["/25","/26","/27","/28"], c:1, why:"4 subnets require 2 borrowed bits (2² = 4). Add them to /24: the new prefix is /26."
    },
    {
      title:"8. VLSM: different sizes for different needs",
      body:`<h3>Variable Length Subnet Masking</h3><p>VLSM lets each subnet have a different size. This is useful when one department needs 100 hosts, another needs 25 and another needs only 10.</p><div class="lesson-example"><b>Example host needs: 50, 25 and 10</b><ul><li>50 hosts: add 2 = 52; next power of 2 is 64; use /26 (62 usable).</li><li>25 hosts: add 2 = 27; next power of 2 is 32; use /27 (30 usable).</li><li>10 hosts: add 2 = 12; next power of 2 is 16; use /28 (14 usable).</li></ul><p>Always allocate the largest subnet first, then the next largest. This reduces fragmentation and helps avoid running out of space.</p></div><p><b>FLSM vs VLSM:</b> FLSM = same-size subnets. VLSM = different-size subnets. Both require correct network boundaries and enough address space.</p>`,
      q:"Why should VLSM requirements normally be allocated largest first?", a:["To use a larger subnet mask","To avoid large blocks being left without a valid aligned space","Because small subnets cannot be routed","To increase the number of IPv4 bits"], c:1, why:"Large subnets need large contiguous aligned blocks. Allocating them first reduces the chance that earlier small allocations fragment the address space."
    }
  ];
  var lessonIndex = 0, answered = false;
  function renderLesson(){
    var l = lessons[lessonIndex];
    $("lessonCounter").textContent = "Lesson " + (lessonIndex+1) + " of " + lessons.length;
    $("lessonTitleSmall").textContent = l.title;
    $("lessonProgressBar").style.width = ((lessonIndex+1)/lessons.length*100) + "%";
    $("lessonContent").innerHTML = "<h2>"+esc(l.title)+"</h2>"+l.body;
    $("lessonQuestion").textContent = l.q;
    $("lessonOptions").innerHTML = l.a.map(function(a,i){return '<button class="lesson-option" data-answer="'+i+'">'+String.fromCharCode(65+i)+'. '+esc(a)+'</button>';}).join("");
    $("lessonFeedback").innerHTML = "";
    $("lessonOptions").querySelectorAll("button").forEach(function(b){
      b.addEventListener("click",function(){
        if(answered) return;
        answered = true;
        var chosen = Number(b.getAttribute("data-answer"));
        $("lessonOptions").querySelectorAll("button").forEach(function(x){x.disabled=true;});
        b.classList.add(chosen===l.c?"correct":"incorrect");
        if(chosen!==l.c) $("lessonOptions").querySelectorAll("button")[l.c].classList.add("correct");
        $("lessonFeedback").innerHTML = '<div class="callout '+(chosen===l.c?'lesson-good':'lesson-review')+'"><b>'+(chosen===l.c?'Correct!':'Let us understand the answer.')+'</b><p>'+esc(l.why)+'</p></div>';
      });
    });
    $("lessonPrev").disabled = lessonIndex===0;
    $("lessonNext").textContent = lessonIndex===lessons.length-1 ? "Restart course" : "Next lesson";
    answered = false;
  }
  window.moveLesson = function(step){
    if(lessonIndex===lessons.length-1 && step>0) lessonIndex=0;
    else lessonIndex=Math.max(0,Math.min(lessons.length-1,lessonIndex+step));
    renderLesson();
  };
  window.runFLSM = function(){
    var error=$("flsmError"), out=$("flsmResult"); error.textContent=""; out.innerHTML="";
    try{
      var parent=IPV4.parseCIDR($("flsmParent").value);
      var wanted=Number($("flsmCount").value);
      if(!Number.isInteger(wanted)||wanted<1) throw new Error("Enter a whole number of subnets greater than zero.");
      if(wanted>4096) throw new Error("For readability, generate no more than 4096 subnets at once.");
      var borrowed=Math.ceil(Math.log(wanted)/Math.LN2);
      var prefix=parent.prefix+borrowed;
      if(prefix>32) throw new Error("The parent network is too small to create that many distinct subnets.");
      var result=SUBNET.subnetRows($("flsmParent").value,prefix);
      var total=IPV4.totalCount(prefix), usable=IPV4.hostCount(prefix);
      var maskOctets=IPV4.intToIp(IPV4.cidrToMask(prefix)).split(".").map(Number);
      var interestingIndex=maskOctets.findIndex(function(v){return v!==255;});
      var blockSize=interestingIndex<0?1:256-maskOctets[interestingIndex];
      var extra=result.count-wanted;
      var rows=result.rows.slice(0,wanted);
      var table='<div class="table-wrap"><table><thead><tr><th>#</th><th>Network</th><th>First host</th><th>Last host</th><th>Broadcast</th><th>Usable hosts</th></tr></thead><tbody>'+
        rows.map(function(r){return '<tr><td>'+r.id+'</td><td>'+r.network+'/'+prefix+'</td><td>'+r.first+'</td><td>'+r.last+'</td><td>'+r.broadcast+'</td><td>'+r.usable+'</td></tr>';}).join("")+'</tbody></table></div>';
      var oldPrefix=parent.prefix;
      var explanation='<div class="card" style="margin-top:16px"><h3>How NetCalc got this answer</h3><ol><li>Your parent network is <b>'+esc(IPV4.intToIp(parent.network))+'/'+oldPrefix+'</b>.</li><li>You requested <b>'+wanted+'</b> equal subnets.</li><li>Borrowed bits = ceiling(log₂('+wanted+')) = <b>'+borrowed+'</b>.</li><li>New prefix = '+oldPrefix+' + '+borrowed+' = <b>/'+prefix+'</b>.</li><li>Number of subnets available = 2<sup>'+borrowed+'</sup> = <b>'+result.count+'</b>.</li><li>Host bits left = 32 - '+prefix+' = <b>'+(32-prefix)+'</b>.</li><li>Addresses per subnet = 2<sup>'+(32-prefix)+'</sup> = <b>'+total+'</b>; normal usable hosts = <b>'+usable+'</b>.</li><li>Block size in the changing octet (octet '+(interestingIndex+1)+') = 256 - '+maskOctets[interestingIndex]+' = <b>'+blockSize+'</b>. This is the jump between subnet network addresses in that octet.</li></ol>'+(extra?'<p><b>Note:</b> '+extra+' extra subnet(s) are mathematically available; the table shows the '+wanted+' you requested.</p>':'')+'</div>';
      out.innerHTML='<div class="summary">'+RENDER.metric("New prefix","/"+prefix,{copyable:false})+RENDER.metric("Borrowed bits",borrowed,{copyable:false})+RENDER.metric("Subnets available",result.count,{copyable:false})+RENDER.metric("Usable hosts / subnet",usable,{copyable:false})+RENDER.metric("Addresses / subnet",total,{copyable:false})+'</div>'+explanation+table;
    }catch(e){error.textContent=e.message;}
  };
  window.convertIPv4 = function(){
    var error=$("convertError"), out=$("convertResult"); error.textContent=""; out.innerHTML="";
    try{
      var ip=$("convertIP").value.trim(), n=IPV4.ipToInt(ip);
      var oct=ip.split(".").map(Number), bins=oct.map(function(x){return x.toString(2).padStart(8,"0");});
      var hexOct=oct.map(function(x){return x.toString(16).toUpperCase().padStart(2,"0");});
      var hex="0x"+hexOct.join("");
      var decimal=String(n);
      var bitRows=oct.map(function(x,i){return '<tr><td>Octet '+(i+1)+'</td><td>'+x+'</td><td>'+bins[i]+'</td><td>0x'+hexOct[i]+'</td><td>'+x+' = '+bins[i].split("").map(function(b,j){return b==="1"?[128,64,32,16,8,4,2,1][j]:0;}).filter(Boolean).join(" + ")+'</td></tr>';}).join("");
      out.innerHTML='<div class="summary">'+RENDER.metric("Dotted decimal",ip,{copyable:false})+RENDER.metric("32-bit binary",bins.join("."),{copyable:false})+RENDER.metric("Hexadecimal",hex,{copyable:false})+RENDER.metric("Unsigned 32-bit decimal",decimal,{copyable:false})+'</div><div class="card" style="margin-top:16px"><h3>Breakdown by octet</h3><div class="table-wrap"><table><thead><tr><th>Part</th><th>Decimal</th><th>Binary</th><th>Hex</th><th>How the decimal is made</th></tr></thead><tbody>'+bitRows+'</tbody></table></div><div class="callout"><b>Why this works:</b> each octet is converted separately. The four 8-bit groups are then joined to form the full 32-bit address. The hexadecimal value uses two hex digits per octet.</div></div>';
    }catch(e){error.textContent=e.message;}
  };
  window.convertOctet = function(){
    var out=$("octetResult"), n=Number($("octetInput").value);
    out.innerHTML="";
    if(!Number.isInteger(n)||n<0||n>255){out.innerHTML='<p class="error">Enter a whole number from 0 to 255.</p>';return;}
    var vals=[128,64,32,16,8,4,2,1], bits=vals.map(function(v){return n>=v?(n-=v,1):0;});
    out.innerHTML='<div class="lesson-example"><div class="bit-values">'+vals.map(function(v){return '<span>'+v+'</span>';}).join("")+'</div><div class="bit-values active-bits">'+bits.map(function(v){return '<span>'+v+'</span>';}).join("")+'</div><p><b>Binary result:</b> '+bits.join("")+'</p><p><b>Calculation:</b> '+vals.filter(function(v,i){return bits[i]===1;}).join(" + ")+' = '+Number($("octetInput").value)+'</p></div>';
  };
  document.addEventListener("DOMContentLoaded",function(){renderLesson();});
})();
