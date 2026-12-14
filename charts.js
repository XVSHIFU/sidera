import {random} from './atlas.js';
import {hash} from './orbits.js';
const tau=Math.PI*2;
function canvas(w,h){
  const el=document.createElement('canvas');
  el.setAttribute('aria-hidden','true');
  el.width=w*2;el.height=h*2;
  const c=el.getContext('2d');
  c.scale(2,2);
  return [el,c];
}
function shine(c,x,y,r,hue,intensity=1){
  const bloom=c.createRadialGradient(x,y,0,x,y,r);
  bloom.addColorStop(0,hue);bloom.addColorStop(.23,hue+'74');bloom.addColorStop(1,hue+'00');
  c.globalAlpha=intensity;c.fillStyle=bloom;c.fillRect(x-r,y-r,r*2,r*2);c.globalAlpha=1;
}
function point(c,x,y,r,col){
  c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
}
function star(c,x,y,r,hue){
  shine(c,x,y,r*6,hue,.74);point(c,x,y,r,hue);point(c,x,y,r*.58,'#fffcf2');
  if(r<2)return;
  c.fillStyle=hue+'99';
  c.fillRect(x-r*3,y-.4,r*6,.8);c.fillRect(x-.4,y-r*3,.8,r*6);
}
// In the profile every point represents a real Star. Language determines its hue,
// while angle and orbital radius depend on project identity and collection time.
export function systemArt(profile,nodes,account){
  const [el,c]=canvas(460,284),seed=random(hash(account));
  const ring=new Map(profile.langs.slice(0,5).map(([name],i)=>[name,i]));
  const total=profile.dated.length;
  const dates=new Map(profile.dated.map((n,i)=>[n,i]));
  c.translate(230,141);c.rotate(-.33);
  c.globalCompositeOperation='lighter';
  shine(c,0,0,175,'#7272c2',.24);
  shine(c,-106,12,100,'#7582c8',.12);
  shine(c,118,-2,96,'#87ccff',.15);
  c.strokeStyle='#adcdff37';c.lineWidth=.75;
  for(let k=0;k<6;k++){
    c.beginPath();c.ellipse(0,0,54+30*k,(54+30*k)*.55,0,0,tau);c.stroke();
  }
  for(let i=0;i<1680;i++){
    const a=seed()*tau,r=44+seed()**.87*171,streak=(seed()+seed()+seed()-1.5)*19;
    c.globalAlpha=seed()**2*.63;
    point(c,Math.cos(a)*r,Math.sin(a)*r*.55+streak,seed()*.83,'#c0d4ff');
  }
  c.globalAlpha=1;
  for(const n of nodes){
    const rand=random(hash(n.id)),index=ring.get(n.lang)??5;
    const radius=54+index*30+(rand()-.5)*Math.min(21,nodes.length*.16);
    const a=(dates.has(n)?dates.get(n)/total:rand())*tau-Math.PI/2+rand()*.054;
    const x=Math.cos(a)*radius,y=Math.sin(a)*radius*.55;
    const size=Math.max(.6,Math.min(3.75,19/Math.sqrt(nodes.length)))*(.67+rand()*.79);
    if(size<1.12)point(c,x,y,size,n.spectrum);
    else star(c,x,y,size,n.spectrum);
  }
  c.rotate(.33);
  shine(c,0,0,88,'#ffb070',.48);shine(c,0,0,56,'#ffe19c',.74);
  star(c,0,0,9,'#ffd17f');point(c,0,0,10,'#fff5ca');
  c.strokeStyle='#ffeccf96';c.beginPath();c.arc(0,0,16,0,tau);c.stroke();
  return el;
}
export function diagram(nodes,hue,wide=false){
  const w=wide?372:166,h=wide?134:94,[el,c]=canvas(w,h);
  const rand=random(116);
  for(let i=0;i<w;i++)point(c,rand()*w,rand()*h,rand()*.87,'#c5d8ff60');
  if(!nodes.length)return el;
  const xs=nodes.map(n=>n.x),ys=nodes.map(n=>n.y);
  const mid=a=>(Math.min(...a)+Math.max(...a))*.5,span=a=>Math.max(...a)-Math.min(...a);
  const scale=Math.min((w-34)/Math.max(span(xs),1),(h-33)/Math.max(span(ys),1));
  const mx=mid(xs),my=mid(ys);
  const xy=nodes.map(n=>[w/2+(n.x-mx)*scale,h/2+(n.y-my)*scale]);
  c.strokeStyle=hue+'b8';c.lineWidth=1.15;c.beginPath();
  for(const [x,y] of xy)c.lineTo(x,y);
  c.stroke();c.globalCompositeOperation='lighter';
  xy.forEach(([x,y],i)=>star(c,x,y,i===0?3.6:2.1,hue));
  return el;
}
