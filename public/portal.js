'use strict';
const byId=id=>document.getElementById(id);
const escapeText=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const symbols={
 dashboard:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 down:'M6 9l6 6 6-6',right:'M9 6l6 6-6 6',
 calendar:'M3 5h18v16H3zM3 10h18M7 3v4M17 3v4',
 leads:'M3 18l6-7 4 4 8-10M15 5h6v6',
 live:'M2 12h5l3-8 4 16 3-8h5',
 refresh:'M4 11a8 8 0 0 1 14-4l2 3m0-6v6h-6M20 13a8 8 0 0 1-14 4l-2-3m0 6v-6h6',

 admin:'M12 2 21 6v5q0 7-9 11Q3 18 3 11V6z M8 12l3 3 5-6',
 client:'M4 21v-18h11v18M15 9h5v12M2 21h20M8 7h3M8 11h3M8 15h3',
 mis:'M3 3v18h18M8 16v-6m5 6V5m5 11v-4',
 success:'M3 20v-2a5 5 0 0 1 5-5h3q5 0 5 5v2M9 3a4 4 0 1 1 0 8 4 4 0 1 1 0-8M16 4q6 3 0 7M18 14q4 1 3 6',
 manager:'M4 10 19 4v15L4 14zM6 15l2 6h4l-2-5M22 9v5',
 mail:'M3 5h18v14H3z M3 6l9 7 9-7',lock:'M5 10h14v11H5z M8 10V7a4 4 0 0 1 8 0v3M12 14v3',
 eye:'M2 12Q12 -3 22 12Q12 27 2 12M12 9a3 3 0 1 1 0 6 3 3 0 1 1 0-6',
 plus:'M12 4v16M4 12h16',back:'M20 12H4m7-7-7 7 7 7',arrow:'M4 12h16m-7-7 7 7-7 7',
 doc:'M5 3h14v18l-3-2-4 2-4-2-3 2zM9 8h6m-6 4h5',close:'M5 5l14 14M19 5 5 19',
 menu:'M5 11v2m7-2v2m7-2v2',download:'M12 3v13m-5-5 5 5 5-5M4 17v4h16v-4',
 settings:'M3 7h9m4 0h5M3 17h5m4 0h9M12 4h4v6h-4zM8 14h4v6H8z'
};
const icon=k=>'<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+symbols[k]+'"/></svg>';
const roles={admin:'Super Admin',client:'Client',mis:'MIS Team',success:'Client Success Manager',manager:'Campaigns Manager'};
const sections={'':'Dashboard',campaigns:'Campaigns',invoices:'Invoices',orders:'Purchase orders',users:'Users',settings:'Configuration'};
const amount=n=>n.toLocaleString('en-US',{style:'currency',currency:'USD',minimumFractionDigits:Number.isInteger(n)?0:2});
const total=(rows,key)=>rows.reduce((n,c)=>n+Number(c[key]),0);
const unique=rows=>[...new Set(rows)];
const price=d=>d.qty*d.cents/100;
const pretty=d=>new Date(d+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric'});
const badge=s=>`<span class="badge ${escapeText(s.toLowerCase())}">${escapeText(s)}</span>`;
const btn=(text,action,symbol='',id='',style='pill')=>`<button type="button" class="${style}" data-action="${action}" data-id="${escapeText(id)}">${symbol?icon(symbol):''}${escapeText(text)}</button>`;
const pair=(a,b)=>'<div class="pair">'+a+b+'</div>';
const field=(name,label,type='text',extra='',value='')=>`<label>${label}<input name="${name}" type="${type}" required value="${escapeText(value)}" ${extra}></label>`;
const options=(values,selected)=>Object.entries(values).map(([key,label])=>`<option value="${escapeText(key)}" ${key===selected?'selected':''}>${escapeText(label)}</option>`).join('');
const choices=items=>Object.fromEntries(items.map(t=>[t,t]));
const select=(name,label,values,selected='')=>`<label>${label}<select name="${name}" required>${options(values,selected)}</select></label>`;
const note='<label>Notes (optional)<textarea name="notes" rows="2" maxlength="1000"></textarea></label>';
const empty=msg=>'<p class="empty">'+msg+'</p>';
const dialog=byId('dialog');
const sample=!!window.samplePortal;
let state,role,chartDays,group=null,client='',page='',search='',statusFilter='',authMode='login',recovery='';
const admin=()=>role==='admin';
const manages=()=>['admin','success','manager'].includes(role);
const has=key=>admin()||state.access[role]?.includes(key);
const clients=()=>unique(state.campaigns.map(c=>c.client));
const visible=()=>state.campaigns.filter(c=>role!=='client'||c.client===client);
const kind=d=>d.id.startsWith('INV-')?'invoices':'orders';
function docs(){
 const ids=new Set(visible().map(c=>c.id));
 return state.documents.filter(d=>ids.has(d.campaign)&&has(kind(d)));
}
function toast(msg){byId('toast').textContent=msg;clearTimeout(toast.timer);toast.timer=setTimeout(()=>byId('toast').textContent='',3000)}
function popup(title,body){
 dialog.innerHTML=`<div class="panel-head"><h2 id="dialog-title">${escapeText(title)}</h2><button class="circle" aria-label="Close" data-action="close">${icon('close')}</button></div>${body}`;
 if(!dialog.open)dialog.showModal();
}
function form(action,body,submit){
 return `<form data-save="${action}">${body}<p class="error" role="alert"></p><div class="form-actions">${btn('Cancel',action==='settings'?'home':'close')}<button class="pill primary">${submit}</button></div></form>`;
}
async function request(action,body={}){
 if(sample)return window.samplePortal(action,body);
 const response=await fetch('api.php',{method:'POST',headers:{'Content-Type':'application/json','X-Portal':'1'},body:JSON.stringify({...body,action})});
 const data=await response.json();
 if(!response.ok){
  if(state && [401,403].includes(response.status))signIn(data.error);
  throw Error(data.error||'Request failed.');
 }
 return data;
}
function signIn(msg=''){
 if(sample&&location.hash!=='#login')history.replaceState(null,'',location.pathname+'#login');
 state=null;dialog.close();dialog.replaceChildren();byId('profile').replaceChildren();byId('view').replaceChildren();byId('modules').replaceChildren();byId('app').hidden=true;byId('main').replaceChildren();byId('login').hidden=false;
 document.title='Sign in · Arkentech Solutions';
 previewTrend(30);setAuth('login');byId('auth-message').textContent=msg;
}
function setAuth(mode){
 authMode=mode;
 const [title,copy,verb]={
  login:['Welcome back','Sign in to your campaign workspace.','Sign in'],
  recover:['Reset your password.','Enter your work email to request a reset link.','Send reset link'],
  reset:['Choose a password.','Use at least 10 characters.','Save password'],
  activate:['Activate your account.','Use the email assigned by your Super Admin and a password of at least 10 characters.','Activate account']
 }[mode];
 byId('auth-title').textContent=title;byId('auth-copy').textContent=copy;
 byId('email-label').hidden=byId('auth').elements.email.disabled=mode==='reset';
 byId('password-label').hidden=byId('password').disabled=mode==='recover';
 byId('password').value='';byId('password').type='password';byId('password').minLength=mode==='login'?1:10;
 byId('password').autocomplete=mode==='login'?'current-password':'new-password';
 byId('password-label').parentElement.hidden=mode==='recover';
 byId('forgot').hidden=mode!=='login';
 byId('activate').dataset.auth=mode==='login'?'activate':'login';
 byId('activate').textContent=mode==='login'?'Activate your account':'Back to sign in';
 byId('signin').innerHTML=verb+icon('arrow');byId('auth-message').textContent='';
 if(sample){
  byId('auth-copy').textContent='Explore a sample campaign workspace.';
  byId('forgot').hidden=byId('signin').hidden=true;
  byId('access-help').textContent='Demo only. No sign-in required.';
  byId('auth').elements.email.placeholder='admin@example.com';
  byId('password').placeholder='••••••••••••';
  byId('auth').querySelectorAll('input,button').forEach(e=>e.disabled=true);
  byId('activate').hidden=true;byId('sample').hidden=false;
 }
}
function activate(data){
 if(!data.user)return signIn('Please sign in again.');
 if(sample&&location.hash)history.replaceState(null,'',location.pathname);
 clearInterval(previewTrend.timer);
 state=data;chartDays=data.period;role=data.user.role;client=data.user.client;byId('login').hidden=true;byId('app').hidden=false;
 go('');
}
function go(next,filter='',term='',scope=null){
 group=scope;
 dialog.close();page=next;statusFilter=filter;search=term;render();byId('main').scrollTo(0,0);window.scrollTo(0,0);
}
function switchRole(key){
 if(state.user.role!=='admin'&&key!==state.user.role)return;
 if(key==='client' && state.user.role==='admin'){
  popup('Choose a client',clients().map(c=>btn(c,'client','client',c,'line')).join('')||empty('Create a campaign to add your first client.'));
  return;
 }
 role=key;go('');
}
function render(){
 const navigation=['','campaigns','users','settings'];
 const active=['invoices','orders'].includes(page)?'campaigns':page;
 byId('modules').innerHTML=navigation.slice(0,admin()?4:2).map(key=>
  `<button data-action="list" data-id="${key}" ${key===active?'aria-current="page"':''}>${sections[key]}</button>`).join('');
 const view=byId('view');
 view.hidden=state.user.role!=='admin';
 view.innerHTML='<span><small>Viewing as</small>'+roles[role]+'</span>'+icon('down');
 const initials=state.user.name.trim().split(/\s+/).map(t=>t[0]).slice(0,2).join('');
 byId('profile').innerHTML=`<span class="avatar">${escapeText(initials)}</span><span>${escapeText(state.user.name)}<small>${escapeText(state.user.email)}</small></span>${icon('menu')}`;
 let actions='';
 if(!page||page==='campaigns'){
  if(role==='mis'||admin())actions+=btn('Export CSV','export','download');
  if(manages())actions+=btn('Create campaign','new','plus','','pill primary');
 }else if(page==='users')actions=btn('Add user','user','plus','','pill primary');
 else if(admin()&&page!=='settings')actions=btn('Create '+(page==='orders'?'purchase order':'invoice'),'bill','plus',page,'pill primary');
 const date=new Date(state.today+'T12:00:00').toLocaleDateString('en-US',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
 const tabs=active==='campaigns'&&(has('orders')||has('invoices'))?
  '<div class="tabs">'+['campaigns','invoices','orders'].filter(k=>k==='campaigns'||has(k)).map(k=>btn(k==='campaigns'?'All campaigns':sections[k],'list','',k,k===page?'selected':'')).join('')+'</div>':'';
 const heading=sections[active];
 document.title=sections[page]+' · Arkentech Solutions';
 byId('main').innerHTML=`<div class="bar"><div>
  <div class="row"><h1>${heading}</h1>${sample?'<span class="demo">Demo</span>':''}</div>
  <p>${icon('calendar')}${date}${role==='client'?' · '+escapeText(client):''}</p>
 </div><div class="tools">${actions}</div></div>${tabs}`+
 (!page?dashboard():page==='settings'?settings():list());
}
function range(n,offset=0){
 return Array.from({length:n},(_,i)=>{const d=new Date(state.today+'T12:00:00Z');d.setUTCDate(d.getUTCDate()-offset-n+1+i);return d.toISOString().slice(0,10)});
}
function deliveryChart(cs){
 const counts=new Map(),ids=new Set(cs.map(c=>c.id));
 for(const h of state.history)if(ids.has(h.campaign))counts.set(h.date,(counts.get(h.date)||0)+h.leads);
 const dates=range(chartDays);
 const series=days=>days.map(d=>counts.get(d)||0);
 const now=series(dates),previous=series(range(chartDays,chartDays)),max=Math.max(1,...now,...previous);
 const step=Math.max(1,Math.ceil(max/4/(max>20?5:1)))*(max>20?5:1);
 const points=arr=>arr.map((v,i)=>[600*i/(arr.length-1),160-40*v/step]);
 const curve=arr=>points(arr).reduce((a,[x,y],i,pts)=>{if(!i)return 'M'+x+' '+y;const [x0,y0]=pts[i-1],m=(x+x0)/2;return a+' C'+m+' '+y0+' '+m+' '+y+' '+x+' '+y},'');
 const sum=arr=>arr.reduce((a,b)=>a+b,0).toLocaleString();
 const labels=Array.from({length:5},(_,i)=>pretty(dates[Math.round(i*(dates.length-1)/4)]));
 return `<section class="panel plot"><div class="panel-head"><h2>Lead delivery</h2>
 <div class="period">${[7,30].map(n=>btn(n+' days','period','',n,chartDays===n?'selected':'')).join('')}</div></div>
 <div class="legend"><span>Current <b>${sum(now)}</b></span><span>Previous <b>${sum(previous)}</b></span></div>
 <div class="chart"><div class="y-axis">${[4,3,2,1,0].map(i=>'<span>'+(step*i).toLocaleString()+'</span>').join('')}</div>
 <div class="graph"><svg viewBox="0 0 600 160" preserveAspectRatio="none" role="img" aria-label="Leads delivered in the last ${chartDays} days">
 <defs><linearGradient id="area" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#cf202f" stop-opacity=".22"/><stop offset="1" stop-color="#cf202f" stop-opacity=".01"/></linearGradient></defs>
 ${[0,40,80,120,160].map(y=>'<path d="M0 '+y+'H600" stroke="#ececef"/>').join('')}
 <path d="${curve(now)} L600 160 H0 Z" fill="url(#area)"/>
 <path d="${curve(previous)}" fill="none" stroke="#b8bac3" stroke-width="1.8" stroke-dasharray="5 5"/>
 <path d="${curve(now)}" fill="none" stroke="#b61421" stroke-width="2.6"/>
 <circle cx="600" cy="${points(now).at(-1)[1]}" r="4.5" fill="#b61421" stroke="white" stroke-width="2"/></svg>
 ${dates.map((d,i)=>`<button data-action="day" data-id="${d}" style="left:${i*100/(dates.length-1)}%;width:${100/(dates.length-1)}%" aria-label="${pretty(d)} · ${now[i]} leads"><span>${pretty(d)} · ${now[i]} leads</span></button>`).join('')}
 <div class="x-axis">${labels.map(t=>'<span>'+t+'</span>').join('')}</div></div></div></section>`;
}
function statusChart(cs){
 const colors={Live:'#b31422',Scheduled:'#fa9b72',Paused:'#e6bcc0',Completed:'#541625'};
 let offset=0;
 const counts=Object.keys(colors).map(status=>{
  const count=cs.filter(c=>c.status===status).length;
  const start=offset;
  offset+=cs.length?count/cs.length*100:0;
  return {status,count,arc:colors[status]+' '+start+'% '+offset+'%'};
 });
 const fill=cs.length?'conic-gradient('+counts.map(c=>c.arc).join(',')+')':'#eeeef1';
 return `<section class="panel status"><div class="panel-head"><h2>Campaign status</h2>${btn('View all','list','','campaigns','text')}</div>
 <div class="breakdown"><button class="donut" style="background:${fill}" data-action="list" data-id="campaigns"><span><strong>${cs.length}</strong>Campaigns</span></button>
 <div class="key">${counts.map(({status,count})=>`<button data-action="list" data-id="campaigns" data-filter="${status}"><i style="background:${colors[status]}"></i>${status}<b>${count}</b></button>`).join('')}</div></div></section>`;
}
function dashboard(){
 const cs=visible(),ds=docs(),target=total(cs,'target'),delivered=total(cs,'delivered');
 const outstanding=ds.filter(d=>kind(d)==='invoices'&&d.status==='Outstanding');
 const clientCount=unique(cs.map(c=>c.client)).length;
 const count=status=>cs.filter(c=>c.status===status).length;
 const cards=[
  ['Total campaigns',cs.length,role==='client'?client:'Across '+clientCount+' client'+(clientCount===1?'':'s'),'campaigns','','manager'],
  ['Live campaigns',count('Live'),count('Scheduled')+' scheduled','campaigns','Live','live'],
  ['Leads delivered',delivered.toLocaleString(),(target?Math.round(100*delivered/target):0)+'% of '+target.toLocaleString()+' target','campaigns','','leads'],
  has('invoices')?['Outstanding invoices',amount(outstanding.reduce((sum,d)=>sum+price(d),0)),outstanding.length+' awaiting payment','invoices','Outstanding','doc']:
  ['Remaining leads',(target-delivered).toLocaleString(),count('Completed')+' completed','campaigns','','mis']
 ];
 const stats=cards.map(([title,n,sub,key,f,symbol])=>`<button class="stat" data-action="list" data-id="${key}" data-filter="${f}">
 <span class="stat-label"><i>${icon(symbol)}</i>${title}</span><strong>${n}</strong><span class="stat-foot">${escapeText(sub)}</span></button>`).join('');
 const grouped=role==='success'||role==='mis',by=role==='mis'?'channel':'client';
 const rollup=grouped?`<section class="panel summary"><div class="panel-head"><h2>${by==='client'?'Client overview':'Delivery by channel'}</h2><small>Delivered / target</small></div>${
  unique(cs.map(c=>c[by])).map(k=>{
   const set=cs.filter(c=>c[by]===k);
   return `<button class="line" data-action="group" data-id="${escapeText(k)}"><span>${escapeText(k)} · ${set.length} campaigns</span><b>${total(set,'delivered')} / ${total(set,'target')}</b></button>`;
  }).join('')||empty('No activity yet.')}</section>`:'';
 const records=cs.slice(0,5).map(c=>[
  btn(c.name,'campaign','',c.id,'record'),escapeText(c.client),
  `<div class="progress"><i><span style="width:${100*c.delivered/c.target}%"></span></i>${c.delivered} / ${c.target}</div>`,
  pretty(c.ends),badge(c.status),`<button class="open" aria-label="Open ${escapeText(c.name)}" data-action="campaign" data-id="${c.id}">${icon('right')}</button>`
 ]);
 const recent=`<section class="panel recent"><div class="panel-head"><h2>Recent campaigns</h2>${btn('View all campaigns','list','arrow','campaigns','text')}</div>
 ${cs.length?table(['Campaign','Client','Lead delivery','End date','Status',''],records):empty(manages()?'Create your first campaign to start tracking delivery.':'No campaigns yet.')}</section>`;
 const billing=has('invoices')||has('orders');
 const next=cs.filter(c=>c.status!=='Completed').sort((a,b)=>a.ends.localeCompare(b.ends)).slice(0,5);
 const activity=billing?`<section class="panel summary"><div class="panel-head"><h2>Billing activity</h2><div class="tools">
 ${has('invoices')?btn('Invoices','list','doc','invoices'):''}${has('orders')?btn('Purchase orders','list','doc','orders'):''}</div></div>
 ${ds.slice(0,5).map(d=>`<button class="line" data-action="doc" data-id="${d.id}"><span>${kind(d)==='invoices'?'Invoice':'PO'} · ${escapeText(cs.find(c=>c.id===d.campaign)?.client)} · ${pretty(d.issued)}</span><b>${amount(price(d))}</b></button>`).join('')||empty('No documents issued yet.')}</section>`:
 `<section class="panel summary"><h2>Campaign deadlines</h2>${next.map(c=>`<button class="line" data-action="campaign" data-id="${c.id}"><span>${escapeText(c.name)}</span><b>${pretty(c.ends)}</b></button>`).join('')||empty('No pending deadlines.')}</section>`;
 return `<section class="stats">${stats}</section><div class="panels">${deliveryChart(cs)}${statusChart(cs)}</div>${rollup}${recent}${activity}`;
}
function table(headers,rows){
 return rows.length?`<div class="scroll"><table><thead><tr>${headers.map(h=>'<th>'+h+'</th>').join('')}</tr></thead><tbody>${rows.map(cells=>'<tr>'+cells.map(text=>'<td>'+text+'</td>').join('')+'</tr>').join('')}</tbody></table></div>`:empty('No matching records.');
}
function list(){
 const statuses={campaigns:['Scheduled','Live','Paused','Completed'],users:['Active','Inactive'],invoices:['Outstanding','Paid'],orders:['Issued']}[page];
 return `<section class="panel"><div class="pair filters">${field('search','Search','search','id="search" placeholder="Name or reference"',search)}${select('filter','Status',{'':'All statuses',...choices(statuses)},statusFilter)}</div><div id="rows">${rows()}</div></section>`;
}
function rows(){
 const match=(s,...parts)=>(!statusFilter||statusFilter===s)&&parts.join(' ').toLowerCase().includes(search.trim().toLowerCase());
 if(page==='users')return table(['User','Email','Role','Client','Status'],state.users.filter(u=>match(u.active?'Active':'Inactive',u.name,u.email,roles[u.role],u.client)).map(u=>[btn(u.name,'user','',u.id,'text'),escapeText(u.email),roles[u.role],escapeText(u.client||'—'),badge(u.active?'Active':'Inactive')]));
 if(page==='campaigns')return table(['Campaign','Client','Channel','Delivered','End date','Status'],visible().filter(c=>(!group||c[group.key]===group.value)&&match(c.status,c.name,c.client,c.channel,c.id)).map(c=>[btn(c.name,'campaign','',c.id,'record'),escapeText(c.client),escapeText(c.channel),c.delivered+' / '+c.target,pretty(c.ends),badge(c.status)]));
 const cs=visible();
 return table(['Reference','Client','Campaign','Total','Due date','Status'],docs().filter(d=>kind(d)===page).flatMap(d=>{
  const c=cs.find(c=>c.id===d.campaign);
  return match(d.status,d.id,c.name,c.client)?[[btn(d.id,'doc','',d.id,'text'),escapeText(c.client),escapeText(c.name),amount(price(d)),pretty(d.due),badge(d.status)]]:[];
 }));
}
function settings(){
 return '<section class="panel"><h2>Billing access</h2><p class="hint">Choose which documents each role can view.</p>'+form('settings',table(['Role','Invoices','Purchase orders'],Object.keys(roles).map(k=>[roles[k],...['invoices','orders'].map(t=>`<input type="checkbox" aria-label="${roles[k]} ${t}" name="${k}-${t}" ${k==='admin'?'checked disabled':state.access[k].includes(t)?'checked':''}>`)]))+
 select('period','Reporting period',{7:'Last 7 days',30:'Last 30 days'},String(state.period))+'<small>Only Super Admin can create billing documents and manage user access.</small>','Save configuration')+'</section>';
}
const hiddenId=id=>`<input type="hidden" name="id" value="${escapeText(id)}">`;
const details=obj=>'<dl>'+Object.entries(obj).map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+escapeText(value||'—')+'</dd></div>').join('')+'</dl>';
function newCampaign(){
 const suggestions='<datalist id="clients">'+options(choices(clients()))+'</datalist>';
 popup('Create campaign',form('campaign',field('name','Campaign name','text','maxlength="120"')+field('client','Client','text','list="clients" placeholder="Select or enter a client" maxlength="100"')+suggestions+
 pair(select('channel','Channel',choices(['Content syndication','Webinar','ABM','Email marketing','Telemarketing','Other'])),field('target','Lead target','number','min="1" max="10000000"'))+
 pair(field('starts','Start date','date','',state.today),field('ends','End date','date','min="'+state.today+'"'))+
 select('status','Status',choices(['Scheduled','Live','Paused','Completed']))+note,'Create campaign'));
}
function campaign(id){
 const c=visible().find(v=>v.id===id);
 if(!c)return;
 const related=docs().filter(d=>d.campaign===id);
 popup(c.name,badge(c.status)+details({'Campaign ID':c.id,Client:c.client,Channel:c.channel,Delivery:c.delivered+' / '+c.target,Start:c.starts,End:c.ends,Notes:c.notes})+
 (role==='client'?'':form('progress',hiddenId(id)+pair(field('added','New leads delivered','number',`min="0" max="${c.target-c.delivered}"`,0),manages()?select('status','Status',choices(['Scheduled','Live','Paused','Completed']),c.status):''),'Save progress'))+
 (admin()?'<div class="tools">'+btn('Create invoice','invoice','doc',id)+btn('Create PO','order','plus',id)+'</div>':'')+
 related.map(d=>btn(d.id+' · '+amount(price(d)),'doc','doc',d.id,'line')).join(''));
}
function billing(k,id){
 if(!admin())return;
 const cs=visible();
 if(!cs.length)return popup('Campaign required',empty('Create a campaign before issuing a document.')+btn('Create campaign','new','plus'));
 const title=k==='invoices'?'invoice':'purchase order';
 popup('Create '+title,form('document',`<input type="hidden" name="kind" value="${k}">`+
 select('campaign','Client and campaign',Object.fromEntries(cs.map(c=>[c.id,c.client+' · '+c.name+' · '+c.id.slice(-5)])),id)+
 pair(field('qty','Quantity','number','min="1" max="1000000"',1),field('rate','Unit rate (USD)','number','min="0.01" step="0.01" max="1000000"'))+
 field('due','Due date','date','min="'+state.today+'"')+note+'<div class="strip">Total <b id="cost">$0</b></div>','Create '+title));
}
function documentDetail(id){
 const d=docs().find(item=>item.id===id);
 if(!d)return;
 const c=visible().find(c=>c.id===d.campaign);
 popup(kind(d)==='orders'?'Purchase order':'Invoice',badge(d.status)+details({Reference:d.id,Client:c.client,Campaign:c.name,Issued:d.issued,Due:d.due,Quantity:d.qty,'Unit rate':amount(d.cents/100),Total:amount(price(d)),Notes:d.notes})+
 btn('Print / Save PDF','print','doc')+(admin()&&d.status==='Outstanding'?form('paid',hiddenId(id),'Mark as paid'):''));
}
function userForm(id){
 const u=state.users.find(u=>u.id===id);
 const locked=u&&(u.id==='admin'||u.id===state.user.id);
 const selected=u?.role||'client';
 popup(u?'Edit user':'Add user',form('member',hiddenId(id||'')+field('name','Full name','text','maxlength="80"',u?.name)+field('email','Work email','email',u?'readonly':'',u?.email)+
 select('role','Role',locked?{admin:roles.admin}:roles,selected)+
 '<div id="client-choice">'+select('client','Client',{'':'Select client',...choices(clients())},u?.client)+'</div>'+
 select('active','Account status',locked?{1:'Active'}:{1:'Active',0:'Inactive'},String(u?.active??1))+
 '<small>Assign access here. The user activates their email on the sign-in page. No email is sent by this form.</small>','Save user'));
 clientChoice();
}
function clientChoice(){
 const el=byId('client-choice');
 el.hidden=el.querySelector('select').disabled=dialog.querySelector('[name=role]').value!=='client';
}
function report(){
 const rows=[['ID','Campaign','Client','Channel','Target','Delivered','Status'],...visible().map(c=>[c.id,c.name,c.client,c.channel,c.target,c.delivered,c.status])];
 const csv=rows.map(row=>row.map(x=>'"'+(/^[\s]*[=+@-]/.test(x)?"'":'')+String(x).replaceAll('"','""')+'"').join(',')).join('\r\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='Delivery-'+state.today+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
}
// Public illustration. Never request workspace records before a verified login.
const illustration=[18,23,21,27,19,24,28,32,28,30,38,39,32,34,28,35,43,47,42,50,39,38,41,46,44,52,56,48,54,62];
function previewTrend(days){
 const values=illustration.slice(-days);
 const sum=values.reduce((a,b)=>a+b,0);
 const baseline=days===7?illustration.slice(-14,-7).reduce((a,b)=>a+b,0):928;
 byId('trend-value').textContent=sum.toLocaleString('en-US');
 byId('trend-growth').textContent='↗ '+Math.round(100*(sum/baseline-1))+'%';
 byId('trend-growth').title='Compared with the previous '+days+' days';
 document.querySelectorAll('[data-action="trend"]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.id)===days)));
 const points=values.map((v,i)=>[600*i/(days-1),170-v*2.35]);
 const line=points.reduce((path,[x,y],i)=>{
  if(!i)return 'M'+x+' '+y;
  const [lastX,lastY]=points[i-1],dx=(x-lastX)*.45;
  return path+' C'+(lastX+dx)+' '+lastY+' '+(x-dx)+' '+y+' '+x+' '+y;
 },'');
 const ticks=days===7?[0,1,2,3,4,5,6]:[0,5,10,15,20,25,29];
 byId('trend-graphic').innerHTML=`
  <svg viewBox="0 0 600 174" preserveAspectRatio="none" role="img" aria-label="Illustrative lead totals over ${days} days, up from ${values[0]} to ${values.at(-1)} per day">
    <defs>
      <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
        <stop stop-color="#ff485e" stop-opacity=".42"/><stop offset="1" stop-color="#fc243f" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="trendLine"><stop stop-color="#ed243f"/><stop offset="1" stop-color="#ff827e"/></linearGradient>
    </defs>
    <path d="M0 20H600 M0 70H600 M0 120H600 M0 170H600" stroke="#ffffff18" stroke-dasharray="4 6"/>
    <path class="demo-area" d="${line} V170 H0 Z" fill="url(#trendFill)"/>
    <path class="demo-line" d="${line}" fill="none" stroke="url(#trendLine)" stroke-width="3" vector-effect="non-scaling-stroke"/>
  </svg>
  <div class="trend-days">${ticks.map(i=>'<span>Day '+(i+1)+'</span>').join('')}</div>
  <div class="tracker" aria-hidden="true"><span></span></div>`;
 const marker=byId('trend-graphic').querySelector('.tracker');
 const move=i=>{
  marker.dataset.edge=points[i][0]<54?'left':points[i][0]>546?'right':'';
  marker.style.left=points[i][0]/6+'%';
  marker.style.top=points[i][1]/1.74+'%';
  marker.querySelector('span').textContent=values[i]+' leads';
 };
 let i=days===7?4:17;
 move(i);
 const plot=byId('trend-graphic');
 plot.onpointermove=e=>{
  const bounds=plot.getBoundingClientRect();
  i=Math.min(days-1,Math.max(0,Math.round((e.clientX-bounds.left)*(days-1)/bounds.width)));
  move(i);
 };
 clearInterval(previewTrend.timer);
 previewTrend.timer=setInterval(()=>{
  if(document.hidden||plot.matches(':hover')||document.body.classList.contains('still'))return;
  i=i>=days-3?2:i+1;
  move(i);
 },2450);
}
function motion(still){document.body.classList.toggle('still',still);byId('motion').textContent=still?'Play motion':'Pause motion'}
function profile(){
 popup(state.user.name,'<small>'+escapeText(state.user.email)+'</small>'+
 btn('Refresh records','refresh','refresh','','line')+btn(sample?'View sign-in design':'Sign out','logout','arrow','','line'));
}
function views(){
 if(state.user.role==='admin')popup('View as',Object.keys(roles).map(k=>btn(roles[k],'module',k,k,'line'+(role===k?' current':''))).join(''));
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;
 const {action,id,filter,auth}=b.dataset;
 if(auth){recovery='';return setAuth(auth)}
 const actions={
  views,trend:()=>previewTrend(Number(id)),period:()=>{chartDays=Number(id);render()},
  motion:()=>motion(!document.body.classList.contains('still')),
  reveal:()=>{const p=byId('password');p.type=p.type==='password'?'text':'password';b.setAttribute('aria-label',p.type==='text'?'Hide password':'Show password')},
  close:()=>dialog.close(),sample:async()=>activate(await request('load')),home:()=>go(''),module:()=>switchRole(id),
  client:()=>{role='client';client=id;go('')},list:()=>go(id,filter),group:()=>go('campaigns','',id,{key:role==='mis'?'channel':'client',value:id}),
  campaign:()=>campaign(id),new:newCampaign,invoice:()=>billing('invoices',id),order:()=>billing('orders',id),bill:()=>billing(id),doc:()=>documentDetail(id),user:()=>userForm(id),
  print:()=>window.print(),export:report,profile,refresh:async()=>activate(await request('load')),
  logout:async()=>{if(!sample)await request('logout');signIn()},
  day:()=>{const items=visible().map(c=>[c,total(state.history.filter(h=>h.date===id&&h.campaign===c.id),'leads')]).filter(([,n])=>n);
   popup('Delivery · '+pretty(id),items.map(([c,n])=>btn(c.name+' · '+n+' leads','campaign','manager',c.id,'line')).join('')||empty('No deliveries for this date.'))}
 };
 try{await actions[action]?.()}catch(error){toast(error.message)}
});
document.addEventListener('input',({target:t})=>{
 if(t.id==='search'){group=null;search=t.value;byId('rows').innerHTML=rows()}
 if(['qty','rate'].includes(t.name)){const f=t.form.elements;byId('cost').textContent=amount(Number(f.qty.value)*Math.round(100*Number(f.rate.value))/100)}
 if(t.name==='starts')t.form.elements.ends.min=t.value;
});
document.addEventListener('change',({target:t})=>{
 if(t.name==='role')clientChoice();
 if(t.name==='filter'){statusFilter=t.value;byId('rows').innerHTML=rows()}
});
document.addEventListener('submit',async e=>{
 e.preventDefault();
 const f=e.target,auth=f.id==='auth',action=auth?authMode:f.dataset.save;
 const submit=f.querySelector('button:not([type=button])');if(submit.disabled)return;
 const inData=Object.fromEntries(new FormData(f));
 const message=auth?byId('auth-message'):f.querySelector('.error');message.textContent='';
 submit.disabled=true;
 try{
  if(auth){
   if(sample)return;
   const res=await request(action,{...inData,token:recovery});
   byId('password').value='';
   if(action==='login')activate(await request('load'));else{recovery='';setAuth('login');message.textContent=res.message}
   return;
  }
  const result=await request(action,inData);
  if(result.user.role!==state.user.role || result.user.client!==state.user.client)return activate(result);
  state=result;if(action==='settings')chartDays=result.period;
  dialog.close();
  if(action==='campaign')go('campaigns');else if(action==='document')go(inData.kind);else if(action==='member')go('users');else render();
  toast(({campaign:'Campaign created',document:'Document created',member:'User saved',progress:'Progress saved',paid:'Invoice marked paid',settings:'Settings saved'})[action]);
 }catch(err){message.textContent=err.message}
 finally{submit.disabled=false}
});
async function start(){
 document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
 motion(matchMedia('(prefers-reduced-motion: reduce)').matches);
 const hash=new URLSearchParams(location.hash.slice(1));
 if(location.hash&&!(sample&&hash.has('login')))history.replaceState(null,'',location.pathname);
 if(sample&&hash.has('login'))return signIn();
 if(!sample&&hash.get('type')==='recovery'&&hash.get('access_token')){
  recovery=hash.get('access_token');signIn();setAuth('reset');return;
 }
 try{const data=await request('load');if(data.user)activate(data);else signIn(hash.has('error')?'This link is invalid or expired.':'')}
 catch(e){signIn(e.message||'Cannot reach the portal. Please try again.')}
}
start();
