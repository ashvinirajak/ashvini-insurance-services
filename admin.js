const SUPABASE_URL='https://uwymmlumozenenjgovak.supabase.co';
const SUPABASE_KEY='sb_publishable_O_xkIbQ7vH7xfKgETbOc8w_62JPoqpT';
const BUCKET='insurance-policy-files';
const sb=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY);
const $=id=>document.getElementById(id);
let customers=[],policies=[],renewals=[],followups=[],documents=[],ads=[],leads=[],currentUser=null;
const notified=new Set();
const msg=s=>$('appMessage').textContent=s;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const show=(id,on)=>$(id).classList.toggle('hidden',!on);
const wa=(mobile,text)=>'https://wa.me/91'+String(mobile||'').replace(/\D/g,'')+'?text='+encodeURIComponent(text);
async function refreshAuth(){
 const {data:{session}}=await sb.auth.getSession();
 show('loginPanel',!session);show('signOut',!!session);
 if(!session){currentUser=null;show('pendingPanel',false);show('appPanel',false);$('sessionLabel').textContent='Secure workspace';return}
 currentUser=session.user;$('sessionLabel').textContent=session.user.email||'Signed in';
 const {data:profile,error}=await sb.from('insurance_profiles').select('role,full_name').eq('user_id',session.user.id).maybeSingle();
 if(error||!profile||!['owner','admin','staff'].includes(profile.role)){show('pendingPanel',true);show('appPanel',false);return}
 show('pendingPanel',false);show('appPanel',true);await loadAll();
}
async function loadAll(){
 msg('Loading secure records…');
 const [c,p,r,f,d,l]=await Promise.all([
  sb.from('insurance_customers').select('*').order('created_at',{ascending:false}),
  sb.from('insurance_policies').select('*,insurance_customers(full_name,mobile)').order('created_at',{ascending:false}),
  sb.from('insurance_renewals_due').select('*').order('end_date'),
  sb.from('insurance_followups').select('*,insurance_customers(full_name,mobile),insurance_policies(product_category,policy_number)').order('due_at'),
  sb.from('insurance_documents').select('*,insurance_customers(full_name,mobile),insurance_policies(product_category,policy_number)').order('created_at',{ascending:false}),
  sb.from('insurance_leads').select('*').order('created_at',{ascending:false})
 ]);
 const err=[c,p,r,f,d,l].find(x=>x.error);if(err){msg(err.error.message);return}
 customers=c.data||[];policies=p.data||[];renewals=r.data||[];followups=f.data||[];documents=d.data||[];leads=l.data||[];
 await ensureAutoRenewalLeads();
 $('customerCount').textContent=customers.length;
 $('policyCount').textContent=policies.length;
 $('renewalCount').textContent=renewals.length;
 $('newLeadCount').textContent=leads.filter(x=>x.status==='new').length;
 renderCustomers();renderPolicies();renderRenewals();renderFollowups();renderDocuments();renderLeads();msg('Secure records loaded.');
}
function renderCustomers(){
 const q=$('customerSearch').value.trim().toLowerCase();
 const rows=customers.filter(c=>{
  const linked=policies.filter(p=>p.customer_id===c.id);
  const hay=[c.full_name,c.mobile,c.alternate_mobile,c.email,c.address,c.city,c.state,...linked.flatMap(p=>[p.product_category,p.policy_number,p.insurer_name,p.vehicle_registration,p.vehicle_type,p.vehicle_make,p.vehicle_model,p.engine_number,p.chassis_number,p.rto_location,p.owner_name,p.end_date])].join(' ').toLowerCase();
  return hay.includes(q);
 });
 $('customerList').innerHTML=rows.length?rows.map(c=>{
  const linked=policies.filter(p=>p.customer_id===c.id);
  const policyHtml=linked.length?linked.map(p=>{
   const end=p.end_date?new Date(p.end_date+'T00:00:00'):null;
   const days=end?Math.ceil((end-new Date(new Date().toDateString()))/86400000):null;
   const expiry=end?(days<0?'Expired '+Math.abs(days)+' days ago':days===0?'Expires today':'Expires in '+days+' days'):'Expiry date not entered';
   return '<div class="customer-policy"><b>'+esc(p.product_category)+' · '+esc(p.policy_number||'No policy number')+'</b><small>'+esc(p.insurer_name||'Insurer not entered')+' · '+esc(p.vehicle_registration||'No vehicle number')+'<br>Start: '+esc(p.start_date||'—')+' · Expiry: <span class="policy-expiry-alert">'+esc(p.end_date||'—')+' ('+esc(expiry)+')</span> · Status: '+esc(p.status)+'</small><div class="customer-policy-details">'+[['Vehicle',[p.vehicle_type,p.vehicle_make,p.vehicle_model].filter(Boolean).join(' ')],['Year / Fuel',[p.manufacturing_year,p.fuel_type].filter(Boolean).join(' / ')],['Engine No.',p.engine_number],['Chassis No.',p.chassis_number],['RTO',p.rto_location],['Owner',p.owner_name],['Usage',p.vehicle_usage],['Policy type',p.policy_type],['IDV',p.idv==null?'':'₹'+Number(p.idv).toLocaleString('en-IN')],['NCB',p.ncb_percent==null?'':p.ncb_percent+'%'],['Previous expiry',p.previous_policy_expiry],['Premium',p.premium==null?'':'₹'+Number(p.premium).toLocaleString('en-IN')]].filter(x=>x[1]!=null&&x[1]!=='').map(x=>'<span><b>'+esc(x[0])+':</b> '+esc(x[1])+'</span>').join('')+'</div></div>';
  }).join(''):'<small>No policy linked yet.</small>';
  return '<article class="customer-record"><div class="customer-record-head"><div><b>'+esc(c.full_name)+'</b><small>Mobile: '+esc(c.mobile)+' · Alternate: '+esc(c.alternate_mobile||'—')+'<br>Email: '+esc(c.email||'—')+'<br>Address: '+esc([c.address,c.city,c.state].filter(Boolean).join(', ')||'—')+'<br>Added: '+esc(c.created_at?new Date(c.created_at).toLocaleDateString('en-IN'):'—')+(c.notes?'<br>Notes: '+esc(c.notes):'')+'</small></div><div class="record-actions"><a class="tag" href="'+wa(c.mobile,'Hello '+c.full_name+', this is Ashvini Insurance Services. How can we help with your insurance policy?')+'" target="_blank" rel="noopener">WhatsApp customer</a><button class="quiet" data-edit-customer="'+c.id+'">Edit customer</button></div></div><div class="customer-policies"><b>Policies ('+linked.length+')</b>'+policyHtml+'</div></article>';
 }).join(''):'<p>No customers found. Add customer details to start building the customer register.</p>';
 const opts='<option value="">Select customer</option>'+customers.map(c=>'<option value="'+c.id+'">'+esc(c.full_name)+' · '+esc(c.mobile)+'</option>').join('');
 $('policyCustomer').innerHTML=opts;$('followupCustomer').innerHTML=opts;
}
function renderPolicies(){
 $('policyList').innerHTML=policies.length?policies.map(p=>'<div class="record"><div><b>'+esc(p.product_category)+' · '+esc(p.policy_number||'No policy number')+'</b><small>'+esc(p.insurance_customers?.full_name||'Customer')+' · '+esc(p.insurer_name||'Insurer not entered')+'<br>Expiry: '+esc(p.end_date||'Not entered')+' · '+esc(p.vehicle_registration||'')+'</small></div><span class="tag">'+esc(p.status)+'</span></div>').join(''):'<p>No policies added yet.</p>';
 $('followupPolicy').innerHTML='<option value="">No specific policy</option>'+policies.map(p=>'<option value="'+p.id+'">'+esc(p.product_category)+' · '+esc(p.policy_number||'No number')+' · '+esc(p.insurance_customers?.full_name||'')+'</option>').join('');
}

