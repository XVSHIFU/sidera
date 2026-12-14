import {clamp,camera,homeView} from './orbits.js';
import {slant,stars,skyRegions} from './celestial.js';
const ease=x=>{x=clamp(x,0,1);return x*x*x*(x*(x*6-15)+10)};
const lerp=(x,y,k)=>x+(y-x)*k;
const vecdot=(p,u)=>p[0]*u[0]+p[1]*u[1]+p[2]*u[2];
export const rotate=([x,y,z],portrait)=>portrait?[-y,x,z]:[x,y,z];
// Perspective projection of the emitting plane. The positive z axis points toward the observer.
export function paintDisc(el,cam,portrait){
 const {u,v,w,x,y,view, focal:f}=cam;
 const a=rotate(slant(1,0,0),portrait),b=rotate(slant(0,0,1),portrait);
 const o=a.map((p,i)=>-f*.89*(p+b[i])-[view.x,view.y,view.d][i]);
 function column(p,k){
   const d=k/view.z-vecdot(p,w)/f;
   return [vecdot(p,u)+x*d,vecdot(p,v)+y*d,0,d];
 }
 const ca=column(a,0),cb=column(b,0),co=column(o,1);
 el.style.transform='matrix3d('+[...ca,...cb,0,0,1,0,...co].join(',')+')';
 const normal=rotate(slant(0,1,0),portrait);
 const side=Math.abs(vecdot(w,normal));
 const height=Math.abs(vecdot(normal,[view.x/f,view.y/f,view.d/f])+vecdot(normal,w)/view.z);
 el.style.opacity=String(.86*ease(height/.098)*ease(side/.228)*clamp(1.3-view.z*.24,.12,1));
}
export function adaptedHome(scene,all=false){
  const v=homeView(),filter=scene.filter;
  const shown=scene.stars.filter(s=>scene.test(s));
  if(!all&&filter===-1&&!scene.path&&shown.length>12){v.z=1.09;return v}
  if(!shown.length)return v;
  for(const k of ['x','y','d']){
    const range=shown.map(s=>s[k]);
    v[k]=(Math.min(...range)+Math.max(...range))*.5;
  }
  const ratio=Math.max(...shown.map(s=>(s.d-v.d)/scene.focal+
    Math.max(Math.abs(s.x-v.x)/(.437*scene.aw),Math.abs(s.y-v.y)/(.424*scene.ah))));
  v.z=shown.length===1?1.45:clamp(1/(ratio+.035),.25,filter<0&&!scene.path?1.18:3.9);
  return v
}
// A small eccentric orbit supplies the timing of the flyby. Periapsis
// sits halfway along the leg, with zero velocity at both camera stops.
export function passage(t,eccentricity){
  if(t<=0||t>=1)return clamp(t,0,1);
  const mean=(ease(t)-.5)*Math.PI*2;
  let anomaly=mean;
  for(let i=0;i<4;i++)anomaly-=(anomaly-eccentricity*Math.sin(anomaly)-mean)/(1-eccentricity*Math.cos(anomaly));
  return anomaly/(2*Math.PI)+.5;
}
export function planFlight(scene,target,depart,auto,fast){
 const from={...scene.view},f=scene.focal,dx=target.x-from.x,dy=target.y-from.y,dd=target.d-from.d;
 const distance=Math.hypot(dx,dy,dd)/f;
 const far=clamp((distance-.16)/.55,0,1);
 const direct=!depart;
 const ms=fast?740:direct?(auto?2420:1750):Math.round(1830+far*1990);
 const narrow=scene.mobile&&scene.h>scene.w;
 const angle=from.yaw+clamp((dx*Math.cos(from.yaw)+dd*Math.sin(from.yaw))/f*1.05,-.49,.49);
 const goal={x:target.x,y:target.y,d:target.d,z:6.35,
   yaw:angle+(dx>0?.114:-.114),pitch:clamp(from.pitch*.74-.21*dy/f,-1.32,1.32),
   shiftX:narrow?0:-Math.min(225,scene.w*.218),shiftY:(narrow?scene.h*.266:scene.h*.487)-scene.cy};
 const cam=camera(from,f,scene.cx,scene.cy);
 const vec=[dx,dy,dd],horizontal=vecdot(vec,cam.u),vertical=vecdot(vec,cam.v),rad=Math.hypot(horizontal,vertical)||1;
 // Back away on the eye side of the chord before following a bowed path to the next star.
 const normal=cam.u.map((p,i)=>(-vertical*p+horizontal*cam.v[i])/rad);
 const arc=Math.min(distance*(direct?.18:.38),.21)*f*(fast?.4:1);
 const side=horizontal<0?-1:1;
 const retreat=direct?Math.min(.12,distance*.21):.049+distance*(.72+.32*far);
 return {from,goal,ms,start:performance.now(),flight:true,far,depart,target,direct,
   sample(t,v){
    const walk=passage((t-.035)/.93,direct?.09:.19+.125*far),blend=ease(t);
    const swing=Math.sin(Math.PI*walk),bump=Math.sin(Math.PI*blend);
    const bank=direct?0:Math.sin(Math.PI*2*walk)*(.025+.063*far)*side;
    for(const [i,k] of ['x','y','d'].entries())v[k]=lerp(from[k],goal[k],walk)+arc*swing*(normal[i]+cam.w[i]*(walk-.5)*.88);
    v.pitch=lerp(from.pitch,goal.pitch,blend)+(.045+.099*far)*swing+bank;
    v.yaw=lerp(from.yaw,goal.yaw,blend)+Math.sign(horizontal)*(.057+.28*far)*bump-bank*.57;
    v.shiftX=lerp(from.shiftX,goal.shiftX,blend);v.shiftY=lerp(from.shiftY,goal.shiftY,blend);
    const start=1/from.z;
    v.z=1/(lerp(start,1/goal.z,ease(direct?(t-.12)/.88:t))+retreat*bump);
   }
 }
}
// A moving lens projects a small, fixed dust cloud. Close particles leave
// longer tracks. Focus shifts to the destination as the camera approaches.
export function optics(scene){
  if(!scene.opts.motion)return {phase:0,amount:0,light:0,focus:1};
  const deep=scene.approach||0,air=scene.anim?.flight;
  const phase=air?scene.warpPhase:deep;
  const amount=air?scene.warp:Math.sin(Math.PI*deep)**2*.66;
  const side=air&&scene.anim.goal.x<scene.anim.from.x?-1:1;
  const light=air?side*Math.sin(Math.PI*scene.arrival)*(.78+.33*scene.anim.far):-.37*deep;
  return {amount,phase,light,focus:1/scene.view.z+.12*(.5-phase)};
}
export function flyBy(c,scene,lens){
 const {amount,phase,light}=lens;
 if(amount<.01)return;
 const {w,h,streaks,cam}=scene,diag=Math.hypot(w,h);
 const cx=cam.x+Math.sin(phase*6.28)*w*.047,cy=cam.y+light*h*.087;
 const focal=diag*.39,focus=1.13-.85*phase;
 c.save();c.globalCompositeOperation='lighter';
 const tone=scene.selected?.body[1]||'#d4e7ff';
 const bloom=c.createRadialGradient(cx,cy,0,cx,cy,diag*.45);
 bloom.addColorStop(0,tone+'55');bloom.addColorStop(.35,tone+'22');bloom.addColorStop(1,tone+'00');
 c.fillStyle=bloom;c.globalAlpha=.59*amount;c.fillRect(0,0,w,h);
 for(const [a,b,k,r] of streaks){
   const z=.062+((b+3-phase*1.55)%1)*1.9;
   const scale=focal/z,d=.058+.62*r*r;
   const angle=a+light*.17/z;
   const dx=d*Math.cos(angle),dy=d*Math.sin(angle);
   const x=cx+dx*scale,y=cy+dy*scale;
   if(x<0||x>w||y<0||y>h)continue;
   const tail=focal/(z+.061*amount);
   const blur=Math.min(8,Math.abs(1/z-1/focus)*.81);
   const hue=k===0?tone:k===1?'#94d9ff':'#ffe6c3';
   c.globalAlpha=amount*Math.min(1,(1.96-z)*2)*(.3+r*.53);
   if(blur>1.2){
     const size=blur*1.7+1.2;
     const glow=c.createRadialGradient(x,y,0,x,y,size);
     glow.addColorStop(0,hue+'97');glow.addColorStop(.74,hue+'44');glow.addColorStop(1,hue+'00');
     c.fillStyle=glow;c.fillRect(x-size,y-size,size*2,size*2);
   }
   c.strokeStyle=hue;c.lineWidth=.61+.61*r+blur*.43;c.globalAlpha/=1+blur*.65;
   c.beginPath();c.moveTo(cx+dx*tail,cy+dy*tail);c.lineTo(x,y);c.stroke();
 }
 c.restore();
}
export function limb(c,n,light){
 if(!light||n.disc<17)return;
 const r=n.disc,a=-2.46+light,x=n.px+r*.93*Math.cos(a),y=n.py+r*.93*Math.sin(a);
 const size=r*.73;
 c.save();c.globalCompositeOperation='lighter';c.globalAlpha=Math.min(.55,Math.abs(light)*.62);
 const g=c.createRadialGradient(x,y,0,x,y,size);
 g.addColorStop(0,'#fff8ce');g.addColorStop(.22,n.body[1]+'8c');g.addColorStop(1,n.body[1]+'00');
 c.fillStyle=g;c.fillRect(x-size,y-size,size*2,size*2);c.restore();
}
const rad=Math.PI/180;
export function aimRegion(scene,index){
 const r=skyRegions[index];
 const available=Math.min(scene.aw,scene.ah);
 const base=available*.84/(2*Math.tan(r.span*rad/2));
 scene.earth={index,ra:r.ra,dec:r.dec,base,zoom:1};
 scene.dirty=true;
}
export function groundLens(scene){
 const sky=scene.earth,ra=sky.ra*rad,dec=sky.dec*rad,scale=sky.base*sky.zoom,x=scene.cx,y=scene.cy;
 const cos=Math.cos(dec),sin=Math.sin(dec);
 return {
   map(n,out){
     const t=n.ra*rad-ra,p=n.dec*rad,v=Math.cos(p),w=Math.sin(p),s=v*Math.cos(t);
     const z=s*cos+w*sin;
     const f=scale/Math.max(z,.03);
     out.px=x-f*v*Math.sin(t);out.py=y-f*(w*cos-s*sin);
     out.scale=z>.03?1/z:0;
     return out
   }
 }
}
export function plotRegion(c,scene){
 const {index}=scene.earth;
 const lens=scene.lens,active=skyRegions[index];
 const q={};
 c.save();
 for(const s of stars){
   lens.map(s,q);
   if(!q.scale||q.px<0||q.px>scene.w||q.py<0||q.py>scene.h)continue;
   const k=clamp((6.8-s.mag)/6,0,1);
   c.globalAlpha=.39+.56*k;
   c.fillStyle=s.bv>1?'#ffd7ab':'#cce1ff';
   c.beginPath();c.arc(q.px,q.py,.48+2.6*k*k,0,Math.PI*2);c.fill();
 }
 const drawn=new Set(),away=scene.mobile;
 if(scene.opts.lines)for(const region of skyRegions){
   const highlight=region===active;
   c.lineWidth=highlight?1.13:.75;
   c.strokeStyle=highlight?'#ebd4a5':'#a9d6ff';c.globalAlpha=highlight?.63:.38;
   for(const path of region.paths){
     c.beginPath();let first=true;
     for(const s of path){
       const p=lens.map(s,{});if(!p.scale){first=true;continue}
       if(first)c.moveTo(p.px,p.py);else c.lineTo(p.px,p.py);
       first=false;if(highlight)drawn.add(s);
     }
     c.stroke()
   }
 }
 const boxes=[...(scene.visibleBoxes||[])];
 for(const s of drawn){
   const {px:x,py:y,scale}=lens.map(s,q);
   if(!scale||x<5||y<6||x>scene.w-5||y>scene.h-5)continue;
   const hasProject=scene.visible.some(n=>n.visible&&s===n.astro);
   if(!hasProject){
     c.globalAlpha=.85;
     const f=c.createRadialGradient(x,y,0,x,y,12);
     f.addColorStop(0,'#fff');f.addColorStop(.18,'#ffdfaeaa');f.addColorStop(1,'#ffdfae00');
     c.fillStyle=f;c.fillRect(x-12,y-12,24,24)
   }
   if(!scene.opts.labels||!s.cn||s.mag>(away?2.97:3.8)||y<109||y>scene.h-(away?160:107))continue;
   c.font=(away?11:13)+'px DM,sans-serif';c.fillStyle=hasProject?'#ffdc93':'#f2dfbf';c.globalAlpha=.95;
   const w=c.measureText(s.cn).width+4;
   const shifts=hasProject?[28,-27,40,-39]:[19,-18,30,-30];
   for(const off of shifts){
     const dy=y+off,box={x:x-w/2,y:dy-8,w,h:16};
     if(box.x<4||box.x+w>scene.w-5||dy<(away?125:159)||dy>scene.h-(away?147:106))continue;
     if(boxes.some(o=>box.x<o.x+o.w+6&&box.x+box.w+6>o.x&&box.y<o.y+o.h+5&&box.y+box.h+5>o.y))continue;
     if(scene.visible.some(n=>n.visible&&Math.abs(n.px-x)<w/2+11&&Math.abs(n.py-dy)<15))continue;
     if(Array.from(drawn).some(o=>{const p=lens.map(o,{});return o!==s&&Math.abs(p.px-x)<w/2+4&&Math.abs(p.py-dy)<12}))continue;
     c.textAlign='center';c.fillText(s.cn,x,dy+4);boxes.push(box);break;
   }
 }
 c.restore()
}
