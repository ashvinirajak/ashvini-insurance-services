const form=document.getElementById('customerUploadForm');
const statusBox=document.getElementById('uploadStatus');
const submit=document.getElementById('uploadSubmit');
document.getElementById('year').textContent=new Date().getFullYear();
form.addEventListener('submit',async event=>{
 event.preventDefault();
 const files=Array.from(form.elements.files.files||[]);
 if(files.length<1||files.length>3){statusBox.className='upload-status error';statusBox.textContent='कृपया 1 से 3 PDF/JPG/PNG फाइलें चुनें।';return}
 const allowed=['application/pdf','image/jpeg','image/png'];
 if(files.some(f=>!allowed.includes(f.type)||f.size>10*1024*1024)){statusBox.className='upload-status error';statusBox.textContent='केवल PDF/JPG/PNG फाइलें, प्रत्येक अधिकतम 10 MB।';return}
 const mobile=String(form.elements.mobile.value||'').replace(/\D/g,'');
 if(mobile.length<10||mobile.length>13){statusBox.className='upload-status error';statusBox.textContent='कृपया सही मोबाइल नंबर भरें।';return}
 const body=new FormData(form);
 submit.disabled=true;submit.textContent='Uploading securely…';statusBox.className='upload-status';statusBox.textContent='';
 try{
  const response=await fetch('https://uwymmlumozenenjgovak.supabase.co/functions/v1/customer-document-upload',{
   method:'POST',
   headers:{apikey:'sb_publishable_O_xkIbQ7vH7xfKgETbOc8w_62JPoqpT'},
   body
  });
  const result=await response.json();
  if(!response.ok||!result.ok)throw new Error(result.error||'Upload failed. Please try again.');
  statusBox.className='upload-status ok';statusBox.textContent='धन्यवाद! आपके दस्तावेज़ सफलतापूर्वक Ashvini Insurance Services को मिल गए हैं। हम आपसे संपर्क करेंगे।';
  form.reset();
 }catch(error){statusBox.className='upload-status error';statusBox.textContent=error.message||'Upload नहीं हो पाया। कृपया दोबारा कोशिश करें या WhatsApp करें।'}
 finally{submit.disabled=false;submit.textContent='Submit Documents ↗'}
});