function renderLeads(){
 const counts={new:0,contacted:0,interested:0,quoted:0,converted:0,lost:0};
 leads.forEach(x=>counts[x.status]=(counts[x.status]||0)+1);
 $('leadSummary').innerHTML='<span class="reminder-chip">'+counts.new+' New</span><span class="reminder-chip">'+counts.contacted+' Contacted</span><span class="reminder-chip">'+counts.interested+' Interested</span><span class="reminder-chip">'+counts.quoted+' Quoted</span><span class="reminder-chip">'+counts.converted+' Converted</span><span class="reminder-chip">'+counts.lost+' Lost</span>';
 const labels={new:'New',contacted:'Contacted',interested:'Interested',quoted:'Quoted',converted:'Converted',lost:'Lost'};
 $('leadList').innerHTML=leads.length?leads.map(x=>{
  const phone=String(x.mobile||'').replace(/[^0-9+]/g,'');
  const message='Hello '+x.customer_name+', this is Ashvini Insurance Services. We received your enquiry for '+x.service+'. How may we help?';
  const options=Object.entries(labels).map(([v,label])=>'<option value="'+v+'" '+(x.status===v?'selected':'')+'>'+label+'</option>').join('');
  const contactLinks=(phone?'<a class="tag" href="'+wa(x.mobile,message)+'" target="_blank" rel="noopener">WhatsApp</a><a class="tag" href="tel:'+esc(phone)+'">Call</a>':'')+(x.email?'<a class="tag" href="mailto:'+esc(x.email)+'">Email</a>':'');
  return '<article class="record"><div><b>'+esc(x.customer_name)+' · '+esc(x.service)+'</b><small>Mobile: '+esc(x.mobile||'Not provided')+(x.email?'<br>Email: '+esc(x.email):'')+' · '+esc(x.product_category)+'<br>Source: '+esc(x.source)+' · Received: '+esc(new Date(x.created_at).toLocaleString('en-IN'))+(x.message?'<br>Message: '+esc(x.message):'')+(x.consent_to_contact?'<br>Contact consent: Yes':'<br>Contact consent: Not recorded')+'</small><div class="record-actions">'+contactLinks+'</div></div><label class="upload-status-control">Lead status<select data-lead-status="'+x.id+'">'+options+'</select></label></article>';
 }).join(''):'<p>No leads received yet. Website enquiries will appear here automatically.</p>';
}

