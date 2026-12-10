// Demo profiles control the preview only. There is no authenticated session.
const roles = {
  admin: ['Admin', 'Users, settings, campaigns and billing', 'shield', 'blue'],
  client: ['Client', 'Campaigns and documents for one client', 'layers', 'purple'],
  mis: ['MIS Team', 'Lead delivery reports and CSV export', 'report', 'teal'],
  success: ['Client Success Manager', 'Client activity and delivery progress', 'users', 'orange'],
  manager: ['Campaigns Manager', 'Campaign status and delivery targets', 'campaigns', 'blue']
};
const workspaceKey = 'arkentech.portal.workspace.v1';
const sessionKey = 'arkentech.demo.account';
const statuses = ['Live', 'Paused', 'Scheduled', 'Completed'];
const billingTabs = ['invoices', 'orders'];
const defaultAccess = {client: billingTabs, mis: [], success: billingTabs, manager: []};
const defaultUsers = [
  ['admin','Administrator','admin'],
  ...clients.map((client,i)=>['client'+i,client,'client',client]),
  ['mis','MIS Analyst','mis'],
  ['success','Client Success Lead','success'],
  ['manager','Campaign Lead','manager']
].map(([id,name,role,client=''])=>({id,name,role,client,email:id+'@example.com',active:true}));

function readWorkspace() {
  const fallback = {users:defaultUsers, access:defaultAccess, period:30, changes:{}};
  try {
    const state = JSON.parse(localStorage.getItem(workspaceKey));
    if (!state || !Array.isArray(state.users) || !state.users.some(u=>u.id==='admin' && u.role==='admin' && u.active)) return fallback;
    if (!state.users.every(u=>/^[a-z0-9-]+$/.test(u.id) && typeof u.name==='string' &&
        typeof u.email==='string' && Object.hasOwn(roles,u.role) &&
        (u.role!=='client'||clients.includes(u.client)))) return fallback;
    if (![7,30].includes(state.period) || !state.changes ||
        !Object.keys(defaultAccess).every(key=>Array.isArray(state.access[key]))) return fallback;
    return state;
  } catch { return fallback; }
}
let workspace = readWorkspace();
function sessionUser() {
  let saved;
  try { saved=sessionStorage.getItem(sessionKey); } catch {}
  return workspace.users.find(u=>u.active && (u.id===saved || u.client===saved && u.role==='client'))
    || workspace.users.find(u=>u.id==='admin');
}
let currentUser = sessionUser();
const isAdmin = ()=>currentUser.role==='admin';
const canManage = ()=>isAdmin() || currentUser.role==='manager';
function canView(key) {
  return key==='dashboard' || key==='campaigns' ||
    (isAdmin() ? Object.hasOwn(tabs,key) : billingTabs.includes(key) && workspace.access[currentUser.role].includes(key));
}
function applyStatuses() {
  campaigns.forEach((c,i)=>{
    const change = workspace.changes[c.id];
    c.status = statuses.includes(change) ? change : campaignSeeds[i][2];
  });
}
applyStatuses();

