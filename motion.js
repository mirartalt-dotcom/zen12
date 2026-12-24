const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
const stage=$('.stage'),shots=all('.scene')
const names=['Вишня–гранат','Манго–маракуйя','Лайм–мята']

const reduce=matchMedia('(prefers-reduced-motion: reduce)')

// Навигация остаётся доступной при прокрутке всей страницы.
const bar=$('.site-nav'),menu=$('.menu-toggle'),links=$('#sections')
function toggleMenu(open){
 bar.classList.toggle('open',open)
 menu.setAttribute('aria-expanded',String(open))
 menu.setAttribute('aria-label',open?'Закрыть меню':'Открыть меню')
}
menu.onclick=()=>toggleMenu(!bar.classList.contains('open'))
document.addEventListener('click',event=>{
 if(!bar.contains(event.target)||event.target.closest('a'))toggleMenu(false)
})
document.addEventListener('focusin',e=>{if(!bar.contains(e.target))toggleMenu(false)})
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&bar.classList.contains('open')){
  toggleMenu(false)
  menu.focus()
 }
})
matchMedia('(max-width:850px)').addEventListener('change',()=>toggleMenu(false))
const sections=all('#sections a').map(a=>[a,$(a.hash)])
window.addEventListener("hashchange",refreshBar)
let lastSection
function markLink(a){
 if(!a || innerWidth<=850)return
 const visible=a.offsetWidth>0
 links.classList.toggle('marked',visible)
 if(!visible)return
 links.style.setProperty('--nav-x',a.offsetLeft+'px')
 links.style.setProperty('--nav-w',a.offsetWidth+'px')
}
links.addEventListener('pointerover',e=>markLink(e.target.closest('a')))
links.addEventListener('pointerleave',()=>markLink(lastSection))
links.addEventListener('focusin',e=>markLink(e.target))
links.addEventListener('focusout',()=>markLink(lastSection))
document.fonts.ready.then(()=>markLink(lastSection))
function refreshBar(){
 bar.classList.toggle('docked',scrollY>2)
 let current=sections[0][0]
 for(const [a,part] of sections){
   if(part.getBoundingClientRect().top<=innerHeight*.32)current=a
 }
 if(scrollY+innerHeight>=document.documentElement.scrollHeight-4){
   const buySelected=location.hash==='#buy'&&$('#buy').getBoundingClientRect().top>=-4
   current=links.querySelector(buySelected?'[href="#buy"]':'[href="#contact"]')
 }
 if(current===lastSection)return
 lastSection=current
 for(const [a] of sections){
   if(a===current)a.setAttribute('aria-current','location')
   else a.removeAttribute('aria-current')
 }
 const buyLink=bar.querySelector('.outline')
 if(current.hash==='#buy')buyLink.setAttribute('aria-current','location')
 else buyLink.removeAttribute('aria-current')
 markLink(current)
}

let index=0, photoWidth=0
const labels=all('.rail strong span'),meter=$('output b'),counter=$('output span')
const pictures=shots.map(s=>s.querySelector('img'))
const clamp=t=>Math.max(0,Math.min(1,t))
const smooth=t=>t*t*(3-2*t)
function choose(n){
 if(index===n)return
 index=n
 counter.textContent='0'+(n+1)
 labels.forEach((label,i)=>{
   label.classList.toggle('selected',i===n)
   label.setAttribute('aria-hidden',i!==n)
 })
}