$('newLead').addEventListener('click',()=>{const f=$('leadForm');f.reset();show('leadForm',true);f.scrollIntoView({behavior:'smooth',block:'center'});});
$('cancelLead').addEventListener('click',()=>show('leadForm',false));
$('leadForm').addEventListener('submit',async e=>{
 e.preventDefault();const f=e.currentTarget,d=Object.fromEntries(new FormData(f));
 const digits=String(d.mobile||'').replace(/\D/g,'');if(digits.length<10||digits.length>13){msg('Enter a valid 10–13 digit mobile number.');return}
 const follow=d.follow_up_at;delete d.follow_up_at;d.follow_up_at=follow?new Date(follow).toISOString():null;
 d.message=d.message||null;d.status='new';d.consent_to_contact=true;d.created_by=currentUser.id;d.assigned_to=currentUser.id;
 const {error}=await sb.from('insurance_leads').insert(d);if(error){msg('Could not save lead: '+error.message);return}
 f.reset();show('leadForm',false);msg('New lead saved.');await loadAll();tab('leads');
});
$('leadList').addEventListener('change',async e=>{
 const el=e.target.closest('[data-lead-status]');if(!el)return;
 const {error}=await sb.from('insurance_leads').update({status:el.value,updated_at:new Date().toISOString()}).eq('id',el.dataset.leadStatus);
 if(error){msg('Lead status update failed: '+error.message);return}
 const lead=leads.find(x=>x.id===el.dataset.leadStatus);if(lead)lead.status=el.value;
 $('newLeadCount').textContent=leads.filter(x=>x.status==='new').length;renderLeads();msg('Lead status updated.');
});
$('refreshLeads').addEventListener('click',async()=>{
 const {data,error}=await sb.from('insurance_leads').select('*').order('created_at',{ascending:false});
 if(error){msg('Lead refresh failed: '+error.message);return}
 leads=data||[];$('newLeadCount').textContent=leads.filter(x=>x.status==='new').length;renderLeads();msg('Leads refreshed.');
});

