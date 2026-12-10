const paths = {
  users:'<circle cx="9" cy="8" r="3.5"/><path d="M2 20v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v2M16 5a3.5 3.5 0 0 1 0 7m2 2a5 5 0 0 1 4 5v1"/>',
  configuration:'<path d="M3 6h4m4 0h10M3 12h11m4 0h3M3 18h5m4 0h9"/><circle cx="9" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="10" cy="18" r="2"/>',
  edit:'<path d="m16 4 4 4M4 16 17 3q1-1 2 0l2 2q1 1 0 2L8 20l-5 1z"/>',
  download:'<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>',
  report:'<path d="M4 3v17h17M9 15v-4m5 4V5m5 10V8"/>',
  panel:'<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16"/>',
  dashboard:'<rect x="3" y="3" width="7" height="7" rx="1.7"/><rect x="14" y="3" width="7" height="7" rx="1.7"/><rect x="3" y="14" width="7" height="7" rx="1.7"/><rect x="14" y="14" width="7" height="7" rx="1.7"/>',
  campaigns:'<path d="m4 10 15-6v15L4 14zM6 15l1 5h4l-2-5M22 9v5"/>',
  invoices:'<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6m-6 4h6"/>',
  orders:'<rect x="5" y="5" width="14" height="16" rx="2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6m-6 4h4"/>',
  layers:'<path d="m12 3 9 5-9 5-9-5 9-5zM3 12l9 5 9-5M3 16l9 5 9-5"/>',
  search:'<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 5 5"/>',
  live:'<circle cx="12" cy="12" r="1.8"/><path d="M8 8a6 6 0 0 0 0 8m8-8a6 6 0 0 1 0 8M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14"/>',
  right:'<path d="m9 6 6 6-6 6"/>',left:'<path d="m15 6-6 6 6 6"/>',down:'<path d="m6 9 6 6 6-6"/>',arrow:'<path d="M4 12h15m-6-6 6 6-6 6"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',x:'<path d="m6 6 12 12M18 6 6 18"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v5m10-5v5M3 11h18"/>',
  cloud:'<path d="M7 18h10a4 4 0 0 0 .2-8A6 6 0 0 0 6 9.5 4.3 4.3 0 0 0 7 18z"/>',
  orbit:'<circle cx="12" cy="12" r="6"/><ellipse cx="12" cy="12" rx="11" ry="4" transform="rotate(-35 12 12)"/>',
  bars:'<path d="m3 18 5-11h3L6 18zm7 0 5-11h3l-5 11zm7 0 4-9"/>',
  shield:'<path d="m12 3 8 3v6c0 5-8 9-8 9s-8-4-8-9V6z"/>',
  switch:'<path d="m8 9 4-4 4 4m-8 6 4 4 4-4"/>',check:'<path d="m4 12 5 5L20 6"/>',
  sliders:'<path d="M4 7h9m4 0h3M4 17h3m4 0h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>'
};
const icon = (name,size=19) => '<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[name]||'')+'</svg>';
const tabs = {dashboard:'Dashboard',campaigns:'Campaigns',invoices:'Invoices',orders:'Purchase Orders',users:'Users',configuration:'Configuration'};
const escapeHtml = value => String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
const cash = value=> new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:Number.isInteger(value)?0:2}).format(value);
const dateText = (key,options={month:'short',day:'numeric'})=> new Date(key+'T12:00:00').toLocaleDateString('en-US', options);
const findCampaign = id=>campaigns.find(c=>c.id===id);
const $ = id=>document.getElementById(id);
const dialog=$('dialog'), modal=$('modal');
const storagePrefix='arkentech.portal.order.v1.';
let tab='dashboard', filter='All', query='', days=workspace.period;
let selected=dayKey(today), month=new Date(today.getFullYear(),today.getMonth(),1);
function storedOrders(){
  const rows=Object.keys(localStorage).filter(key=>key.startsWith(storagePrefix)).map(key=>JSON.parse(localStorage.getItem(key)));
  return rows.filter(d=>d && typeof d.id==='string' && /^PO-[A-Z0-9-]+$/.test(d.id) && findCampaign(d.campaign) && Number.isFinite(d.amount) && /^\d{4}-\d{2}-\d{2}$/.test(d.issued) && /^\d{4}-\d{2}-\d{2}$/.test(d.due) && d.status==='Issued');
}
let orders=[];
try{orders=storedOrders()}catch{ /* Sample records remain available when storage is disabled. */ }
const visibleCampaigns=()=>campaigns.filter(c=>currentUser.role!=='client'||c.client===currentUser.client);
const documents=()=>[...orders,...sampleDocs].filter(d=>canView(docType(d)) && visibleCampaigns().some(c=>c.id===d.campaign)).sort((a,b)=>b.issued.localeCompare(a.issued)||(b.createdAt||0)-(a.createdAt||0));
const docType=d=>d.id.startsWith('INV')?'invoices':'orders';
const badge=s=>'<span class="badge '+s.toLowerCase()+'"><i></i>'+escapeHtml(s)+'</span>';
const tile=(name,color)=>'<span class="tile '+color+'">'+icon(name)+'</span>';
function route(){
  const key=location.hash.slice(1);
  if(dialog.open)dialog.close();
  tab=canView(key)?key:'dashboard';
  if(key && key!==tab && key!=='main')history.replaceState(null,'','#dashboard');
  filter='All';query='';render();
}
function navigate(key,nextFilter='All',nextQuery=''){
  if(!canView(key))return;
  if(location.hash!=='#'+key)history.pushState(null,'','#'+key);
  tab=key;filter=nextFilter;query=nextQuery;render();window.scrollTo(0,0);
}
function render(){
  document.title=tabs[tab]+' · Arkentech Portal';
  $('crumb').textContent=tabs[tab];
  $('navigation').innerHTML=Object.entries(tabs).filter(([key])=>canView(key)).map(([key,title])=>'<a href="#'+key+'" aria-label="'+title+'" '+(key===tab?'aria-current="page"':'')+'>'+icon(key)+'<span>'+title+'</span></a>').join('');
  const roleName=roles[currentUser.role][0];
  $('module').innerHTML=icon(roles[currentUser.role][2],16)+'<span>'+roleName+'</span>'+icon('down',15);
  $('module').setAttribute('aria-label','Switch module, current module '+roleName);
  $('account').innerHTML='<span class="avatar">'+initials(currentUser.name)+'</span><span><strong>'+escapeHtml(currentUser.name)+'</strong><small>Switch demo account</small></span>'+icon('switch',16);
  const subtitles={
    dashboard:(currentUser.client?escapeHtml(currentUser.client)+' · ':'')+today.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'}),
    campaigns:canManage()?'Select a campaign to review delivery or change its status.':'Track campaign status and lead delivery.',
    invoices:'Review invoices by campaign.',orders:'Review purchase orders by campaign and client.',
    users:'Manage demo profiles and assign each user to a module.',
    configuration:'Choose which billing tabs each module can view in this browser.'
  };
  const content=tab==='dashboard'?dashboard():tab==='configuration'?configuration():listPage();
  $('main').innerHTML='<div class="heading"><div><h1>'+tabs[tab]+'</h1><p>'+subtitles[tab]+'</p></div>'+headingAction(tab)+'</div>'+content;
}
const flatNumber=n=>n.toLocaleString('en-US');
function metrics(){
  const cs=visibleCampaigns(),ds=documents(),live=cs.filter(c=>c.status==='Live').length, inv=ds.filter(d=>docType(d)==='invoices'),po=ds.filter(d=>docType(d)==='orders');
  const cards=[
    ['Total campaigns',cs.length,'campaigns','All','Across '+new Set(cs.map(c=>c.client)).size+' client'+(new Set(cs.map(c=>c.client)).size===1?'':'s'),'campaigns','blue'],
    ['Live campaigns',live,'campaigns','Live',(cs.length-live)+' currently offline','live','green'],
    ['Invoices',inv.length,'invoices','All',inv.filter(d=>d.status==='Outstanding').length+' outstanding','invoices','purple'],
    ['Purchase orders',po.length,'orders','All','Total '+cash(po.reduce((n,d)=>n+d.amount,0)),'orders','orange']
  ];
  const delivered=cs.reduce((sum,c)=>sum+c.delivered,0), target=cs.reduce((sum,c)=>sum+c.target,0);
  if(!canView('invoices'))cards[2]=['Delivered leads',delivered,'campaigns','All','Of '+flatNumber(target)+' targeted','report','purple'];
  if(!canView('orders'))cards[3]=['Remaining leads',target-delivered,'campaigns','All',Math.round(100*delivered/target)+'% delivered','layers','orange'];
  return '<div class="metrics">'+cards.map(([label,n,key,f,sub,ic,color],i)=>'<button class="metric '+(i===0?'featured':'')+'" data-go="'+key+'" data-filter="'+f+'"><span class="metric-top">'+tile(ic,color)+'<span>'+label+'</span></span><strong>'+flatNumber(n)+'</strong><small>'+sub+'</small></button>').join('')+'</div>';
}
function chart(){
  const ids=new Set(visibleCampaigns().map(c=>c.id));
  const hist=deliveryHistory.filter(d=>ids.has(d.campaign));
  const values=Array.from({length:days},(_,i)=>hist.filter(d=>d.date===shiftDay(i-days+1)).reduce((n,d)=>n+d.leads,0));
  const max=Math.max(4,Math.ceil(Math.max(...values)/4)*4),w=660,h=127;
  const pts=values.map((v,i)=>[i*w/(days-1),h-v/max*h]);
  // A monotone horizontal tangent at each sample preserves the measured extrema.
  let line='M'+pts[0].join(' ');
  pts.slice(1).forEach(([x,y],i)=>{const [px,py]=pts[i],mid=(px+x)/2;line+=' C'+mid+' '+py+' '+mid+' '+y+' '+x+' '+y});
  const labels=[0,1,2,3,4].map(i=>dateText(shiftDay(Math.round(i*(days-1)/4)-days+1)));
  const total=values.reduce((n,v)=>n+v,0);
  return '<section class="card chart-card"><div class="card-head"><h2>Campaign performance</h2><select aria-label="Reporting period" id="period"><option value="7" '+(days===7?'selected':'')+'>Last 7 days</option><option value="30" '+(days===30?'selected':'')+'>Last 30 days</option></select></div><div class="chart-value">'+flatNumber(total)+'<span>Leads delivered</span></div><div class="plot"><div class="axis">'+[4,3,2,1,0].map(n=>'<span>'+n*max/4+'</span>').join('')+'</div><div class="graph"><svg viewBox="0 0 660 127" preserveAspectRatio="none" role="img" aria-label="'+total+' leads delivered in the last '+days+' days"><defs><linearGradient id="fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="var(--brand-accent)" stop-opacity=".27"/><stop offset="100%" stop-color="var(--brand-accent)" stop-opacity=".015"/></linearGradient></defs>'+[0,1,2,3,4].map(i=>'<path d="M0 '+i*h/4+'H660" stroke="var(--line)" stroke-dasharray="3 4"/>').join('')+'<path d="'+line+' L660 127H0Z" fill="url(#fill)"/><path d="'+line+'" fill="none" stroke="var(--brand)" stroke-width="3" vector-effect="non-scaling-stroke"/></svg><div class="xlabels">'+labels.map(s=>'<span>'+s+'</span>').join('')+'</div></div></div></section>';
}
function calendar(){
  const ds=documents(),start=new Date(month),count=new Date(month.getFullYear(),month.getMonth()+1,0).getDate();
  const monday=(start.getDay()+6)%7;
  let cells='';
  for(let i=0;i<Math.ceil((monday+count)/7)*7;i++){
    const date=new Date(month.getFullYear(),month.getMonth(),1+i-monday),key=dayKey(date);
    cells+='<button class="day '+(date.getMonth()!==month.getMonth()?'dim ':'')+(selected===key?'chosen':'')+'" data-date="'+key+'" aria-label="'+date.toDateString()+'" aria-pressed="'+(selected===key)+'">'+date.getDate()+(ds.some(d=>d.due===key&&d.status!=='Paid')?'<i></i>':'')+'</button>';
  }
  const upcoming=ds.filter(d=>d.status!=='Paid'&&d.due>=selected).sort((a,b)=>a.due.localeCompare(b.due)).slice(0,2);
  return '<section class="card calendar-card"><div class="card-head"><h2>Calendar</h2>'+icon('calendar',18)+'</div><div class="month"><strong>'+month.toLocaleDateString('en-US',{month:'long',year:'numeric'})+'</strong><div><button data-step="-1" aria-label="Previous month">'+icon('left',14)+'</button><button data-step="1" aria-label="Next month">'+icon('right',14)+'</button></div></div><div class="calgrid">'+['M','T','W','T','F','S','S'].map(d=>'<small>'+d+'</small>').join('')+cells+'</div><div class="agenda"><div class="kicker">Upcoming deadlines</div>'+ (upcoming.map(d=>'<button data-doc="'+d.id+'"><span class="date-tile">'+dateText(d.due,{month:'short'})+'<b>'+Number(d.due.slice(-2))+'</b></span><span><strong>'+d.id+'</strong><small>'+findCampaign(d.campaign).client+'</small></span></button>').join('')||'<p>No upcoming deadlines.</p>')+'</div></section>';
}
function campaignTable(rows,compact=false){
  return '<div class="tablewrap"><table><thead><tr><th>Campaign</th><th>Status</th><th>Delivery</th>'+(compact?'':'<th>Channel</th>')+'</tr></thead><tbody>'+rows.map(c=>'<tr><td><button class="record" data-campaign="'+c.id+'">'+tile(c.icon,c.color)+'<span><strong>'+c.name+'</strong><small>'+c.client+'</small></span></button></td><td>'+badge(c.status)+'</td><td><span class="progress"><span>'+c.delivered+' <em>/ '+c.target+'</em></span><i><b style="width:'+100*c.delivered/c.target+'%"></b></i></span></td>'+(compact?'':'<td>'+c.channel+'</td>')+'</tr>').join('')+'</tbody></table></div>';
}
function docRow(d){
  const inv=docType(d)==='invoices';
  return '<button class="doc-row" data-doc="'+d.id+'">'+tile(inv?'invoices':'orders',inv?'purple':'orange')+'<span><strong>'+d.id+'</strong><small>'+findCampaign(d.campaign).client+'</small></span><b>'+cash(d.amount)+'</b></button>';
}
function dashboard(){
  const summary=['success','mis'].includes(currentUser.role)?breakdown():'';
  const overview='<section class="card"><div class="card-head"><h2>Campaign overview</h2><button class="link" data-go="campaigns">View all '+icon('arrow',15)+'</button></div>'+campaignTable(visibleCampaigns().slice(0,4),true)+'</section>';
  const billing=billingTabs.some(canView);
  const recent=billing?'<section class="card"><div class="card-head"><h2>Recent documents</h2></div><div class="docs">'+(documents().slice(0,3).map(docRow).join('')||'<p class="intro">No documents yet.</p>')+'</div></section>':'';
  const manager=currentUser.role==='manager';
  return metrics()+'<div class="columns"><div class="stack">'+summary+(manager?overview+chart():chart()+overview)+'</div><div class="stack">'+
    (manager||!billing?statusPanel():'')+(billing?calendar()+recent:'')+'</div></div>';
}
function listPage(){
  const options=tab==='users'?['All','Active','Inactive']:tab==='campaigns'?['All',...statuses]:tab==='invoices'?['All','Outstanding','Paid']:['All','Issued'];
  return '<section class="card list"><div class="list-tools"><label class="input-icon">'+icon('search',17)+'<input id="query" value="'+escapeHtml(query)+'" type="search" autocomplete="off" placeholder="Search '+tabs[tab].toLowerCase()+'" aria-label="Search '+tabs[tab].toLowerCase()+'"></label><label class="filter">'+icon('sliders',16)+'<select aria-label="Filter by status" id="filter">'+options.map(s=>'<option value="'+s+'" '+(s===filter?'selected':'')+'>'+(s==='All'?'All statuses':s)+'</option>').join('')+'</select></label></div><div id="results">'+listResults()+'</div></section>';
}
function listResults(){
  if(tab==='users')return isAdmin()?userRows():empty();
  const q=query.trim().toLowerCase();
  if(tab==='campaigns'){
    const rows=visibleCampaigns().filter(c=>(filter==='All'||filter===c.status)&&[c.name,c.id,c.client,c.channel].join(' ').toLowerCase().includes(q));
    return rows.length?campaignTable(rows):empty();
  }
  const rows=documents().filter(d=>docType(d)===tab&&(filter==='All'||filter===d.status)&&[d.id,findCampaign(d.campaign).client,findCampaign(d.campaign).name].join(' ').toLowerCase().includes(q));
  return rows.length?'<div class="tablewrap"><table><thead><tr><th>Document</th><th>Client / Campaign</th><th>Amount</th><th>Due date</th><th>Status</th></tr></thead><tbody>'+rows.map(d=>'<tr><td><button class="record" data-doc="'+d.id+'">'+tile(tab,tab==='orders'?'orange':'purple')+'<strong>'+d.id+'</strong></button></td><td><strong>'+findCampaign(d.campaign).client+'</strong><small>'+findCampaign(d.campaign).name+'</small></td><td>'+cash(d.amount)+'</td><td>'+dateText(d.due)+'</td><td>'+badge(d.status)+'</td></tr>').join('')+'</tbody></table></div>':empty();
}
function empty(){return '<p class="empty">No matching records.</p>'}
function openDialog(title,body){
  modal.innerHTML='<div class="modal-head"><h2 id="dialog-title">'+escapeHtml(title)+'</h2><button class="icon-button" data-close aria-label="Close dialog">'+icon('x')+'</button></div>'+body;
  if(!dialog.open)dialog.showModal();
}
function field(label,value){return '<div><dt>'+label+'</dt><dd>'+escapeHtml(value)+'</dd></div>'}
function showDoc(id){
  const d=documents().find(item=>item.id===id);
  if(!d)return;
  const c=findCampaign(d.campaign);
  openDialog(docType(d)==='invoices'?'Invoice':'Purchase order','<div class="detail-banner"><div><small>Document number</small><h3>'+d.id+'</h3></div>'+badge(d.status)+'</div><dl>'+field('Client',c.client)+field('Campaign',c.name)+field('Issued',dateText(d.issued,{dateStyle:'medium'}))+field('Due date',dateText(d.due,{dateStyle:'medium'}))+field('Total (USD)',cash(d.amount))+(d.qty?field('Quantity × unit rate',d.qty+' × '+cash(d.rate)):'')+(d.notes?field('Notes',d.notes):'')+'</dl>');
}
function showCampaign(id){
  const c=visibleCampaigns().find(c=>c.id===id);
  if(!c)return;
  const docs=documents().filter(d=>d.campaign===id);
  const related=billingTabs.some(canView)?'<h3 class="minor">Campaign documents</h3>'+(docs.map(docRow).join('')||'<p>No documents issued yet.</p>'):'';
  openDialog(c.name,'<div class="detail-banner"><strong>'+c.id+'</strong>'+badge(c.status)+'</div><dl>'+field('Client',c.client)+field('Channel',c.channel)+field('Delivered leads',c.delivered)+field('Target leads',c.target)+'</dl>'+campaignControls(c)+related);
}
function campaignOptions(client){return campaigns.filter(c=>c.client===client).map(c=>'<option value="'+c.id+'">'+c.name+'</option>').join('')}
function createOrder(){
  if(!isAdmin())return;
  openDialog('Create purchase order','<form id="po-form"><label>Client<select name="client">'+clients.map(c=>'<option>'+c+'</option>').join('')+'</select></label><label>Campaign<select name="campaign">'+campaignOptions(clients[0])+'</select></label><div class="form-pair"><label>Quantity<input name="qty" type="number" min="1" max="1000000" step="1" value="1" required></label><label>Unit rate (USD)<input name="rate" type="number" min="0.01" max="1000000" step="0.01" placeholder="0.00" required></label></div><label>Due date<input name="due" type="date" min="'+dayKey(today)+'" required></label><label>Notes (optional)<textarea name="notes" maxlength="1000" rows="2"></textarea></label><div class="total"><span>Order total</span><strong id="order-total">$0</strong></div><p class="error" id="form-error" role="alert"></p><div class="actions"><button type="button" class="secondary" data-close>Cancel</button><button type="submit" class="primary">Create purchase order</button></div></form>');
}
function matches(search){
  const q=search.trim().toLowerCase();
  const cs=visibleCampaigns().filter(c=>[c.name,c.client,c.id].join(' ').toLowerCase().includes(q));
  const ds=documents().filter(d=>[d.id,findCampaign(d.campaign).name,findCampaign(d.campaign).client].join(' ').toLowerCase().includes(q));
  return (cs.slice(0,5).map(c=>'<button class="option" data-campaign="'+c.id+'">'+tile(c.icon,c.color)+'<span><strong>'+c.name+'</strong><small>'+c.client+'</small></span></button>').join('')+ds.slice(0,5).map(docRow).join(''))||empty();
}
function searchWorkspace(){
  openDialog('Search workspace','<label class="input-icon">'+icon('search',17)+'<input id="global-query" type="search" aria-label="Search all visible records" placeholder="Campaign, client or document number"></label><div id="matches">'+matches('')+'</div>');
  $('global-query').focus();
}
function notify(message){$('toast').textContent=message;clearTimeout(notify.timer);notify.timer=setTimeout(()=>$('toast').textContent='',3000)}
document.addEventListener('click',event=>{
  const button=event.target.closest('button');
  if(!button){if(event.target===dialog)dialog.close();return}
  const d=button.dataset;
  if(button.id==='account')switcher();
  else if(d.go)navigate(d.go,d.filter||'All');
  else if(d.action==='create')createOrder();
  else if(d.action==='search')searchWorkspace();
  else if(d.doc)showDoc(d.doc);
  else if(d.campaign)showCampaign(d.campaign);
  else if('close' in d)dialog.close();
  else if(d.date){selected=d.date;month=new Date(selected.slice(0,7)+'-01T12:00:00');render();document.querySelector('[data-date="'+selected+'"]').focus()}
  else if(d.step){month.setMonth(month.getMonth()+Number(d.step));selected=dayKey(month);render();document.querySelector('[data-step="'+d.step+'"]').focus()}
});
document.addEventListener('change',({target})=>{
  if(target.id==='period'){days=Number(target.value);render();$('period').focus()}
  else if(target.id==='filter'){filter=target.value;$('results').innerHTML=listResults()}
  else if(target.name==='client'&&target.form?.id==='po-form'){target.form.elements.campaign.innerHTML=campaignOptions(target.value)}
});
document.addEventListener('input',({target})=>{
  if(target.id==='query'){query=target.value;$('results').innerHTML=listResults()}
  if(target.id==='global-query')$('matches').innerHTML=matches(target.value);
  if(target.form?.id==='po-form'){
    const e=target.form.elements;
    $('order-total').textContent=cash(Number(e.qty.value)*Math.round(Number(e.rate.value)*100)/100);
  }
});
document.addEventListener('submit',event=>{
  if(event.target.id!=='po-form')return;
  event.preventDefault();
  const form=event.target, f=form.elements;
  if(!isAdmin()||!form.reportValidity()||findCampaign(f.campaign.value)?.client!==f.client.value)return;
  const qty=Number(f.qty.value),rate=Number(f.rate.value);
  const bytes=crypto.getRandomValues(new Uint8Array(5));
  const id='PO-'+Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('').toUpperCase();
  const order={id,createdAt:Date.now(),campaign:f.campaign.value,qty,rate,amount:qty*Math.round(rate*100)/100,issued:dayKey(today),due:f.due.value,status:'Issued',notes:f.notes.value.trim()};
  try{
    localStorage.setItem(storagePrefix+id,JSON.stringify(order));
    orders=storedOrders();
  }catch{$('form-error').textContent='This browser could not save the order. Your entries are still here.';return}
  dialog.close();navigate('orders');notify(id+' created');
});
window.addEventListener('storage',e=>{if(e.key===null||e.key.startsWith(storagePrefix)){try{orders=storedOrders();render()}catch{notify('Could not refresh purchase orders.')}}});
window.addEventListener('hashchange',route);
document.addEventListener('keydown',e=>{if(e.key==='/'&&!dialog.open&&!['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName)){e.preventDefault();searchWorkspace()}});
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
route();