// Два соседних фото встречаются на логотипе. В крайних кадрах сохраняем исходный ракурс.
function blend(a,b,t){
 const transition=t>0 && t<1
 const align=smooth(clamp(Math.min(t,1-t)/.25))
 const zoom=align*.061+.01*Math.sin(Math.PI*t)**2
 const edge=105-110*t
 const selected=t<.5?a:b
 shots.forEach((s,i)=>{
   const visible=transition?(i===a||i===b):i===selected
   s.classList.toggle('on',visible)
   if(!visible)return
   const incoming=transition && i===b
   s.style.zIndex=incoming?'-2':'-3'
   s.style.maskImage=incoming?'linear-gradient(161deg, transparent '+(edge-5)+'%, black '+(edge+5)+'%)':''
   const mango=i===1
   const x=[.016,-.019,.018][i]*photoWidth*align
   const y=(mango?-.0038:0)*photoWidth*align
   pictures[i].style.transform=transition?
     'translate3d('+x+'px,'+y+'px,0) rotate('+(mango ? .26*align:0)+'deg) scale('+(1+zoom-(mango ? .016*align : 0))+')':''
 })
 meter.style.setProperty('--offset',(a+(b-a)*t)*100+'%')
 choose(selected)
}
// Колёсико и вертикальные жесты всегда прокручивают страницу средствами браузера.
// Переключение вкуса не меняет положение страницы.
// Жест и короткая подсказка используют один переход. Текст и кнопки не двигаются.
const touchScreen=matchMedia('(any-pointer:coarse)')
const panels=shots.map(s=>s.querySelector('.shots'))
function slide(a,b,d,t){
 if(t<=0||t>=1){
   panels.forEach(panel=>panel.style.transform='')
   blend(a,b,t<=0?0:1)
   return
 }
 const edge=100*(1-t)
 const feather=Math.min(13,32*t,32*(1-t))
 shots.forEach((s,i)=>{
   s.classList.toggle('on',i===a||i===b)
   if(i!==a&&i!==b)return
   s.style.zIndex=i===a?'-3':'-2'
   s.style.maskImage=i===a?'':'linear-gradient(to '+(d>0?'right':'left')+',transparent '+(edge-feather)+'%,black '+(edge+feather)+'%)'
   pictures[i].style.transform=''
   const x=d*(i===a?-t:1-t)*66
   panels[i].style.transform='translate3d('+x+'%,0,0)'
 })
 meter.style.setProperty('--offset',(a+(b-a)*t)*100+'%')
 choose(t<.5?a:b)
}

let frameId=0,destination=0,hintTimer=0,hintActive=false
const adjacent=(n,d)=>(n+d+shots.length)%shots.length
function stopMotion(){
 clearTimeout(hintTimer)
 hintActive=false
 if(frameId){
   cancelAnimationFrame(frameId)
   frameId=0
   slide(index,index,1,0)
 }
}
function play(ms,draw){
 const started=performance.now()
 function animate(now){
   const t=clamp((now-started)/ms)
   draw(t)
   frameId=t<1?requestAnimationFrame(animate):0
 }
 frameId=requestAnimationFrame(animate)
}
function previewSwipe(){
 if(reduce.matches||!touchScreen.matches||scrollY>2||document.hidden||index!==0||bar.classList.contains('open'))return
 hintActive=true
 play(1400,t=>{
   const wave=t<.4?smooth(t/.4):1-smooth(clamp((t-.46)/.54))
   slide(0,1,1,.24*wave)
   if(t===1)hintActive=false
 })
}
function cancelHint(){
 clearTimeout(hintTimer)
 if(hintActive)stopMotion()
}
if(touchScreen.matches&&!reduce.matches){
 hintTimer=setTimeout(previewSwipe,1300)
 window.addEventListener('pointerdown',cancelHint,{once:true,passive:true})
 window.addEventListener('scroll',cancelHint,{once:true,passive:true})
 document.addEventListener('visibilitychange',cancelHint,{once:true})
}

