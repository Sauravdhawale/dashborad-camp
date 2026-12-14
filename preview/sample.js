// Only included in the isolated static preview. Never loaded by the PHP application.
window.samplePortal=(()=>{
 const date=i=>new Date(Date.now()+19800000+i*86400000).toISOString().slice(0,10);
 const names=['Northstar Labs','Meridian Cloud','Forma Studio','Vertex Systems'];
 const campaigns=['Cloud decision makers','Enterprise AI series','Security buyer outreach','Fintech leaders forum','Modern data platforms','Healthcare IT summit','Growth leaders exchange','Digital health briefing','Manufacturing innovators','Revenue operations summit','Cloud adoption report','Enterprise buyer panel'].map((name,i)=>({
  id:'CAM-'+(1048-i),name,client:names[i%4],channel:['ABM','Webinar','Email marketing','Content syndication','Telemarketing'][i%5],target:[210,190,160,150][i%4],
  starts:date(i===7?5:-40),ends:date(i+5),status:({2:'Paused',5:'Completed',7:'Scheduled',9:'Completed'})[i]||'Live',notes:''
 }));
 const history=[];
 campaigns.forEach((c,i)=>{
  let sum=0;
  for(let j=-59;j<=0;j++){const leads=c.status==='Scheduled'?0:Math.max(0,Math.round((j< -30?1.2:2.1)+1.2*Math.sin(j*0.4+i*1.65)+0.6*Math.cos(j*0.8)+0.7*Math.sin(j*0.23)));
   sum+=leads;history.push({campaign:c.id,date:date(j),leads})}
  c.delivered=sum;if(c.status==='Completed')c.target=sum;
 });
 const documents=[['INV',1850,'Paid'],['PO',2720,'Issued'],['INV',3250,'Outstanding'],['INV',4350,'Paid'],['PO',2350,'Issued'],['INV',2280,'Outstanding'],['INV',1950,'Outstanding'],['PO',3380,'Issued']].map(([t,n,status],i)=>({id:t+'-'+(3028-i),campaign:campaigns[i].id,qty:10,cents:n*10,issued:date(-i),due:date(3+i),notes:'',status}));
 const users=Object.entries({admin:'Super Admin',client:'Northstar Labs',mis:'MIS Analyst',success:'Client Success Lead',manager:'Campaign Lead'}).map(([role,name])=>({id:role,name,email:role+'@example.com',active:1,role,client:role==='client'?names[0]:''}));
 const data={user:users[0],users,campaigns,documents,history,today:date(0),period:30,access:{client:['invoices','orders'],mis:[],success:['invoices','orders'],manager:[]}};
 data.config=[];data.audit=[];
 function newOption(kind,name,body=''){
  data.config.push({id:data.config.length+1,kind,name,body,active:1});
 }
 const options={client:names,channel:['Content syndication','Webinar','ABM','Email marketing','Telemarketing','Other'],
  qualification:['Single Touch','Double Touch','MQL','HQL','BANT','Other'],pacing:['Evenly','Front-loaded','Back-loaded','As soon as possible','Custom']};
 for(const [kind,list] of Object.entries(options))for(const name of list)newOption(kind,name);
 newOption('guides','Getting started','Open Campaigns to view the status and delivery totals of your campaigns. Select a campaign name for details. Your role determines which actions and billing documents are available.');
 newOption('templates','Campaign progress update','Hello [Name],\n\nWe have delivered [Delivered] of [Target] leads for [Campaign].\n\nArkentech Solutions');
 const emails=new Map();
 async function parseLeads(file,seen){
  if(!file?.name.toLowerCase().endsWith('.csv')||file.size>10485760)throw Error('Select a CSV file up to 10 MB.');
  const text=await file.text(),rows=[];
  let line=[],cell='',quoted=false;
  for(let i=0;i<=text.length;i++){
   const ch=text[i]??'\n';
   if(ch==='"'){
    if(quoted&&text[i+1]==='"'){cell+='"';i++}
    else quoted=!quoted;
   }else if(!quoted&&(ch===','||ch==='\n'||ch==='\r')){
    line.push(cell);cell='';
    if(ch!==','){if(line.length>1||line[0])rows.push(line);line=[]}
   }else cell+=ch;
  }
  const header=rows.shift()||[];
  const cols=header.map((s,i)=>/^(email|email address|work email|email_address|business email)$/i.test(s.trim())?i:-1).filter(i=>i>=0);
  if(cols.length!==1||quoted)throw Error('Use a valid CSV with one Email column.');
  if(rows.length>50000)throw Error('Split the CSV into files of at most 50,000 leads.');
  const accepted=new Set();
  for(const row of rows){
   const email=row[cols[0]]?.trim().toLowerCase();
   if(row.length===header.length&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)&&!seen.has(email))accepted.add(email);
  }
  if(!accepted.size)throw Error('No new valid leads. Check for missing, invalid or duplicate emails.');
  return {keys:[...accepted],invalid:rows.length-accepted.size};
 }
 for(const [i,c] of campaigns.entries()){
  Object.assign(c,{asset:'https://example.com/campaign/'+c.id,po:'LEAD-'+(29724-i),cpl:1200+i*25,
   qualification:i%2?'MQL':'Single Touch',pacing:'Evenly',created_at:c.starts,createdBy:users[0].email,
   deliveryCount:history.filter(h=>h.campaign===c.id&&h.leads).length,pending:0,invalid:0,files:[]});
 }
 return async(action,d={})=>{
  const id=Date.now().toString(16).toUpperCase();
  const c=campaigns.find(c=>c.id===d.id);
  const deliver=n=>{
   if(n){c.delivered+=n;c.deliveryCount++;history.push({date:date(0),campaign:c.id,leads:n})}
  };
  const file=(kind,blob)=>({id:kind+id,kind,filename:blob.name,blob});
  if(action==='config'){
   const row=data.config.find(x=>String(x.id)===d.id);
   const name=d.name.trim(),body=(d.body||'').trim(),active=Number(d.active);
   if(!name||(['templates','guides'].includes(d.kind)&&!body))throw Error('Complete all required fields.');
   if(data.config.some(x=>x!==row&&x.kind===d.kind&&x.name.toLowerCase()===name.toLowerCase()))throw Error('This name is already in use.');
   if(row){
    if(row.kind==='client'&&name!==row.name&&[...users,...campaigns].some(c=>c.client===row.name))throw Error('Archive a linked organisation instead of renaming it.');
    if(!active&&['channel','qualification','pacing'].includes(row.kind)&&configured(row.kind).length===1)throw Error('Keep at least one active choice.');
    Object.assign(row,{name,body,active});
   }else newOption(d.kind,name,body);
  }
  if(action==='campaign'){
   if(!/^https?:\/\//i.test(d.asset))throw Error('Use an HTTP or HTTPS asset link.');
   const item=c||{id:'CAM-'+id,created_at:date(0),createdBy:users[0].email,delivered:0,pending:0,invalid:0,deliveryCount:0,files:[]};
   const files=[...item.files];
   for(const kind of ['spec','tal','suppression']){
    if(!d[kind])continue;
    if(!d[kind].size||d[kind].size>10485760)throw Error('Each file must be between 1 byte and 10 MB.');
    const i=files.findIndex(f=>f.kind===kind);
    if(i!==-1)files.splice(i,1);
    files.push(file(kind,d[kind]));delete d[kind];
   }
   if(!c){
    const org=data.config.find(x=>x.kind==='client'&&x.name.toLowerCase()===d.client.trim().toLowerCase());
    if(org&&!org.active)throw Error('This organisation is archived.');
    if(!org)newOption('client',d.client.trim());
    d.client=org?.name||d.client.trim();
   }
   delete d.id;
   Object.assign(item,{...d,target:+d.target,cpl:d.cpl?Math.round(+d.cpl*100):item.cpl||0,files});
   if(!c)campaigns.unshift(item);
  }
  if(action==='remove'&&canRemove(c))campaigns.splice(campaigns.indexOf(c),1);
  if(action==='upload'){
   if(!canUpload(c))throw Error('Uploads require an in-progress campaign with available allocation.');
   const seen=emails.get(c.id)||new Set();
   const {keys,invalid}=await parseLeads(d.leads,seen);
   if(keys.length>remaining(c))throw Error('This batch exceeds the remaining allocation.');
   for(const key of keys)seen.add(key);
   emails.set(c.id,seen);
   const pending=d.hold?keys.length:0,accepted=keys.length-pending;
   c.files.unshift({...file('leads',d.leads),pending,accepted,invalid,keys});
   c.pending+=pending;c.invalid+=invalid;deliver(accepted);
  }
  if(action==='review'){
   const f=c.files.find(f=>f.id===d.batch);
   if(!f?.pending||c.status!=='Live')throw Error('Batch unavailable.');
   if(d.decision==='approve'){f.accepted=f.pending;deliver(f.pending)}
   else{for(const key of f.keys)emails.get(c.id).delete(key);c.invalid+=f.pending;f.invalid+=f.pending}
   c.pending-=f.pending;f.pending=0;
  }
  if(action==='progress'){
   if(d.status==='Completed'&&c.pending)throw Error('Review pending leads before completing this campaign.');
   if(d.status)c.status=d.status;
   deliver(+d.added);
  }
  if(action==='document')documents.unshift({...d,id:(d.kind==='orders'?'PO-':'INV-')+id,issued:date(0),qty:+d.qty,cents:Math.round(+d.rate*100),status:d.kind==='orders'?'Issued':'Outstanding'});
  if(action==='paid')documents.find(v=>v.id===d.id).status='Paid';
  if(action==='settings'){data.period=+d.period;for(const k of Object.keys(data.access))data.access[k]=['orders','invoices'].filter(t=>d[k+'-'+t])}
  if(action==='member'){
   const u={...d,id:d.id||id,active:+d.active};
   if(users.some(a=>a.email===u.email&&a.id!==u.id))throw Error('Email already assigned.');
   if(d.id)Object.assign(users.find(x=>x.id===d.id),u);else users.push(u);
  }
  if(action!=='load'){
   data.audit.unshift({actor:users[0].email,event:({config:'Configuration saved',settings:'Billing and reporting saved',campaign:'Campaign saved',member:'User saved',document:'Document issued',upload:'Leads uploaded',review:'Batch reviewed',progress:'Progress updated',paid:'Invoice paid',remove:'Campaign deleted'})[action],detail:d.name||d.id||d.campaign||'',happened:new Date().toISOString().slice(0,19)});
   data.audit.length=Math.min(100,data.audit.length);
  }
  return data;
 };
})();
