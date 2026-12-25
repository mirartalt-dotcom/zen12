(()=>{
 const panel=document.querySelector('#letter');
 const address=panel.querySelector('#to-address');
 const note=panel.querySelector('#copy-note');
 for(const trigger of document.querySelectorAll('[aria-controls="letter"]')){
  trigger.addEventListener('click',()=>{
   const {address:to,subject}=trigger.dataset;
   panel.querySelector('h2').textContent=trigger.dataset.heading||trigger.textContent;
   address.textContent=to;
   panel.querySelector('#mail-subject').textContent=subject;
   note.textContent='';
   const dest=encodeURIComponent(to), title=encodeURIComponent(subject);
   panel.querySelector('#yandex-link').href='https://mail.yandex.ru/compose?to='+dest+'&subject='+title;
   panel.querySelector('#gmail-link').href='https://mail.google.com/mail/?view=cm&fs=1&to='+dest+'&su='+title;
   panel.querySelector('#native-link').href='mailto:'+to+'?subject='+title;
   panel.querySelector('.mail-choice').open=false;
   panel.showModal();
   panel.scrollTop=0;
  });
 }
 panel.querySelector('#copy-to').onclick=async()=>{
  try {
   await navigator.clipboard.writeText(address.textContent);
   note.textContent='Адрес скопирован';
  }catch{
   const range=document.createRange();
   range.selectNodeContents(address);
   const selection=window.getSelection();
   selection.removeAllRanges();selection.addRange(range);
   note.textContent='Адрес выделен. Скопируй его.';
  }
 };
 panel.addEventListener('click',e=>{
  if(e.target!==panel)return;
  const rect=panel.getBoundingClientRect();
  if(e.clientX<rect.left||e.clientY<rect.top||e.clientX>rect.right||e.clientY>rect.bottom)panel.close();
 });
})();