function renderDocuments(){
 $('documentList').innerHTML=documents.length?documents.map(d=>'<div class="record"><div><b>'+esc(d.file_name)+'</b><small>'+esc(d.insurance_customers?.full_name||'Customer')+' · '+esc(d.insurance_policies?.product_category||'Policy document')+'<br>'+esc(d.mime_type||'File')+' · '+(Number(d.file_size||0)/1024/1024).toFixed(2)+' MB</small></div><button class="quiet" data-open-document="'+d.id+'">Open securely</button></div>').join(''):'<p>No policy documents uploaded yet.</p>';
}
$('documentList').addEventListener('click',async e=>{
 const id=e.target.dataset.openDocument;if(!id)return;
 const doc=documents.find(x=>x.id===id);if(!doc)return;
 msg('Creating a secure, temporary document link…');
 const {data,error}=await sb.storage.from(BUCKET).createSignedUrl(doc.storage_path,300);
 if(error){msg('Could not open document: '+error.message);return}
 window.open(data.signedUrl,'_blank','noopener,noreferrer');msg('Secure link created. It expires in 5 minutes.');
});
async function ensureAutoRenewalLeads(){
 if(!currentUser||!policies.length)return;
 const today=new Date();today.setHours(0,0,0,0);
 const thresholds=[30,15,7,1,0];
 const existing=new Set(followups.filter(f=>f.policy_id).map(f=>f.policy_id+'|'+f.title));
 const pending=[];
 for(const p of policies){
  if(!p.end_date||p.status==='cancelled')continue;
  const end=new Date(p.end_date+'T00:00:00');
  const days=Math.round((end-today)/86400000);
  const customer=customers.find(c=>c.id===p.customer_id);
  if(!customer)continue;
  for(const n of thresholds){
   if(days<0||days>n)continue;
   const title='AUTO RENEWAL — '+(n===0?'Expiry date':n+' days before expiry');
   const key=p.id+'|'+title;
   if(existing.has(key))continue;
   const due=new Date(end);due.setDate(due.getDate()-n);due.setHours(10,0,0,0);
   if(due.getTime()<Date.now()&&n!==0)continue;
   const vehicle=p.vehicle_registration?' · Vehicle '+p.vehicle_registration:'';
   pending.push({customer_id:p.customer_id,policy_id:p.id,title,notes:'Automatic renewal lead. '+(p.product_category||'Policy')+' · '+(p.policy_number||'Policy number not entered')+vehicle+' · Expiry: '+p.end_date+'. Call the customer and update the renewal status.',due_at:due.toISOString(),status:'open',created_by:currentUser.id,assigned_to:currentUser.id});
   existing.add(key);
  }
 }
 if(!pending.length)return;
 const {error}=await sb.from('insurance_followups').insert(pending);
 if(error){msg('Renewal lead creation failed: '+error.message);return}
 const {data,error:refreshError}=await sb.from('insurance_followups').select('*,insurance_customers(full_name,mobile),insurance_policies(product_category,policy_number)').order('due_at');
 if(!refreshError)followups=data||followups;
}
function renderRenewals(){
 const today=new Date();today.setHours(0,0,0,0);
 const rows=policies.filter(p=>p.end_date).map(p=>{
  const end=new Date(p.end_date+'T00:00:00');const days=Math.round((end-today)/86400000);
  const customer=customers.find(c=>c.id===p.customer_id)||{};
  return {p,customer,days};
 }).sort((a,b)=>a.days-b.days);
 const due=rows.filter(x=>x.p.status!=='cancelled');
 const overdue=due.filter(x=>x.days<0).length,soon=due.filter(x=>x.days>=0&&x.days<=7).length,month=due.filter(x=>x.days>7&&x.days<=30).length;
 $('renewalSummary').innerHTML='<span class="reminder-chip">'+overdue+' expired</span><span class="reminder-chip">'+soon+' due in 7 days</span><span class="reminder-chip">'+month+' due in 8–30 days</span><span class="reminder-chip">'+due.filter(x=>x.days>=0&&x.days<=60).length+' due in 60 days</span>';
 $('renewalList').innerHTML=due.length?due.map(({p,customer,days})=>{
  const label=days<0?'Expired '+Math.abs(days)+' days ago':days===0?'Expires today':days<=30?'Due within 30 days':days<=60?'Due within 60 days':'Upcoming';
  const message='Hello '+(customer.full_name||'Customer')+', your '+p.product_category+' policy '+(p.policy_number||'')+' expires on '+p.end_date+'. Please contact Ashvini Insurance Services for renewal assistance.';
  return '<div class="record '+(days<0?'record-overdue':'')+'"><div><b>'+esc(customer.full_name||'Customer')+' · '+esc(p.product_category)+'</b><small>Mobile: '+esc(customer.mobile||'—')+' · Policy: '+esc(p.policy_number||'—')+'<br>Insurer: '+esc(p.insurer_name||'—')+' · Vehicle: '+esc(p.vehicle_registration||'—')+'<br>Expiry: '+esc(p.end_date)+' · '+esc(label)+' · Policy status: '+esc(p.status)+'</small></div><a class="tag" href="'+wa(customer.mobile,message)+'" target="_blank" rel="noopener">WhatsApp reminder</a></div>';
 }).join(''):'<p>No policy expiry dates found. Add policies with their expiry dates to see renewal reminders here.</p>';
}
function renderFollowups(){
 const open=followups.filter(x=>x.status==='open');
 const now=Date.now(),overdue=open.filter(x=>new Date(x.due_at).getTime()<now),today=open.filter(x=>{const d=new Date(x.due_at);return d.toDateString()===new Date().toDateString()});
 $('reminderSummary').innerHTML='<span class="reminder-chip">'+overdue.length+' overdue</span><span class="reminder-chip">'+today.length+' due today</span><span class="reminder-chip">'+open.length+' pending</span>';
 $('followupList').innerHTML=followups.length?followups.map(f=>{
  const due=new Date(f.due_at),late=f.status==='open'&&due.getTime()<now;
  const mobile=f.insurance_customers?.mobile||'';
  const message='Hello '+(f.insurance_customers?.full_name||'')+', regarding: '+f.title+'. — Ashvini Insurance Services';
  return '<div class="record '+(late?'record-overdue':'')+'"><div><b>'+esc(f.title)+'</b><small>'+esc(f.insurance_customers?.full_name||'Customer')+' · '+esc(mobile)+'<br>'+esc(due.toLocaleString('en-IN'))+(f.notes?'<br>'+esc(f.notes):'')+'</small><span class="tag">'+(f.status==='completed'?'Completed':late?'Overdue':'Pending')+'</span></div><div class="record-actions">'+(f.status==='open'?'<a class="tag" href="'+wa(mobile,message)+'" target="_blank" rel="noopener">WhatsApp</a><button class="quiet" data-complete-followup="'+f.id+'">Complete</button>':'')+'</div></div>';
 }).join(''):'<p>No reminders yet. Add a follow-up to schedule your next customer call.</p>';
 notifyDue(open);
}
function notifyDue(open){
 if(!('Notification' in window)||Notification.permission!=='granted')return;
 const now=Date.now(),limit=now+24*60*60*1000;
 open.filter(f=>new Date(f.due_at).getTime()<=limit).forEach(f=>{
  if(notified.has(f.id))return;notified.add(f.id);
  new Notification('Customer follow-up reminder',{body:(f.insurance_customers?.full_name||'Customer')+' — '+f.title});
 });
}
function openCustomer(c={}){
 const f=$('customerForm');f.reset();f.elements.id.value=c.id||'';
 for(const k of ['full_name','mobile','alternate_mobile','email','address','city','state','notes'])if(c[k]!=null)f.elements[k].value=c[k];
 $('customerFormTitle').textContent=c.id?'Edit customer':'New customer';show('customerForm',true);f.scrollIntoView({behavior:'smooth',block:'center'});
}
$('loginForm').addEventListener('submit',async e=>{
 e.preventDefault();const f=new FormData(e.currentTarget),email=String(f.get('email')).trim(),password=String(f.get('password'));
 $('loginMessage').textContent='Signing in…';
 const {error}=await sb.auth.signInWithPassword({email,password});
 $('loginMessage').textContent=error?'Login failed. Check your email/password or use Forgot password.':'Login successful.';
 if(!error)await refreshAuth();
});
$('forgotPassword').onclick=async()=>{
 const email=$('loginForm').elements.email.value.trim();
 if(!email){$('loginMessage').textContent='Enter your authorised email first.';return}
 $('loginMessage').textContent='Sending password reset link…';
 const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname});
 $('loginMessage').textContent=error?error.message:'If this account is registered, a password reset link has been sent to its email.';
};
$('resetForm').addEventListener('submit',async e=>{
 e.preventDefault();const password=new FormData(e.currentTarget).get('password');
 $('resetMessage').textContent='Saving password…';
 const {error}=await sb.auth.updateUser({password});
 $('resetMessage').textContent=error?error.message:'Password saved. You can now sign in with your email and password.';
 if(!error){await sb.auth.signOut();show('resetPanel',false);show('loginPanel',true)}
});
sb.auth.onAuthStateChange((event)=>{if(event==='PASSWORD_RECOVERY'){show('loginPanel',false);show('resetPanel',true)}setTimeout(refreshAuth,0)});
$('signOut').onclick=$('pendingSignOut').onclick=async()=>{await sb.auth.signOut();location.reload()};
$('newCustomer').onclick=()=>openCustomer();$('cancelCustomer').onclick=()=>show('customerForm',false);$('customerSearch').oninput=renderCustomers;
$('customerList').addEventListener('click',e=>{const id=e.target.dataset.editCustomer;if(id)openCustomer(customers.find(c=>c.id===id))});
$('customerForm').addEventListener('submit',async e=>{
 e.preventDefault();const f=e.currentTarget,d=Object.fromEntries(new FormData(f)),id=d.id;delete d.id;
 Object.keys(d).forEach(k=>{if(d[k]==='')d[k]=null});d.updated_at=new Date().toISOString();
 let result;if(id)result=await sb.from('insurance_customers').update(d).eq('id',id);else{d.created_by=currentUser.id;result=await sb.from('insurance_customers').insert(d)}
 if(result.error){msg(result.error.message);return}show('customerForm',false);msg('Customer saved.');await loadAll();
});
function tab(name){document.querySelectorAll('.tab').forEach(b=>b.classList.toggle('active',b.dataset.tab===name));['customers','leads','policies','followups','renewals','documents','customerUploads','ads','websiteAnalytics'].forEach(n=>show(n+'Tab',n===name));if(name==='ads')loadAds();if(name==='customerUploads')loadCustomerUploads();if(name==='websiteAnalytics')loadWebsiteVisitors() }
document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>tab(b.dataset.tab));
$('newPolicy').onclick=()=>{show('policyForm',true);$('policyForm').scrollIntoView({behavior:'smooth',block:'center'})};$('cancelPolicy').onclick=()=>show('policyForm',false);
$('policyForm').addEventListener('submit',async e=>{
 e.preventDefault();const f=e.currentTarget,d=Object.fromEntries(new FormData(f)),file=f.elements.document.files[0];delete d.document;
 if(!d.customer_id||!d.product_category){msg('Please select customer and product category.');return}
 if(file&&(file.size>15*1024*1024||!['application/pdf','image/jpeg','image/png'].includes(file.type))){msg('Choose PDF/JPG/PNG up to 15 MB. Policy was not saved.');return}
 Object.keys(d).forEach(k=>{if(d[k]==='')d[k]=null});d.premium=d.premium?Number(d.premium):null;d.idv=d.idv?Number(d.idv):null;d.ncb_percent=d.ncb_percent?Number(d.ncb_percent):null;d.manufacturing_year=d.manufacturing_year?Number(d.manufacturing_year):null;d.seating_capacity=d.seating_capacity?Number(d.seating_capacity):null;d.created_by=currentUser.id;
 const {data:policy,error}=await sb.from('insurance_policies').insert(d).select().single();if(error){msg(error.message);return}
 if(file){
  const path=currentUser.id+'/'+policy.id+'/'+crypto.randomUUID()+'-'+file.name.replace(/[^a-zA-Z0-9._-]/g,'_');
  const up=await sb.storage.from(BUCKET).upload(path,file,{contentType:file.type,upsert:false});
  if(up.error){msg('Policy saved, but document upload failed: '+up.error.message);return}
  const doc=await sb.from('insurance_documents').insert({customer_id:d.customer_id,policy_id:policy.id,file_name:file.name,storage_path:path,mime_type:file.type,file_size:file.size,uploaded_by:currentUser.id});
  if(doc.error){msg('Policy and file saved, but document record failed: '+doc.error.message);return}
 }
 f.reset();show('policyForm',false);msg('Policy saved securely.');await loadAll();
});
$('newFollowup').onclick=()=>{const f=$('followupForm');f.reset();show('followupForm',true);f.elements.due_at.value=new Date(Date.now()-new Date().getTimezoneOffset()*60000+60*60000).toISOString().slice(0,16);f.scrollIntoView({behavior:'smooth',block:'center'})};
$('cancelFollowup').onclick=()=>show('followupForm',false);
$('followupForm').addEventListener('submit',async e=>{
 e.preventDefault();const d=Object.fromEntries(new FormData(e.currentTarget));d.policy_id=d.policy_id||null;d.notes=d.notes||null;d.due_at=new Date(d.due_at).toISOString();d.created_by=currentUser.id;d.assigned_to=currentUser.id;
 const {error}=await sb.from('insurance_followups').insert(d);if(error){msg(error.message);return}
 e.currentTarget.reset();show('followupForm',false);msg('Reminder saved.');await loadAll();tab('followups');
});
$('followupList').addEventListener('click',async e=>{
 const id=e.target.dataset.completeFollowup;if(!id)return;
 const {error}=await sb.from('insurance_followups').update({status:'completed',updated_at:new Date().toISOString()}).eq('id',id);
 if(error){msg(error.message);return}msg('Follow-up marked completed.');await loadAll();
});
$('enableNotifications').onclick=async()=>{
 if(!('Notification' in window)){msg('Browser notifications are not supported on this device.');return}
 const permission=await Notification.requestPermission();msg(permission==='granted'?'Browser reminders enabled. Keep this admin page open to receive due reminders.':'Browser notifications were not enabled.');
 if(permission==='granted')notifyDue(followups.filter(x=>x.status==='open'));
};
$('exportCsv').onclick=()=>{
 const cols=['full_name','mobile','alternate_mobile','email','address','city','state'];
 const csv=[cols.join(','),...customers.map(c=>cols.map(k=>'"'+String(c[k]??'').replace(/"/g,'""')+'"').join(','))].join('\r\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='ashvini-customers.csv';a.click();URL.revokeObjectURL(a.href);
};
refreshAuth();
async function loadAds(){
 const {data,error}=await sb.from('insurance_ads').select('*').order('sort_order').order('created_at',{ascending:false});
 if(error){msg('Advertisement load failed: '+error.message);return}
 ads=data||[];renderAds();
}
function renderAds(){
 $('adList').innerHTML=ads.length?ads.map(a=>'<div class="record"><div><b>'+esc(a.title)+'</b><small>'+esc(a.subtitle||'')+'<br>'+((a.is_active)?'Active':'Paused')+' · Order '+a.sort_order+'</small></div><div class="record-actions"><button class="quiet" data-edit-ad="'+a.id+'">Edit</button><button class="quiet" data-delete-ad="'+a.id+'">Delete</button></div></div>').join(''):'<p>No advertisements yet. Add your first homepage offer.</p>';
}
function openAd(a={}){
 const f=$('adForm');f.reset();f.elements.id.value=a.id||'';
 for(const k of ['title','subtitle','image_url','cta_label','cta_url','sort_order'])if(a[k]!=null)f.elements[k].value=a[k];
 for(const k of ['starts_at','ends_at'])f.elements[k].value=a[k]?new Date(a[k]).toISOString().slice(0,16):'';
 f.elements.is_active.checked=a.is_active!==false;
 $('adFormTitle').textContent=a.id?'Edit advertisement':'New advertisement';
 show('adForm',true);f.scrollIntoView({behavior:'smooth',block:'center'});
}
$('newAd').onclick=()=>openAd();
$('cancelAd').onclick=()=>show('adForm',false);
$('adList').addEventListener('click',async e=>{
 const edit=e.target.dataset.editAd,del=e.target.dataset.deleteAd;
 if(edit){openAd(ads.find(a=>a.id===edit));return}
 if(del){if(!confirm('Delete this advertisement?'))return;const {error}=await sb.from('insurance_ads').delete().eq('id',del);if(error){msg(error.message);return}msg('Advertisement deleted.');loadAds()}
});
$('adForm').addEventListener('submit',async e=>{
 e.preventDefault();const f=e.currentTarget,d=Object.fromEntries(new FormData(f)),id=d.id;delete d.id;
 d.is_active=f.elements.is_active.checked;d.sort_order=Number(d.sort_order||0);d.created_by=currentUser.id;d.updated_at=new Date().toISOString();
 for(const k of ['subtitle','image_url','starts_at','ends_at'])d[k]=d[k]||null;
 for(const k of ['starts_at','ends_at'])if(d[k])d[k]=new Date(d[k]).toISOString();
 if(d.image_url&&!/^https:\/\//i.test(d.image_url)){msg('Image URL must use HTTPS.');return}
 if(!/^https:\/\//i.test(d.cta_url)){msg('Button link must be a secure HTTPS link.');return}
 const result=id?await sb.from('insurance_ads').update(d).eq('id',id):await sb.from('insurance_ads').insert(d);
 if(result.error){msg('Could not save advertisement: '+result.error.message);return}
 f.reset();show('adForm',false);msg('Advertisement saved.');await loadAds();
});

let customerUploads=[];
async function loadCustomerUploads(){
 msg('Loading customer document submissions…');
 const {data,error}=await sb.from('insurance_customer_uploads').select('*').order('created_at',{ascending:false});
 if(error){msg('Customer uploads could not be loaded: '+error.message);return}
 customerUploads=data||[];renderCustomerUploads();msg(customerUploads.length+' customer submission(s) loaded.');
}
function renderCustomerUploads(){
 const host=$('customerUploadsList');
 if(!customerUploads.length){host.innerHTML='<p>No customer document submissions yet.</p>';return}
 host.innerHTML=customerUploads.map(item=>{
  const files=(item.file_names||[]).map((name,index)=>'<button class="quiet" type="button" data-open-customer-upload="'+item.id+'" data-file-index="'+index+'">Open '+esc(name)+'</button>').join(' ');
  const statusOptions=['new','reviewed','contacted','completed'].map(s=>'<option value="'+s+'" '+(item.status===s?'selected':'')+'>'+s.charAt(0).toUpperCase()+s.slice(1)+'</option>').join('');
  const date=new Date(item.created_at).toLocaleString('en-IN');
  return '<article class="record"><div><b>'+esc(item.customer_name)+' · '+esc(item.mobile)+'</b><small>'+esc(item.product_category)+' · '+esc(item.vehicle_registration||'Vehicle not entered')+'<br>'+esc(item.message||'No message')+'<br>Received: '+esc(date)+'</small><div class="record-actions">'+files+'</div></div><label class="upload-status-control">Status<select data-customer-upload-status="'+item.id+'">'+statusOptions+'</select></label></article>';
 }).join('');
}
$('refreshCustomerUploads').addEventListener('click',loadCustomerUploads);
$('customerUploadsList').addEventListener('click',async event=>{
 const button=event.target.closest('[data-open-customer-upload]');if(!button)return;
 const item=customerUploads.find(x=>x.id===button.dataset.openCustomerUpload);if(!item)return;
 const index=Number(button.dataset.fileIndex),path=item.storage_paths?.[index];if(!path)return;
 msg('Creating a private document link…');
 const {data,error}=await sb.storage.from(BUCKET).createSignedUrl(path,300);
 if(error){msg('Could not open file: '+error.message);return}
 window.open(data.signedUrl,'_blank','noopener,noreferrer');msg('Private link created. It expires in 5 minutes.');
});
$('customerUploadsList').addEventListener('change',async event=>{
 const select=event.target.closest('[data-customer-upload-status]');if(!select)return;
 const {error}=await sb.from('insurance_customer_uploads').update({status:select.value}).eq('id',select.dataset.customerUploadStatus);
 if(error){msg('Status update failed: '+error.message);return}
 const item=customerUploads.find(x=>x.id===select.dataset.customerUploadStatus);if(item)item.status=select.value;
 msg('Customer submission status updated.');
});

async function loadWebsiteVisitors(){
 msg('Loading website visitor statistics…');
 const {data,error}=await sb.from('website_visits').select('visitor_id,page_path,visited_at').order('visited_at',{ascending:false});
 if(error){msg('Website analytics could not be loaded: '+error.message);return}
 const rows=data||[],now=Date.now(),localDay=d=>{const x=new Date(d);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')},today=localDay(now);
 const todayRows=rows.filter(x=>localDay(x.visited_at)===today);
 const weekRows=rows.filter(x=>now-new Date(x.visited_at).getTime()<=7*24*60*60*1000);
 $('visitTotal').textContent=rows.length.toLocaleString('en-IN');
 $('visitorUnique').textContent=new Set(rows.map(x=>x.visitor_id)).size.toLocaleString('en-IN');
 $('visitToday').textContent=todayRows.length.toLocaleString('en-IN');
 $('visitWeek').textContent=weekRows.length.toLocaleString('en-IN');
 const pages={};rows.forEach(x=>{const path=x.page_path||'/';pages[path]=(pages[path]||0)+1});
 const sorted=Object.entries(pages).sort((a,b)=>b[1]-a[1]).slice(0,8);
 $('visitorPages').innerHTML=sorted.length?sorted.map(([path,count])=>'<div class="record"><b>'+esc(path)+'</b><span class="tag">'+count.toLocaleString('en-IN')+' visits</span></div>').join(''):'<p>No public website visits recorded yet. Visit the public website to start collecting statistics.</p>';
 $('visitorUpdated').textContent='Last refreshed: '+new Date().toLocaleString('en-IN');
 msg('Website visitor statistics updated.');
}
$('refreshVisitors').addEventListener('click',loadWebsiteVisitors);