function go(direction){
 stopMotion()
 destination=adjacent(destination,direction)
 const from=index,target=destination
 if(reduce.matches||target===from){blend(target,target,0);return}
 const sliding=touchScreen.matches
 play(sliding?520:680,t=>{
   if(sliding)slide(from,target,direction,smooth(t))
   else blend(from,target,smooth(t))
   if(t===1)burst()
 })
}
function measure(){
 const frame=$('.shots')
 photoWidth=Math.max(frame.clientWidth,1.5*frame.clientHeight)
 markLink(lastSection)
 refreshBar()
}
window.addEventListener('resize',measure)
reduce.addEventListener('change',()=>{
 stopMotion()
 gesture=null
 slide(destination,destination,1,0)
 measure()
})
window.addEventListener('scroll',refreshBar,{passive:true})
all('.controls button').forEach((btn,i)=>btn.onclick=()=>go(i?1:-1))
let gesture=null
function finishSwipe(commit){
 const swipe=gesture
 gesture=null
 if(!swipe||!swipe.d)return
 const {from,d,progress}=swipe
 const to=adjacent(from,d)
 destination=commit?to:from
 if(reduce.matches){slide(from,to,d,commit?1:0);return}
 play(commit?Math.max(180,(1-progress)*440):240,t=>{
   const eased=1-(1-t)**3
   slide(from,to,d,progress+((commit?1:0)-progress)*eased)
   if(t===1&&commit)burst()
 })
}
stage.addEventListener('touchstart',e=>{
 cancelHint()
 if(e.touches.length!==1){finishSwipe(false);return}
 const point=e.touches[0]
 gesture={x:point.clientX,y:point.clientY,d:0,progress:0,width:stage.clientWidth}
},{passive:true})
function trackSwipe(point){
 if(!gesture)return
 const dx=gesture.x-point.clientX,dy=gesture.y-point.clientY
 if(!gesture.d){
   if(Math.max(Math.abs(dx),Math.abs(dy))<9)return
   if(Math.abs(dx)<1.5*Math.abs(dy)){gesture=null;return}
   stopMotion()
   gesture.from=index
 }
 gesture.d=dx<0?-1:1
 gesture.progress=clamp(Math.abs(dx)/gesture.width)
 if(!reduce.matches)slide(gesture.from,adjacent(gesture.from,gesture.d),gesture.d,gesture.progress)
}
stage.addEventListener('touchmove',e=>trackSwipe(e.touches[0]),{passive:true})
stage.addEventListener('touchcancel',()=>finishSwipe(false),{passive:true})
stage.addEventListener('touchend',e=>{
 if(!gesture)return
 const end=e.changedTouches[0]
 trackSwipe(end)
 if(gesture)finishSwipe(Math.abs(gesture.x-end.clientX)>Math.max(42,1.5*Math.abs(gesture.y-end.clientY)))
},{passive:true})
stage.addEventListener('keydown',e=>{
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
   e.preventDefault()
   go(e.key==='ArrowRight'?1:-1)
 }
})
const spray=$('.spray')
const drops=Array.from({length:32},()=>{
 const dot=document.createElement('i')
 const size=1.6+Math.random()**3*6
 dot.style.width=size+'px'
 spray.append(dot)
 return dot
})
function burst(){
 if(reduce.matches)return
 const size=Math.min(stage.clientWidth,stage.clientHeight)
 drops.forEach(dot=>{
   const angle=Math.random()*Math.PI*2,v=(Math.random()*.38+.15)*size
   const vx=v*Math.cos(angle),vy=v*Math.sin(angle)-.17*size
   dot.getAnimations().forEach(a=>a.cancel())
   dot.animate(Array.from({length:11},(_,i)=>{
     const t=i*.13
     return {transform:'translate3d('+vx*(t+.44)+'px,'+(vy*(t+.44)+size*.31*t*t)+'px,0)',
       opacity:Math.max(0,Math.min(t*3,1,1.3-t))*.57}
   }),{duration:1380})
 })
}
const recipe=$('#recipe')
$('.recipe-open').onclick=()=>recipe.showModal()
recipe.addEventListener('click',e=>{
 if(e.target!==recipe)return
 const bounds=recipe.getBoundingClientRect()
 if(e.clientX<bounds.left||e.clientX>bounds.right||e.clientY<bounds.top||e.clientY>bounds.bottom)recipe.close()
})
const dialog=$('#shop')
dialog.append($('.shop-links').cloneNode(true))
$('.order').onclick=e=>{
 if(!dialog.showModal||e.ctrlKey||e.metaKey)return
 e.preventDefault()
 $('#shop-title').textContent=names[index]
 dialog.showModal()
}
if('IntersectionObserver' in window&&!reduce.matches){
 const appear=new IntersectionObserver(entries=>{
   let count=0
   for(const {target,isIntersecting} of entries){
     if(!isIntersecting)continue
     appear.unobserve(target)
     target.style.setProperty('--delay',Math.min(3,count++)*45+'ms')
     target.classList.remove('waiting')
   }
 },{rootMargin:'0px 0px 4% 0px',threshold:0})
 for(const el of all('.reveal')){
   el.classList.add('waiting')
   appear.observe(el)
 }
}
measure()
burst()

