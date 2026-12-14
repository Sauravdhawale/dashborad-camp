// Only included in the isolated static preview. Never loaded by the PHP application.
window.samplePortal=(()=>{
 const date=i=>new Date(Date.now()+i*86400000).toISOString().slice(0,10);
 const names=['Northstar Labs','Meridian Cloud','Forma Studio','Vertex Systems'];
 const campaigns=['Cloud decision makers','Enterprise AI series','Security buyer outreach','Fintech leaders forum','Modern data platforms','Healthcare IT summit','Growth leaders exchange','Digital health briefing','Manufacturing innovators','Revenue operations summit','Cloud adoption report','Enterprise buyer panel'].map((name,i)=>({
  id:'CAM-'+(1048-i),name,client:names[i%4],channel:['ABM','Webinar','Email marketing','Content syndication','Telemarketing'][i%5],target:[210,190,160,150][i%4],
  starts:date(i===7?5:-40),ends:date(i+5),status:({2:'Paused',5:'Completed',7:'Scheduled',9:'Completed'})[i]||'Live',notes:''
 }));
 const history=[];
 campaigns.forEach((c,i)=>{
  let sum=0;
  for(let j=-59;j<=0;j++){const leads=c.status==='Scheduled'?0:Math.max(0,Math.round((j< -30?1.2:2.1)+0.8*Math.sin(j*0.4+i*0.16)+0.6*Math.cos(j*0.8)+0.7*Math.sin(j*0.23)));
   sum+=leads;history.push({campaign:c.id,date:date(j),leads})}
  c.delivered=sum;if(c.status==='Completed')c.target=sum;
 });
 const documents=[['INV',1850,'Paid'],['PO',2720,'Issued'],['INV',3250,'Outstanding'],['INV',4350,'Paid'],['PO',2350,'Issued'],['INV',2280,'Outstanding'],['INV',1950,'Outstanding'],['PO',3380,'Issued']].map(([t,n,status],i)=>({id:t+'-'+(3028-i),campaign:campaigns[i].id,qty:10,cents:n*10,issued:date(-i),due:date(3+i),notes:'',status}));
 const users=Object.entries({admin:'Super Admin',client:'Northstar Labs',mis:'MIS Analyst',success:'Client Success Lead',manager:'Campaign Lead'}).map(([role,name])=>({id:role,name,email:role+'@example.com',active:1,role,client:role==='client'?names[0]:''}));
 const data={user:users[0],users,campaigns,documents,history,today:date(0),period:30,access:{client:['invoices','orders'],mis:[],success:['invoices','orders'],manager:[]}};
 return async(action,d)=>{
  const id=Date.now().toString(16).toUpperCase();
  if(action==='campaign')campaigns.unshift({...d,id:'CAM-'+id,target:+d.target,delivered:0});
  if(action==='document')documents.unshift({...d,id:(d.kind==='orders'?'PO-':'INV-')+id,issued:date(0),qty:+d.qty,cents:Math.round(+d.rate*100),status:d.kind==='orders'?'Issued':'Outstanding'});
  if(action==='progress'){const c=campaigns.find(c=>c.id===d.id);c.delivered+=+d.added;if(d.status)c.status=d.status;history.push({date:date(0),campaign:c.id,leads:+d.added})}
  if(action==='paid')documents.find(v=>v.id===d.id).status='Paid';
  if(action==='settings'){data.period=+d.period;for(const k of Object.keys(data.access))data.access[k]=['orders','invoices'].filter(t=>d[k+'-'+t])}
  if(action==='member'){
   const u={...d,id:d.id||id,active:+d.active};
   if(users.some(a=>a.email===u.email&&a.id!==u.id))throw Error('Email already assigned.');
   if(d.id)Object.assign(users.find(x=>x.id===d.id),u);else users.push(u);
  }
  return data;
 };
})();
