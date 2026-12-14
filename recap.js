import {camera,homeView,clamp,storyline,hash} from './orbits.js';
import {random,groups} from './atlas.js';
import {orbit,halo} from './art.js';
import {icon} from './icons.js';

const $=s=>document.getElementById(s);
const sky=new Image();sky.src=new URL('./sky.webp',import.meta.url).href;
const brand=new Image();brand.src=new URL('./mark.svg',import.meta.url).href;
const family='DM,"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
const tint='#ffe1aa',cloud='#c2cde5';
const pad=x=>String(x).padStart(2,'0');
const ease=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const names=(arr,key)=>{
 const counts=new Map();
 for(const n of arr){const k=key(n);if(k)counts.set(k,(counts.get(k)||0)+1)}
 return [...counts].sort((a,b)=>b[1]-a[1])
};
export function summary(nodes,year){
 const dated=nodes.filter(n=>year==='all'||n.day.startsWith(year));
 const days=names(dated,n=>n.day),langs=names(dated,n=>n.lang);
 const months=Array.from({length:12},(_,i)=>dated.filter(n=>+n.day.slice(5,7)===i+1).length);
 return {nodes:dated,days,langs,months,own:dated.filter(n=>n.self).length,groups:new Set(dated.flatMap(n=>n.sets)).size};
}
function saveURL(data,filename){
 const url=URL.createObjectURL(data);const link=document.createElement('a');
 link.href=url;link.download=filename;document.body.append(link);link.click();link.remove();
 setTimeout(()=>URL.revokeObjectURL(url),60000);
}
function makeRenderer(atlas,account,year,nodes){
 const report=summary(nodes,year);
 const points=report.nodes.map(n=>({...n}));
 // Frame the year's actual positions once so the film never jumps as stars appear.
 for(const axis of ['u','v']){
   const values=points.map(n=>n[axis]),lo=Math.min(...values),hi=Math.max(...values);
   for(const n of points)n[axis]=(n[axis]-(hi+lo)/2)/Math.max(axis==='u'?395:194,hi-lo);
 }
 const map=new Map(points.map(n=>[n.id,n]));
 const paths=atlas.edges.filter(e=>map.has(e.a.id)&&map.has(e.b.id)).map(e=>[map.get(e.a.id),map.get(e.b.id),e.faint]);
 const track=storyline(points.slice().reverse()),count=points.length;
 const duration=clamp(track.total+3,7,68),displayYear=year==='all'?'完整星图':String(year);
 const seed=random(375);const stars=Array.from({length:1230},()=>[seed()*1280,seed()*720,seed(),seed()*6.28]);
 const ages=new Map(track.points.map(o=>[o.n.id,o.start]));
 const busiest=report.days[0],lang=report.langs[0];
 const samples=points.filter(n=>n.self||n.rank<12).sort((a,b)=>Number(b.self)-Number(a.self)||a.rank-b.rank);
 if(count&&!samples.length)samples.push(points[0]);
 function render(canvas,at=null){
  const c=canvas.getContext('2d',{alpha:false});
  const still=at===null,t=still?0:at,progress=clamp(at/duration,0,1),finish=ease((at-duration+2.3)/1.45);
  const elapsed=still?track.total:progress*track.total;
  let idx=0;while(idx<track.points.length-1&&track.points[idx+1].start<=elapsed)idx++;
  const beat=track.points[idx],target=beat.n;
  const finalCard=still||finish>.6;
  const mapScale=still?.74:.93;
  c.setTransform(canvas.width/1280,0,0,canvas.height/720,0,0);
  c.fillStyle='#040614';c.fillRect(0,0,1280,720);
  if(sky.naturalWidth)c.drawImage(sky,-72,-40,1424,800);
  const grad=c.createLinearGradient(0,0,1200,680);
  grad.addColorStop(0,'#030717ef');grad.addColorStop(.58,'#0608212e');grad.addColorStop(1,'#050619c1');
  c.fillStyle=grad;c.fillRect(0,0,1280,720);
  const bottom=c.createLinearGradient(0,400,0,720);bottom.addColorStop(0,'#01041300');bottom.addColorStop(1,'#010411ee');c.fillStyle=bottom;c.fillRect(0,400,1280,320);
  const label=(str,x,y,size,color='#fff',bold=false,mono=false,maxWidth=1190)=>{
   c.fillStyle=color;c.font=(bold?'700 ':'400 ')+size+'px '+(mono?'Mono,'+family:family);
   c.fillText(str,x,y,maxWidth)
  };
  c.save();c.fillStyle='#d2e7ff';
  for(const [x,y,r,a] of stars){
   c.globalAlpha=.35+.32*Math.cos(t*.9+a);
   const m=(r+.3);
   c.fillRect((x+12*r*Math.sin(t*.18+a)+1280)%1280,y+7*r*Math.cos(t*.2+a),m,m);
  }
  c.restore();
  for(const n of points){
    n.x=n.u*(still?836:1020)*(1-n.depth);
    n.y=n.v*(still?386:438)*(1-n.depth);
    n.d=1280*mapScale*n.depth;
  }
  const v=homeView();
  if(!still){
    const swing=1-finish;
    v.yaw=.13*Math.sin(.205*t)*swing;v.pitch=.085*Math.sin(.232*t+1)*swing;
    v.z=.9+(.12*Math.cos(t*.265)-.024)*swing;
    // Follow a weighted window of nearby events, never cutting between two stars.
    let sx=0,sy=0,sd=0,weights=0;
    for(const o of track.points){
      const w=Math.exp(-1.85*(elapsed-o.start)**2);
      sx+=w*o.n.x;sy+=w*o.n.y;sd+=w*o.n.d;weights+=w;
    }
    v.x=swing*.235*sx/(weights+.06);v.y=swing*.27*sy/(weights+.06);v.d=swing*.3*sd/(weights+.06);
  }
  const lens=camera(v,1280*mapScale,still?798:640,still?306:340);
  for(const n of points){
    lens.project(n.x,n.y,n.d,n);n.age=elapsed-ages.get(n.id);
    n.shown=still||n.age>=0;
  }
  c.save();
  c.globalCompositeOperation='lighter';
  for(const [a,b,subtle] of paths){
    if(!a.shown||!b.shown||Math.hypot(a.px-b.px,a.py-b.py)>303)continue;
    c.globalAlpha=(subtle?.07:.21)*(still?1:ease(Math.min(a.age,b.age)*3));
    c.strokeStyle=a.color;c.lineWidth=1;
    c.beginPath();c.moveTo(a.px,a.py);c.lineTo(b.px,b.py);c.stroke()
  }
  c.globalAlpha=1;
  for(const n of points){
    if(!n.shown)continue;
    const x=n.px,y=n.py;
    const flash=still?0:Math.max(0,1-n.age*1.4),r=(3.2+12*n.strength**2+(n.self?3:0))*(1+flash*1.65)*(.97+.06*Math.cos(2*t+n.phase));
    const col=n.archived?'#e4efff':n.color;
    halo(c,x,y,r*2.45,col);
    c.fillStyle=col;c.beginPath();c.arc(x,y,Math.max(1.6,r*.22),0,Math.PI*2);c.fill();
    c.fillStyle='#fff';c.beginPath();c.arc(x,y,Math.max(1,r*.175),0,Math.PI*2);c.fill();
    c.save();c.translate(x,y);
    for(let j=0;j<4;j++){
     c.rotate(Math.PI*.5);const gradient=c.createLinearGradient(0,0,r*1.4,0);
     gradient.addColorStop(0,'#ffffff');gradient.addColorStop(1,col+'00');c.fillStyle=gradient;
     c.beginPath();c.moveTo(0,-r*.19);c.quadraticCurveTo(r*.28,-.5,r*1.45,0);c.quadraticCurveTo(r*.28,.5,0,r*.19);c.fill();
    }
    c.restore();
    if(n.self)orbit(c,x,y,Math.max(13,r),tint,-.39,t);
    if(flash>0){
      c.save();c.strokeStyle=col;c.globalAlpha=flash;c.lineWidth=1.4;
      c.beginPath();c.arc(x,y,r+(1-flash)*46,0,2*Math.PI);c.stroke();c.restore()
    }
  }
  c.restore();
  if(!still){
   for(const e of track.points){
    if(!e.shower||e.start>elapsed||elapsed-e.start>3.5)continue;
    const rng=random(hash(e.n.day));
    for(let q=0;q<Math.min(12,e.busy+3);q++){
      const p=(elapsed-e.start-q*.154)/1.36,x=rng()*1240+180-245*p,y=rng()*370+24+128*p;
      if(p<0||p>1)continue;
      c.save();c.globalAlpha=.95*Math.sin(Math.PI*p);
      const g=c.createLinearGradient(x,y,x+163,y-85);g.addColorStop(0,'#effaff');g.addColorStop(1,'#98bcff00');
      c.strokeStyle=g;c.lineWidth=1.45;c.beginPath();c.moveTo(x,y);c.lineTo(x+163,y-85);c.stroke();halo(c,x,y,7,'#e1f5ff');c.restore();
    }
   }
  }
  // Text, timeline and metadata are painted into the exported pixels too.
  if(brand.naturalWidth)c.drawImage(brand,42,35,48,48);
  label('星屿',104,69,29,'#fff',true);label('G I T H U B   S T A R S',184,67,14,cloud,false,true);
  c.textAlign='right';label('@'+account,1220,66,20,'#ffebc3',false,false,520);c.textAlign='left';
  if(still){
    label(displayYear,53,185,year==='all'?54:86,'#f8f4ea',true);
    label(year==='all'?'我收藏的开源世界':'年度收藏星图',56,228,26,tint);
    label(count+' 颗星',54,310,43,'#fff',true);
    label(report.groups+' 个分组  ·  '+report.langs.length+' 种语言',57,349,21,cloud);
    if(lang){label('收藏最多的语言',57,417,17,cloud);label(lang[0]+'  ·  '+lang[1]+' 个仓库',57,451,22,'#fff',true,false,282)}
    const seen=[];
    c.save();c.shadowColor='#000';c.shadowBlur=6;
    for(const n of samples){
      if(seen.length>=9)break;
      const w=Math.min(200,8.7*n.name.length+14),y=n.py+26,x=n.px;
      if(x-w/2<334||x+w/2>1244||y>541||seen.some(b=>Math.abs(x-b.x)<(w+b.w)/2+8&&Math.abs(b.y-y)<25)||points.some(m=>m!==n&&Math.abs(m.px-x)<w/2&&Math.abs(m.py-y+6)<14))continue;
      c.textAlign='center';label(n.name,x,y,16,n.self?tint:'#fff',false,false,200);seen.push({x,w,y})
    }
    c.restore();c.textAlign='left';
    c.strokeStyle='#b3cef335';c.beginPath();c.moveTo(55,548);c.lineTo(1224,548);c.stroke();
    if(busiest){label('收藏最多的一天',56,593,17,cloud);label(busiest[0].replaceAll('-','.')+'  ·  '+busiest[1]+' 颗星',56,637,24,tint,false,false,300)}
    const max=Math.max(...report.months,1);
    for(let m=0;m<12;m++){
      const x=417+m*70,h=report.months[m]/max*63;
      c.fillStyle=h===63?tint:'#86abe5';c.fillRect(x,645-h,31,Math.max(h,1));
      c.textAlign='center';label(pad(m+1)+' 月',x+15,674,15,cloud);
      if(h)label(String(report.months[m]),x+15,637-h,15,'#f4f5ff',false,true)
    }
    c.textAlign='left';
  }else{
    const y=607;
    c.save();c.globalAlpha=1-finish;
    label((target.day||'').replaceAll('-','.')+(beat.busy>=3?'    ·    当天 '+beat.busy+' 颗星':beat.gap>=30?'    ·    相隔 '+beat.gap+' 天':''),58,y,20,tint,false,true);
    label(target.id,56,y+48,34,'#fff',true,false,940);
    c.textAlign='right';label((idx+1)+' / '+count,1220,y+45,22,cloud,false,true);c.restore();
    c.fillStyle='#a9bad648';c.fillRect(57,681,1165,2);c.fillStyle=tint;c.fillRect(57,681,1165*(idx+1)/count,2);
    if(finish>0){
      c.save();c.globalAlpha=finish;
      label(displayYear+(year==='all'?'':' 年度星图'),57,y,21,tint);
      label(count+' 颗星  ·  '+report.groups+' 个分组  ·  '+report.langs.length+' 种语言',57,y+48,34,'#fff',true);
      c.restore();
    }
  }
 }
 return {render,duration,report,track}
}
function codec(){
  if(!window.MediaRecorder||!HTMLCanvasElement.prototype.captureStream)return '';
  return ['video/mp4;codecs="avc1.42E01F,mp4a.40.2"','video/webm;codecs=vp8,opus','video/webm;codecs=vp8','video/webm;codecs=vp9','video/mp4','video/webm'].find(t=>MediaRecorder.isTypeSupported(t))||''
}
function score(duration){
  // All sounds are generated locally. The recording gets an independent bus.
  const ac=new AudioContext(),output=ac.createMediaStreamDestination(),gain=ac.createGain();
  gain.gain.value=.0001;gain.connect(output);
  const t=ac.currentTime;gain.gain.linearRampToValueAtTime(.82,t+.95);
  gain.gain.setValueAtTime(.82,t+duration-1.8);gain.gain.linearRampToValueAtTime(0,t+duration-.18);
  function note(hz,start,len,a,swell){
    const osc=ac.createOscillator(),level=ac.createGain();osc.type='sine';osc.frequency.value=hz;
    level.gain.setValueAtTime(.0001,start);level.gain.linearRampToValueAtTime(a,start+swell);
    level.gain.exponentialRampToValueAtTime(.0001,start+len);
    osc.connect(level).connect(gain);osc.start(start);osc.stop(start+len+.05)
  }
  const melody=[293.66,440,587.33,659.25,493.88,369.99,440,293.66];
  for(let i=0;i<duration/4.8;i++){
    const bass=[73.416,61.735,55,65.406][i%4];
    [1,2,3,4.006].forEach((k,j)=>note(bass*k,t+i*4.8,10,.14/(1+j*.62),1.52));
  }
  for(let i=0;i<duration/1.2;i++)note(melody[i%8],t+i*1.2+.29,3.65,.047,.061);
  return {ac,output};
}
export function installBook(context){
 const dialog=$('archive'),select=$('years'),canvas=$('poster'),video=$('movie'),status=$('filmStatus');
 const mimetype=codec();
 let model,frame,rec=null,preview=false,objectURL='',generation=0,selection,slug,active=false;
 const msg=s=>status.textContent=s;
 function previewBtn(playing){
  preview=playing;$('renderPlay').firstElementChild.innerHTML=icon(playing?'pause':'play');
  $('renderPlay').lastElementChild.textContent=playing?'返回星图':'预览短片'
 }
 function stop(){
  cancelAnimationFrame(frame);previewBtn(false);$('renderPlay').hidden=false;
  if(rec){rec.cancelled=true;if(rec.writer.state!=='inactive')rec.writer.stop();rec=null}
  active=false;$('recording').hidden=true;$('exportActions').hidden=false;select.disabled=false;
  video.pause();video.hidden=true;canvas.hidden=false;
  if(objectURL){URL.revokeObjectURL(objectURL);objectURL='';video.removeAttribute('src');video.load()}
  $('renderVideo').hidden=false;$('downloadMovie').hidden=true;
 }
 function still(){
   stop();canvas.width=1920;canvas.height=1080;model.render(canvas);
   msg(mimetype?'星图为 1920 × 1080 PNG。短片约 '+Math.ceil(model.duration)+' 秒，含原创配乐。':'此浏览器不支持录制视频，仍可预览短片或保存星图。');
   $('renderVideo').disabled=!mimetype;
 }
 async function rebuild(){
   stop();model=null;const seq=++generation;
   const {atlas,account}=context(),year=select.value;
   slug=account+'-'+(year==='all'?'stars':year);
   await Promise.all([document.fonts.ready,sky.decode().catch(()=>{}),brand.decode().catch(()=>{})]);
   if(seq!==generation||!dialog.open)return;
   model=makeRenderer(atlas,account,year,selection);
   const {days,nodes,own}=model.report;
   const start=nodes.at(-1);
   $('annualText').textContent=(year==='all'?'所选收藏':year+' 年收藏')+' · '+nodes.length+' 颗星'+(own?'，其中 '+own+' 颗来自自己的仓库。':'。')+(start.day?'第一颗是 '+start.name+'，点亮于 '+start.day+'。':'');
   canvas.setAttribute('aria-label',$('annualText').textContent+(days.length?'收藏最多的一天为 '+days[0][0]+'，共 '+days[0][1]+' 颗星。':''));
   still()
 }
 function open(selectionOnly=false){
   const ctx=context();selection=selectionOnly?ctx.filtered:ctx.atlas.nodes;if(!selection.length){ctx.toast('没有可以回顾的公开收藏。');return}
   ctx.pause();
   const years=[...new Set(selection.map(r=>r.day.slice(0,4)).filter(Boolean))].sort().reverse();
   select.replaceChildren();
   for(const year of [...years,'all'])select.append(new Option(year==='all'?'全部年份':year+' 年',year));
   select.value=selectionOnly?'all':years[0]||'all';
   $('bookTitle').textContent=selectionOnly?'收藏短片':'年度星图';
   dialog.showModal();rebuild();
 }
 $('yearbook').onclick=()=>open();$('exportNow').onclick=()=>open(true);
 $('closeBook').onclick=()=>dialog.close();
 dialog.onclose=()=>{generation++;stop()};
 dialog.onclick=e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)dialog.close()}};
 select.onchange=rebuild;
 $('renderPNG').onclick=()=>{
   if(!model)return;const name=slug+'-atlas.png';
   const photo=document.createElement('canvas');photo.width=1920;photo.height=1080;model.render(photo);
   photo.toBlob(blob=>{if(blob)saveURL(blob,name);else msg('星图导出失败，请重试。')},'image/png')
 };
 function run(encode){
   const start=performance.now();let last=-100;
   const draw=now=>{
     if(!dialog.open||!active)return;
     const time=Math.min(model.duration,(now-start)/1000);
     if(time-last>1/31||time>=model.duration){
       model.render(canvas,time);last=time;
       if(encode){
         dialog.querySelector('progress').value=time/model.duration;
         $('stage').textContent='正在生成短片 · '+Math.floor(100*time/model.duration)+'%';
       }
     }
     if(time>=model.duration){
       active=false;
       if(encode&&rec&&rec.writer.state!=='inactive')rec.writer.stop();
       else if(!encode)still();
       return;
     }
     frame=requestAnimationFrame(draw);
   };
   active=true;frame=requestAnimationFrame(draw);
 }
 $('renderPlay').onclick=()=>{
   if(!model)return;
   if(preview){still();return}
   stop();previewBtn(true);canvas.width=1280;canvas.height=720;model.render(canvas,0);
   msg('当前为静音预览。生成视频时会加入配乐。');run(false)
 };
 $('halt').onclick=()=>still();
 $('renderVideo').onclick=async()=>{
   if(!model||rec||!mimetype)return;
   stop();const seq=++generation;
   canvas.width=1280;canvas.height=720;model.render(canvas,0);
   let audio,stream;
   const release=()=>{stream?.getTracks().forEach(t=>t.stop());audio?.ac.close().catch(()=>{})};
   try{
     select.disabled=true;$('recording').hidden=false;$('exportActions').hidden=true;
     $('stage').textContent='正在准备配乐…';dialog.querySelector('progress').value=0;msg('请暂时保留当前页面。完成后可以预览和保存。');
     audio=score(model.duration);await audio.ac.resume();
     if(seq!==generation||!dialog.open||$('recording').hidden){release();return}
     stream=canvas.captureStream(30);
     audio.output.stream.getAudioTracks().forEach(track=>stream.addTrack(track));
     const args={mimeType:mimetype,videoBitsPerSecond:6000000,audioBitsPerSecond:128000};
     let writer;
     try{writer=new MediaRecorder(stream,args)}
     catch{writer=new MediaRecorder(stream,{videoBitsPerSecond:6000000})}
     const task=rec={writer,parts:[],cancelled:false};
     writer.ondataavailable=e=>{if(e.data.size)task.parts.push(e.data)};
     writer.onerror=()=>{release();if(task===rec){still();msg('视频编码失败，请使用支持视频录制的浏览器。')}};
     writer.onstop=()=>{
       release();if(task.cancelled||seq!==generation||rec!==task||!dialog.open)return;
       rec=null;
       const mime=task.parts[0]?.type||writer.mimeType||mimetype;
       const blob=new Blob(task.parts,{type:mime});
       if(blob.size<10240){still();msg('没有收到完整的视频，请重新生成。');return}
       const ext=mime.includes('mp4')?'mp4':'webm';
       select.disabled=false;$('recording').hidden=true;$('exportActions').hidden=false;
       objectURL=URL.createObjectURL(blob);video.src=objectURL;video.hidden=false;canvas.hidden=true;
       const save=$('downloadMovie');save.href=objectURL;save.download=slug+'.'+ext;
       save.hidden=false;$('renderPlay').hidden=true;save.lastElementChild.textContent='保存 '+ext.toUpperCase();$('renderVideo').hidden=true;
       msg('短片已生成 · 1280 × 720 · '+(blob.size/1048576).toFixed(1)+' MB。关闭窗口前请保存。')
     };
     writer.start(1000);run(true)
   }catch(e){release();still();msg('当前浏览器未能开始录制，可先保存星图或换用桌面浏览器。')}
 };
 document.addEventListener('visibilitychange',()=>{
   if(document.hidden&&active){const recording=!!rec;still();if(recording)msg('页面转入后台，已停止生成。请在前台重新生成完整短片。')}
 });
}
