
/* NT-ROBOTICS Arduino UNO Projects Library – vanilla JS, hash routing (works inside a Blogger page) */
(function(){
  var CFG = window.NTR_CONFIG || {};
  var PDF_BASE = CFG.pdfBaseUrl || 'pdf/';            // where the six PDFs are hosted
  var D = window.NTR_DATA, P = D.projects, C = D.components;
  var app = document.getElementById('ntr-app');
  var view = document.getElementById('ntr-view');
  function h(s){return String(s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  function pdfUrl(p){return (CFG.pdfUrls && CFG.pdfUrls[p.num]) || (PDF_BASE + p.pdf)}
  function toast(m){var t=app.querySelector('.toast');t.textContent=m;t.classList.add('show');setTimeout(function(){t.classList.remove('show')},1800)}
  function hl(code){
    var s=h(code);
    s=s.replace(/(\/\*[\s\S]*?\*\/|\/\/[^\n]*)|(&quot;[^&\n]*?&quot;)|(#include|\b(?:const|int|bool|void|unsigned|long|char|struct|return|if|else|for|while|true|false)\b)|(\b(?:setup|loop|pinMode|digitalWrite|digitalRead|analogRead|delay|millis|abs|constrain|attach|write|begin|println|print)\b)|(\b(?:HIGH|LOW|OUTPUT|INPUT|LED_BUILTIN|A0|A1)\b)/g,
      function(m,c,st,k,f,d){if(c)return'<span class="c">'+c+'</span>';if(st)return'<span class="s">'+st+'</span>';if(k)return'<span class="k">'+k+'</span>';if(f)return'<span class="f">'+f+'</span>';return'<span class="d">'+d+'</span>'});
    return s;
  }
  function compCard(id){var ph=D.compPhotos&&D.compPhotos[id];
    return '<figure class="gcard">'+(ph?'<div class="gimg"><img src="'+ph.src+'" alt="'+h(ph.alt)+'" loading="lazy" width="640" height="480"></div><span class="lbl ph">'+(ph.rep?'Representative photo':'Photograph')+'</span>'
      :'<div class="gimg ill" role="img" aria-label="Illustration of '+h(C[id][0])+'">'+D.icons[id]+'</div><span class="lbl il">Illustration</span>')+'<figcaption>'+h(C[id][0])+'</figcaption></figure>'}
  function chips(p){return p.components.map(function(c){return'<span>'+h(C[c[0]][0].split(' (')[0])+(c[1]>1?' ×'+c[1]:'')+'</span>'}).join('')}

  /* ---------- library page ---------- */
  function renderLibrary(){
    var lv = ['All'].concat(D.levels);
    view.innerHTML =
    '<section class="hero wrap"><span class="eyebrow">NT-ROBOTICS • ARDUINO UNO</span><h1>ARDUINO UNO PROJECTS LIBRARY</h1>'+
    '<p>From Basic LED Experiments to Real-World Embedded Systems Projects</p>'+
    '<div class="stats"><div class="stat"><b id="ntr-count">'+P.length+'</b>Projects</div><div class="stat"><b>'+P.length+'</b>PDF Reports</div><div class="stat"><b>100%</b>Free &amp; Open</div></div></section>'+
    '<section class="wrap" id="projects"><div class="tools"><input id="ntr-q" type="search" placeholder="Search projects, components…" aria-label="Search projects">'+
    '<div class="filters">'+lv.map(function(l,i){return'<button class="fbtn'+(i?'':' on')+'" data-l="'+l+'">'+l+'</button>'}).join('')+'</div></div>'+
    '<div class="grid" id="ntr-grid">'+P.map(function(p,i){return(
      '<article class="card" style="animation-delay:'+(i*70)+'ms" data-level="'+p.level+'" data-text="'+h((p.title+' '+p.short+' '+p.components.map(function(c){return C[c[0]][0]}).join(' ')).toLowerCase())+'">'+
      '<a class="thumb" href="#/project/'+p.slug+'" aria-label="'+h(p.title)+'">'+p.thumb+'</a><div class="body">'+
      '<div class="meta"><span class="num">PROJECT '+String(p.num).padStart(2,'0')+'</span><span class="badge b-'+p.level+'">'+p.level+'</span><span class="num">⏱ '+p.time+'</span></div>'+
      '<h3>'+h(p.title)+'</h3><p>'+h(p.short)+'</p><div class="chips">'+chips(p)+'</div>'+
      '<div class="actions"><a class="btn btn-p" href="#/project/'+p.slug+'">View Project</a><a class="btn btn-o" href="'+pdfUrl(p)+'" target="_blank" rel="noopener" download>⬇ PDF</a></div></div></article>')}).join('')+
    '</div><div class="empty" id="ntr-empty">No projects match your search.</div></section>'+
    '<section class="wrap" id="components"><h2 style="font-size:26px;margin-top:20px">Component Gallery</h2><p style="color:var(--mut);margin-top:-6px">Every part used across the six projects. Real photographs are marked <b style="color:#86efac">Photograph</b>; parts still awaiting photos are clearly marked <b style="color:#fdba74">Illustration</b>.</p><div class="gal">'+Object.keys(C).map(compCard).join('')+'</div></section>'+
    '<section class="wrap" id="about"><div class="about"><div><h2>About NT-ROBOTICS</h2><p style="color:var(--mut)">NT-ROBOTICS is an embedded systems and robotics learning platform founded by <b style="color:#fff">'+h(D.author)+'</b>. We create practical, exhibition-ready projects with verified circuits, complete code and professional documentation – so students, teachers and makers can <b style="color:#fff">Learn. Build. Innovate.</b></p></div>'+
    '<div><ul><li>Step-by-step project guides</li><li>Tested Arduino C++ code (.ino)</li><li>Wiring tables &amp; circuit diagrams</li><li>Printable PDF project reports</li><li>Science-exhibition ready</li></ul></div></div></section>';
    var q=document.getElementById('ntr-q'), lvl='All';
    function apply(){var t=q.value.trim().toLowerCase(),n=0;
      app.querySelectorAll('.card').forEach(function(c){var ok=(lvl==='All'||c.dataset.level===lvl)&&c.dataset.text.indexOf(t)>-1;c.style.display=ok?'':'none';if(ok)n++});
      document.getElementById('ntr-count').textContent=n;document.getElementById('ntr-empty').style.display=n?'none':'block'}
    q.addEventListener('input',apply);
    app.querySelectorAll('.fbtn').forEach(function(b){b.addEventListener('click',function(){app.querySelectorAll('.fbtn').forEach(function(x){x.classList.remove('on')});b.classList.add('on');lvl=b.dataset.l;apply()})});
  }

  /* ---------- project page ---------- */
  var SECS=[['intro','Introduction'],['objective','Project Objective'],['principle','Working Principle'],['components','Required Components'],['images','Component Images'],['specs','Component Specifications'],['table','Circuit Connection Table'],['hardware','Hardware Connection Image'],['code','Complete Arduino Code'],['explain','Code Explanation'],['output','Expected Output'],['trouble','Troubleshooting'],['apps','Real-Life Applications'],['report','Project Documentation']];
  function list(a,tag){return'<'+(tag||'ul')+'>'+a.map(function(x){return'<li>'+h(x)+'</li>'}).join('')+'</'+(tag||'ul')+'>'}
  function sec(id,i,body){return'<section class="sec" id="s-'+id+'"><h2><span class="n">'+String(i+3).padStart(2,'0')+'</span>'+SECS[i][1]+'</h2>'+body+'</section>'}
  function renderProject(p){
    var i=P.indexOf(p), prev=P[i-1], next=P[i+1];
    var comps=p.components.map(function(c){return C[c[0]]});
    var rep=[['Abstract','<p>'+h(p.abstract)+'</p>'],['Introduction','<p>'+h(p.intro)+'</p>'],['Problem Statement','<p>'+h(p.problem)+'</p>'],['Objectives',list(p.objectives)],
      ['Components Required',list(p.components.map(function(c){return C[c[0]][0]+' × '+c[1]}))],['Hardware Description','<p>'+h(p.hardware)+'</p>'],
      ['Circuit Connections','<p>See the Circuit Connection Table and wiring diagram above.</p>'],['Working Principle',list(p.principle)],
      ['Algorithm / Flowchart',list(p.algorithm,'ol')+'<div class="flow" style="margin-top:12px">'+p.flow+'</div>'],['Arduino Program','<p>See “Complete Arduino Code” above – download <b>'+h(p.ino)+'</b>.</p>'],
      ['Results and Observations','<p>'+h(p.results)+'</p>'],['Applications',list(p.applications)],['Advantages',list(p.advantages)],['Limitations',list(p.limitations)],
      ['Future Scope',list(p.future)],['Conclusion','<p>'+h(p.conclusion)+'</p>'],['References',list(p.refs.concat(D.refs),'ol')]];
    var b=[];
    b.push(sec('intro',0,'<p>'+h(p.intro)+'</p>'));
    b.push(sec('objective',1,'<p>'+h(p.objective)+'</p>'));
    b.push(sec('principle',2,list(p.principle)));
    b.push(sec('components',3,'<div class="tablewrap"><table class="t"><tr><th>#</th><th>Component</th><th>Qty</th></tr>'+p.components.map(function(c,k){return'<tr><td>'+(k+1)+'</td><td>'+h(C[c[0]][0])+'</td><td>'+c[1]+'</td></tr>'}).join('')+'</table></div>'));
    b.push(sec('images',4,'<div class="gal">'+p.components.map(function(c){return compCard(c[0])}).join('')+'</div>'));
    b.push(sec('specs',5,'<div class="tablewrap"><table class="t"><tr><th>Component</th><th>Specification</th></tr>'+comps.map(function(c){return'<tr><td><b>'+h(c[0])+'</b></td><td>'+h(c[1])+'</td></tr>'}).join('')+'</table></div>'));
    b.push(sec('table',6,'<div class="tablewrap"><table class="t"><tr><th>Component</th><th>Component Pin</th><th>Arduino UNO Pin</th></tr>'+p.connections.map(function(r){return'<tr><td>'+h(r[0])+'</td><td>'+h(r[1])+'</td><td><b>'+h(r[2])+'</b></td></tr>'}).join('')+'</table></div><div class="note">'+h(p.circuit_note)+'</div>'));
    b.push(sec('hardware',7,'<span class="tag">ILLUSTRATION – WIRING DIAGRAM (NOT A PHOTOGRAPH)</span><div class="diagram">'+p.wiring+'</div>'+
      '<div class="note">Every connection in this diagram matches the connection table and the pin definitions in the code. Replace or supplement with a real photograph of your build when available – label it “Actual hardware photograph”.</div>'+
      (D.photos&&D.photos[p.num]?'<div style="margin-top:14px"><span class="tag" style="background:#14532d;color:#bbf7d0">ACTUAL HARDWARE PHOTOGRAPH</span><img src="'+D.photos[p.num]+'" alt="Actual hardware of '+h(p.title)+'" style="width:100%;border-radius:12px"></div>':'')));
    b.push(sec('code',8,'<div class="codebox"><div class="codebar"><span class="fn">'+h(p.ino)+'</span><button class="btn btn-o" data-copy>📋 Copy Code</button><button class="btn btn-p" data-dl>⬇ Download .ino</button></div><pre class="code">'+hl(p.code)+'</pre></div>'+
      '<h3 style="margin-top:18px;font-size:17px">Arduino IDE upload instructions</h3>'+list(p.ide_steps,'ol')));
    b.push(sec('explain',9,'<div class="exp">'+p.code_explained.map(function(e){return'<div><code>'+h(e[0])+'</code>'+h(e[1])+'</div>'}).join('')+'</div>'));
    b.push(sec('output',10,'<p>'+h(p.output)+'</p>'));
    b.push(sec('trouble',11,'<div class="tablewrap"><table class="t"><tr><th>Problem</th><th>Possible Cause</th><th>Solution</th></tr>'+p.troubleshooting.map(function(r){return'<tr><td><b>'+h(r[0])+'</b></td><td>'+h(r[1])+'</td><td>'+h(r[2])+'</td></tr>'}).join('')+'</table></div>'));
    b.push(sec('apps',12,list(p.applications)+'<div class="note">'+h(p.reallife)+'</div>'));
    b.push(sec('report',13,'<p style="margin-top:0">Complete project report – expand any section, or download the formatted A4 PDF.</p>'+rep.map(function(r,k){return'<details class="rep"'+(k?'':' open')+'><summary>'+(k+1)+'. '+r[0]+'</summary><div>'+r[1]+'</div></details>'}).join('')+
      '<div class="actions" style="margin-top:14px"><a class="btn btn-p" href="'+pdfUrl(p)+'" target="_blank" rel="noopener" download>⬇ Download PDF Report</a></div>'));
    view.innerHTML='<div class="wrap"><div class="crumb"><a href="#/">Library</a> › Project '+String(p.num).padStart(2,'0')+'</div>'+
      '<header class="phead"><div><div class="meta" style="margin-bottom:12px"><span class="num">PROJECT '+String(p.num).padStart(2,'0')+'</span><span class="badge b-'+p.level+'">'+p.level+'</span><span class="num">⏱ '+p.time+'</span></div>'+
      '<h1>'+h(p.title)+'</h1><p style="color:var(--mut)">'+h(p.short)+'</p><div class="actions"><a class="btn btn-p" href="'+pdfUrl(p)+'" target="_blank" rel="noopener" download>⬇ Download PDF</a><button class="btn btn-o" data-dl>⬇ Download .ino</button><a class="btn btn-o" href="#/">← All Projects</a></div></div>'+
      '<div class="thumb">'+p.thumb+'</div></header>'+
      '<div class="layout"><nav class="toc"><b style="color:#fff;display:block;padding:4px 8px">On this page</b>'+SECS.map(function(s){return'<a href="javascript:void(0)" data-go="s-'+s[0]+'">'+s[1]+'</a>'}).join('')+'</nav><div>'+b.join('')+
      '<div class="pager">'+(prev?'<a class="btn btn-o" href="#/project/'+prev.slug+'">← '+h(prev.title)+'</a>':'<span></span>')+(next?'<a class="btn btn-o" href="#/project/'+next.slug+'">'+h(next.title)+' →</a>':'')+'</div></div></div></div>';
    view.querySelectorAll('[data-go]').forEach(function(a){a.addEventListener('click',function(){document.getElementById(a.dataset.go).scrollIntoView({behavior:'smooth'})})});
    view.querySelectorAll('[data-copy]').forEach(function(b){b.addEventListener('click',function(){copy(p.code)})});
    view.querySelectorAll('[data-dl]').forEach(function(b){b.addEventListener('click',function(){download(p.ino,p.code)})});
  }
  function copy(t){if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(t).then(function(){toast('Code copied!')})}else{var a=document.createElement('textarea');a.value=t;document.body.appendChild(a);a.select();document.execCommand('copy');a.remove();toast('Code copied!')}}
  function download(name,t){var u=URL.createObjectURL(new Blob([t],{type:'text/plain'}));var a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u)},500);toast(name+' downloaded')}

  function route(){
    var m=location.hash.match(/^#\/project\/([\w-]+)/), p=m&&P.filter(function(x){return x.slug===m[1]})[0];
    app.querySelectorAll('.nav .links a').forEach(function(a){a.classList.remove('on')});
    if(p){renderProject(p)}else{renderLibrary();var k=location.hash.replace('#/','');var el=k&&document.getElementById(k);app.querySelector('.nav .links a[data-r="'+(k||'home')+'"]')&&app.querySelector('.nav .links a[data-r="'+(k||'home')+'"]').classList.add('on');if(el){el.scrollIntoView({behavior:'smooth'});return}}
    app.scrollIntoView({block:'start'});window.scrollTo(0,app.getBoundingClientRect().top+window.pageYOffset-0);
  }
  window.addEventListener('hashchange',route);route();
})();