// Координаты в плоскости съёмки 500×1000. Время в секундах.
function makeRenderer(surface,background){
 const c=surface.getContext('2d',{willReadFrequently:true})
 if(!c)return
 const {sin,cos,sqrt,PI,exp,abs,max,min}=Math, tau=2*PI
 const waves=Float32Array.from({length:4096},(_,i)=>sin(i*tau/4096))
 const wave=x=>waves[(x*651.8986469)&4095]
 const clamp=x=>max(0,min(1,x))
 const start=192, end=680, v=335, gravity=3500
 const flight=d=>2*d/(sqrt(v*v+2*gravity*d)+v)
 const fallTime=flight(end-start)
 const width=156,height=2*(end-start+1)
 const jet=background?new OffscreenCanvas(width,height):document.createElement('canvas')
 jet.width=width;jet.height=height
 const buffer=jet.getContext('2d',{willReadFrequently:true}), frame=buffer.createImageData(width,height)
 const pixels=frame.data
 const rows=Array.from({length:height},(_,i)=>{
   const d=i*.5,a=flight(d)
   return {d,a,r:18.8*sqrt(v/(v+gravity*a)),f:a/fallTime}
 })
 // Изменения скорости у кромки банки переносятся вниз вместе с жидкостью.
 function center(a,t){
   const u=t-a
   return 245-a*(79+5*sin(5.3*u)+3*sin(9.74*u+.1))-3.2*(1-exp(-42*a))
 }
 const gaussian=x=>exp(-x*x)
 // Студийные источники света и поглощение вишнёвым лимонадом.
 const light=new Float32Array(4096*3)
 for(let i=0;i<4096;i++){
   const x=i/2048-1
   const stripe=gaussian((x+.73)*26)+.58*gaussian((x-.83)*43)+.34*gaussian((x+.46)*69)
   const soft=.26*gaussian((x+.71)*7)+.09*gaussian((x-.72)*11)
   const glow=gaussian((x-.49)*6)+.48*gaussian((x+.38)*8)+.39*gaussian(x*3)
   light[i*3]=40+132*glow+290*stripe+330*soft
   light[i*3+1]=1+8*glow+220*stripe+98*soft
   light[i*3+2]=6+11*glow+196*stripe+92*soft
 }
 const angles=new Float32Array(2049),z=new Float32Array(2049)
 for(let i=0;i<=2048;i++){
   const u=i/1024-1
   angles[i]=Math.asin(u)
   z[i]=sqrt(1-u*u)
 }
 function renderJet(t){
   pixels.fill(0)
   let prevL=0,prevR=0
   for(let i=0;i<height;i++){
     const {d,a,r,f}=rows[i],u=t-a
     const A=sin(21*u)+.62*sin(36.8*u+1.6)+.32*sin(87*u)
     const B=sin(51.7*u+.24)+.34*sin(132*u)+.44*sin(78.7*u+2)
     const C=sin(123*u)+.48*sin(185*u+3)+.26*sin(273*u+1)
     const radius=r*(1+.052*sin(11*u)+(.048+.067*f)*A+(.035+.045*f)*B+.027*C)
     const x=center(a,t)+(.25+f)*B+(.1+.34*f)*C
     const slopeL=(x-radius-prevL)*2,slopeR=(x+radius-prevR)*2
     prevL=x-radius;prevR=x+radius
     const gloss=clamp(d/18)
     const p=sin(74*u+1.2*f),q=cos(113*u+5*f)
     const lo=max(0,Math.floor((x-radius-190)*2)),hi=min(width,Math.ceil((x+radius-190)*2))
     for(let j=lo;j<hi;j++){
       const b=(190+(j+.5)*.5-x)/radius
       if(abs(b)>=1)continue
       const k=(1024*(b+1))|0,angle=angles[k],nz=z[k]
       const slope=slopeL*(1-b)*.5+slopeR*(1+b)*.5
       const perturb=(.068+.038*f)*wave(angle*5+2*A+q)+.054*wave(angle*11+3*p+C)+.022*wave(1.5708+angle*21+2*B+A)
       const normal=b+nz*(perturb+.069*B+.065*C+.03*wave(angle*7+u*216))
       const nx=normal/sqrt(1+slope*slope*.38)
       const lookup=3*min(4095,max(0,((nx+1)*2048)|0))
       const rim=clamp((abs(b)-.88)*10)
       const spec=gloss*(.58+.42*wave(angle*3+B+3*C))*(rim+.9*clamp((abs(perturb)-.115)*15))
       const fresnel=clamp((abs(b)-.95)*25)
       const l=gloss*(.72+.21*wave(A+C+angle*2)+.18*p)
       const w=4*(i*width+j)
       pixels[w]=27+light[lookup]*l+spec*285+fresnel*180
       pixels[w+1]=light[lookup+1]*l+spec*208+fresnel*126
       pixels[w+2]=3+light[lookup+2]*l+spec*183+fresnel*109
       pixels[w+3]=255*clamp((1-abs(b))*radius*2)*clamp((d-6*b*b)/8)*clamp((end-start-d+1.6-2*b*b)/6)
     }
   }
   buffer.putImageData(frame,0,0)
   c.drawImage(jet,190,start,width/2,height/2)
 }

 let seed=3813
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const points=Array.from({length:110},()=>({
   delay:rand(),phase:rand()*tau,size:.42+rand()**2*1.6,
   speed:.7+rand()*.63,range:rand(),dir:rand()>.5?1:-1
 }))
 function bead(x,y,r,alpha,stretch=1,tilt=0){
   c.globalAlpha=clamp(alpha)
   c.beginPath()
   c.ellipse(x,y,r,r*stretch,tilt,0,tau)
   c.fillStyle='#be001899';c.fill()
   c.lineWidth=.48;c.strokeStyle='#ff9986';c.stroke()
   c.beginPath();c.arc(x-.31*r,y-.38*r,r*.43,0,tau)
   c.fillStyle='#fff9ef';c.fill()
 }
 function moving(t){
   // Отдельные пузырьки внутри струи. За то же время внизу они проходят больший путь.
   for(const {phase,delay,size,speed} of points.slice(0,49)){
     const a=((t+delay*fallTime)%fallTime)
     const d=v*a+gravity*a*a*.5
     const radius=18*sqrt(v/(v+gravity*a))
     const x=center(a,t)+radius*.78*sin(phase+a*speed*3)
     bead(x,start+d,.47*size,.72*clamp(d/30),1.35+2.9*a,Math.atan(88/(v+gravity*a)))
   }
 }
 function hit(t){
   const mx=center(fallTime,t)
   // Полупрозрачная тень под струёй и свет, рассеянный мелкими пузырьками.
   c.save()
   c.translate(mx,end)
   c.scale(1,.24)
   const pool=c.createRadialGradient(0,0,1,0,0,27)
   pool.addColorStop(0,'#3100089c')
   pool.addColorStop(.28,'#6907176b')
   pool.addColorStop(.56,'#ffa68320')
   pool.addColorStop(1,'#ffb09300')
   c.fillStyle=pool;c.fillRect(-28,-28,56,56)
   c.restore()
   // Короткие размытые отражения на ряби, без контура и геометрической короны.
   c.save()
   c.globalCompositeOperation='screen'
   for(let i=0;i<34;i++){
     const {phase,delay,speed,range}=points[i]
     const life=(delay+t*speed*1.35)%1
     const r=6+life*(24+range*32)
     const angle=phase+.13*sin(t*4+phase)
     const x=mx+cos(angle)*r
     const y=end+sin(angle)*r*.19+.35*sin(t*11+i)
     c.globalAlpha=.27*sin(life*PI)*(1-life)
     c.save()
     c.translate(x,y)
     c.rotate(.17*cos(angle))
     c.scale(3+range*6,.4+speed*.45)
     const glint=c.createRadialGradient(0,0,0,0,0,1)
     glint.addColorStop(0,'#ffdab8');glint.addColorStop(1,'#ff906000')
     c.fillStyle=glint;c.fillRect(-1,-1,2,2)
     c.restore()
   }
   c.restore()
   for(const {delay,size,phase,speed,range,dir} of points){
     const u=(t*speed*1.7+delay)%1
     const dist=5+u*(8+13*range)
     const x=mx+cos(phase)*dist
     const y=end+sin(phase)*dist*.21-1.6*sin(PI*u)
     c.globalAlpha=.35*sin(PI*u)
     c.fillStyle=dir>0?'#ffe2ce':'#ffb093'
     c.beginPath();c.ellipse(x,y,size*.58,size*.26,0,0,tau);c.fill()
     const rise=(t*.41*speed+delay)%1
     bead(234+sin(phase)*(78+32*rise),751-55*rise,size*.46,.54*sin(PI*rise))
   }
   c.globalAlpha=1
 }
 function paint(t){
   c.clearRect(90,180,270,605)
   renderJet(t)
   moving(t)
   hit(t)
 }
 let initialized=false,running=false, raf=0, last=-1000
 function tick(now){
   if(!running)return
   if(now-last>=(background?15:32)){
     paint(1+now*.00056)
     last=now
   }
   raf=requestAnimationFrame(tick)
 }
 function update({width:w, active, still}){
   if(!initialized||w!==surface.width){
     initialized=true
     surface.width=w;surface.height=Math.round(w*2.4)
     c.setTransform(w/250,0,0,w/250,-w*.4,-w*.72)
     paint(2.15)
   }
   if(still)paint(2.15)
   running=active&&!still
   cancelAnimationFrame(raf)
   if(running)raf=requestAnimationFrame(tick)
 }
 return update
}
// Передаём рисование потока рабочему потоку браузера. Локальный вариант
// нужен в просмотрщиках HTML, где Worker или OffscreenCanvas недоступны.
function startPour(){
 let element=$('.stream'), worker, send, visible=false, url
 function sync(){
   if(!send)return
   const width=Math.max(1,Math.min(500,Math.ceil(element.clientWidth*devicePixelRatio)))
   send({width,active:visible&&!document.hidden,still:reduce.matches})
 }
 const view='IntersectionObserver' in window?new IntersectionObserver(([entry])=>{
   visible=entry.isIntersecting;sync()
 },{rootMargin:'60px'}):null
 function local(){
   if(worker)worker.terminate()
   if(url)URL.revokeObjectURL(url)
   view?.disconnect()
   const fresh=element.cloneNode(false)
   element.replaceWith(fresh)
   element=fresh
   send=makeRenderer(element,false)
   if(view)view.observe(element)
   else visible=true
   sync()
 }
 try{
   if(!window.Worker||!element.transferControlToOffscreen)throw Error()
   const code=makeRenderer.toString()+';onmessage=({data})=>{const draw=makeRenderer(data,true);onmessage=e=>draw(e.data);postMessage(1)}'
   url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}))
   worker=new Worker(url)
   worker.onerror=local
   worker.onmessage=()=>{
     URL.revokeObjectURL(url)
     send=data=>worker.postMessage(data)
     if(view)view.observe(element)
     else visible=true
     sync()
   }
   const offscreen=element.transferControlToOffscreen()
   worker.postMessage(offscreen,[offscreen])
 }catch{local()}
 window.addEventListener('resize',sync)
 document.addEventListener('visibilitychange',sync)
 reduce.addEventListener('change',sync)
}
startPour()

;(()=>{
 const panel=document.getElementById('calculator'), frame=panel.querySelector('iframe');
 document.querySelector('.calc-open').addEventListener('click',()=>{
   if(!frame.hasAttribute('src')) frame.src='./zen-talk/embedded.html';
   panel.showModal();
 });
 panel.querySelector('.calc-close').onclick=()=>panel.close();
 panel.addEventListener('click',event=>{if(event.target===panel)panel.close()});
 frame.addEventListener('load',()=>{
   frame.contentDocument?.addEventListener('keydown',e=>{if(e.key==='Escape')panel.close()});
 });
})();
