'use strict';
const stages={Scheduled:'Created',Live:'In progress',Completed:'Completed',Paused:'Paused'};
const stageBadge=c=>`<span class="badge ${c.status.toLowerCase()}">${stages[c.status]}</span>`;
const fullDate=d=>new Date(d+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
const canPrice=()=>has('orders')||has('invoices');
const canUpload=c=>role!=='client'&&c.status==='Live'&&remaining(c)>0;
const remaining=c=>c.target-c.delivered-c.pending;
const canRemove=c=>admin()&&c.status==='Scheduled'&&!c.delivered&&!c.files?.some(f=>f.kind==='leads')&&!docs().some(d=>d.campaign===c.id);
const campaignBy=id=>visible().find(c=>c.id===id);
const attachmentLabels={spec:'Specification document',tal:'TAL',suppression:'Suppression list'};
let filters={},sortKey='',direction=1,autoScroll=!matchMedia('(prefers-reduced-motion: reduce)').matches;
function campaignRows(){
 const index=new Map();
 for(const d of docs()){
  if(!index.has(d.campaign))index.set(d.campaign,{orders:[],invoices:[]});
  index.get(d.campaign)[kind(d)].push(d);
 }
 const include=(value,q)=>!q||String(value||'').toLowerCase().includes(q.trim().toLowerCase());
 const inRange=(n,key)=>(!filters[key+'Min']||n>=+filters[key+'Min'])&&(!filters[key+'Max']||n<=+filters[key+'Max']);
 const result=visible().map(c=>{
  const {orders=[],invoices=[]}=index.get(c.id)||{};
  return {...c,orders,invoices,ref:has('orders')?c.po||orders[0]?.id:'',invoice:invoices[0]?.id};
 }).filter(c=>
  (!group||c[group.key]===group.value)&&(!statusFilter||c.status===statusFilter)&&
  (!filters.open||c.status!=='Completed')&&(!filters.waiting||c.pending>0)&&
  include([c.name,c.client,c.channel,c.id,c.ref,...c.orders.map(d=>d.id),...c.invoices.map(d=>d.id)].join(' '),search)&&
  include(c.name,filters.name)&&include(c.client,filters.client)&&include([c.ref,...c.orders.map(d=>d.id)].join(' '),filters.po)&&
  (!filters.starts||c.starts===filters.starts)&&(!filters.ends||c.ends===filters.ends)&&
  inRange(c.target,'target')&&inRange((c.cpl||0)/100,'cpl'));
 if(sortKey)result.sort((a,b)=>String(a[sortKey]??'').localeCompare(String(b[sortKey]??''),'en',{numeric:true})*direction);
 return result;
}
function campaignList(){
 return `<section class="panel directory"><div class="directory-tools">
 <label class="finder">${icon('search')}<input aria-label="Search campaigns" type="search" id="search" placeholder="Search campaigns" value="${escapeText(search)}"></label>
 <div class="tools">${btn('Filter'+(Object.keys(filters).length?' ('+Object.keys(filters).length+')':''),'filters','settings')}
 <button class="pill" data-action="scroll" aria-pressed="${autoScroll}">${icon(autoScroll?'pause':'play')}Auto-scroll</button></div></div>
 <div class="stages">${Object.entries({'':'All',...stages}).map(([k,v])=>btn(v,'stage','',k,statusFilter===k?'chosen':'')).join('')}
 ${Object.keys(filters).length||group?btn('Clear filters','resetFilters','','','text'):''}</div>
 <div id="rows">${campaignTable()}</div></section>`;
}
function campaignTable(){
 const cs=campaignRows();
 const cols={...(has('orders')?{ref:'PO number'}:{}),name:'Campaign name',client:'Organisation',starts:'Start date',ends:'End date',target:'Allocation',
 ...(canPrice()?{cpl:'CPL'}:{}),status:'Status',...(has('invoices')?{invoice:'Invoice'}:{})};
 const docLink=items=>items.length?btn(items[0].id+(items.length>1?' +'+(items.length-1):''),items.length>1?'campaign':'doc','',items.length>1?items[0].campaign:items[0].id,'text'):'—';
 const headers=Object.entries(cols).map(([k,title])=>btn(title+(k===sortKey?(direction===1?' ↑':' ↓'):' ⇅'),'sort','',k,'sort'));
 const records=cs.map(c=>{
  const action=(key,label,symbol)=>`<button type="button" data-action="${key}" data-id="${c.id}" aria-label="${label}" title="${label}">${icon(symbol)}</button>`;
  const fields={
   ref:c.po?btn(c.po,'campaign','',c.id,'record'):docLink(c.orders),
   name:btn(c.name,'campaign','',c.id,'record title-link')+`<small>${escapeText(c.channel)}</small>`,
   client:escapeText(c.client),starts:fullDate(c.starts),ends:fullDate(c.ends),
   target:`<b>${c.delivered}</b> / ${c.target}`+(c.pending?`<small>${c.pending} pending</small>`:''),
   cpl:c.cpl?(c.cpl/100).toFixed(2):'—',status:stageBadge(c),invoice:docLink(c.invoices)
  };
  return [...Object.keys(cols).map(k=>fields[k]),'<div class="row-actions">'+action('campaign','View campaign','eye')+(manages()?action('edit','Edit campaign','edit'):'')+(canUpload(c)?action('upload','Upload leads','upload'):'')+(canRemove(c)?action('remove','Delete campaign','trash'):'')+'</div>'];
 });
 return table([...headers,'Actions'],records)+`<small class="count" aria-live="polite">${cs.length} campaign${cs.length===1?'':'s'}</small>`;
}
// Scroll only an overflowing campaign table. Hover, keyboard focus and touch pause movement.
let timer,scrollEvents;
function watchRows(){
 clearInterval(timer);scrollEvents?.abort();
 const el=document.querySelector('.directory .scroll');
 if(!el||!autoScroll)return;
 let resumeAt=Date.now()+2400,step=1;
 scrollEvents=new AbortController();
 const pause=()=>{resumeAt=Date.now()+4000};
 for(const type of ['wheel','touchstart','touchmove','pointerdown'])el.addEventListener(type,pause,{passive:true,signal:scrollEvents.signal});
 timer=setInterval(()=>{
  if(!el.isConnected){clearInterval(timer);return}
  if(document.hidden||dialog.open||el.matches(':hover,:focus-within')||document.activeElement?.id==='search'||Date.now()<resumeAt)return;
  const max=el.scrollHeight-el.clientHeight;
  if(max<2)return;
  if((step>0&&el.scrollTop>=max-1)||(step<0&&el.scrollTop<=0)){step*=-1;pause();return}
  el.scrollTop+=step;
 },55);
}
function refreshRows(){byId('rows').innerHTML=rows();watchRows()}
function filterDialog(){
 const filter=(key,title,type='text')=>`<label>${title}<input name="${key}" type="${type}" placeholder="Contains" value="${escapeText(filters[key])}"></label>`;
 const range=(key,title)=>pair(...['Min','Max'].map(k=>filter(key+k,title+' · '+k,'number').replace('placeholder="Contains"','min="0" step="any"')));
 const box=(k,label)=>`<label class="check"><input type="checkbox" name="${k}" ${filters[k]?'checked':''}>${label}</label>`;
 popup('Filter campaigns',form('filters','<div class="tools">'+box('open','Not completed')+box('waiting','Awaiting validation')+'</div>'+
 (has('orders')?filter('po','PO number'):'')+filter('name','Campaign name')+filter('client','Organisation')+pair(filter('starts','Start date','date'),filter('ends','End date','date'))+
 range('target','Lead allocation')+(canPrice()?range('cpl','CPL'):'')+btn('Reset filters','resetFilters','','','text'),'Apply filters'));
}
function newCampaign(id){
 if(!manages())return;
 const c=id?campaignBy(id):null;
 if(id&&!c)return;
 const choose=(key,title,list)=>select(key,title,{'':'Select '+title.toLowerCase(),...choices(unique([...list,...(c?.[key]?[c[key]]:[])]))},c?.[key]);
 const upload=(k,accept)=>`<label>${attachmentLabels[k]}${!c&&k==='spec'?' *':''}<input type="file" name="${k}" accept="${accept}" ${!c&&k==='spec'?'required':''}><small>${escapeText(c?.files?.find(f=>f.kind===k)?.filename||accept)}</small></label>`;
 const organisation=field('client','Organisation','text',c?'readonly':'list="clients" placeholder="Select or enter a client" maxlength="100"',c?.client)+'<datalist id="clients">'+options(choices(clients()))+'</datalist>';
 const optionalEdit=html=>c?html.replace(' required',''):html;
 const po=has('orders')?optionalEdit(field('po','PO number','text','maxlength="80" placeholder="PO-48213"',c?.po)):'';
 const rate=canPrice()?optionalEdit(field('cpl','CPL (USD)','number','min="0.01" max="9999999.99" step="0.01" placeholder="12.50"',c?.cpl?(c.cpl/100).toFixed(2):'')):'';
 const end=new Date((c?.starts||state.today)+'T12:00:00Z');end.setUTCDate(end.getUTCDate()+30);
 const fields=[organisation,po,field('asset','Asset link','url','maxlength="2048" placeholder="https://example.com/campaign"',c?.asset),
 field('starts','Start date','date','',c?.starts||state.today),field('ends','End date','date','min="'+(c?.starts||state.today)+'"',c?.ends||end.toISOString().slice(0,10)),
 rate,field('target','Lead allocation','number',`min="${Math.max(1,(c?.delivered||0)+(c?.pending||0))}" max="10000000" placeholder="1000"`,c?.target),
 choose('channel','Campaign type',['Content syndication','Webinar','ABM','Email marketing','Telemarketing','Other']),
 choose('qualification','Lead qualification',['Single Touch','Double Touch','MQL','HQL','BANT','Other']),
 choose('pacing','Pacing',['Evenly','Front-loaded','Back-loaded','As soon as possible','Custom']),
 ...(!c?[select('status','Status',{Scheduled:'Created',Live:'In progress'},'Scheduled')]:[]),
 upload('spec','.pdf,.doc,.docx'),upload('tal','.csv,.xls,.xlsx'),upload('suppression','.csv,.xls,.xlsx')];
 popup(c?'Edit campaign':'New campaign',form('campaign',hiddenId(id||'')+
 field('name','Campaign name','text','maxlength="120" placeholder="Q3 SaaS Decision Makers – EMEA"',c?.name)+
 '<div class="pair campaign-inputs">'+fields.join('')+'</div>'+
 '<small>Up to 10 MB per file, subject to server limits.'+(sample?' Demo only. Use sample files.':'')+'</small>'+
 `<label>Description<textarea name="notes" rows="2" maxlength="1000" placeholder="Optional notes about scope and audience">${escapeText(c?.notes)}</textarea></label>`,c?'Save changes':'Create campaign'));
}
function campaign(id){
 const c=campaignBy(id);
 if(!c)return;
 const related=docs().filter(d=>d.campaign===id);
 const files=role==='client'?[]:c.files||[];
 const batches=files.filter(f=>f.kind==='leads');
 const all=c.delivered+c.invalid+c.pending;
 const pct=all?Math.floor(100*(all-c.pending)/all):0;
 const stats={'Deliveries':c.deliveryCount,'In validation':batches.filter(f=>f.pending).length,'Total leads':all,Pending:c.pending,Validated:c.delivered,Invalid:c.invalid};
 if(role==='client')delete stats['In validation'];
 const statusActions=manages()?btn('Edit campaign','edit','edit',id)+
 (c.status!=='Completed'?btn('Mark completed','complete','check',id):'')+
 (c.status==='Live'?btn('Pause campaign','pause','pause',id):btn(({Paused:'Resume campaign',Scheduled:'Start campaign',Completed:'Reopen campaign'})[c.status],'resume','play',id)):'';
 const fileButton=f=>btn(f.filename,'downloadFile','download',f.id,'text');
 const extra=files.filter(f=>f.kind!=='leads').map(f=>`<div><dt>${attachmentLabels[f.kind]}</dt><dd>${fileButton(f)}</dd></div>`).join('');
 const detailsBlock=details({'Start date':fullDate(c.starts),'End date':fullDate(c.ends),...(has('orders')?{'PO number':c.po||related.find(d=>kind(d)==='orders')?.id}:{}),
 ...(canPrice()?{'CPL (USD)':c.cpl?(c.cpl/100).toFixed(2):'—'}:{}),'Lead allocation':c.target,'Campaign type':c.channel,'Lead qualification':c.qualification,Pacing:c.pacing,
 Created:fullDate(c.created_at.slice(0,10))+(role!=='client'&&c.createdBy?' by '+c.createdBy:''),Description:c.notes}).replace('</dl>',
 (c.asset?`<div><dt>Asset link</dt><dd><a href="${escapeText(c.asset)}" target="_blank" rel="noopener noreferrer">${escapeText(c.asset)}</a></dd></div>`:'')+extra+'</dl>');
 const review=batches.map(f=>`<div class="batch">${fileButton(f)}<small>${f.accepted} validated · ${f.pending} pending · ${f.invalid} invalid</small>
 ${f.pending&&c.status==='Live'?'<div class="tools">'+btn('Approve batch','approve','check',f.id)+btn('Reject batch','reject','close',f.id)+'</div>':''}</div>`).join('');
 const billing=['orders','invoices'].filter(has).map(k=>{
  const group=related.filter(d=>kind(d)===k);
  return `<section class="bill-group"><div class="panel-head"><h3>${sections[k]}</h3>${admin()?btn(k==='orders'?'Create PO':'Create invoice',k==='orders'?'order':'invoice','plus',id,'text'):''}</div>
  ${group.map(d=>btn(d.id+' · '+d.status+' · '+amount(price(d)),'doc','doc',d.id,'line')).join('')||'<small>None issued yet</small>'}</section>`;
 }).join('');
 popup(c.name,`<div class="campaign-info" data-campaign="${id}"><div class="row">${stageBadge(c)} ${escapeText(c.client)}</div>
 <div class="tools">${statusActions}${canUpload(c)?btn('Upload leads','upload','upload',id,'pill primary'):''}</div>
 <div class="brief-grid"><div>${detailsBlock}</div><section class="lead-data"><h3>Lead data</h3>
 <div class="panel-head"><small>Validation progress</small><b>${pct}%</b></div><progress value="${pct}" max="100"></progress>
 <div class="pair">${Object.entries(stats).map(([k,v])=>`<div><small>${k}</small><strong>${v}</strong></div>`).join('')}</div>
 <p class="hint">${c.delivered} of ${c.target} delivered · ${remaining(c)} available</p>
 ${canUpload(c)?btn('Record count manually','manual','plus',id,'text'):''}</section></div>
 ${review?'<h3>Lead uploads</h3>'+review:''}<div class="pair">${billing}</div></div>`);
}
function uploadDialog(id){
 const c=campaignBy(id);
 if(!canUpload(c))return;
 popup('Upload leads',form('upload',hiddenId(id)+`<p>${escapeText(c.name)} · ${remaining(c)} leads available</p>
 ${btn('Download CSV template','template','download','','text')}
 <label>Lead file<input type="file" name="leads" accept=".csv" required></label>
 <small>UTF-8 CSV with one Email column. Up to 50,000 rows and 10 MB. Invalid and duplicate emails are excluded from delivery. ${sample?'Use fictional data in this demo.':''}</small>
 <label class="check"><input name="hold" type="checkbox">Hold for review before delivery</label>`,'Upload leads'));
}
function confirmChange(action,id){
 const c=campaignBy(id);
 const text={remove:'Delete campaign',complete:'Mark completed',pause:'Pause campaign',resume:'Start or resume campaign'}[action];
 const status={complete:'Completed',pause:'Paused',resume:'Live'}[action];
 popup(text,form(action==='remove'?'remove':'progress',hiddenId(id)+`<p>${escapeText(c.name)}</p>`+
 (status?`<input type="hidden" name="added" value="0"><input type="hidden" name="status" value="${status}">`:'<p>This permanently deletes the campaign and its attachments.</p>'),text));
}
function confirmReview(batch,decision){
 const id=dialog.querySelector('[data-campaign]').dataset.campaign;
 const f=campaignBy(id).files.find(f=>f.id===batch);
 const approve=decision==='approve';
 popup(approve?'Approve batch':'Reject batch',form('review',hiddenId(id)+`<input type="hidden" name="batch" value="${batch}"><input type="hidden" name="decision" value="${decision}"><p>${escapeText(f.filename)}</p><p>${f.pending} leads will be ${approve?'added to delivery':'marked invalid'}.</p>`,approve?'Approve batch':'Reject batch'));
}
async function downloadFile(id){
 const f=visible().flatMap(c=>c.files||[]).find(f=>f.id===id);
 if(!f||role==='client')return;
 const data=sample?f.blob:await request('download',{id});
 saveFile(data,f.filename);
}
function saveFile(data,filename){
 const a=document.createElement('a');a.href=URL.createObjectURL(data);a.download=filename;a.click();
 setTimeout(()=>URL.revokeObjectURL(a.href),5000);
}
