(()=>{
 const panel=document.querySelector('#letter');
 for(const trigger of document.querySelectorAll('[aria-controls="letter"]')){
  trigger.addEventListener('click',()=>{
   const {address:to,subject}=trigger.dataset;
   panel.querySelector('h2').textContent=trigger.dataset.heading||trigger.textContent;
   const dest=encodeURIComponent(to), title=encodeURIComponent(subject);
   panel.querySelector('#yandex-link').href='https://mail.yandex.ru/compose?to='+dest+'&subject='+title;
   panel.querySelector('#gmail-link').href='https://mail.google.com/mail/?view=cm&fs=1&to='+dest+'&su='+title;
   panel.querySelector('#native-link').href='mailto:'+to+'?subject='+title;
   panel.querySelector('.mail-choice').open=false;
   panel.showModal();
   panel.scrollTop=0;
  });
 }
 panel.addEventListener('click',e=>{
  if(e.target!==panel)return;
  const rect=panel.getBoundingClientRect();
  if(e.clientX<rect.left||e.clientY<rect.top||e.clientX>rect.right||e.clientY>rect.bottom)panel.close();
 });
})();
