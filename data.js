// All names and transactions in this prototype are sample records.
const today = new Date();
today.setHours(0, 0, 0, 0);
function dayKey(date) {
  return [date.getFullYear(), String(date.getMonth()+1).padStart(2,'0'), String(date.getDate()).padStart(2,'0')].join('-');
}
function shiftDay(offset) {
  const date = new Date(today);
  date.setDate(date.getDate() + offset);
  return dayKey(date);
}
const clients = ['Northstar Labs', 'Meridian Cloud', 'Forma Studio', 'Vertex Systems'];
const campaignSeeds = [
  ['Cloud decision makers',0,'Live',84,120,'ABM','cloud','blue'],
  ['Enterprise AI series',1,'Live',72,100,'Webinar','orbit','purple'],
  ['Q4 demand generation',2,'Paused',46,80,'Demand generation','layers','orange'],
  ['Fintech leaders forum',3,'Live',95,150,'Content syndication','bars','teal'],
  ['Security buyer outreach',0,'Live',54,100,'Telemarketing','shield','purple'],
  ['Revenue operations summit',1,'Completed',90,90,'Webinar','orbit','teal'],
  ['Manufacturing innovators',2,'Live',63,110,'ABM','layers','blue'],
  ['Digital health briefing',3,'Scheduled',0,75,'Content syndication','bars','orange'],
  ['Data leaders roundtable',0,'Live',32,70,'Webinar','orbit','teal'],
  ['Growth leaders exchange',2,'Completed',65,65,'ABM','layers','purple'],
  ['Enterprise buyer panel',3,'Live',48,70,'Telemarketing','bars','blue'],
  ['Cloud adoption report',1,'Live',39,85,'Content syndication','cloud','orange']
];
const campaigns = campaignSeeds.map(([name,c,status,delivered,target,channel,icon,color],i) => ({
  id:'CAM-'+(1048-i),name,client:clients[c],status,delivered,target,channel,icon,color
}));
const sampleDocs = [
  ['INV-2048',0,'Outstanding',4250,-1,3],['PO-1086',1,'Issued',6800,-2,8],
  ['INV-2047',2,'Paid',3200,-3,-1],['PO-1085',3,'Issued',5400,-4,14],
  ['INV-2046',4,'Outstanding',2850,-5,10],['PO-1084',0,'Issued',4200,-6,4],
  ['INV-2045',5,'Paid',7200,-8,-2],['PO-1083',2,'Issued',3600,-9,18],
  ['INV-2044',6,'Outstanding',3150,-10,6],['INV-2043',3,'Paid',4750,-12,-4]
].map(([id,i,status,amount,issued,due]) => ({
  id,campaign:campaigns[i].id,status,amount,issued:shiftDay(issued),due:shiftDay(due),notes:''
}));
// Distribute the delivered lead count into daily sample reporting records.
const deliveryHistory = campaigns.flatMap((campaign,index) => {
  const weights = Array.from({length:30},(_,i)=> 2 + i/8 + Math.sin(i*0.72+index*0.3)*1.65 + Math.cos(i*0.31)*0.7);
  const sum = weights.reduce((a,b)=>a+b,0);
  let cumulative=0, previous=0;
  return weights.map((weight,i) => {
    cumulative += weight;
    const total = Math.round(campaign.delivered*cumulative/sum);
    const leads = total-previous;
    previous=total;
    return {campaign:campaign.id,date:shiftDay(i-29),leads};
  });
});
