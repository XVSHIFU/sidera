import {relations} from './discovery.js';
import {homeView,camera} from './orbits.js';
import {Cosmos} from './deep.js?v=9';
import {orbit,world,prepareWorlds} from './art.js';
import {paintDisc,rotate,adaptedHome,planFlight,flyBy,optics,limb,aimRegion,groundLens,plotRegion} from './journey.js?v=9';
import {slant,homes} from './celestial.js';
import {groups, short, member, random} from './atlas.js';
import {icon} from './icons.js';
const $=s=>document.querySelector(s);
const clamp=(v,a,b)=>Math.max(a,Math.min(v,b)),tau=Math.PI*2;
const font='DM,"PingFang SC",sans-serif';
const rgb=hex=>hex.match(/[a-f\d]{2}/gi).map(x=>parseInt(x,16));
const fade=(color,v)=>'rgba('+rgb(color).join(',')+','+v+')';
const starIcon=icon('star');
function sprite(color,large){
  const c=document.createElement('canvas');
  c.width=c.height=384;
  const a=c.getContext('2d');
  a.translate(192,192);
  const radial=(stops,r=190)=>{
    let f=a.createRadialGradient(0,0,0,0,0,r);
    for(const [p,col] of stops)f.addColorStop(p,col);
    a.fillStyle=f;a.fillRect(-r,-r,r*2,r*2);
  };
  radial([[0,'white'],[.04,'#ffffff'],[.075,fade(color,.99)],[.12,fade(color,.77)],[.19,fade(color,.46)],[.32,fade(color,.20)],[.52,fade(color,.085)],[.8,fade(color,.026)],[1,fade(color,0)]]);
  a.globalCompositeOperation='lighter';
  for(let k=0;k<8;k++){
    a.save();a.rotate(k*tau/8);
    const r=k%2?(large?65:48):k%4?(large?166:111):(large?136:92);
    const t=k%2?.48:1;
    const f=a.createLinearGradient(0,0,r,0);
    f.addColorStop(0,'#fff');f.addColorStop(.2,fade(color,.79*t));f.addColorStop(.57,fade(color,.3*t));f.addColorStop(1,fade(color,0));
    a.fillStyle=f;
    a.beginPath();a.moveTo(0,-16*t);a.quadraticCurveTo(19,-1.8*t,r,0);a.quadraticCurveTo(19,1.8*t,0,16*t);a.fill();
    a.fillStyle=fade('#fffbea',.57*t);
    a.beginPath();a.moveTo(0,-2);a.lineTo(r*.78,0);a.lineTo(0,2);a.fill();
    a.restore();
  }
  radial([[0,'#fff'],[.44,'#fff'],[.70,'#ffffffb9'],[1,'#ffffff00']],20);
  return c;
}
const sprites=new Map();
function getSprite(color,large=false){
 const key=color+large;if(!sprites.has(key))sprites.set(key,sprite(color,large));return sprites.get(key)
}
const guideStar=(c,x,y,r,opacity)=>{
  c.globalAlpha=opacity;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
};
const overlap=(a,b,g=0)=>a.x+g<b.x+b.w&&a.x+a.w>b.x+g&&a.y+g<b.y+b.h&&a.y+a.h>b.y+g;
// Label alignments at the native chart scale: prefer open areas, and let
// label collision tests take over for resizing, zooming and smaller screens.
const anchors={
 'build-your-own-x':'bc','freeCodeCamp':'tc','linux':'r','system-design-primer':'bl','hello-algo':'bc','HelloGitHub':'tr',
 'worldmonitor':'r','memos':'r','CyberChef':'r','shannon':'r','skills':'r','deepseek-harness':'bc','ECC':'l','dsh-web':'bc','ohmyzsh':'r','clash-verge-rev':'l','impeccable':'bc','orca':'l','pi':'r','CS-Notes':'l'
};
export class Sky{
  constructor(pick,empty){
    this.canvas=$('#sky');this.c=this.canvas.getContext('2d');this.neb=$('#nebula');this.names=$('#names');
    this.onPick=pick;this.onEmpty=empty;
    this.archive=$('#archive');this.opts={motion:true,lines:true,labels:true};this.filter=-1;this.view=homeView();this.engine=new Cosmos($('#cosmos'));this.gaze=false;
    this.points=new Map();this.stars=[];this.ordered=[];this.edges=[];this.labelPool=[];this.measures=new Map();
    this.over=null;this.selected=null;this.dirty=true;this.tick=0;this.last=0;this.meteors=[];this.next=1.8;
    const rand=random(24);
    this.dust=Array.from({length:900},()=>[rand(),rand(),.2+rand()**4*1.15,rand()*tau,rand()]);
    this.discPlane=$('#spirals');this.keys=new Set();this.arrival=1;
    this.streaks=Array.from({length:380},()=>[rand()*tau,rand(),Math.floor(rand()*3),rand()]);
    this.scatter=Array.from({length:4400},()=>{
      const r=.009+rand()**1.27*.72,a=Math.floor(rand()*4)*Math.PI*.5+2.66*Math.log(r+.058)+.86+(rand()+rand()-1)*.58;
      return [...slant(r*Math.cos(a),.055*(rand()+rand()-1),r*Math.sin(a)),.39+rand()**4*1.03,rand()*.52+.26]
    });
    if(!this.engine.active)prepareWorlds(()=>{this.dirty=true});
    $('#cosmos').addEventListener('webglcontextlost',()=>{prepareWorlds(()=>{this.dirty=true});this.dirty=true});
    this.layout();
    this.bind();
    document.fonts.ready.then(()=>{this.measures.clear();this.dirty=true});
    this.frame=this.frame.bind(this);requestAnimationFrame(this.frame);
  }
  gateway(on){
    this.launch=on;this.dirty=true;
    if(on){
      this.launchBody={phase:1.85,scale:1,body:homes['xvshifu/xvsf']};
      this.approach=0;this.landing=null;this.anim=null;
      this.view={...homeView(),yaw:-.17,pitch:.11,z:.79,shiftX:.19*this.w};
    }else if(this.opts.motion){
      const target={...this.view};
      this.view={...homeView(),z:.59,pitch:.22,yaw:-.37,shiftX:this.w*.153};
      this.go(target,1320);
    }
  }
  descend(on){
    const to=on?1:0;
    this.dirty=true;
    if(this.opts.motion)this.landing={start:performance.now(),from:this.approach||0,to,ms:on?1280:850};
    else{this.landing=null;this.approach=to}
  }
  setMap(map){
    this.nearby=new WeakMap();
    this.ordered=map.ordered;this.stars=map.nodes;this.edges=map.edges;
    this.selected=null;this.filter=-1;this.hover(null);this.layout();
    this.go(homeView(),0);
  }
  layout(){
    this.w=this.canvas.clientWidth;this.h=this.canvas.clientHeight;
    const density=Math.min(window.devicePixelRatio||1,2);
    this.canvas.width=Math.round(this.w*density);this.canvas.height=Math.round(this.h*density);
    this.c.setTransform(density,0,0,density,0,0);
    this.portrait=this.h>this.w*1.08;this.mobile=this.w<=740;
    const short=this.h<=600&&!this.portrait;
    const start=short?60:this.mobile?79:Math.min(114,this.h*.13);
    const end=short?75:this.mobile?155:Math.min(130,this.h*.14);
    this.aw=this.w*.969;this.ah=Math.max(112,this.h-start-end);
    this.cx=this.w/2;this.cy=(this.h+start-end)/2;
    this.focal=Math.min(Math.max(this.aw,this.ah),1.96*Math.min(this.aw,this.ah));
    for(const n of this.stars)[n.x,n.y,n.d]=rotate(n.astro.xyz,this.portrait).map(k=>this.focal*k);
    this.discPlane.style.width=this.discPlane.style.height=String(this.focal*1.78)+'px';
    this.engine.resize(this.w,this.h,density);
    this.measures.clear();this.dirty=true;
  }
  test(n){return this.path?this.path.set.has(n):member(n,this.filter)}
  confine(v){
    const d=this.focal*1.72;
    return {...v,z:clamp(v.z,.22,11),pitch:clamp(v.pitch,-1.49,1.49),x:clamp(v.x,-d,d),y:clamp(v.y,-d,d),d:clamp(v.d,-d,d)}
  }
  land(jump=false){
    const a=this.anim;
    if(a?.flight){
      if(jump)this.view={...a.goal};
      this.anim=null;this.depart=null;this.warp=0;this.arrival=1;this.dirty=true;
      $('main').classList.remove('inFlight');$('#flight').hidden=true;
      if(jump)this.onArrive?.(a.target)
    }
  }
  go(goal,ms=720){
    this.land();this.hover(null);this.dirty=true;this.exitPhase=0;this.landing=null;this.approach=0;goal=this.confine(goal);
    if(!this.opts.motion||ms===0){this.anim=null;this.fading=null;this.view=goal;return}
    const from={...this.view};
    from.yaw=goal.yaw+Math.atan2(Math.sin(from.yaw-goal.yaw),Math.cos(from.yaw-goal.yaw));
    this.anim={from,goal,start:performance.now(),ms};
  }
  pan(dx,dy,ms=180){
    if(this.earth){this.turnGround(dx,dy);return}
    const v={...(this.anim?.goal||this.view)},m=camera(v,this.focal,this.cx,this.cy);
    for(const [i,k] of ['x','y','d'].entries())v[k]-=(dx*m.u[i]+dy*m.v[i])/v.z;
    this.go(v,ms)
  }
  zoom(factor,atX=this.cx,atY=this.cy){
    if(this.earth){this.earth.zoom=clamp(this.earth.zoom*factor,.39,5);this.dirty=true;return}
    const v={...(this.anim?.goal||this.view)},m=camera(v,this.focal,this.cx,this.cy);
    const z=clamp(v.z*factor,.22,11),dx=atX-m.x,dy=atY-m.y;
    if(!this.selected){
      let near=null,dist=32;
      for(const s of this.visible||[]){
        const p=Math.hypot(s.px-atX,s.py-atY);
        if(s.visible&&p<dist){near=s;dist=p}
      }
      if(near&&z>2.1&&factor>1.005){this.onPick(near);return}
      for(const [i,k] of ['x','y','d'].entries())v[k]+=(dx*m.u[i]+dy*m.v[i])*(1/v.z-1/z);
    }
    v.z=z;this.go(v,185)
  }
  focus(n,ms){
    this.approach=0;this.landing=null;
    const fast=!!this.anim?.flight||performance.now()-this.lastPick<690;
    this.lastPick=performance.now();
    this.land();this.hover(null);this.keys.clear();
    const depart=this.selected;
    this.selected=n;this.dirty=true;
    const trip=planFlight(this,n,depart,ms===1590,fast);
    if(!this.opts.motion||ms===0||depart===n){this.go(trip.goal,0);this.onArrive?.(n);return}
    this.fading=null;this.anim=trip;this.depart=depart;this.arrival=0;this.warp=0;
    $('#flight').style.setProperty('--progress',0);
    $('main').classList.add('inFlight');$('#flight').hidden=false;
    $('#destination').textContent=n.name;
    $('#flightStar').textContent=n.astro.name+'  /  '+n.body[0];
    this.onLaunch?.(trip)
  }
  reset(ms,all=false){
    this.all=all;this.selected=null;
    this.go(adaptedHome(this,all),ms);
  }
  skyAt(index){
    this.land();this.anim=null;this.selected=null;this.over=null;this.keys.clear();
    aimRegion(this,index);this.discPlane.hidden=true;
    $('#observatory').classList.add('terrestrial');
  }
  turnGround(dx,dy,start=this.earth){
    const s=this.earth,scale=57.29578/(s.base*s.zoom);
    s.ra=start.ra+dx*scale/Math.max(.12,Math.cos(start.dec*Math.PI/180));
    s.dec=clamp(start.dec+dy*scale,-89.9,89.9);this.dirty=true;
  }
  leaveEarth(){
    if(!this.earth)return;
    this.earth=null;this.discPlane.hidden=false;this.dirty=true;
    $('#observatory').classList.remove('terrestrial');
    this.go(adaptedHome(this),0);
  }
  drive(dt){
    if(!this.keys.size)return;
    this.anim=null;this.hover(null);
    const k=s=>Number(this.keys.has(s)),v=this.view,m=camera(v,this.focal,this.cx,this.cy);
    const speed=this.focal*.33*dt/Math.sqrt(v.z);
    for(const [i,key] of ['x','y','d'].entries())v[key]+=speed*(m.u[i]*(k('d')-k('a'))+m.v[i]*(k('q')-k('e'))+m.w[i]*(k('s')-k('w')));
    this.view=this.confine(v);this.dirty=true;
  }
  illuminate(nodes){
    for(const [i,n] of nodes.entries())n.firstLight=this.tick+Math.min(i*.15,2);
    if(nodes.length&&this.opts.motion)this.shower(Math.min(7,nodes.length+1));
  }
  shower(count){
    for(let i=0;i<count;i++)this.meteors.push({when:this.tick+i*.2,x:this.w*(.25+Math.random()),y:this.h*(Math.random()*.56-.02),len:120+Math.random()*175})
  }
  relate(n){
    if(!n)return [];
    if(!this.nearby.has(n))this.nearby.set(n,relations(n,this.stars));
    return this.nearby.get(n);
  }
  change(flag,value){this.opts[flag]=value;this.dirty=true}
  frame(now){
    requestAnimationFrame(this.frame);
    if(!this.dirty&&!this.anim&&!this.keys.size&&(!this.opts.motion||now-this.last<(this.approach===1?64:32)))return;
    if(document.hidden||this.archive.open||$('#hub9').open||$('#note9').open)return;
    const dt=Math.min(.067,(now-this.last)*.001);this.last=now;
    if(this.opts.motion)this.tick+=dt;
    if(this.launch&&this.opts.motion){
      const k=this.tick*.032;
      this.view.yaw=-.17+.14*Math.sin(k);
      this.view.shiftX=this.w*(this.portrait?0:.184);
      this.view.shiftY=this.portrait?-.19*this.h:0;
      this.dirty=true;
    }
    if(this.landing){
      const {from,to,start,ms}=this.landing;
      const p=clamp((now-start)/ms,0,1);
      this.approach=from+(to-from)*p*p*p*(10-15*p+6*p*p);
      if(p>=1)this.landing=null;
      this.dirty=true;
    }
    if(this.keys.size)this.drive(dt);
    if(this.gaze&&this.opts.motion&&!this.anim&&!this.points.size){
      this.view.yaw+=dt*.049;this.view.pitch=.23*Math.sin(this.tick*.073);this.dirty=true;
    }
    if(this.anim){
      const a=this.anim,{from,goal,start,ms}=a,u=clamp((now-start)/ms,0,1),e=u*u*(3-2*u);
      if(a.flight){
        a.sample(u,this.view);this.arrival=u;
        this.warp=Math.sin(Math.PI*u)**2*(a.direct?.72:.43+.57*a.far);this.warpPhase=e;
        $('#flight').style.setProperty('--progress',u);
        if(u>=1)this.land(true)
      }else{
        for(const k of Object.keys(goal))this.view[k]=from[k]*(1-e)+goal[k]*e;
        this.exitPhase=e;
        if(u>=1){this.anim=null;this.fading=null}
      }
      this.dirty=true;
    }
    if(this.dirty)this.project();
    this.paint();this.dirty=false;
  }
  project(){
    const v=this.view,{x,y,z}=v;
    this.neb.style.transform='translate3d('+clamp(-x*.092+Math.sin(v.yaw)*this.w*.026,-this.w*.048,this.w*.048)+'px,'+clamp(-y*.092+Math.sin(v.pitch)*this.h*.03,-this.h*.048,this.h*.048)+'px,0) scale('+(1.3+Math.log(z)*.108)+')';
    const pct=Math.round((this.earth?.zoom||z/1.09)*100)+'%';
    if($('#zoom').textContent!==pct)$('#zoom').textContent=pct;
    $('#minus').disabled=this.earth?this.earth.zoom<=.39:z<=.22;$('#plus').disabled=this.earth?this.earth.zoom>=5:z>=11;
    const approach=this.approach||0;
    const portrait=this.w<=580||this.w<=760&&this.h>=this.w;
    let view=v;
    if(this.selected&&approach){
      const n=this.selected,k=approach;
      // Descend towards the apparent horizon while keeping the body behind the reader.
      const targetX=portrait?.71*this.w:.17*this.w;
      const targetY=portrait?.365*this.h:.98*this.h;
      view={...v,pitch:v.pitch+k*.132,yaw:v.yaw+.163*k,
        shiftX:v.shiftX+(targetX-this.cx-v.shiftX)*k,shiftY:v.shiftY+(targetY-this.cy-v.shiftY)*k,
        x:v.x+(n.x-v.x)*k,y:v.y+(n.y-v.y)*k,d:v.d+(n.d-v.d)*k,z:v.z+(10.2-v.z)*k};
    }
    this.cam=camera(view,this.focal,this.cx,this.cy);
    if(this.earth)this.lens=groundLens(this);else paintDisc(this.discPlane,this.cam,this.portrait);
    this.visible=[];this.bodies=[];
    if(this.launch){
      const n=this.launchBody;
      n.disc=portrait?Math.min(this.w*.195,this.h*.104):Math.min(this.w*.123,this.h*.22);
      n.px=this.w*(portrait?.53:.747);
      n.py=portrait?Math.max(155,this.h*.222):this.h*.466;
      n.py+=3*Math.sin(this.tick*.23);
      this.bodies=[n];this.visibleBoxes=[];return;
    }
    const inTransit=this.anim?.flight;
    for(const n of this.stars){
      if(this.earth)this.lens.map(n.astro,n);else this.cam.project(n.x,n.y,n.d,n);
      n.visible=n.scale>0&&this.test(n)&&(this.cutoff==null||n.index>=this.cutoff);
      const hero=n.rank===0,selected=n===this.selected,previous=n===this.depart;
      const narrow=this.mobile&&this.h>this.w;
      const kind=n.body[2];
      const cap=narrow?Math.min(this.h*.133,this.w*(kind===1||kind===4?.167:.221)):clamp(Math.min(this.h*.168,this.w*(kind===1||kind===4?.118:.158)),55,176);
      let factor=0;
      const nearby=inTransit&&!this.anim.direct?1-this.anim.far:0;
      if(selected)factor=inTransit?clamp((this.arrival-.36+.24*nearby)/(.54-.20*nearby),0,1):1;
      if(previous)factor=clamp((.62+.27*nearby-this.arrival)/(.39-.06*nearby),0,1);
      if(!selected&&!previous&&this.fading===n&&this.anim&&!inTransit)factor=clamp(1-this.exitPhase*1.55,0,1);
      n.disc=factor*cap*clamp((n.scale-.84)/5.51,0,1.48);
      if(selected&&approach){
        const finalR=portrait?Math.min(.285*this.h,.5*this.w):Math.min(this.h*.519,this.w*.452);
        n.disc+=(finalR-n.disc)*approach;
      }
      n.radius=(this.mobile?.78:1)*(9.8+Math.pow(n.strength,1.88)*21+(hero?14:n.rank<7?8:n.rank<16?4:0))*
        Math.pow(Math.min(10,n.scale),.43)*(n.archived?.67:1);
      if(this.earth)n.radius*=.84;else if(this.mobile)n.radius*=this.w<366?.7:.86;
      if(this.stars.length>190&&!selected&&this.over!==n&&this.filter===-1&&!this.path){
        n.radius*=Math.max(.21,Math.min(1,Math.sqrt(185/this.stars.length)*Math.sqrt(v.z)));
      }
      if(n.self)n.radius=Math.max(this.mobile?14:21,n.radius);
      const pad=Math.max(99,n.disc*2.28);
      if(!n.scale||n.px<-pad||n.py<-pad||n.px>this.w+pad||n.py>this.h+pad)continue;
      this.visible.push(n);
      if(n.disc>3)this.bodies.push(n);
    }
    this.visible.sort((a,b)=>a.scale-b.scale);this.bodies.sort((a,b)=>a.scale-b.scale);
    if(!this.gaze&&!inTransit&&this.cutoff==null&&!approach)this.placeNames();
    if(this.selected){
      const n=this.selected,tag=$('#planetName');
      tag.style.left=n.px+'px';tag.style.top=(n.py+Math.max(18,n.disc*1.16)+14)+'px';
      tag.style.visibility=n.disc>12&&n.scale>0&&n.py+n.disc*1.16<this.h-(this.mobile?this.h*.51:161)?'visible':'hidden';
    }
  }
  measure(n){
    if(!this.measures.has(n.id)){
      this.c.font=(this.mobile?'13.2px ':'15.36px ')+font;
      this.measures.set(n.id,Math.ceil(Math.min(340,this.c.measureText(n.name).width+n.name.length*.21+2)));
    }
    return this.measures.get(n.id)
  }
  placeNames(){
    const z=this.earth?1:this.view.z;
    const leftRoom=this.mobile?10:21,top=this.mobile?72:this.h<600?60:Math.max(88,this.h*.036+65),btm=this.h-(this.mobile?128:this.h<600?76:Math.max(92,this.h*.042+68));
    const placed=this.visibleBoxes=[],pool=this.labelPool;
    const segments=this.opts.lines&&this.visible.length<270?this.edges.filter(({a,b,faint})=>a.visible&&b.visible&&(!faint||this.view.z>=1.45)):[];
    const dim=this.mobile;
    const taken=[];
    const reserve=el=>{const {x,y,width:w,height:h}=el.getBoundingClientRect();taken.push({x,y,w,h})};
    if(this.earth)reserve($('#regions'));
    if(!$('#catalog').hidden)reserve($('#catalog'));
    if(!$('#scope').hidden)reserve($('#scope'));
    if(this.selected&&!$('#detail').hidden)reserve($('#detail'));
    const max=this.selected?1:this.earth?(dim?3:6):this.filter!==-1||this.path?(dim?7:14):z<=1.15?(dim?3:7):Math.min(18,Math.ceil((dim?4:7)*z));
    const showAll=this.filter!==-1||this.earth||z>1.15;
    const open=this.visible.filter(s=>s.visible&&s.px>0&&s.py>0&&s.px<this.w&&s.py<this.h);
    let candidates=showAll?[...open].sort((a,b)=>a.rank-b.rank):
      open.filter(s=>anchors[s.name]||s.rank<10||this.stars.length<18).sort((a,b)=>a.rank-b.rank);
    if(!showAll){
      const leaders=groups.map((_,i)=>candidates.find(s=>s.g===i)).filter(Boolean);
      if(!dim||this.stars.length>40)candidates=[...new Set([candidates[0],...leaders,...candidates])].filter(Boolean);
    }
    if(dim&&z<1.15)candidates=[...new Set([...candidates,...open.filter(s=>s.name.length<=10).sort((a,b)=>a.rank-b.rank)])];
    if(this.lastLit)candidates=[this.lastLit,...candidates.filter(s=>s!==this.lastLit)];
    if(this.selected)candidates=[this.selected];
    if(!this.earth&&this.filter===-1&&z<1.3&&!this.selected&&!this.lastLit&&dim)candidates=[...new Set([...open.filter(n=>n.self),...candidates])];
    if(!this.earth&&this.filter===-1&&z<1.3&&!this.selected&&!this.lastLit&&!dim)candidates=[...new Set([candidates[0],...open.filter(n=>n.self),...candidates])].filter(Boolean);
    if(this.opts.labels&&!this.anim?.flight)for(const s of candidates.slice(0,65)){
      if(s===this.selected&&s.disc>5||!s.scale||!s.visible)continue;
      if(placed.length>=max)break;
      const x=s.px,y=s.py;
      if(s!==this.selected&&this.selected?.disc&&Math.hypot(x-this.selected.px,y-this.selected.py)<this.selected.disc*1.38)continue;
      const important=s===this.selected||s.rank<6||(s.rank<14&&z>1.25)||this.filter>=0&&placed.length<4||this.stars.length===1;
      const stats=!this.earth&&z>1.32&&(important&&(!dim||z>1.16||s===this.selected||s.rank<2)||z>2.15)&&!(dim&&this.h<720&&z<=1&&this.stars.length>1);
      const w=Math.max(this.measure(s),stats?55:0);
      const h=stats?(dim?36:40):dim?17:21;
      const r=Math.round(Math.max(10,s.radius*(s.self?1.1:.49),s.disc*1.18))+3+(s===this.selected?12:s===this.lastLit?10:0);
      let found=null,best=Infinity;
      const variants={r:[x+r,y-h/2],l:[x-w-r,y-h/2],tc:[x-w/2,y-h-r],bc:[x-w/2,y+r],bl:[x-w-r*.68,y+r*.49],br:[x+r*.68,y+r*.49],tl:[x-w-r*.68,y-h-r*.49],tr:[x+r*.68,y-h-r*.49]};
      for(const key of [s===this.selected?'bc':anchors[s.name],'r','l','bc','tc','br','tl','tr','bl']){
        if(!variants[key])continue;
        const [left,t]=variants[key],box={x:left,y:t,w,h};
        if(left<leftRoom||left+w>this.w-leftRoom||t<top||t+h>btm||taken.some(b=>overlap(box,b,-9))||placed.some(p=>overlap(box,p,-(dim?5:13))))continue;
        const padding=dim?4:10;
        if(open.length<380&&open.some(o=>o!==s&&o.px>left-padding&&o.px<left+w+padding&&o.py>t-padding&&o.py<t+h+padding))continue;
        let hits=0;
        for(const {a,b} of segments){
          if(Math.max(a.px,b.px)<left||Math.min(a.px,b.px)>left+w||Math.max(a.py,b.py)<t||Math.min(a.py,b.py)>t+h)continue;
          const dx=b.px-a.px,dy=b.py-a.py;
          if(Math.abs(dx*(t+h/2-a.py)-dy*(left+w/2-a.px))<Math.abs(dx)*h/2+Math.abs(dy)*w/2)hits++;
        }
        if(hits<best){best=hits;found={...box,key}}
        if(!best)break;
      }
      if(!found)continue;
      let el=pool[placed.length];
      if(!el){
        el=document.createElement('div');pool.push(el);el.setAttribute('aria-hidden','true');
        el.innerHTML='<span></span><span class="stat">'+starIcon+'<span></span></span>';
        this.names.append(el)
      }
      el.hidden=false;
      if(el._repo!==s){
        el._repo=s;el.firstChild.textContent=s.name;el.lastChild.lastChild.textContent=short(s.stars);
      }
      el.lastChild.hidden=!stats;
      el.className='repoLabel'+(s.self?' personal':'')+(found.key.endsWith('c')?' under':'')+(s===this.over||s===this.selected?' active':'');
      el.style.transform='translate3d('+Math.round(found.x)+'px,'+Math.round(found.y)+'px,0)';
      placed.push(found);
    }
    for(let i=placed.length;i<pool.length;i++)pool[i].hidden=true;
  }
  paint(){
    const c=this.c,w=this.w,h=this.h,t=this.tick,v=this.view;
    const lens=optics(this);
    this.engine.draw(this.cam,t,this.bodies,this.portrait,!!this.earth,lens);
    c.clearRect(0,0,w,h);
    c.fillStyle='#060d21';c.globalAlpha=.16;c.fillRect(0,0,w,h);
    c.globalAlpha=1;
    if(this.earth)plotRegion(c,this);
    c.fillStyle='#d9eaff';
    if(!this.engine.active&&!this.earth){
      const point={},f=this.focal;
      c.fillStyle='#bedaff';
      for(const p of this.scatter){
        const x=this.portrait?-p[1]:p[0],y=this.portrait?p[0]:p[1];
        this.cam.project(x*f,y*f,p[2]*f,point);
        if(!point.scale||point.px<0||point.px>w||point.py<0||point.py>h)continue;
        const l=Math.min(2.9,p[3]*point.scale);
        c.globalAlpha=p[4];c.fillRect(point.px,point.py,l,l)
      }
      for(const p of this.dust){
        this.cam.project((p[0]-.5)*this.focal*1.6,(p[1]-.5)*this.focal*1.6,(p[4]-.45)*this.focal*.96,point);
        if(point.scale)guideStar(c,point.px,point.py,Math.min(2.6,p[2]*point.scale),.5+.28*Math.sin(p[3]+t));
      }
    }
    if(!this.earth)for(const p of this.dust.slice(0,this.selected?110:490)){
      const x=((p[0]*w+v.x*(p[4]+.15)*.16)%w+w)%w,y=((p[1]*h+v.y*(p[4]+.15)*.16)%h+h)%h;
      guideStar(c,x,y,p[2],.35+.30*Math.sin(p[3]+t*(.67+p[4])));
    }
    c.globalAlpha=1;
    if(this.opts.motion)this.meteor(c);
    const group=(this.over||this.selected)?.g;
    if(this.path&&!this.gaze&&!this.earth){
      c.save();c.strokeStyle=this.path.color;c.fillStyle=this.path.color;
      c.shadowColor=this.path.color;c.shadowBlur=6;c.lineWidth=1.45;
      c.globalAlpha=this.selected?.26:.87;c.beginPath();
      let skip=true;
      for(const n of this.path.list){
        if(!n.visible){skip=true;continue}
        if(skip)c.moveTo(n.px,n.py);else c.lineTo(n.px,n.py);
        skip=false;
      }
      c.stroke();c.shadowBlur=0;
      for(const n of this.path.list)if(n.visible&&n.disc<4){
        c.beginPath();c.arc(n.px,n.py,Math.max(8,n.radius*.47),0,tau);c.stroke();
      }
      c.restore();
    }
    if(!this.path&&!this.earth&&!this.gaze&&this.opts.lines&&(this.over||this.filter!==-1||this.cutoff!=null))for(const {a,b,g,faint} of this.edges){
      if(this.filter===-1&&this.over&&this.over.g!==g||this.filter>=0&&this.filter!==g)continue;
      if(!a.visible||!b.visible||(faint&&group!==g&&v.z<1.45))continue;
      if((a.px<0&&b.px<0)||(a.py<0&&b.py<0)||(a.px>w&&b.px>w)||(a.py>h&&b.py>h))continue;
      c.strokeStyle=groups[g].color;
      c.globalAlpha=(this.selected?.disc?.52:1)*(faint?.22:.51)*(group===g?1.42:group!=null?.55:1);
      c.lineWidth=(group===g?1.18:.93)*(this.mobile?.85:1);
      c.beginPath();c.moveTo(a.px,a.py);c.lineTo(b.px,b.py);c.stroke();
    }
    if(!this.path&&this.over&&this.opts.lines&&!this.gaze&&!this.earth){
      c.save();c.setLineDash([3,5]);c.strokeStyle='#ffdf98';c.lineWidth=1.2;c.globalAlpha=.84;
      for(const {n} of this.relate(this.over))if(n.visible){c.beginPath();c.moveTo(this.over.px,this.over.py);c.lineTo(n.px,n.py);c.stroke()}
      c.restore()
    }
    c.globalCompositeOperation='lighter';
    for(const n of this.visible){
      if(this.cutoff!=null&&!n.visible||n.disc>13)continue;
      const glow=n===this.over||n===this.selected,x=n.px,y=n.py;
      const flick=.948+.041*Math.sin(t*1.45+n.phase)+.028*Math.sin(t*3.3+n.phase*5);
      const dt=t-(n.firstLight??-100);
      const extra=n===this.lastLit?Math.max(.54,1.6-1.9*(t-this.birth)):dt<4&&dt>=0&&this.opts.motion?Math.exp(-dt*.75)*2.6:0;
      const r=n.radius*(glow?1.24:1+extra)*flick*clamp(1-n.disc/18,.24,1);
      c.globalAlpha=n.visible?(group!==undefined&&n.g!==group?.49:.99):.064;
      if(this.bodies.some(b=>n!==b&&Math.hypot(x-b.px,y-b.py)<b.disc*1.16))continue;
      if(n.disc>3)c.globalAlpha*=clamp(1-(n.disc-3)/10,0,1);
      if(this.selected&&n!==this.selected)c.globalAlpha*=.54;
      const tint=n.self?'#ffdf98':n.archived?'#dfecff':this.opts.spectral?n.spectrum:n.color;
      c.save();c.translate(x,y);c.rotate(.071*Math.sin(n.phase*3));
      c.drawImage(getSprite(tint,n.rank<15||glow),-r*1.45,-r*1.45,r*2.9,r*2.9);c.restore();
      if(!n.visible)continue;
      c.fillStyle=tint;c.beginPath();c.arc(x,y,Math.max(1.6,r*.103),0,tau);c.fill();
      c.fillStyle='#ffffff';c.beginPath();c.arc(x,y,Math.max(1.07,r*.08),0,tau);c.fill();
      if(n.self&&n.disc<7)orbit(c,x,y,clamp(r*.97,12,38),'#ffe6a5',-.42+.1*Math.sin(n.phase),t);
      if(n.change&&!this.gaze&&!this.selected){
        const wave=this.opts.motion?(t*.42+n.phase)%1:.36;
        const size=clamp(r*.52,7,16);
        c.save();c.strokeStyle='#79fadc';c.fillStyle='#8cffdf';
        c.globalAlpha=.96;c.beginPath();c.arc(x+size*.7,y-size*.7,2.25,0,tau);c.fill();
        c.globalAlpha=.78*(1-wave);c.lineWidth=1.16;c.beginPath();c.arc(x,y,size+wave*20,0,tau);c.stroke();c.restore();
      }else if((n.recent||dt<4)&&this.opts.motion){
        const wave=dt<4?(dt%1.6)/1.6:(t*.27+n.phase)%1;
        if(wave>=0){c.save();c.globalAlpha*=(1-wave)*(dt<4?.8:.37);c.lineWidth=.9;c.strokeStyle=tint;c.beginPath();c.arc(x,y,r*.34+wave*(dt<4?37:14),0,tau);c.stroke();c.restore()}
      }
    }
    c.globalCompositeOperation='source-over';c.globalAlpha=1;
    for(const n of this.bodies)if(n.disc>4){world(c,n,t,this.engine.active);limb(c,n,lens.light)}
    flyBy(c,this,lens);
    if(this.lastLit&&this.opts.motion&&t-this.birth<.8){
      const lit=this.lastLit,f=(t-this.birth)/.8;c.save();c.globalAlpha=(1-f)*.84;
      c.strokeStyle=lit.color;c.lineWidth=1.35;c.beginPath();c.arc(lit.px,lit.py,12+f*46,0,tau);c.stroke();c.restore();
    }
    if(this.launch){
      const s=this.launchBody;
      c.save();c.globalCompositeOperation='lighter';
      for(let i=0;i<42;i++){
        const a=this.dust[i*3],x=w*a[0],y=h*a[1];
        if(Math.hypot(x-s.px,y-s.py)<s.disc*1.11)continue;
        const d=(i%7?16:31)*(.9+.22*Math.sin(t*.91+a[3]));
        c.globalAlpha=i%3?.68:.88;c.drawImage(getSprite(i%2?'#9dcdff':'#ffdab1',true),x-d,y-d,d*2,d*2)
      }
      c.restore();
    }
    for(const n of new Set([this.selected,this.over])){
      if(!n||n.disc>4||this.gaze||this.anim?.flight)continue;
      const x=n.px,y=n.py,r=clamp(n.radius*.76,15,36),sel=n===this.selected;
      c.save();c.translate(x,y);c.rotate(t*.11);c.strokeStyle=n.color;c.lineWidth=1;
      c.globalAlpha=.52;c.beginPath();c.arc(0,0,r,0,tau);c.stroke();
      c.globalAlpha=.93;
      for(let i=0;i<4;i++){
        c.rotate(Math.PI/2);c.beginPath();c.arc(0,0,r+4,-.146,.146);c.stroke();
        if(sel){c.beginPath();c.moveTo(r-2,0);c.lineTo(r+8,0);c.stroke()}
      }
      c.restore();
    }
  }
  meteor(c){
    if(this.tick>this.next){
      this.meteors.push({when:this.tick,x:this.w*(.32+Math.random()*.8),y:this.h*(.05+Math.random()*.57),len:90+Math.random()*123});
      this.next=this.tick+8+Math.random()*13;
    }
    for(const m of this.meteors){
      const u=(this.tick-m.when)/1.55;
      if(u>=1||u<0)continue;
      const x=m.x-u*m.len*1.6,y=m.y+u*m.len*.83;
      c.save();c.translate(x,y);c.rotate(-.474);
      c.globalAlpha=.82*Math.sin(Math.PI*u);
      const grad=c.createLinearGradient(0,0,m.len,0);
      grad.addColorStop(0,'#fff');grad.addColorStop(.22,'#c8e2ff91');grad.addColorStop(1,'#81b2ff00');
      c.fillStyle=grad;c.beginPath();c.moveTo(0,-1);c.lineTo(m.len,0);c.lineTo(0,1);c.fill();
      c.drawImage(getSprite('#dbebff'),-10,-10,20,20);c.restore();
    }
    this.meteors=this.meteors.filter(m=>this.tick-m.when<1.55);
  }
  nearest(e){
    const label=e.target.closest('.repoLabel');
    if(label)return label._repo;
    const sun=this.selected;
    if(sun?.disc>4&&Math.hypot(e.clientX-sun.px,e.clientY-sun.py)<sun.disc)return sun;
    let best=null,d=e.pointerType==='touch'?24:15;
    for(const s of this.visible){
      if(!s.visible)continue;
      const a=Math.hypot(e.clientX-s.px,e.clientY-s.py);
      if(a<d){best=s;d=a}
    }
    return best;
  }
  hover(n){
    if(this.gaze)n=null;
    if(n===this.over)return;
    this.over=n;this.dirty=true;this.canvas.style.cursor=n?'pointer':'';
    const tip=$('#hint');
    tip.hidden=true;
    if(n&&n!==this.selected&&!this.points.size){
      tip.replaceChildren(document.createTextNode(n.id));
      const row=document.createElement('div');
      row.innerHTML=starIcon;row.append(document.createTextNode(n.stars.toLocaleString('en-US')+'  ·  '+(n.lang||groups[n.g].name)));
      tip.append(row);const star=document.createElement('small');star.textContent=n.astro.name+' · '+n.body[0];tip.append(star);tip.hidden=false;
      tip.style.left=Math.max(10,Math.min(this.w-tip.offsetWidth-12,n.px-tip.offsetWidth/2))+'px';
      tip.style.top=(n.py>152?n.py-tip.offsetHeight-26:n.py+26)+'px';
    }
  }
  bind(){
    const root=$('main'),onMap=e=>e.target===this.canvas||!!e.target.closest('.repoLabel');
    const gesture=()=>{
      const [a,b]=this.points.values();
      if(!b)return {x:a.x,y:a.y,len:0};
      return {x:(a.x+b.x)*.5,y:(a.y+b.y)*.5,len:Math.hypot(a.x-b.x,a.y-b.y)}
    };
    const start=()=>{this.drag={...gesture(),v:{...this.view},earth:{...this.earth}}};
    root.addEventListener('pointerdown',e=>{
      if(!onMap(e)||e.button!==0)return;
      if(this.anim?.flight){this.land(true);this.hiddenClick=true;return}
      if(this.onEmpty('start')){this.hiddenClick=true;return}
      this.hiddenClick=false;
      if(!this.points.size){this.tap=this.nearest(e);this.moved=false}
      this.points.set(e.pointerId,{x:e.clientX,y:e.clientY});this.hover(null);
      if(this.points.size>1)this.moved=true;
      this.shift=e.shiftKey;this.anim=null;this.canvas.setPointerCapture(e.pointerId);start();
    });
    root.addEventListener('pointermove',e=>{
      if(!this.points.has(e.pointerId)){
        if(!this.points.size&&e.pointerType!=='touch'&&!this.anim)this.hover(onMap(e)?this.nearest(e):null);
        return;
      }
      this.points.set(e.pointerId,{x:e.clientX,y:e.clientY});
      const now=gesture(),{x,y,len,v}=this.drag;
      if(Math.hypot(now.x-x,now.y-y)>4)this.moved=true;
      if(!this.moved)return;
      this.canvas.classList.add('grabbed');
      const next={...v},dx=now.x-x,dy=now.y-y;
      if(this.earth){
        if(len)this.earth.zoom=clamp(this.drag.earth.zoom*now.len/len,.39,5);
        this.turnGround(dx,dy,this.drag.earth);return
      }
      if(this.shift||len){
        if(len)next.z=clamp(v.z*now.len/len,.45,10);
        const m=camera(v,this.focal,this.cx,this.cy);
        for(const [i,k] of ['x','y','d'].entries())next[k]-=(dx*m.u[i]+dy*m.v[i])/v.z;
      }else{
        next.yaw+=dx/this.w*4.1;next.pitch-=dy/this.h*2.9;
      }
      this.view=this.confine(next);this.dirty=true;
    });
    const end=e=>{
      if(!this.points.delete(e.pointerId))return;
      if(this.points.size){start();return}
      this.canvas.classList.remove('grabbed');
      if(!this.moved&&e.type==='pointerup'&&!this.hiddenClick){
        if(this.gaze)this.onEmpty('wake');else if(this.tap){if(this.tap!==this.selected)this.onPick(this.tap);else this.onDive?.()}else this.onEmpty('tap');
      }
    };
    for(const type of ['pointerup','pointercancel','lostpointercapture'])root.addEventListener(type,end);
    root.addEventListener('pointerleave',()=>this.hover(null));
    root.addEventListener('wheel',e=>{
      if(!onMap(e))return;
      e.preventDefault();
      const dy=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?this.h:1);
      if(this.selected&&!this.anim?.flight&&dy<0&&this.nearest(e)===this.selected&&(this.anim?.goal?.z||this.view.z)>=8.1){this.onDive?.();return}
      this.zoom(Math.exp(clamp(-dy*(e.ctrlKey?.01:.0014),-.55,.55)),e.clientX,e.clientY);
    },{passive:false});
    root.addEventListener('dblclick',e=>{if(onMap(e)&&!this.nearest(e)&&!this.selected)this.zoom(1.72,e.clientX,e.clientY)});
    window.addEventListener('blur',()=>this.keys.clear());
    window.addEventListener('resize',()=>{
      if(this.canvas.clientWidth===this.w&&this.canvas.clientHeight===this.h&&this.canvas.width===Math.round(this.w*Math.min(window.devicePixelRatio||1,2)))return;
      this.layout();
      if(this.launch){this.gateway(true);return}
      if($('#reader').open&&this.selected){
        this.view={...planFlight(this,this.selected,null,false,false).goal};
        this.approach=1;this.landing=null;return;
      }
      if(this.earth)this.skyAt(this.earth.index);
      else if(this.selected)this.focus(this.selected,0);else this.reset(0,this.all);
    });
  }
}
