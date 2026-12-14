'use strict';
const byId=id=>document.getElementById(id);
const escapeText=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const symbols={
 book:'M12 5Q8 2 2 4v15q6-2 10 1 4-3 10-1V4q-6-2-10 1v15',
 list:'M9 6h12M9 12h12M9 18h12M2 5l2 2 3-4M2 11l2 2 3-4M2 17l2 2 3-4',
 history:'M3 11a9 9 0 1 1 2 7M3 4v7h7M12 7v6l4 2',
 search:'M10 3a7 7 0 1 0 0 14 7 7 0 1 0 0-14M15 15l6 6',
 upload:'M12 16V3M7 8l5-5 5 5M4 17v4h16v-4',
 edit:'M3 21l5-1L21 7l-4-4L4 16zM14 6l4 4',
 trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
 pause:'M8 5v14M16 5v14',play:'M6 4l13 8-13 8z',check:'M4 12l5 5L20 6',
 enter:'M10 17l5-5-5-5M15 12H3M14 3h5a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-5',
 eyeOff:'M3 3l18 18M9.5 5.4C15 4 20 8 22 12l-2.5 3.3M6 6.7Q3 9 2 12q8 12 16 5M10 10a3 3 0 0 0 4 4',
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
const clients=()=>configured('client');
const visible=()=>state.campaigns.filter(c=>role!=='client'||c.client===client);
const kind=d=>d.id.startsWith('INV-')?'invoices':'orders';
function docs(){
 const ids=new Set(visible().map(c=>c.id));
 return state.documents.filter(d=>ids.has(d.campaign)&&has(kind(d)));
}
function toast(msg){byId('toast').textContent=msg;clearTimeout(toast.timer);toast.timer=setTimeout(()=>byId('toast').textContent='',3000)}
function popup(title,body,kind=''){
 dialog.className=kind;
 dialog.innerHTML=`<div class="panel-head"><h2 id="dialog-title">${escapeText(title)}</h2><button class="circle" aria-label="Close" data-action="close">${icon('close')}</button></div>${body}`;
 if(!dialog.open)dialog.showModal();
 dialog.querySelector('h2').tabIndex=-1;
 dialog.querySelector('h2').focus({preventScroll:true});
 dialog.scrollTop=0;
}
function form(action,body,submit){
 return `<form data-save="${action}">${body}<p class="error" role="alert"></p><div class="form-actions">${btn('Cancel',action==='settings'?'home':'close')}<button class="pill primary">${submit}</button></div></form>`;
}
async function request(action,body={}){
 if(sample)return window.samplePortal(action,{...body});
 const multipart=Object.values(body).some(v=>v instanceof File);
 const headers={'X-Portal':'1'};
 let payload;
 if(multipart){
  payload=new FormData();
  for(const [key,v] of Object.entries({...body,action}))payload.append(key,v);
 }else{
  headers['Content-Type']='application/json';
  payload=JSON.stringify({...body,action});
 }
 const response=await fetch('api.php',{method:'POST',headers,body:payload});
 if(action==='download'&&response.ok)return response.blob();
 if(response.status===413)throw Error('File too large for the server upload limit.');
 const data=await response.json();
 if(!response.ok){
  if(state && [401,403].includes(response.status))signIn(data.error);
  throw Error(data.error||'Request failed.');
 }
 return data;
}
// Remember only an explicitly selected work email on this device.
function rememberedEmail(email){
 const key='arkentech.portal.email';
 try{
  if(email===undefined)return localStorage.getItem(key)||'';
  if(email)localStorage.setItem(key,email);
  else localStorage.removeItem(key);
 }catch{return ''}
}
function signIn(msg=''){
 if(sample&&location.hash!=='#login')history.replaceState(null,'',location.pathname+'#login');
 state=null;dialog.close();dialog.replaceChildren();byId('profile').replaceChildren();byId('view').replaceChildren();byId('modules').replaceChildren();byId('app').hidden=true;byId('main').replaceChildren();byId('login').hidden=false;
 document.title='Sign in · Arkentech Solutions';
 setAuth('login');byId('auth-message').textContent=msg;
 if(!sample){
  const email=rememberedEmail();
  byId('login-email').value=email;
  byId('remember-email').checked=Boolean(email);
 }
}
function setAuth(mode){
 authMode=mode;
 const [title,copy,verb]={
  login:['Welcome back!',sample?'Explore the Arkentech campaign portal.':'Sign in to your Arkentech campaign portal.','Sign in'],
  recover:['Reset your password.','Enter your work email to request a reset link.','Send reset link'],
  reset:['Choose a password.','Use at least 10 characters.','Save password'],
  activate:['Activate your account.','Use the email assigned by your Super Admin and a password of at least 10 characters.','Activate account']
 }[mode];
 byId('auth-title').textContent=title;byId('auth-copy').textContent=copy;
 byId('email-label').hidden=byId('auth').elements.email.disabled=mode==='reset';
 byId('password-label').hidden=byId('password').disabled=mode==='recover';
 byId('password').value='';byId('password').type='password';byId('password').minLength=mode==='login'?1:10;
 byId('password').autocomplete=mode==='login'?'current-password':'new-password';
 byId('login-options').hidden=mode!=='login';
 byId('activate').dataset.auth=mode==='login'?'activate':'login';
 byId('activate').textContent=mode==='login'?'Activate your account':'Back to sign in';
 const toggle=byId('password-label').querySelector('button');
 toggle.setAttribute('aria-label','Show password');
 toggle.innerHTML=icon('eyeOff');
 byId('access-help').hidden=mode!=='login';
 byId('signin-label').textContent=verb;byId('auth-message').textContent='';
 if(sample){
  byId('login-options').hidden=byId('signin').hidden=true;
  byId('access-help').textContent='Sample data only. No sign-in required.';
  byId('login-email').placeholder='admin@example.com';
  byId('password').placeholder='••••••••••';
  byId('login-email').readOnly=byId('password').readOnly=true;
  byId('auth').querySelectorAll('button').forEach(e=>e.disabled=true);
  byId('activate').hidden=true;byId('sample').hidden=false;
 }
}
function activate(data){
 if(!data.user)return signIn('Please sign in again.');
 if(sample&&location.hash)history.replaceState(null,'',location.pathname);
 state=data;chartDays=data.period;role=data.user.role;client=data.user.client;byId('login').hidden=true;byId('app').hidden=false;
 go('');
}
function go(next,filter='',term='',scope=null){
 group=scope;filters={};sortKey='';
 dialog.close();page=next;statusFilter=filter;search=term;render();byId('main').scrollTo(0,0);window.scrollTo(0,0);
}
function menuItem(label,action,symbol,id='',selected=false){
 return `<button type="button" class="menu-item" data-action="${action}" data-id="${escapeText(id)}" ${selected?'aria-current="true"':''}>
  ${icon(symbol)}<span>${escapeText(label)}</span>${selected?icon('check'):''}</button>`;
}
function switchRole(key){
 if(state.user.role!=='admin'&&key!==state.user.role)return;
 if(key==='client' && state.user.role==='admin'){
  popup('Choose a client',clients().map(c=>menuItem(c,'client','client',c,role==='client'&&client===c)).join('')||empty('Add an organisation in Configuration first.'),'rail-menu');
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
 view.innerHTML=icon(role)+'<span><small>Viewing as</small>'+roles[role]+'</span>'+icon('down');
 const initials=state.user.name.trim().split(/\s+/).map(t=>t[0]).slice(0,2).join('');
 byId('profile').innerHTML=`<span class="avatar">${escapeText(initials)}</span><span>${escapeText(state.user.name)}<small>${escapeText(state.user.email)}</small></span>${icon('menu')}`;
 byId('profile').title=state.user.name+' · '+state.user.email;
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
  ${page==='settings'?'<div class="config-kicker">Super Admin</div>':''}
  <div class="row"><h1>${heading}</h1>${sample?'<span class="demo">Demo</span>':''}</div>
  <p>${page==='settings'?'Manage organisations, campaign options, guides, email templates and billing permissions.':icon('calendar')+date+(role==='client'?' · '+escapeText(client):'')}</p>
 </div><div class="tools">${actions}</div></div>${tabs}`+
 (!page?dashboard():page==='settings'?settings():list());
 watchRows();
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
 <div class="key">${counts.map(({status,count})=>`<button data-action="list" data-id="campaigns" data-filter="${status}"><i style="background:${colors[status]}"></i>${stages[status]}<b>${count}</b></button>`).join('')}</div></div></section>`;
}
function dashboard(){
 const cs=visible(),ds=docs(),target=total(cs,'target'),delivered=total(cs,'delivered');
 const outstanding=ds.filter(d=>kind(d)==='invoices'&&d.status==='Outstanding');
 const clientCount=unique(cs.map(c=>c.client)).length;
 const count=status=>cs.filter(c=>c.status===status).length;
 const cards=[
  ['Total campaigns',cs.length,role==='client'?client:'Across '+clientCount+' client'+(clientCount===1?'':'s'),'campaigns','','manager'],
  ['In progress',count('Live'),count('Scheduled')+' created','campaigns','Live','live'],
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
  pretty(c.ends),stageBadge(c),`<button class="open" aria-label="Open ${escapeText(c.name)}" data-action="campaign" data-id="${c.id}">${icon('right')}</button>`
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
 if(page==='campaigns')return campaignList();
 const statuses={campaigns:['Scheduled','Live','Paused','Completed'],users:['Active','Inactive'],invoices:['Outstanding','Paid'],orders:['Issued']}[page];
 return `<section class="panel"><div class="pair filters">${field('search','Search','search','id="search" placeholder="Name or reference"',search)}${select('filter','Status',{'':'All statuses',...choices(statuses)},statusFilter)}</div><div id="rows">${rows()}</div></section>`;
}
function rows(){
 const match=(s,...parts)=>(!statusFilter||statusFilter===s)&&parts.join(' ').toLowerCase().includes(search.trim().toLowerCase());
 if(page==='users')return table(['User','Email','Role','Client','Status'],state.users.filter(u=>match(u.active?'Active':'Inactive',u.name,u.email,roles[u.role],u.client)).map(u=>[btn(u.name,'user','',u.id,'text'),escapeText(u.email),roles[u.role],escapeText(u.client||'—'),badge(u.active?'Active':'Inactive')]));
 if(page==='campaigns')return campaignTable();
 const cs=visible();
 return table(['Reference','Client','Campaign','Total','Due date','Status'],docs().filter(d=>kind(d)===page).flatMap(d=>{
  const c=cs.find(c=>c.id===d.campaign);
  return match(d.status,d.id,c.name,c.client)?[[btn(d.id,'doc','',d.id,'text'),escapeText(c.client),escapeText(c.name),amount(price(d)),pretty(d.due),badge(d.status)]]:[];
 }));
}
function billingSettings(){
 return '<section class="panel"><h2>Billing access</h2><p class="hint">Choose which documents each role can view.</p>'+form('settings',table(['Role','Invoices','Purchase orders'],Object.keys(roles).map(k=>[roles[k],...['invoices','orders'].map(t=>`<input type="checkbox" aria-label="${roles[k]} ${t}" name="${k}-${t}" ${k==='admin'?'checked disabled':state.access[k].includes(t)?'checked':''}>`)]))+
 select('period','Reporting period',{7:'Last 7 days',30:'Last 30 days'},String(state.period))+'<small>Only Super Admin can create billing documents and manage user access.</small>','Save configuration')+'</section>';
}
const hiddenId=id=>`<input type="hidden" name="id" value="${escapeText(id)}">`;
const details=obj=>'<dl>'+Object.entries(obj).map(([label,value])=>'<div><dt>'+label+'</dt><dd>'+escapeText(value||'—')+'</dd></div>').join('')+'</dl>';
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
 '<div id="client-choice">'+select('client','Client',{'':'Select client',...choices(unique([...clients(),...(u?.client?[u.client]:[])]))},u?.client)+'</div>'+
 select('active','Account status',locked?{1:'Active'}:{1:'Active',0:'Inactive'},String(u?.active??1))+
 '<small>Assign access here. The user activates their email on the sign-in page. No email is sent by this form.</small>','Save user'));
 clientChoice();
}
function clientChoice(){
 const el=byId('client-choice');
 el.hidden=el.querySelector('select').disabled=dialog.querySelector('[name=role]').value!=='client';
}
function report(){
 const rows=[['ID','Campaign','Client','Channel','Target','Delivered','Status','Pending','Invalid'],...(page==='campaigns'?campaignRows():visible()).map(c=>[c.id,c.name,c.client,c.channel,c.target,c.delivered,stages[c.status],c.pending,c.invalid])];
 const csv=rows.map(row=>row.map(x=>'"'+(/^[\s]*[=+@-]/.test(x)?"'":'')+String(x).replaceAll('"','""')+'"').join(',')).join('\r\n');
 saveFile(new Blob([csv],{type:'text/csv'}),'Delivery-'+state.today+'.csv');
}
function profile(){
 const guides=state.config.filter(x=>x.kind==='guides'&&x.active);
 popup(state.user.name,`<p class="menu-email">${escapeText(state.user.email)}</p>`+
 (guides.length?menuItem('Guides','guides','book'):'')+
 menuItem('Refresh records','refresh','refresh')+menuItem(sample?'View sign-in page':'Sign out','logout','arrow'),'rail-menu');
}
function views(){
 if(state.user.role==='admin')popup('View as',Object.keys(roles).map(k=>menuItem(roles[k],'module',k,k,role===k)).join(''),'rail-menu');
}
function dailyDelivery(id){
 const counts=new Map();
 for(const h of state.history)if(h.date===id)counts.set(h.campaign,(counts.get(h.campaign)||0)+h.leads);
 const items=visible().filter(c=>counts.get(c.id)>0).sort((a,b)=>counts.get(b.id)-counts.get(a.id));
 const sum=items.reduce((n,c)=>n+counts.get(c.id),0);
 popup('Delivery · '+pretty(id),items.length?`<div class="delivery-total"><span>${items.length} campaign${items.length===1?'':'s'}</span><b>${sum.toLocaleString()} lead${sum===1?'':'s'}</b></div>
 <div class="delivery-list">${items.map(c=>`<button class="menu-item" data-action="campaign" data-id="${c.id}">
 ${icon('manager')}<span>${escapeText(c.name)}<small>${escapeText(c.client)}</small></span><b>${counts.get(c.id).toLocaleString()}</b>${icon('right')}</button>`).join('')}</div>`:empty('No deliveries for this date.'),'daily');
}
dialog.addEventListener('click',e=>{
 if(e.target!==dialog)return;
 const r=dialog.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();
});
document.addEventListener('click',async e=>{
 const b=e.target.closest('button');if(!b)return;
 const {action,id,filter,auth}=b.dataset;
 if(auth){recovery='';return setAuth(auth)}
 const actions={
  views,period:()=>{chartDays=Number(id);render()},
  reveal:()=>{const p=byId('password');p.type=p.type==='password'?'text':'password';b.innerHTML=icon(p.type==='text'?'eye':'eyeOff');b.setAttribute('aria-label',p.type==='text'?'Hide password':'Show password')},
  close:()=>dialog.close(),sample:async()=>activate(await request('load')),home:()=>go(''),module:()=>switchRole(id),
  client:()=>{role='client';client=id;go('')},list:()=>go(id,filter),group:()=>go('campaigns','',id,{key:role==='mis'?'channel':'client',value:id}),
  campaign:()=>campaign(id),new:()=>newCampaign(),edit:()=>newCampaign(id),
  template:()=>saveFile(new Blob(['Email,First name,Last name,Company\r\n'],{type:'text/csv'}),'Lead-template.csv'),
  upload:()=>uploadDialog(id),downloadFile:()=>downloadFile(id),
  manual:()=>popup('Record delivered leads',form('progress',hiddenId(id)+field('added','Additional leads delivered','number','min="1" max="'+remaining(campaignBy(id))+'"')+'<small>Use only for leads delivered outside the portal. Manual counts cannot be checked for duplicate emails.</small>','Save progress')),
  approve:()=>confirmReview(id,action),reject:()=>confirmReview(id,action),
  remove:()=>confirmChange(action,id),complete:()=>confirmChange(action,id),pause:()=>confirmChange(action,id),resume:()=>confirmChange(action,id),
  filters:filterDialog,resetFilters:()=>go('campaigns'),
  stage:()=>{statusFilter=id;render()},
  sort:()=>{direction=sortKey===id?-direction:1;sortKey=id;refreshRows()},
  scroll:()=>{autoScroll=!autoScroll;b.setAttribute('aria-pressed',autoScroll);b.innerHTML=icon(autoScroll?'pause':'play')+'Auto-scroll';watchRows()},
  invoice:()=>billing('invoices',id),order:()=>billing('orders',id),bill:()=>billing(id),doc:()=>documentDetail(id),user:()=>userForm(id),
  print:()=>window.print(),export:report,profile,refresh:async()=>activate(await request('load')),
  logout:async()=>{if(!sample)await request('logout');signIn()},
  day:()=>dailyDelivery(id),guides:showGuides,
  configTab:()=>openConfig(id),configEdit:()=>configEdit(id),configRead:()=>configRead(id),
  configToggle:()=>configToggle(id),copyTemplate:()=>copyTemplate(id)
 };
 try{await actions[action]?.()}catch(error){toast(error.message)}
});
document.addEventListener('input',({target:t})=>{
 if(t.id==='search'){group=null;search=t.value;refreshRows()}
 if(['qty','rate'].includes(t.name)){const f=t.form.elements;byId('cost').textContent=amount(Number(f.qty.value)*Math.round(100*Number(f.rate.value))/100)}
 if(t.name==='starts')t.form.elements.ends.min=t.value;
});
document.addEventListener('change',({target:t})=>{
 if(t.id==='remember-email'&&!t.checked)rememberedEmail('');
 if(t.name==='role')clientChoice();
 if(t.name==='filter'){statusFilter=t.value;refreshRows()}
});
document.addEventListener('submit',async e=>{
 e.preventDefault();
 const f=e.target,auth=f.id==='auth',action=auth?authMode:f.dataset.save;
 const submit=f.querySelector('button:not([type=button])');if(submit.disabled)return;
 const inData=Object.fromEntries([...new FormData(f)].filter(([,v])=>!(v instanceof File)||v.name));
 if(action==='filters'){
  filters=Object.fromEntries(Object.entries(inData).filter(([,v])=>v));
  dialog.close();render();return;
 }
 const message=auth?byId('auth-message'):f.querySelector('.error');message.textContent='';
 submit.disabled=true;
 try{
  if(auth){
   if(sample)return;
   const res=await request(action,{...inData,token:recovery});
   byId('password').value='';
   if(action==='login'){
    rememberedEmail(byId('remember-email').checked?inData.email.trim():'');
    activate(await request('load'));
   }else{recovery='';setAuth('login');message.textContent=res.message}
   return;
  }
  const result=await request(action,inData);
  if(result.user.role!==state.user.role || result.user.client!==state.user.client)return activate(result);
  state=result;if(action==='settings')chartDays=result.period;
  dialog.close();
  if(['upload','review','progress'].includes(action)||(action==='campaign'&&inData.id)){
   render();campaign(inData.id);
  }else if(action==='campaign')go('campaigns');else if(action==='document')go(inData.kind);else if(action==='member')go('users');else render();
  if(action==='config')document.querySelector('.config-tabs .selected')?.scrollIntoView({block:'nearest',inline:'nearest'});
  toast(({campaign:inData.id?'Changes saved':'Campaign created',upload:'Lead counts updated',review:'Review saved',remove:'Campaign deleted',document:'Document created',member:'User saved',progress:'Progress saved',paid:'Invoice marked paid',config:'Configuration saved',settings:'Settings saved'})[action]);
 }catch(err){message.textContent=err.message}
 finally{submit.disabled=false}
});
// Each figure leans from the same baseline and moves its face independently.
function setupLoginArt(){
 const login=byId('login'),crew=byId('crew'),password=byId('password');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const figures=Array.from(crew.querySelectorAll('.character'),el=>({
  el,face:el.querySelector('.face'),pupils:el.querySelector('.pupils'),angle:Number(el.dataset.lean)
 }));
 let pointer,frame;
 function paint(){
  frame=0;
  if(login.hidden)return;
  const secret=document.activeElement===password||(!password.disabled&&password.type==='text');
  crew.classList.toggle('shy',secret);
  const rect=crew.getBoundingClientRect();
  const clamp=x=>Math.min(1,Math.max(-1,x));
  const follow=pointer&&!reduced.matches;
  const x=reduced.matches?0:secret?-.72:follow?clamp((pointer.x-rect.left-rect.width*.46)/(rect.width*.72)):0;
  const y=secret||!follow?0:clamp((pointer.y-rect.top-rect.height*.45)/rect.height);
  for(const {el,face,pupils,angle} of figures){
   el.style.transform='skewX('+(-x*angle)+'deg)';
   face.style.transform='translate('+(x*(angle===5?36:18))+'px,'+(y*13)+'px)';
   if(pupils)pupils.style.transform='translate('+x*3.2+'px,'+y*3+'px)';
  }
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(paint)}
 function reset(){pointer=null;schedule()}
 function track(e){pointer={x:e.clientX,y:e.clientY};schedule()}
 login.addEventListener('pointermove',track);
 login.addEventListener('pointerdown',track);
 login.addEventListener('pointerup',e=>{if(e.pointerType==='touch')reset()});
 login.addEventListener('pointerleave',reset);
 login.addEventListener('pointercancel',reset);
 login.addEventListener('focusin',schedule);
 login.addEventListener('focusout',schedule);
 login.addEventListener('click',schedule);
 window.addEventListener('blur',reset);
 reduced.addEventListener('change',reset);
}
setupLoginArt();
async function start(){
 document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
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
