const menuToggle=document.getElementById('menuToggle');const mainNav=document.getElementById('mainNav');if(menuToggle&&mainNav){menuToggle.addEventListener('click',()=>{const open=mainNav.classList.toggle('open');menuToggle.setAttribute('aria-expanded',String(open));menuToggle.textContent=open?'×':'☰'});mainNav.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>{mainNav.classList.remove('open');menuToggle.setAttribute('aria-expanded','false');menuToggle.textContent='☰'}));}const year=document.getElementById('year');if(year)year.textContent=new Date().getFullYear();const serviceInput=document.getElementById('serviceRequired');const categoryInput=document.getElementById('productCategory');document.querySelectorAll('[data-service]').forEach(link=>link.addEventListener('click',()=>{if(!serviceInput||!categoryInput)return;const value=link.dataset.service;serviceInput.value=value;let category='Motor Insurance';if(/Health|Life|Accident/i.test(value))category='Health & Life Insurance';else if(/Fraud|Fire|Marine|Workmen|Commercial/i.test(value))category='SME & Commercial Insurance';else if(/Mutual Funds|Fixed Deposit/i.test(value))category='Investment';else if(/Loan|Credit|Score/i.test(value))category='Loans & Credit';categoryInput.value=category;}));const enquiryForm=document.getElementById('enquiryForm');if(enquiryForm)enquiryForm.addEventListener('submit',event=>{event.preventDefault();const data=new FormData(event.currentTarget);const mobile=String(data.get('mobile')||'').replace(/\D/g,'');if(mobile.length<10||mobile.length>13){alert('Please enter a valid mobile number.');return;}const lines=['Hello Ashvini Insurance Services, I would like to enquire.','Name: '+data.get('name'),'Mobile: '+data.get('mobile'),'Category: '+data.get('category'),'Service: '+data.get('service'),'Message: '+(data.get('message')||'Not provided')];window.open('https://wa.me/918349730495?text='+encodeURIComponent(lines.join('\n')),'_blank','noopener,noreferrer');});
(async function loadCommercialVehiclePoster(){
 const section=document.getElementById('commercialPosterBanner');
 const img=document.getElementById('commercialPoster');
 if(!section||!img)return;
 try{
  const parts=await Promise.all([
   'assets/commercial-vehicle-poster.part1.txt',
   'assets/commercial-vehicle-poster.part2.txt',
   'assets/commercial-vehicle-poster.part3.txt'
  ].map(async path=>{const response=await fetch(path);if(!response.ok)throw new Error('Poster asset unavailable');return (await response.text()).trim();}));
  img.src='data:image/webp;base64,'+parts.join('');
  section.classList.remove('hidden');
 }catch(error){section.remove();}
})();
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
