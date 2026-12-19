(()=>{
'use strict';
const {person:me,activities,updates,service,papers,talks:registered}=window.ACADEMIC
const offline=location.protocol==='file:'
let talks=offline?registered:[]
const tutorialList=()=>activities.filter(a=>a.type==='Tutorial')
function talkFromPath(path){
 if(typeof path!=='string'||!/^\/slides\/[^/\\\u0000-\u001F]+\.pdf$/i.test(path))return null
 const filename=path.slice(8)
 const stem=filename.slice(0,-4)
 const file='slides/'+encodeURIComponent(filename)
 const exact=registered.find(t=>t.file===path.slice(1))
 if(exact)return {...exact,file}
 const name=stem.toLowerCase()
 const event=tutorialList().find(a=>a.id===name+'-tutorial'||a.id===name||a.id===name.replace(/[-_]?2026/,'')+'-tutorial')
 const label=event?.host||"Research presentation"
 const title=event?.title||stem.replace(/[_-]+/g,' ')
 const slug=Array.from(stem).map(ch=>ch.codePointAt(0).toString(36)).join('-')
 return {id:event?.id||'pdf-'+slug,title,short:event?'Rydberg receivers':'Research slides',label,file,event:event?.id,info:event?.description||'',work:[]}
}
async function readCatalog(){
 if(offline)return
 const controller=new AbortController()
 const timer=setTimeout(()=>controller.abort(),3500)
 try{
  const r=await fetch('slides/catalog.json',{cache:'no-cache',signal:controller.signal})
  if(!r.ok)return
  const manifest=await r.json()
  if(!Array.isArray(manifest.pdfs))return
  const available=[...new Set(manifest.pdfs)].map(talkFromPath).filter(Boolean)
  const position=t=>t.event==='globecom-tutorial'?-2:t.event==='pimrc-tutorial'?-1:registered.some(e=>e.id===t.id)?registered.findIndex(e=>e.id===t.id):registered.length
  talks=available.sort((a,b)=>position(a)-position(b))
 }catch{talks=[]}finally{clearTimeout(timer)}
}


const $=sel=>document.querySelector(sel), $$=sel=>Array.from(document.querySelectorAll(sel));
const main=$('main'), dlg=$('#details');
const escapeHTML=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const icons={
 arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
 ext:'<path d="M6 18 18 6M6 6h12v12"/>',
 chevron:'<path d="m6 9 6 6 6-6"/>',
 mail:'<rect x="2" y="5" width="20" height="14" rx="2"/><path d="m3 6 9 7 9-7"/>',
 profile:'<path d="m2 9 10-6 10 6-10 6L2 9ZM6 12v6c4 3 8 3 12 0v-6M22 9v8"/>',
 orcid:'<circle cx="12" cy="12" r="10"/><path d="M8 10v6m0-9v.2M11 8h2a4 4 0 0 1 0 8h-2Z"/>',
 copy:'<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 5V4a1 1 0 0 0-1-1H5a2 2 0 0 0-2 2v10a1 1 0 0 0 1 1h1"/>',
 pdf:'<path d="M6 2h8l5 5v15H5V2Zm8 0v6h5M8.5 12h7m-7 4h5"/>',
 download:'<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>',
 book:'<path d="M4 19V5c0-2 1-2 3-2h13v14H7a3 3 0 0 0-3 2c0 2 1 2 3 2h13M8 3v14"/>',
 slides:'<path d="M2 4h20M4 4v12h16V4m-8 12v5m-5 0 5-5 5 5M8 12l3-3 3 2 2-3"/>',
 cal:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18M8 14h.2m4 0h.2m4 0h.2M8 17h.2m4 0h.2"/>',
 uni:'<path d="M3 20h18M5 17V9m5 8V9m4 8V9m5 8V9M2 8l10-5 10 5Z"/>',
 quote:'<path d="M10 6H4v6h6v1c0 4-2 5-5 5M20 6h-6v6h6v1c0 4-2 5-5 5"/>',
 search:'<circle cx="10" cy="10" r="7"/><path d="m15.5 15.5 5 5"/>',
 arrowleft:'<path d="M20 12H4m6-6-6 6 6 6"/>',
}
const ico=(name,n=17)=>`<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]||''}</svg>`
const external=(href,label,cls='')=>`<a class="${cls}" href="${escapeHTML(href)}" target="_blank" rel="noopener noreferrer">${label}</a>`
const pathOf=p=>p.doi?'https://doi.org/'+p.doi:p.arxiv?'https://arxiv.org/abs/'+p.arxiv:p.scholarId?scholarURL(p.scholarId):me.scholar
const getPaper=id=>papers.find(p=>p.id===id)
const scholarURL=id=>'https://scholar.google.com/citations?view_op=view_citation&hl=en&user='+encodeURIComponent(id.split(':')[0])+'&citation_for_view='+encodeURIComponent(id)
const activitySlides=a=>talks.find(t=>t.event===a.id)?.file
const paperStatus=p=>p.status==='Journal'?'Journal article':p.status==='Conference'?'Conference paper':p.status
function paperButtons(p,showSlides=true){
 let links=[]
 if(p.scholarId)links.push(external(scholarURL(p.scholarId),`Google Scholar ${ico('ext',14)}`))
 if(p.doi)links.push(external(pathOf(p),`DOI ${ico('ext',14)}`))
 if(p.arxiv)links.push(external(`https://arxiv.org/abs/${p.arxiv}`,`arXiv ${ico('ext',14)}`))
 if(showSlides)for(const t of talks.filter(t=>t.work.includes(p.id)&&t.work.length===1)){
   links.push(external(t.file,`${ico('slides',16)} ${'Slides'} (PDF)`))
 }
 links.push(`<button data-cite="${p.id}">${ico('quote',15)} Cite</button>`)
 return `<div class="paper-links">${links.join('')}</div>`
}
const details=p=>[p.venue,p.volume&&'vol. '+p.volume,p.issue&&'no. '+p.issue,p.pages&&'pp. '+p.pages,p.article&&'Art. no. '+p.article,p.year].filter(Boolean).join(', ')
function paperRow(p){
 const by=p.authors.map(a=>a===me.name?`<strong>${escapeHTML(a)}</strong>`:escapeHTML(a)).join(', ')
 return `<article class="paper" id="paper-${p.id}">
  <div class="paper-meta"><span class="state ${p.status==='Preprint'?'pre':''}">${escapeHTML(paperStatus(p))}</span><span>${escapeHTML(p.topic)}</span></div>
  <h3>${external(pathOf(p),escapeHTML(p.title))}</h3>
  <p class="authors">${by}</p>
  <p class="venue">${escapeHTML(details(p))}${p.status==='Preprint'&&p.arxiv?' · '+p.arxiv:''}</p>
  ${paperButtons(p)}</article>`
}
function news(u){
 const event=u.event&&activities.find(k=>k.id===u.event)
 const url=event?event.url:(u.work?pathOf(getPaper(u.work)):null)
 const body=u.second?escapeHTML(u.text)+' '+external(url,u.work==='ofdm'?'OFDM':'First paper','view-link')+' · '+external(pathOf(getPaper(u.second)),u.second==='afdm'?'AFDM':'Second paper','view-link'):url?external(url,escapeHTML(u.text)):escapeHTML(u.text)
 return `<li><time>${escapeHTML(u.date)}</time><div>${body}</div></li>`
}
function talkCover(t){
 const label=t.short||'Research talk'
 const scene=t.event==='globecom-tutorial'?'macao':t.event==='pimrc-tutorial'?'singapore':t.id
 return `<a class="cover-art ${t.id}" href="${escapeHTML(t.file)}" target="_blank" rel="noopener" aria-label="Open ${escapeHTML(t.title)} (PDF)"><canvas data-scene="${escapeHTML(scene)}" aria-hidden="true"></canvas><span class="cover-kicker">${escapeHTML(t.event?t.label:me.school)}</span><strong>${escapeHTML(label)}</strong><span class="file-badge">${ico('pdf',14)} PDF · ${t.pages?t.pages+' pages': 'Slides'}</span></a>`
}
function talkBtns(t){
 if(location.protocol==="file:")return `<div class="actions">${external(t.file,`Open PDF ${ico("ext",16)}`,"action solid")}<span class="local-size">${t.pages} pages · ${(t.bytes/1e6).toFixed(1)} MB</span></div>`
 return `<div class="actions">${external(t.file,`Open PDF ${ico("ext",16)}`,"action solid")}<a class="action line" href="${escapeHTML(t.file)}" download aria-label="Download ${escapeHTML(t.title)}">${ico('download',16)} Download ${t.bytes?`<span class="filesize">${(t.bytes/1e6).toFixed(1)} MB</span>`:''}</a></div>`
}
function sectionHead(title,url,text){
 return `<div class="section-title"><h2>${title}</h2>${url?`<a class="view" href="${url}">${text}${ico('arrow',17)}</a>`:''}</div>`
}
function feature(){
 const item=talks[0]
 if(!item){
  const evt=tutorialList()[0]
  const heading=evt?evt.host:"Wireless research"
  const url=evt?.url||me.scholar
  const title=evt?.title||"Research publications on Google Scholar"
  const action=evt?'Tutorial programme':'Google Scholar'
  return `<section class="spot">${sectionHead(evt?'Featured tutorial':'Research','#activities','All activities')}
  <a class="cover-art" href="${escapeHTML(url)}" target="_blank" rel="noopener"><canvas data-scene="macao" aria-hidden="true"></canvas><span class="cover-kicker">${escapeHTML(heading)}</span><strong>Rydberg receivers</strong><span class="file-badge">${ico('cal',14)} ${escapeHTML(evt?.date||me.school)}</span></a>
  <h3>${external(url,escapeHTML(title))}</h3>
  <div class="paper-links">${external(url,action+' '+ico('ext',15))}<a href="#publications">View papers ${ico('arrow',15)}</a></div></section>`
 }
 return `<section class="spot">${sectionHead("Featured slides","#slides","All slides")}
  ${talkCover(item)}<h3>${external(item.file,escapeHTML(item.title))}</h3><p>${escapeHTML(item.speakers||item.label)}</p>
  <div class="paper-links">${external(item.file,`Open PDF ${ico('ext',15)}`)}${offline?`<span class="local-size">${(item.bytes/1e6).toFixed(1)} MB</span>`:`<a download href="${escapeHTML(item.file)}">${ico("download",15)}Download</a>`}</div></section>`
}
function pendingTutorials(){
 return tutorialList().filter(e=>!activitySlides(e)).map(e=>`<article class="talk">
  <a class="cover-art" href="${escapeHTML(e.url)}" target="_blank" rel="noopener"><canvas data-scene="${e.id==='globecom-tutorial'?'macao':'singapore'}" aria-hidden="true"></canvas><span class="cover-kicker">${escapeHTML(e.host)}</span><strong>${escapeHTML(e.location.split(',')[0])}</strong><span class="file-badge">${ico('cal',14)}${escapeHTML(e.date)}</span></a>
  <div><span class="host">${escapeHTML(e.host)}</span><h3>${escapeHTML(e.title)}</h3>
  ${e.description?`<p>${escapeHTML(e.description)}</p>`:''}
  <div class="actions">${external(e.url,'Tutorial programme '+ico('ext',16),'action solid')}<a class="action line" href="mailto:${escapeHTML(me.email)}?subject=${encodeURIComponent(e.host+' slides')}">${ico('mail')}Request slides</a></div></div>
  </article>`).join('')
}

const fieldsOfWork=[
 ['Rydberg atomic receivers','Atomic receivers','Radio waves interacting with a cloud of excited atoms'],
 ['Cell-free massive MIMO','Cell-free MIMO','Connected antenna arrays distributed across a service area'],
 ['Wideband sensing','Sensing & waveforms','Illustration of three-dimensional radar echoes']
]
function researchPlate(){
 return `<figure class="plate"><div class="art"><canvas id="quantum" role="img" aria-label="${fieldsOfWork[0][2]}"></canvas></div>
 <figcaption class="plate-ctrl"><button aria-label="Previous research area" data-turn="-1">${ico('arrowleft',16)}</button>
 <a id="plate-topic" href="#publications/topic-0" aria-live="polite"><span>01</span>${fieldsOfWork[0][0]}${ico('ext',13)}</a>
 <button aria-label="Next research area" data-turn="1">${ico('arrow',16)}</button></figcaption></figure>`
}
function setupPlate(){
 const cv=$('#quantum')
 if(!cv)return
 let index=0
 function turn(n){
  index=(index+n+fieldsOfWork.length)%fieldsOfWork.length
  const [title,,descr]=fieldsOfWork[index], a=$('#plate-topic')
  a.href='#publications/topic-'+index
  a.innerHTML=`<span>0${index+1}</span>${title}${ico('ext',13)}`
  cv.setAttribute('aria-label',descr)
  drawQuantum(cv,index)
  if(n&&!matchMedia('(prefers-reduced-motion:reduce)').matches)cv.animate([{opacity:.1,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:480,easing:'ease-out'})
 }
 turn(0)
 for(const btn of $$('[data-turn]'))btn.onclick=()=>turn(Number(btn.dataset.turn))
}
function home(){
 const highlights=window.ACADEMIC.selected.map(getPaper).filter(Boolean)
 return `<section class="hero"><div class="wrap hero-inner"><div class="bio">
   <div class="overline"><span></span>${escapeHTML(me.school)}</div>
   <h1>${escapeHTML(me.name)}</h1>
   <p class="position">${escapeHTML(me.role)}</p>
   <p class="department">${external(me.profile,`${escapeHTML(me.institute)} ${ico('ext',14)}`)}</p>
   <p class="intro">${escapeHTML(me.intro)}</p>
   <div class="social">${external(me.scholar,`${ico('profile',21)}Google Scholar`,'action solid')}${external(me.orcid,`${ico('orcid',18)}ORCID`,'action line')}<a href="mailto:${escapeHTML(me.email)}" class="action line">${ico('mail',18)}Email</a></div>
 </div>${researchPlate()}</div></section>
 <div class="wrap home-grid updates">
  <section><div class="section-title"><h2>Latest news</h2><a class="view" href="#activities">Activities ${ico('arrow',16)}</a></div>
  <ul class="news">${updates.slice(0,4).map(news).join('')}</ul>
  ${updates.length>4?`<details class="news-more"><summary><span>More updates</span><span>Fewer updates</span> ${ico("chevron")}</summary><ul class="news">${updates.slice(4).map(news).join('')}</ul></details>`:''}</section>
  ${feature()}
 </div>
 <div id="fresh"></div>
 <section class="wrap section selected" ${highlights.length?'':'hidden'}>${sectionHead('Selected publications','#publications','All publications')}
 <div class="highlights">${highlights.map((p,i)=>`<article class="highlight"><div class="topline"><span>0${i+1}</span>${escapeHTML(p.venue)} · ${escapeHTML(p.year)}</div>
 <h3><a href="#publications/${p.id}">${escapeHTML(p.title)}</a></h3>${paperButtons(p,false)}</article>`).join('')}</div></section>
 <section class="serviceband"><div class="wrap home-grid"><div>${sectionHead("Academic activities","#activities","View all")}<div class="mini-activities">${['Workshop','Tutorial','Special issue'].map(type=>activities.find(a=>a.type===type)).filter(Boolean).map(a=>`<a href="#activities/${a.id}"><span>${escapeHTML(a.host)}</span> ${escapeHTML(a.title)} ${ico('arrow',16)}</a>`).join('')}</div></div>
 <div>${sectionHead("Editorial service")}<div class="mini-activities">${service.map(a=>external(a.url,`<span>${escapeHTML(a.role)}</span>${escapeHTML(a.title)} ${ico("ext",16)}`)).join('')}</div></div></div></section>`
}
const introPage=(title,lead)=>`<div class="page-intro"><h1>${title}</h1><p>${lead}</p></div>`
function selectBox(name,items,placeholder){
 return `<label class="selectwrap"><span class="sr">${placeholder}</span><select id="${name}"><option value="">${placeholder}</option>${items.map(str=>`<option>${escapeHTML(str)}</option>`).join('')}</select>${ico('chevron',15)}</label>`
}
function publications(){
 return `<section class="wrap section">${introPage('Publications',`Journal articles, conference papers and public preprints. ${external(me.scholar,`Google Scholar profile ${ico('ext',15)}`)}`)}
 <div class="tools"><label class="searchbox">${ico('search',19)}<input aria-label="Search publications" type="search" id="search" placeholder="Search titles, authors or journals"></label>${selectBox('topic',[...new Set(papers.map(p=>p.topic))],'All topics')}${selectBox('year',[...new Set(papers.map(p=>p.year))].sort((a,b)=>b-a),'All years')}${selectBox('status',['Journal article','Conference paper','Early access','Accepted','Preprint'],'All statuses')}</div>
 <div class="resulthead"><span id="count" role="status"></span><span id="recordDate"></span><button class="view" id="reset" hidden>Clear filters</button></div>
 <div id="results"></div></section>`
}
const normalize=v=>v.normalize('NFKD').replace(/\p{Diacritic}/gu,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()

// data.js is the curated baseline. A failed sync never empties it.
const curated=papers.slice(),profileId='Wg6UpYIAAAAJ'
let extra=[],liveInfo=null
const keyTitle=s=>normalize(s).replaceAll(' ','')
function safeRecord(p){
 if(!p||typeof p!=='object'||!(/^[a-z0-9_-]{1,96}$/i.test(p.id)))return false
 if(!['Accepted','Early access','Journal','Conference','Preprint'].includes(p.status))return false
 if(!['id','title','venue','topic'].every(k=>typeof p[k]==='string'&&p[k].length>0&&p[k].length<=600))return false
 if(!Array.isArray(p.authors)||!p.authors.includes(me.name)||!p.authors.every(a=>typeof a==='string'&&a.length<140))return false
 if(!Number.isInteger(p.year)||p.year<1990||p.year>new Date().getFullYear()+2)return false
 if(p.doi&&!/^10\.\d{4,9}\/[^\s<>"{}]+$/i.test(p.doi))return false
 if(p.arxiv&&!/^\d{4}\.\d{4,5}(v\d+)?$/.test(p.arxiv))return false
 if(p.scholarId&&!/^Wg6UpYIAAAAJ:[\w-]+$/.test(p.scholarId))return false
 return !!(p.doi||p.arxiv||p.scholarId)
}
function updateFeed(feed){
 if(!feed||feed.profile!==profileId||!Array.isArray(feed.papers)||feed.papers.length>3000)return
 const next=curated.slice(), fresh=[]
 for(const p of feed.papers){
  if(!safeRecord(p))continue
  const matched=q=>q.id===p.id||p.scholarId&&q.scholarId===p.scholarId||p.arxiv&&p.arxiv===q.arxiv||p.doi&&p.doi.toLowerCase()===q.doi?.toLowerCase()||keyTitle(q.title)===keyTitle(p.title)
  const i=next.findIndex(matched)
  if(i<0){if(!fresh.some(matched))fresh.push(p);continue}
  const q=next[i],rank={Preprint:0,Accepted:1,'Early access':2,Conference:3,Journal:3}
  if(rank[p.status]>rank[q.status]&&p.id===q.id){
   next[i]={...q,...p,title:q.title,authors:q.authors,topic:q.topic,doi:q.doi||p.doi,arxiv:q.arxiv||p.arxiv}
   if(!p.scholarId)next[i].scholarId=q.scholarId
  }
 }
 liveInfo=feed;extra=fresh.sort((a,b)=>b.year-a.year)
 papers.splice(0,papers.length,...[...extra,...next].sort((a,b)=>b.year-a.year))
 refreshListing()
}
function refreshListing(){
 const fresh=$('#fresh')
 if(fresh&&extra.length)fresh.innerHTML=`<section class="wrap additions">${sectionHead('New publications','#publications','All publications')}${extra.slice(0,2).map(paperRow).join('')}</section>`
 if(!$('#results'))return
 for(const field of ['year','topic']){
  const el=$('#'+field)
  const values=[...new Set(papers.map(p=>''+p[field]))]
  if(field==='year')values.sort((a,b)=>b-a)
  if(values.join('|')!==Array.from(el.options).slice(1).map(x=>x.value).join('|')){
   const current=el.value
   el.replaceChildren(el.options[0],...values.map(t=>new Option(t,t)))
   el.value=current
  }
 }
 const label=$('#recordDate')
 if(label){
  const alt=liveInfo?.source==='OpenAlex',date=alt?liveInfo.fallbackChecked:liveInfo?.checked||window.ACADEMIC.scholarChecked
  if(/^\d{4}-\d{2}-\d{2}$/.test(date))label.textContent=(alt?'OpenAlex':'Google Scholar')+' · Checked '+new Date(date+'T00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})
 }
 filterPapers()
}
async function requestFeed(url){
 const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),5500)
 try{
  const r=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',cache:'no-cache',signal:controller.signal})
  if(!r.ok)return null
  const f=await r.json()
  if(f.profile!==profileId||!Array.isArray(f.papers))return null
  return f
 }catch{return null}finally{clearTimeout(timer)}
}
async function readFeed(){
 // GitHub Pages can lag automated commits. Check the version in the public repository too.
 const feed=await requestFeed('scholar.json')
 if(feed)updateFeed(feed)
 if(location.hostname!=='qihaopeng.github.io')return
 const date=f=>f?.fallbackChecked||f?.checked||''
 if(date(feed)===new Date().toISOString().slice(0,10))return
 const latest=await requestFeed('https://raw.githubusercontent.com/QihaoPeng/qihaopeng.github.io/main/scholar.json')
 if(latest&&(!feed||date(latest)>date(feed)))updateFeed(latest)
}

function filterPapers(){
 const query=normalize($('#search').value).split(' ').filter(Boolean), topic=$('#topic').value, year=$('#year').value, status=$('#status').value
 const rows=papers.filter(p=>{
  const text=normalize([p.title,p.venue,p.topic,p.doi,p.arxiv,p.id,...p.authors,...talks.filter(t=>t.work.includes(p.id)&&t.work.length===1).map(t=>t.title)].join(' '))
  return (!topic||topic===p.topic)&&(!year||year===String(p.year))&&(!status||status===(paperStatus(p)))&&query.every(q=>text.includes(q))
 })
 $('#count').textContent=`${rows.length} ${rows.length===1?'paper':'papers'}`
 $('#reset').hidden=!(query.length||topic||year||status)
 $('#results').innerHTML=rows.length?rows.map(paperRow).join(''):`<p class="empty">No papers match your search. Try another term or clear the filters.</p>`
}
function activitiesPage(){
 return `<section class="wrap section">
 ${introPage("Academic activities","Workshops, tutorials, special issues and editorial roles.")}
 <div class="pickers" role="group" aria-label="Filter activities">${[['All','All activities'],['Workshop','Workshops'],['Tutorial','Tutorials'],['Special issue','Special issues'],['Editor','Editorial roles']].map(([val,name],i)=>`<button aria-pressed="${i===0}" data-filter="${val}">${name}${val==='All'?'':` <span>${val==='Editor'?service.length:activities.filter(a=>a.type===val).length}</span>`}</button>`).join('')}</div>
 <div class="activity-list">${activities.map(a=>`<article id="event-${a.id}" data-activity="${a.type}" class="event">
 <div class="when"><span class="category">${a.type}</span><time>${escapeHTML(a.date)}</time><span>${escapeHTML(a.location)}</span></div>
 <div class="event-body"><div class="host">${escapeHTML(a.host)}</div><h3>${escapeHTML(a.title)}</h3>
 ${a.description?`<p>${escapeHTML(a.description)}</p>`:''}
 <div class="role">${escapeHTML(a.role)}</div>
 ${a.deadline?'<div class="event-note">Paper submission deadline · '+new Date(a.deadline+'T12:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'})+'</div>':''}
 <div class="paper-links">${external(a.url,(a.type==='Special issue'?'Special issue details':a.type==='Tutorial'?'Tutorial programme':'Workshop details')+' '+ico('ext',15))}${a.committee?external(a.committee,`Committee ${ico('ext',15)}`):''}${activitySlides(a)?external(activitySlides(a),`Slides (PDF) ${ico('ext',15)}`):''}</div></div></article>`).join('')}</div>
 <div id="editors">${sectionHead("Editorial service")}<ul class="editors">${service.map(a=>`<li>${a.role} · ${external(a.url,a.title+' '+ico('ext',15))}</li>`).join('')}</ul></div></section>`
}
function slides(){
 const intro=talks.length?'Open a PDF or follow the links to the research behind each talk.':`For presentation materials, <a href="mailto:${escapeHTML(me.email)}?subject=Presentation%20slides">email me. ${ico('mail',16)}</a>`
 const names={ofdm:'OFDM',afdm:'AFDM',ris:'RIS-assisted MIMO',shot:'Shot noise',mov:'Movable receivers'}
 const programme=t=>tutorialList().find(e=>e.id===t.event)?.url
 return `<section class="wrap section">${introPage('Presentation slides',intro)}
 <div class="talk-list">${talks.map(t=>`<article id="talk-${t.id}" class="talk">${talkCover(t)}
 <div><span class="host">${escapeHTML(t.label)}</span><h3>${escapeHTML(t.title)}</h3>${t.speakers?`<p class="by">${escapeHTML(t.speakers)}</p>`:''}
 ${t.info?`<p>${escapeHTML(t.info)}</p>`:''}${talkBtns(t)}
 ${programme(t)?`<div class="paper-links">${external(programme(t),'Tutorial programme '+ico('ext',15))}</div>`:''}
 <div class="related" ${t.work.length?'':'hidden'}><strong>Related ${t.work.length>1?'papers':'paper'}</strong>${t.work.map(id=>`<a href="#publications/${id}">${names[id]||escapeHTML(getPaper(id)?.title||id)} ${ico("arrow",15)}</a>`).join('')}</div>
 </div></article>`).join('')}${pendingTutorials()}</div>
 </section>`
}
function makeDialog(content){
 $('#dialogBody').innerHTML=content
 dlg.showModal();document.body.classList.add('modalOpen')
}
function showContact(){
 makeDialog(`<h2 id="dialogTitle">Contact</h2><p><strong>${me.name}</strong><br>${escapeHTML(me.role)}<br>${escapeHTML(me.institute)}<br>${escapeHTML(me.school)}, Guildford, UK</p>
 <div class="address"><a href="mailto:${escapeHTML(me.email)}">${ico('mail',18)}${escapeHTML(me.email)}</a><button data-copy="email" aria-label="Copy email address" title="Copy email">${ico('copy',18)}</button></div>
 <div class="paper-links">${external(me.profile,'Surrey profile '+ico('ext',15))}${external(me.scholar,'Google Scholar '+ico('ext',15))}${external(me.orcid,'ORCID '+ico('ext',15))}</div>`)
}
const latex=s=>s.replaceAll('&','\\&').replaceAll('%','\\%').replaceAll('_','\\_').replaceAll('#','\\#')
function citation(p){
 const conference=p.status==='Conference'||p.kind==='conference'
 const fields={author:p.authors.map(a=>a==='et al.'?'others':latex(a)).join(' and '),title:`{${latex(p.title)}}`,journal:!conference&&p.status!=='Preprint'?latex(p.venue):null,booktitle:conference?latex(p.booktitle||p.venue):null,year:p.year,volume:p.volume,number:p.issue,pages:p.pages?.toString().replaceAll('–','--')||p.article,doi:p.doi,eprint:p.arxiv,archivePrefix:p.arxiv?'arXiv':null,note:p.status==='Accepted'?'Accepted for publication':p.status==='Early access'?'Early access':null,url:pathOf(p)}
 return `@${conference?'inproceedings':p.status==='Preprint'?'misc':'article'}{${p.authors[0].split(' ').pop()}${p.year}${p.id.replace(/\W/g,'')},\n`+Object.entries(fields).filter(([,v])=>v).map(([k,v])=>`  ${k} = {${v}}`).join(',\n')+'\n}'
}
function showCite(id){
 const p=getPaper(id)
 makeDialog(`<h2 id="dialogTitle">Cite this paper</h2><p>${escapeHTML(p.title)}</p><pre id="bib">${escapeHTML(citation(p))}</pre><div class="actions"><button data-copy="bib" class="action solid">${ico('copy')}Copy BibTeX</button><a class="action line" href="data:text/plain;charset=utf-8,${encodeURIComponent(citation(p))}" download="${p.id}.bib">Save .bib</a></div>`)
}

async function copy(which,btn){
 const value=which==='email'?me.email:$('#bib').textContent
 try{await navigator.clipboard.writeText(value)}
 catch{
  const el=document.createElement("textarea");el.value=value;dlg.append(el);el.select()
  const copied=document.execCommand("copy");el.remove()
  if(!copied){const range=document.createRange();range.selectNodeContents(which==='email'?$('.address a'):$('#bib'));const sel=getSelection();sel.removeAllRanges();sel.addRange(range);btn.textContent="Press Ctrl+C";return}
 }
 const old=btn.innerHTML;btn.textContent="Copied";setTimeout(()=>btn.innerHTML=old,1450)
}
const closeMenu=()=>{$('#toggle').setAttribute('aria-expanded','false');$('#nav').classList.remove('open')}
function render(){
 let [route,anchor]=location.hash.substring(1).split('/')
 if(!['home','publications','activities','slides'].includes(route))route="home";
 closeMenu()
 if(dlg.open)dlg.close()
 $$('#nav a').forEach(l=>l.hash===`#${route}`?l.setAttribute('aria-current','page'):l.removeAttribute('aria-current'))
 const labels={home:'Wireless Communications',activities:'Academic activities',publications:'Publications',slides:'Presentation slides'}
 document.title=`Qihao Peng · ${labels[route]}`
 main.innerHTML=({home,activities:activitiesPage,publications,slides})[route]()
 if(route==='publications'){
  if(anchor?.startsWith('topic-')){const topic=fieldsOfWork[Number(anchor.slice(6))];if(topic)$('#topic').value=topic[1];anchor=''}
  refreshListing()
  $('#search').addEventListener('input',filterPapers)
  $$('.tools select').forEach(e=>e.onchange=filterPapers)
  $('#reset').onclick=()=>{$$('.tools input,.tools select').forEach(x=>x.value='');filterPapers();$('#search').focus()}
 }
 if(route==='activities'){
  $$('[data-filter]').forEach(btn=>btn.onclick=()=>{
   $$('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',b===btn?'true':'false'))
   $$('[data-activity]').forEach(el=>el.hidden=btn.dataset.filter!=='All'&&btn.dataset.filter!==el.dataset.activity)
   $('#editors').hidden=!['All','Editor'].includes(btn.dataset.filter)
  })
 }
 setupPlate()
 $$('canvas[data-scene]').forEach(el=>drawCover(el,el.dataset.scene))
 window.scrollTo(0,0)
 if(route==='home'&&extra.length)refreshListing()
 if(anchor){
  let id=({publications:'paper-',activities:'event-',slides:'talk-'})[route]+anchor
  const row=document.getElementById(id)
  if(row){row.classList.add('target');requestAnimationFrame(()=>row.scrollIntoView({block:'start'}))}
 }
}
$('.skip').onclick=e=>{e.preventDefault();main.focus()}
$('#contact').onclick=()=>{closeMenu();showContact()}
$('#close').onclick=()=>dlg.close()
dlg.addEventListener('close',()=>document.body.classList.remove('modalOpen'))
dlg.addEventListener('click',e=>{if(e.target===dlg){const r=dlg.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close()}})
$('#toggle').onclick=()=>{const open=$('#nav').classList.toggle('open');$('#toggle').setAttribute('aria-expanded',String(open))}
$('#backtop').onclick=()=>window.scrollTo(0,0)
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu()})
document.addEventListener('click',e=>{
 let el=e.target.closest('button,a')
 if(!e.target.closest('#toggle'))closeMenu()
 if(!el)return
 if(el.dataset.cite)showCite(el.dataset.cite)
 if(el.dataset.copy)copy(el.dataset.copy,el)
 if(el.tagName==='A'&&el.hash===location.hash&&el.getAttribute('href').startsWith('#')){e.preventDefault();render()}
})
$('.foot a').href='mailto:'+me.email;$('.foot a').textContent=me.email
window.addEventListener('hashchange',render)
render()
if(!offline)readFeed()
if (!offline)readCatalog().then(()=>{
 if(!talks.length)return
 const route=location.hash.slice(1).split('/')[0]||'home'
 if(route==='home'){
  const section=$('.spot')
  if(!section)return
  section.outerHTML=feature()
  const canvas=$('.spot canvas')
  if(canvas)drawCover(canvas,canvas.dataset.scene)
 }else if(route==='slides')render()
 else if(route==='activities'){
  for (const talk of talks.filter(t=>t.event)){
   const row=document.getElementById('event-'+talk.event)
   if(row&&!row.querySelector('a[href^="slides/"]'))row.querySelector('.paper-links').insertAdjacentHTML('beforeend',external(talk.file,'Slides (PDF) '+ico('ext',15)))
  }
 }else if(route==='publications'&&$('#results'))filterPapers()
})
})();