function switcher(role,showSettings=false) {
  const users=workspace.users.filter(u=>u.active && (!role || role===u.role));
  const settings=showSettings && isAdmin()?['users','configuration'].map(key=>
    `<button class="option" data-go="${key}">${tile(key,'blue')}<strong>${tabs[key]}</strong>${icon('right',16)}</button>`
  ).join('')+'<h3 class="minor">Demo accounts</h3>':'';
  openDialog(settings?'Admin settings':'Select demo account',settings+users.map(u=>{
    const [label,,symbol,color]=roles[u.role];
    return `<button class="option" data-account="${u.id}">${tile(symbol,color)}
      <span><strong>${escapeHtml(u.name)}</strong><small>${label}${u.client?' · '+escapeHtml(u.client):''}</small></span>
      ${u.id===currentUser.id?icon('check'):''}</button>`;
  }).join(''));
}
function renderModules() {
  $('modules').innerHTML=Object.entries(roles).map(([key,[label,description,symbol]])=>{
    const enabled=workspace.users.some(u=>u.active && u.role===key);
    const hint=enabled?description:'No active users. Assign a user from the Admin module.';
    return `<button type="button" data-module="${key}" aria-pressed="${currentUser.role===key}"
      title="${hint}" ${enabled?'':'disabled'}>${icon(symbol,17)}<span>${label}</span></button>`;
  }).join('');
}
function changeUser(id) {
  const user=workspace.users.find(u=>u.id===id && u.active);
  if (!user) return;
  currentUser=user;
  try { sessionStorage.setItem(sessionKey,id); } catch {}
  days=workspace.period;
  dialog.close();
  navigate('dashboard');
  $('main').focus({preventScroll:true});
}
function saveWorkspace(patch, message) {
  const next={...workspace,...patch};
  try { localStorage.setItem(workspaceKey,JSON.stringify(next)); }
  catch { $('save-error').textContent='This browser could not save the changes. Allow local storage and try again.'; return; }
  workspace=next;
  currentUser=workspace.users.find(u=>u.id===currentUser.id);
  if (patch.period) days=patch.period;
  applyStatuses();
  dialog.close();
  render();
  notify(message);
}
function userRows() {
  const q=query.trim().toLowerCase();
  const rows=workspace.users.filter(u=>(filter==='All' || filter===(u.active?'Active':'Inactive')) &&
    [u.name,u.email,roles[u.role][0],u.client].join(' ').toLowerCase().includes(q));
  if (!rows.length) return empty();
  return `<div class="tablewrap"><table class="directory"><thead><tr><th>User</th><th>Module</th><th>Client</th><th>Status</th><th>Action</th></tr></thead>
    <tbody>${rows.map(u=>`<tr><td><div class="person"><span class="avatar">${initials(u.name)}</span>
      <span><strong>${escapeHtml(u.name)}</strong><small>${escapeHtml(u.email)}</small></span></div></td>
      <td>${roles[u.role][0]}</td><td>${escapeHtml(u.client||'—')}</td>
      <td>${badge(u.active?'Active':'Inactive')}</td>
      <td><button class="link" data-edit="${u.id}" aria-label="Edit ${escapeHtml(u.name)}">Edit ${icon('edit',14)}</button></td></tr>`).join('')}</tbody></table></div>`;
}
const initials=name=>escapeHtml(name.trim().split(/\s+/).slice(0,2).map(word=>word[0]).join('').toUpperCase());
const saveError='<p class="error" id="save-error" role="alert"></p>';
function userForm(id) {
  if (!isAdmin()) return;
  const u=workspace.users.find(x=>x.id===id);
  const lock=u?.id===currentUser.id || id==='admin';
  openDialog(u?'Edit user':'Add user',`<form id="user-form" data-id="${id||''}">
    <small>Use sample details. Profiles stay in this browser.</small>
    <label>Full name<input required name="fullName" maxlength="60" value="${escapeHtml(u?.name||'')}"></label>
    <label>Email address<input type="email" name="email" required maxlength="120" value="${escapeHtml(u?.email||'')}"></label>
    <label>Module<select name="role" ${lock?'disabled':''}>${Object.entries(roles).map(([key,[label]])=>
      `<option value="${key}" ${key===(u?.role||'client')?'selected':''}>${label}</option>`).join('')}</select></label>
    <label id="client-label" ${u && u.role!=='client'?'hidden':''}>Client
      <select name="client" required ${u && u.role!=='client'?'disabled':''}><option value="">Select a client</option>
      ${clients.map(c=>`<option ${c===u?.client?'selected':''}>${escapeHtml(c)}</option>`).join('')}</select></label>
    <label>Status<select name="status" ${lock?'disabled':''}><option>Active</option><option ${u && !u.active?'selected':''}>Inactive</option></select></label>
    ${lock?'<small>This administrator’s module and status are locked.</small>':''}
    ${saveError}<div class="actions"><button type="button" class="secondary" data-close>Cancel</button>
    <button class="primary">${u?'Save changes':'Add user'}</button></div></form>`);
}
function saveUser(form) {
  if (!isAdmin()) return;
  const f=form.elements, id=form.dataset.id, role=f.role.value, email=f.email.value.trim().toLowerCase();
  const name=f.fullName.value.trim(), client=role==='client'?f.client.value:'', active=f.status.value==='Active';
  if (!name) { $('save-error').textContent='Enter a name.'; return; }
  if (workspace.users.some(u=>u.id!==id && u.email.toLowerCase()===email)) {
    $('save-error').textContent='This email is already in use.'; return;
  }
  if (!Object.hasOwn(roles,role) || (role==='client' && !clients.includes(client))) return;
  if ((id==='admin'||id===currentUser.id) && (!active || role!=='admin')) return;
  const user={id:id||Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-'),name,email,role,client,active};
  const users=id?workspace.users.map(u=>u.id===id?user:u):[...workspace.users,user];
  query=''; filter='All';
  saveWorkspace({users},id?'User updated':'User added');
}
function configuration() {
  return `<form id="config-form">
    <section class="card"><div class="card-head"><h2>Module access</h2>${icon('shield')}</div>
      <div class="tablewrap"><table class="access"><thead><tr><th>Module</th><th>Invoices</th><th>Purchase orders</th></tr></thead>
      <tbody>${Object.entries(roles).map(([key,[label,,symbol,color]])=>`<tr>
        <td><div class="person">${tile(symbol,color)}<strong>${label}</strong></div></td>
        ${billingTabs.map(t=>`<td><input type="checkbox" name="${key}-${t}" aria-label="${label} · ${tabs[t]}"
          ${key==='admin'?'disabled checked':workspace.access[key].includes(t)?'checked':''}></td>`).join('')}</tr>`).join('')}</tbody></table></div>
      <small class="note">Clients see only their own records. Only Admin can issue purchase orders and manage users and settings.</small>
    </section>
    <section class="card"><div class="card-head"><h2>Reporting</h2>
      <label>Default reporting period<select name="period"><option value="7" ${workspace.period===7?'selected':''}>Last 7 days</option>
      <option value="30" ${workspace.period===30?'selected':''}>Last 30 days</option></select></label></div></section>
    ${saveError}<div class="actions"><button type="reset" class="secondary">Cancel</button><button class="primary">Save configuration</button></div></form>`;
}
function saveConfiguration(form) {
  if (!isAdmin()) return;
  const access={};
  for (const role of Object.keys(defaultAccess)) {
    access[role]=billingTabs.filter(t=>form.elements[role+'-'+t].checked);
  }
  saveWorkspace({access,period:Number(form.elements.period.value)},'Configuration saved');
}

function exportReport() {
  if (currentUser.role!=='mis') return;
  const rows=[['Campaign ID','Campaign','Client','Channel','Status','Target','Delivered','Remaining'],
    ...visibleCampaigns().map(c=>[c.id,c.name,c.client,c.channel,c.status,c.target,c.delivered,c.target-c.delivered])];
  const csv=rows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(',')).join('\r\n');
  const link=document.createElement('a');
  link.download='Campaign-delivery-'+dayKey(today)+'.csv';
  link.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
  link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),1000);
}
function breakdown() {
  const group=currentUser.role==='mis'?'channel':'client';
  const rows=visibleCampaigns();
  const names=[...new Set(rows.map(c=>c[group]))];
  return `<section class="card"><div class="card-head"><h2>${group==='client'?'Client overview':'Delivery by channel'}</h2></div>
    <div class="tablewrap"><table><thead><tr><th>${group==='client'?'Client':'Channel'}</th><th>Live</th><th>Delivered</th><th>Target</th></tr></thead>
    <tbody>${names.map(name=>{
      const set=rows.filter(c=>c[group]===name);
      return `<tr><td><button class="link" data-group="${escapeHtml(name)}">${escapeHtml(name)} ${icon('right',14)}</button></td>
      <td>${set.filter(c=>c.status==='Live').length} / ${set.length}</td>
      <td>${flatNumber(set.reduce((n,c)=>n+c.delivered,0))}</td>
      <td>${flatNumber(set.reduce((n,c)=>n+c.target,0))}</td></tr>`;
    }).join('')}</tbody></table></div></section>`;
}
function statusPanel() {
  return `<section class="card"><div class="card-head"><h2>Campaign status</h2>${icon('campaigns')}</div>
    <div class="docs">${statuses.map(status=>`<button class="doc-row" data-go="campaigns" data-filter="${status}">
    ${badge(status)}<b>${visibleCampaigns().filter(c=>c.status===status).length} ${icon('right',15)}</b></button>`).join('')}</div></section>`;
}
function campaignControls(c) {
  if (!canManage()) return '';
  return `<form class="status-form" id="status-form" data-id="${c.id}"><label>Campaign status<select name="status">
    ${statuses.map(s=>`<option ${s===c.status?'selected':''}>${s}</option>`).join('')}</select></label>
    <button class="primary">Update status</button>${saveError}</form>`;
}
function headingAction(tab) {
  if (tab==='users' && isAdmin()) return '<button class="primary" data-action="add-user">'+icon('plus',17)+'Add user</button>';
  if (tab==='dashboard' && currentUser.role==='mis') return '<button class="primary" data-action="export">'+icon('download',17)+'Export delivery CSV</button>';
  if (tab==='dashboard' && currentUser.role==='manager') return '<button class="primary" data-go="campaigns">'+icon('campaigns',17)+'Manage campaigns</button>';
  if (isAdmin() && (tab==='dashboard'||tab==='orders')) return '<button class="primary" data-action="create">'+icon('plus',17)+'Create purchase order</button>';
  return '';
}
document.addEventListener('click',event=>{
  const button=event.target.closest('button');
  if (!button) return;
  const d=button.dataset;
  if (d.module) {
    const users=workspace.users.filter(u=>u.active && u.role===d.module);
    if (users.length===1) changeUser(users[0].id);
    else if (users.length) switcher(d.module);
  } else if (d.account) changeUser(d.account);
  else if (d.action==='add-user') userForm();
  else if (d.edit) userForm(d.edit);
  else if (d.action==='export') exportReport();
  else if (d.group) navigate('campaigns','All',d.group);
});
document.addEventListener('change',({target})=>{
  if (target.form?.id==='user-form' && target.name==='role') {
    $('client-label').hidden=target.form.elements.client.disabled=target.value!=='client';
  }
});
document.addEventListener('submit',event=>{
  const form=event.target;
  if (!['user-form','config-form','status-form'].includes(form.id)) return;
  event.preventDefault();
  if (!form.reportValidity()) return;
  if (form.id==='user-form') saveUser(form);
  else if (form.id==='config-form') saveConfiguration(form);
  else if (canManage() && statuses.includes(form.elements.status.value) && findCampaign(form.dataset.id)) {
    saveWorkspace({changes:{...workspace.changes,[form.dataset.id]:form.elements.status.value}},'Campaign status updated');
  }
});
window.addEventListener('storage',e=>{
  if (e.key!==null && e.key!==workspaceKey) return;
  workspace=readWorkspace();
  currentUser=sessionUser();
  days=workspace.period;
  applyStatuses();
  dialog.close();
  route();
});
