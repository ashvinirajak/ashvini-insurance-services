const menuToggle=document.getElementById('menuToggle');const mainNav=document.getElementById('mainNav');if(menuToggle&&mainNav){menuToggle.addEventListener('click',()=>{const open=mainNav.classList.toggle('open');menuToggle.setAttribute('aria-expanded',String(open));menuToggle.textContent=open?'×':'☰'});mainNav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{mainNav.classList.remove('open');menuToggle.setAttribute('aria-expanded','false');menuToggle.textContent='☰'}));}const year=document.getElementById('year');if(year)year.textContent=new Date().getFullYear();const serviceInput=document.getElementById('serviceRequired');const categoryInput=document.getElementById('productCategory');document.querySelectorAll('[data-service]').forEach(link=>link.addEventListener('click',()=>{if(!serviceInput||!categoryInput)return;const value=link.dataset.service;serviceInput.value=value;let category='Motor Insurance';if(/Health|Life|Accident/i.test(value))category='Health & Life Insurance';else if(/Fraud|Fire|Marine|Workmen|Commercial/i.test(value))category='SME & Commercial Insurance';else if(/Mutual Funds|Fixed Deposit/i.test(value))category='Investment';else if(/Loan|Credit|Score/i.test(value))category='Loans & Credit';categoryInput.value=category;}));const enquiryForm=document.getElementById('enquiryForm');if(enquiryForm)enquiryForm.addEventListener('submit',async event=>{event.preventDefault();const data=new FormData(event.currentTarget);const mobile=String(data.get('mobile')||'').replace(/\D/g,'');if(mobile.length<10||mobile.length>13){alert('Please enter a valid mobile number.');return;}if(!data.get('contactConsent')){alert('Please confirm that Ashvini Insurance Services may contact you about this enquiry.');return;}const lines=['Hello Ashvini Insurance Services, I would like to enquire.','Name: '+data.get('name'),'Mobile: '+data.get('mobile'),'Category: '+data.get('category'),'Service: '+data.get('service'),'Message: '+(data.get('message')||'Not provided')];const waUrl='https://wa.me/918349730495?text='+encodeURIComponent(lines.join('\n'));const waWindow=window.open('about:blank','_blank');try{const client=window.supabase.createClient('https://uwymmlumozenenjgovak.supabase.co','sb_publishable_O_xkIbQ7vH7xfKgETbOc8w_62JPoqpT');const {error}=await client.from('insurance_leads').insert({customer_name:String(data.get('name')).trim(),mobile:String(data.get('mobile')).trim(),product_category:String(data.get('category')),service:String(data.get('service')).trim(),message:String(data.get('message')||'').trim()||null,source:'Website',status:'new',consent_to_contact:true});if(error)throw error;if(waWindow)waWindow.location=waUrl;else window.location.href=waUrl;alert('Thank you! Your enquiry has been saved. We will contact you shortly.');}catch(error){if(waWindow)waWindow.close();alert('Your enquiry could not be saved right now. Please call 83497 30495.');console.error('Lead submission failed:',error.message);}});
(async function loadHomepageAds(){
 const section=document.getElementById('liveAds');if(!section||!window.supabase)return;
 const client=window.supabase.createClient('https://uwymmlumozenenjgovak.supabase.co','sb_publishable_O_xkIbQ7vH7xfKgETbOc8w_62JPoqpT');
 const {data,error}=await client.from('insurance_ads').select('title,subtitle,image_url,cta_label,cta_url,sort_order').eq('is_active',true).order('sort_order').order('created_at',{ascending:false});
 if(error||!data||!data.length)return;
 const ads=data;let current=0,timer=null;
 const title=document.getElementById('liveAdTitle'),subtitle=document.getElementById('liveAdSubtitle'),cta=document.getElementById('liveAdCta'),img=document.getElementById('liveAdImage'),position=document.getElementById('adPosition');
 function render(){
  const ad=ads[current];title.textContent=ad.title||'Insurance assistance';subtitle.textContent=ad.subtitle||'Contact us for policy and renewal assistance.';
  cta.textContent=(ad.cta_label||'Call Now')+' ↗';cta.href=/^https:\/\//i.test(ad.cta_url||'')?ad.cta_url:'tel:+918349730495';
  if(ad.image_url&&/^https:\/\//i.test(ad.image_url)){img.src=ad.image_url;img.alt=ad.title||'Insurance offer';img.classList.remove('hidden')}else{img.removeAttribute('src');img.classList.add('hidden')}
  position.textContent=(current+1)+' / '+ads.length;
 }
 function move(step){current=(current+step+ads.length)%ads.length;render()}
 document.getElementById('adPrev').addEventListener('click',()=>move(-1));document.getElementById('adNext').addEventListener('click',()=>move(1));
 section.classList.remove('hidden');render();
 if(ads.length>1){timer=setInterval(()=>move(1),6000);section.addEventListener('mouseenter',()=>clearInterval(timer),{once:true})}
})();

const emiAmount=document.getElementById('emiAmount'),emiRate=document.getElementById('emiRate'),emiYears=document.getElementById('emiYears');
function updateEmi(){if(!emiAmount||!emiRate||!emiYears)return;const principal=Number(emiAmount.value),annual=Number(emiRate.value),years=Number(emiYears.value);const valid=principal>=1000&&principal<=100000000&&annual>=0&&annual<=50&&years>=1&&years<=30;if(!valid){document.getElementById('emiValue').textContent='Enter valid values';document.getElementById('emiInterest').textContent='—';document.getElementById('emiTotal').textContent='—';return;}const months=Math.round(years*12),rate=annual/1200;const emi=rate===0?principal/months:principal*rate*Math.pow(1+rate,months)/(Math.pow(1+rate,months)-1);const total=emi*months;const money=n=>'₹ '+Math.round(n).toLocaleString('en-IN');document.getElementById('emiValue').textContent=money(emi);document.getElementById('emiInterest').textContent=money(total-principal);document.getElementById('emiTotal').textContent=money(total);}
[emiAmount,emiRate,emiYears].forEach(el=>el&&el.addEventListener('input',updateEmi));updateEmi();

// Privacy-friendly website visit counter: random browser ID only; no IP, name or contact data.
(async function recordWebsiteVisit(){
 if(!window.supabase || location.pathname.endsWith('/admin.html')) return;
 try{
  let visitorId=localStorage.getItem('ashvini_site_visitor_id');
  if(!visitorId){visitorId=crypto.randomUUID();localStorage.setItem('ashvini_site_visitor_id',visitorId);}
  const client=window.supabase.createClient('https://uwymmlumozenenjgovak.supabase.co','sb_publishable_O_xkIbQ7vH7xfKgETbOc8w_62JPoqpT');
  const {error}=await client.from('website_visits').insert({visitor_id:visitorId,page_path:location.pathname||'/'});
  if(error) console.warn('Website visit could not be recorded:',error.message);
 }catch(error){console.warn('Website analytics unavailable:',error);}
})();
