/* F2D Studio: shared behaviour for every page. Each block runs only if its elements exist. */
(function(){
  "use strict";
  function $(s,r){return (r||document).querySelector(s)}
  function $$(s,r){return [].slice.call((r||document).querySelectorAll(s))}
  var root=document.documentElement;
  var reduce=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function store(k,v){try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}}

  /* ---------- nav, theme ---------- */
  function closeMenus(){
    var nl=$("#nav-links"),b=$("#burger"),dm=$("#docs-menu"),mt=$("#menu-toggle");
    nl.classList.remove("open");b.setAttribute("aria-expanded","false");b.setAttribute("aria-label","Open menu");
    if(dm&&mt){dm.classList.remove("open");mt.setAttribute("aria-expanded","false")}
  }
  $("#burger").addEventListener("click",function(){
    var nl=$("#nav-links"),o=!nl.classList.contains("open");
    nl.classList.toggle("open",o);this.setAttribute("aria-expanded",o);this.setAttribute("aria-label",o?"Close menu":"Open menu");
  });
  document.addEventListener("keydown",function(e){if(e.key==="Escape")closeMenus()});
  window.addEventListener("resize",function(){if(window.innerWidth>860)closeMenus()});
  var mq=window.matchMedia("(prefers-color-scheme: dark)");
  function isDark(){var t=root.getAttribute("data-theme");return t?t==="dark":mq.matches}
  $("#theme").addEventListener("click",function(){var t=isDark()?"light":"dark";root.setAttribute("data-theme",t);store("f2d-theme",t)});

  /* ---------- copy buttons ---------- */
  function copyText(t,btn){
    var done=function(){var o=btn.getAttribute("data-t")||btn.textContent;btn.setAttribute("data-t",o);btn.textContent="Copied";setTimeout(function(){btn.textContent=o},1600)};
    if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(t).then(done,done)}
    else{var ta=document.createElement("textarea");ta.value=t;ta.style.position="fixed";ta.style.opacity="0";document.body.appendChild(ta);ta.select();try{document.execCommand("copy")}catch(e){}ta.remove();done()}
  }
  $$("pre").forEach(function(pre){
    if(pre.closest(".mapper"))return;
    var w=document.createElement("div");w.className="codewrap";pre.parentNode.insertBefore(w,pre);w.appendChild(pre);
    var b=document.createElement("button");b.type="button";b.className="btn ghost copy";b.textContent="Copy";b.setAttribute("aria-label","Copy code");
    b.addEventListener("click",function(){copyText(pre.innerText.trim(),b)});w.appendChild(b);
  });
  document.addEventListener("click",function(e){var b=e.target.closest("[data-copy]");if(b)copyText($(b.getAttribute("data-copy")).textContent.trim(),b)});

  /* ---------- home: clone box, demo, checklist, joint mapper ---------- */
  if($("#clone-cmd")){
    var CL={https:"git clone https://github.com/sam-airobotics/F2D-Studio.git",ssh:"git clone git@github.com:sam-airobotics/F2D-Studio.git"};
    function setProto(p){
      $$(".seg button").forEach(function(b){b.setAttribute("aria-pressed",b.getAttribute("data-proto")===p)});
      $("#clone-cmd").textContent=CL[p];store("f2d-proto",p);
    }
    $$(".seg button").forEach(function(b){b.addEventListener("click",function(){setProto(b.getAttribute("data-proto"))})});
    if(store("f2d-proto")==="ssh")setProto("ssh");
  }
  if($("#demo")){
    var demo=$("#demo"),logEl=$("#log"),runBtn=$("#run"),steps=$$("[data-step]",demo),timer=[];
    var LINES=[[0,"Reading the assembly."],[0,"6 links, 5 joints found (sample)."],[1,"Mapping joint types and axes."],[2,"Writing the description package."],[2,'colcon build: <span class="ok">passed</span>'],[3,"Spawning the robot in Gazebo."],[3,'Gazebo spawn: <span class="ok">passed</span>'],[3,'Joints move when commanded: <span class="ok">passed</span>']];
    function mark(n){steps.forEach(function(s,i){s.classList.toggle("done",i<n);s.classList.toggle("active",i===n)})}
    runBtn.addEventListener("click",function(){
      timer.forEach(clearTimeout);timer=[];
      demo.classList.remove("moving");mark(0);runBtn.disabled=true;runBtn.textContent="Running…";
      logEl.innerHTML='<div class="u">&gt; Export my_robot from Fusion 360</div>';
      LINES.forEach(function(l,i){
        timer.push(setTimeout(function(){
          mark(l[0]);var d=document.createElement("div");d.innerHTML=l[1];logEl.appendChild(d);
          if(i===LINES.length-1){mark(4);demo.classList.add("moving");runBtn.disabled=false;runBtn.textContent="Run again"}
        },reduce?0:(i+1)*600));
      });
    });
    var boxes=$$(".tick input"),prog=$("#prog");
    function updProg(){var n=0;boxes.forEach(function(b){if(b.checked)n++});prog.textContent=n===3?"All 3 ready. You can export.":n+" of 3 ready"}
    boxes.forEach(function(b){b.addEventListener("change",updProg)});updProg();
    var J={
      rigid:["fixed","Rigid joints hold two parts together, so no motion is exported.",'<joint name="mount" type="fixed">\n  <parent link="base_link"/>\n  <child link="plate"/>\n</joint>'],
      revolute:["revolute","A turning joint. URDF also needs a motion range (limit), so check lower, upper, effort and velocity.",'<joint name="shoulder" type="revolute">\n  <parent link="base_link"/>\n  <child link="upper_arm"/>\n  <axis xyz="0 0 1"/>\n  <limit lower="-1.57" upper="1.57" effort="10" velocity="1.0"/>\n</joint>'],
      slider:["prismatic","A sliding joint. URDF needs a travel range in metres.",'<joint name="lift" type="prismatic">\n  <parent link="base_link"/>\n  <child link="carriage"/>\n  <axis xyz="0 0 1"/>\n  <limit lower="0" upper="0.2" effort="50" velocity="0.1"/>\n</joint>']};
    function showJ(){var j=J[$("#jt").value];$("#jnote").textContent="Becomes a "+j[0]+" joint. "+j[1]+" Values here are examples.";$("#jout").textContent=j[2]}
    $("#jt").addEventListener("change",showJ);showJ();
  }

  /* ---------- docs: one section at a time, chosen by the URL hash ---------- */
  if($("#docs-menu")){
    var DOCS=$$(".menu a[data-doc]").map(function(a){return a.getAttribute("data-doc")});
    var lastDoc="",first=true;
    function buildToc(sec){
      var toc=$("#toc"),hs=$$("h2",sec);toc.innerHTML="";
      if(!hs.length)return;
      var b=document.createElement("b");b.textContent="On this page";toc.appendChild(b);
      hs.forEach(function(h){
        var a=document.createElement("a");a.href="#";a.textContent=h.textContent;
        a.addEventListener("click",function(e){e.preventDefault();h.scrollIntoView({behavior:reduce?"auto":"smooth",block:"start"})});
        toc.appendChild(a);
      });
    }
    function buildPager(doc){
      var p=$("#pager"),i=DOCS.indexOf(doc);p.innerHTML="";
      function link(id,txt){
        var a=document.createElement("a");a.className="btn ghost";a.href="#"+id;
        a.textContent=txt+$('.menu a[data-doc="'+id+'"]').textContent;return a;
      }
      if(i>0)p.appendChild(link(DOCS[i-1],"Previous: "));else p.appendChild(document.createElement("span"));
      if(i<DOCS.length-1)p.appendChild(link(DOCS[i+1],"Next: "));
    }
    function route(){
      var doc=location.hash.slice(1);if(doc.indexOf("docs-")===0)doc=doc.slice(5);
      if(DOCS.indexOf(doc)<0)doc="intro";
      $$(".docs main>section").forEach(function(s){s.hidden=s.id!=="doc-"+doc});
      $$(".menu a[data-doc]").forEach(function(a){var on=a.getAttribute("data-doc")===doc;a.classList.toggle("on",on);if(on)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current")});
      var sec=$("#doc-"+doc);
      document.title=sec.getAttribute("data-label")+" | F2D Studio Docs";
      $("#menu-label").textContent=sec.getAttribute("data-label");
      buildToc(sec);buildPager(doc);closeMenus();
      if(doc!==lastDoc){
        window.scrollTo(0,0);
        if(!first){var h=$("h1",sec);h.setAttribute("tabindex","-1");h.focus({preventScroll:true})}
      }
      first=false;lastDoc=doc;
    }
    $("#menu-toggle").addEventListener("click",function(){
      var dm=$("#docs-menu"),o=!dm.classList.contains("open");dm.classList.toggle("open",o);this.setAttribute("aria-expanded",o);
    });
    $("#dsearch").addEventListener("input",function(){
      var q=this.value.trim().toLowerCase(),any=false,grp=null,gv=false;
      $$("#docs-menu > b, #docs-menu > a").forEach(function(n){
        if(n.tagName==="B"){if(grp)grp.hidden=!gv&&!!q;grp=n;gv=false}
        else{var m=!q||n.textContent.toLowerCase().indexOf(q)>-1;n.hidden=!m;if(m){gv=true;any=true}}
      });
      if(grp)grp.hidden=!gv&&!!q;
      $("#dnone").hidden=any||!q;
    });
    window.addEventListener("hashchange",route);route();
  }

  /* ---------- contact: opens a prefilled GitHub issue ---------- */
  if($("#send")){
    $("#send").addEventListener("click",function(){
      var s=$("#status"),msg=$("#msg").value.trim();
      if(!msg){s.textContent="Please write a message first.";$("#msg").focus();return}
      var topic=$("#topic").value,name=$("#name").value.trim(),env=$("#env").value.trim();
      var body=msg+"\n\n---\n"+(name?"From: "+name+"\n":"")+(env?"Setup: "+env+"\n":"");
      var url="https://github.com/sam-airobotics/F2D-Studio/issues/new?title="+encodeURIComponent("["+topic+"] "+msg.slice(0,60))+"&body="+encodeURIComponent(body);
      window.open(url,"_blank","noopener");
      s.textContent="Opened a prefilled issue on GitHub. Review it there and submit.";
    });
  }
})();
