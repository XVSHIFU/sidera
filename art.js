import {random} from './atlas.js';
import {hash,clamp} from './orbits.js';
export function halo(c,x,y,r,color,power=1){
 const g=c.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,color+'a0');g.addColorStop(.19,color+'45');g.addColorStop(.58,color+'12');g.addColorStop(1,color+'00');
 c.save();c.globalAlpha*=power;c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);c.restore()
}
export function orbit(c,x,y,r,color,angle,time,large=false){
 c.save();c.translate(x,y);c.rotate(angle);
 c.strokeStyle=color;c.lineWidth=large?1.4:1;
 c.shadowColor=color;c.shadowBlur=large?8:3;
 const base=c.globalAlpha;
 for(let j=0;j<(large?9:2);j++){
   c.globalAlpha=base*(j===0?.91:j===1?.58:.16);
   const w=r*(1+j*(large?.027:.16));
   c.beginPath();c.ellipse(0,0,w,w*(large?.295:.36),0,large?-1.06:0,large?Math.PI+1.06:Math.PI*2);c.stroke();
 }
 c.globalAlpha=base;
 const a=time*.66+angle+1.6;
 if(!large||Math.sin(a)>.04){
   c.fillStyle='#fff5cd';c.beginPath();c.arc(Math.cos(a)*r,Math.sin(a)*r*(large?.295:.36),large?2.9:1.65,0,Math.PI*2);c.fill()
 }
 c.restore()
}
const textures=new Map();
function texture(key,color){
 const size=320,r=size/2,canvas=document.createElement('canvas');canvas.width=canvas.height=size;
 const ctx=canvas.getContext('2d'),seed=random(hash(key));
 const channels=color.match(/[a-f\d]{2}/gi).map(h=>parseInt(h,16));
 const field=Float32Array.from({length:65536},seed);
 function noise(x,y){
   x+=512;y+=512;const a=x|0,b=y|0;let u=x-a,v=y-b;
   u*=u*(3-2*u);v*=v*(3-2*v);
   const e=256*(b&255),f=256*((b+1)&255),g=a&255,h=(a+1)&255;
   return (1-v)*(field[e+g]*(1-u)+field[e+h]*u)+v*(field[f+g]*(1-u)+field[f+h]*u)
 }
 const buf=ctx.createImageData(size,size);
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
   const x=(i-r+.5)/r,y=(j-r+.5)/r,k=x*x+y*y;if(k>1)continue;
   const z=Math.sqrt(1-k);let a=(x+.3*z)*5,b=(y-.1*z)*5,f=noise(a,b);
   let u=.5,v=0;for(let m=0;m<6;m++){v+=noise(a+f*.8,b+f)*u;a*=2.11;b*=2.11;u*=.53}
   const light=.28+1.52*v*v+.24*seed()+.26*z;
   const ix=4*(j*size+i);
   for(let q=0;q<3;q++)buf.data[ix+q]=channels[q]*light+190*Math.max(0,light-1)+170*Math.exp(-40*(1-k));
   buf.data[ix+3]=255;
 }
 ctx.putImageData(buf,0,0);
 if(textures.size>5)textures.delete(textures.keys().next().value);
 textures.set(key,canvas);return canvas;
}
export function photosphere(c,n,t,gpu){
 const {px:x,py:y,disc:r,spectrum:hue}=n;
 if(r<3)return;
 c.save();c.globalCompositeOperation='lighter';
 halo(c,x,y,r*3.5,hue,.51);
 if(!gpu){
   const img=textures.get(n.id)||texture(n.id,hue);
   c.save();c.globalCompositeOperation='source-over';c.translate(x,y);c.rotate(t*.06);
   c.drawImage(img,-r,-r,2*r,2*r);
   c.globalCompositeOperation='screen';c.globalAlpha=.28;c.rotate(-t*.1);c.drawImage(img,-r,-r,2*r,2*r);c.restore();
 }
 c.translate(x,y);c.strokeStyle=hue;c.shadowColor=hue;c.shadowBlur=5;
 c.lineWidth=clamp(r/65,.85,2);c.globalAlpha=.77;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();
 c.shadowBlur=0;
 const rand=random(5);
 for(let j=0;j<155;j++){
   const phi=rand()*Math.PI*2+t*.034,glow=rand(),s=r*(1+(.05+.17*rand())*(.74+.26*Math.sin(t*2+phi*12))*glow);
   c.save();c.rotate(phi);
   c.globalAlpha=.055+glow*.21;c.lineWidth=rand()*1.4+.44;
   c.beginPath();c.moveTo(r*.98,0);c.bezierCurveTo(s*1.02,r*.07*Math.cos(phi*6+t),s,r*.12,r*.993,r*.124);c.stroke();c.restore()
 }
 c.restore();
 if(n.self)orbit(c,x,y,r*1.74,'#ffe9b4',-.33,t,true)
}

const globes=[];
export function prepareWorlds(ready){
 if(globes.length)return;
 for(let i=1;i<=4;i++){
   const im=new Image();im.onload=ready;im.src=new URL('./body'+i+'.webp',import.meta.url).href;globes[i]=im
 }
}
export function world(c,n,t,gpu){
 const {px:x,py:y,disc:r,body:[type,hue,kind,rate,tilt]}=n;
 if(!kind){photosphere(c,{...n,spectrum:hue},t,gpu);return}
 if(r<=3)return;
 c.save();
 if(!gpu){
   const img=globes[kind];
   if(img?.naturalWidth){
     const s=832*r/348;c.drawImage(img,x-s,y-s,2*s,2*s)
   }else{c.fillStyle=hue;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill()}
 }
 if(r>=16){
    c.translate(x,y);c.rotate(tilt);
    const angle=t*(.25+rate)+n.phase;
    const a=r*(kind===1||kind===4?2.25:1.45),u=a*Math.cos(angle),v=a*.315*Math.sin(angle);
    if(Math.hypot(u,v)>r||Math.sin(angle)>0){
      const b=r*(.047+.008*kind),g=c.createRadialGradient(u-b*.5,v-b*.5,0,u,v,b);
      g.addColorStop(0,'#fff6df');g.addColorStop(.62,hue);g.addColorStop(1,'#0c132b');
      c.beginPath();c.arc(u,v,b,0,Math.PI*2);c.fillStyle=g;c.fill()
    }
 }
 c.restore();
}
