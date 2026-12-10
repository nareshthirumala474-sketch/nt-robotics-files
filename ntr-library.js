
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

  var DBASE = CFG.dataBaseUrl || PDF_BASE;
  function thumbImg(p){return '<img src="'+DBASE+(p.th?'th-'+p.slug+'.jpg':'t-'+p.slug+'.svg')+'" alt="" loading="lazy" decoding="async" width="400" height="225">'}
  var pending={};
  function loadFull(p,cb){
    if(p._full){cb&&cb();return}
    if(pending[p.slug]){if(cb)pending[p.slug].push(cb);return}
    pending[p.slug]=cb?[cb]:[];
    var s=document.createElement('script');s.src=DBASE+'p-'+p.slug+'.js';s.async=true;
    s.onload=function(){var f=(window.NTR_P||{})[p.slug];if(f){for(var k in f)p[k]=f[k];p._full=1}var q=pending[p.slug];delete pending[p.slug];q.forEach(function(fn){fn()})};
    s.onerror=function(){delete pending[p.slug];view.innerHTML='<div class="wrap" style="padding:60px 0;text-align:center;color:var(--mut)">Could not load this project. Please check your connection and refresh.</div>'};
    document.head.appendChild(s);
  }
  function openProject(p){
    if(p._full){renderProject(p);return}
    view.innerHTML='<div class="wrap" style="padding:80px 0;text-align:center"><div class="ntr-spin"></div><p style="color:var(--mut);margin-top:16px">Loading '+h(p.title)+'…</p></div>';
    loadFull(p,function(){if(location.hash.indexOf(p.slug)>-1)renderProject(p)});
  }
  function renderLibrary(){
    var CATS=D.cats, R=D.roadmap, built=P.length, total=R.length;
    var bySlug={}; P.forEach(function(p){bySlug[p.num]=p});
    var state={cat:'all',lvl:'All',show:'built',q:''};
    function catCount(id){var b=P.filter(function(p){return p.cat===id}).length,t=R.filter(function(r){return r.cat===id&&!r.built}).length;return [b,b+t]}
    var pct=Math.round(built/(built+R.filter(function(r){return !r.built}).length)*100);
    view.innerHTML=
    '<section class="v2hero wrap"><span class="kick">NT-ROBOTICS · Arduino UNO</span>'+
    '<h1>Arduino UNO <em>Projects</em> Library</h1>'+
    '<p>Complete, original projects — wiring diagrams, tested Arduino code and printable PDF reports. From your first LED to science-exhibition models.</p>'+
    '<div class="kpis"><div class="kpi"><b>'+built+'</b><span>Projects ready</span></div><div class="kpi"><b>3</b><span>Skill levels</span></div><div class="kpi"><b>'+CATS.length+'</b><span>Categories</span></div><div class="kpi"><b>Free</b><span>PDF + Code</span></div></div>'+
    '<div class="prog"><div class="bar"><i style="width:'+pct+'%"></i></div><small><span>Library progress</span><span>'+pct+'% built</span></small></div></section>'+
    '<section class="wrap" id="projects"><div class="cats" id="ntr-cats">'+
      '<button class="cat on" data-c="all"><span class="ci"><svg viewBox="0 0 24 24"><rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/></svg></span><b>All Categories</b><small>Every project in the library.</small><em>'+built+' ready</em></button>'+
      CATS.map(function(c){var n=catCount(c.id);return '<button class="cat" data-c="'+c.id+'"><span class="ci"><svg viewBox="0 0 24 24">'+c.svg+'</svg></span><b>'+h(c.name)+'</b><small>'+h(c.desc)+'</small><div class="bar"><i style="width:'+Math.round(n[0]/Math.max(1,n[1])*100)+'%"></i></div><em>'+n[0]+' / '+n[1]+' ready</em></button>'}).join('')+
    '</div><div class="tools2"><input id="ntr-q" type="search" placeholder="Search projects or components — e.g. servo, ultrasonic, LCD" aria-label="Search projects">'+
      '<div class="seg" id="ntr-lvl">'+['All','Beginner','Intermediate','Advanced'].map(function(l,i){return '<button data-l="'+l+'"'+(i?'':' class="on"')+'>'+l+'</button>'}).join('')+'</div>'+
      '<div class="seg" id="ntr-show"><button data-s="built" class="on">Ready</button><button data-s="all">Full roadmap</button></div></div>'+
    '<div class="gh"><h2 id="ntr-title">All projects</h2><span id="ntr-count"></span></div>'+
    '<div class="grid" id="ntr-grid">'+P.map(function(p,i){return(
      '<article class="card" style="animation-delay:'+(i%12*50)+'ms" data-cat="'+p.cat+'" data-level="'+p.level+'" data-text="'+h((p.title+' '+p.short+' '+p.components.map(function(c){return C[c[0]][0]}).join(' ')).toLowerCase())+'">'+
      '<a class="thumb" href="#/project/'+p.slug+'" aria-label="'+h(p.title)+'">'+thumbImg(p)+'</a><div class="body">'+
      '<div class="meta"><span class="num">P'+String(p.num).padStart(2,'0')+'</span><span class="badge b-'+p.level+'">'+p.level+'</span><span class="num">⏱ '+p.time+'</span></div>'+
      '<h3>'+h(p.title)+'</h3><p>'+h(p.short)+'</p><div class="chips">'+chips(p)+'</div>'+
      '<div class="actions"><a class="btn btn-p" href="#/project/'+p.slug+'">View Project</a><a class="btn btn-o" href="'+pdfUrl(p)+'" target="_blank" rel="noopener" download>⬇ PDF</a></div></div></article>')}).join('')+'</div>'+
    '<div class="soongrid" id="ntr-soon">'+R.filter(function(r){return !r.built}).map(function(r){var c=CATS.filter(function(x){return x.id===r.cat})[0];
      return '<div class="soon" data-cat="'+r.cat+'" data-text="'+h(r.title.toLowerCase())+'"><span class="sn">#'+r.n+'</span><span><b>'+h(r.title)+'</b><small>'+h(c.name)+' · coming soon</small></span></div>'}).join('')+'</div>'+
    '<div class="empty" id="ntr-empty">No projects match your search.</div></section>'+
    '<section class="wrap" id="components"><div class="gh" style="margin-top:44px"><h2>Component Gallery</h2><span>Real photographs are marked</span></div><div class="gal">'+Object.keys(C).filter(function(k){return P.some(function(p){return p.components.some(function(c){return c[0]===k})})}).map(compCard).join('')+'</div></section>'+
    '<section class="wrap" id="about"><div class="about"><div><span class="kick">About</span><h2 style="margin-top:12px">NT-ROBOTICS</h2><p style="color:var(--mut)">An embedded-systems and robotics learning platform founded by <b style="color:#fff">'+h(D.author)+'</b> in Gadwal, Telangana, India. Every project here is original — written, wired and documented for students, makers and science exhibitions.</p></div>'+
    '<div><ul><li>Step-by-step project guides</li><li>Arduino C++ code (.ino) with explanations</li><li>Connection tables &amp; wiring diagrams</li><li>Printable A4 PDF project reports</li><li>Science-exhibition ready</li></ul></div></div></section>';
    var q=document.getElementById('ntr-q');
    function apply(){
      var t=state.q, n=0, s=0;
      app.querySelectorAll('#ntr-grid .card').forEach(function(c){var ok=(state.cat==='all'||c.dataset.cat===state.cat)&&(state.lvl==='All'||c.dataset.level===state.lvl)&&c.dataset.text.indexOf(t)>-1;c.style.display=ok?'':'none';if(ok)n++});
      app.querySelectorAll('#ntr-soon .soon').forEach(function(c){var ok=state.show==='all'&&state.lvl==='All'&&(state.cat==='all'||c.dataset.cat===state.cat)&&c.dataset.text.indexOf(t)>-1;c.style.display=ok?'':'none';if(ok)s++});
      var cn=state.cat==='all'?'All projects':CATS.filter(function(x){return x.id===state.cat})[0].name;
      document.getElementById('ntr-title').textContent=cn;
      document.getElementById('ntr-count').textContent=n+' ready'+(state.show==='all'?' · '+s+' coming soon':'');
      document.getElementById('ntr-soon').style.display=s?'':'none';
      document.getElementById('ntr-empty').style.display=(n+s)?'none':'block';
    }
    q.addEventListener('input',function(){state.q=q.value.trim().toLowerCase();apply()});
    function seg(id,key,attr){app.querySelectorAll('#'+id+' button').forEach(function(b){b.addEventListener('click',function(){app.querySelectorAll('#'+id+' button').forEach(function(x){x.classList.remove('on')});b.classList.add('on');state[key]=b.dataset[attr];apply()})})}
    seg('ntr-lvl','lvl','l'); seg('ntr-show','show','s');
    app.querySelectorAll('.cat').forEach(function(b){b.addEventListener('click',function(){app.querySelectorAll('.cat').forEach(function(x){x.classList.remove('on')});b.classList.add('on');state.cat=b.dataset.c;apply()})});
    apply();
    app.querySelectorAll('#ntr-grid .card').forEach(function(c){var slug=c.querySelector('.thumb').getAttribute('href').split('/').pop();var p=P.filter(function(x){return x.slug===slug})[0];
      var go=function(){if(p)loadFull(p)};c.addEventListener('mouseenter',go,{once:true});c.addEventListener('touchstart',go,{once:true,passive:true})});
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
      '<div class="thumb">'+thumbImg(p)+'</div></header>'+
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
    if(p){openProject(p)}else{renderLibrary();var k=location.hash.replace('#/','');var el=k&&document.getElementById(k);app.querySelector('.nav .links a[data-r="'+(k||'home')+'"]')&&app.querySelector('.nav .links a[data-r="'+(k||'home')+'"]').classList.add('on');if(el){el.scrollIntoView({behavior:'smooth'});return}}
    app.scrollIntoView({block:'start'});window.scrollTo(0,app.getBoundingClientRect().top+window.pageYOffset-0);
  }
  window.addEventListener('hashchange',route);route();
})();
