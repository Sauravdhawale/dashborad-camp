'use strict';
const configTabs={
 client:['Organisations','client','organisation','Manage the clients available for campaigns and user accounts.'],
 channel:['Campaign types','list','campaign type','Choose the types available when creating a campaign.'],
 qualification:['Lead qualifications','check','lead qualification','Set the qualification options for new leads.'],
 pacing:['Pacing','live','pacing option','Choose how teams plan delivery over time.'],
 guides:['Guides','book','guide','Active guides are available to all users from their account menu.'],
 templates:['Email templates','mail','email template','Prepare reusable messages to copy into your email app. Sign-in emails are managed in Supabase.'],
 audit:['Audit log','history'],
 billing:['Billing access','doc']
};
let configTab='channel';
const configured=kind=>state.config.filter(item=>item.kind===kind&&item.active).map(item=>item.name);
const configItem=id=>state.config.find(x=>String(x.id)===String(id));
function openConfig(id){
 if(!admin()||!Object.hasOwn(configTabs,id))return;
 configTab=id;render();
 document.querySelector('.config-tabs .selected').scrollIntoView({block:'nearest',inline:'nearest'});
}
function settings(){
 const tabs=Object.entries(configTabs).map(([k,[label,symbol]])=>btn(label,'configTab',symbol,k,k===configTab?'selected':'')).join('');
 const body=configTab==='billing'?billingSettings():configTab==='audit'?auditLog():configList();
 return '<div class="config-tabs" aria-label="Configuration sections">'+tabs+'</div>'+body;
}
function auditLog(){
 return '<section class="panel"><h2>Audit log</h2><p class="hint">Latest 100 changes, in India time.</p>'+
 (state.audit.length?table(['Date and time','User','Action','Details'],state.audit.map(x=>[
 new Date(x.happened.replace(' ','T')+'Z').toLocaleString('en-GB',{timeZone:'Asia/Kolkata'}),escapeText(x.actor),escapeText(x.event),escapeText(x.detail||'—')])):empty('Saved changes will appear here.'))+'</section>';
}
function configList(){
 const [title,,singular,description]=configTabs[configTab];
 const entries=state.config.filter(x=>x.kind===configTab);
 const list=entries.map(x=>`<div class="setting-row">
 <div>${x.body?btn(x.name,'configRead','',x.id,'text'):escapeText(x.name)}</div>
 ${badge(x.active?'Active':'Archived')}
 <div class="tools">${btn('Edit','configEdit','edit',x.id,'text')}${btn(x.active?'Archive':'Restore','configToggle','',x.id,'text')}</div></div>`).join('');
 return `<section class="panel"><div class="panel-head"><div><h2>${title}</h2><p class="hint">${description}</p></div>
 ${btn('Add '+singular,'configEdit','plus','','pill primary')}</div>${list||empty('No entries yet.')}</section>`;
}
function configEdit(id){
 const x=configItem(id);
 const text=['guides','templates'].includes(configTab);
 const heading=(x?'Edit ':'Add ')+configTabs[configTab][2];
 const max=text?120:configTab==='client'?100:60;
 popup(heading,form('config',hiddenId(id||'')+`<input type="hidden" name="kind" value="${configTab}"><input type="hidden" name="active" value="${x?.active??1}">`+
 field('name',text?(configTab==='templates'?'Subject':'Title'):'Name','text','maxlength="'+max+'"',x?.name)+
 (text?`<label>${configTab==='guides'?'Instructions':'Message'}<textarea name="body" maxlength="6000" required rows="8">${escapeText(x?.body)}</textarea></label>`:''),'Save changes'));
}
function configToggle(id){
 const x=configItem(id),verb=x.active?'Archive':'Restore';
 popup(verb+' '+configTabs[x.kind][2],form('config',hiddenId(id)+
 `<input type="hidden" name="kind" value="${x.kind}"><input type="hidden" name="active" value="${x.active?0:1}">
 <input type="hidden" name="name" value="${escapeText(x.name)}"><textarea hidden name="body">${escapeText(x.body)}</textarea>
 <p>${escapeText(x.name)}</p><small>Existing campaigns and accounts will keep their current values.</small>`,verb));
}
function showGuides(){
 popup('Guides',state.config.filter(x=>x.kind==='guides'&&x.active).map(x=>menuItem(x.name,'configRead','book',x.id)).join('')||empty('No guides published.'));
}
function configRead(id){
 const x=configItem(id);
 popup(x.name,`<p class="reading">${escapeText(x.body)}</p>`+(x.kind==='templates'?btn('Copy template','copyTemplate','doc',id):''));
}
async function copyTemplate(id){
 const x=configItem(id);
 const text=x.name+'\n\n'+x.body;
 try{await navigator.clipboard.writeText(text);dialog.querySelector('[data-action=copyTemplate]').textContent='Copied'}
 catch{popup('Copy template','<textarea rows="8" readonly>'+escapeText(text)+'</textarea>');dialog.querySelector('textarea').select()}
}
