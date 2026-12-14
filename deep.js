import {globeVertex,globeFragment} from './worlds.js?v=9';
import {slant} from './celestial.js';
import {random} from './atlas.js';
import {clamp} from './orbits.js';
// Local space is right-handed, +z points to the observer. Particles and
// repository coordinates share the same orientation and perspective lens.
const fieldVertex=`
precision highp float;
attribute vec4 aPos;
attribute vec4 aTint;
uniform vec3 rightV, downV, frontV, target;
uniform vec2 screen, center;
uniform float zoom, focal, tick, ratio, aperture, focus;
varying mediump vec4 tint;
void main(){
 vec3 p=aPos.xyz;
 float spin=.003*sin(tick*.031)*sign(aPos.w);
 p.xy=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*p.xy;
 p=p*focal-target;
 float z=focal/zoom-dot(frontV,p);
 float s=focal/max(.036*focal,z);
 vec2 pos=center+s*vec2(dot(rightV,p),dot(downV,p));
 gl_Position=vec4((pos/screen*2.-1.)*vec2(1.,-1.),0.,1.);
 float sharp=clamp(abs(aPos.w)*s*ratio,1.,136.);
 float blur=aperture*min(12.,abs(1.-focus*s)*4.6)*ratio;
 gl_PointSize=sharp+blur;
 tint=vec4(aTint.rgb,aTint.a*pow(sharp/gl_PointSize,1.62)*(.85+.15*sin(149.*aPos.z+tick*.75))*
   smoothstep(.046,.11,z/focal)*smoothstep(.11,.56,s)*min(1.6,.85+.18*s));
}`;
const fieldFragment=`
precision mediump float;
varying mediump vec4 tint;
void main(){
 vec2 p=gl_PointCoord*2.-1.;
 float r=dot(p,p);
 gl_FragColor=vec4(tint.rgb,tint.a*max(0.,exp(-r*3.9)-.022));
}`;
const sunVertex=`
attribute vec2 corner;
uniform vec2 center,screen;
uniform float radius;
varying vec2 uv;
void main(){
 uv=corner*1.76;
 vec2 pos=center+radius*uv;
 gl_Position=vec4((pos/screen*2.-1.)*vec2(1.,-1.),0.,1.);
}`;
const sunFragment=`
precision highp float;
varying vec2 uv;
uniform vec3 hue;
uniform float tick,alpha,seed;
float hash(vec3 p){
 p=fract(p*vec3(.1031,.103,.0973));p+=dot(p,p.yxz+33.33);return fract((p.x+p.y)*p.z);
}
float noise(vec3 p){
 vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),
 mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),
 mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float turbulence(vec3 p){
 float t=0.;float a=.5;
 for(int i=0;i<5;i++){t+=a*noise(p);p=p.yzx*2.08+vec3(1.17,2.03,4.18);a*=.53;}
 return t;
}
void main(){
 float r=length(uv);
 if(r>1.7)discard;
 float z=sqrt(max(0.,1.-r*r));
 float rot=tick*.078+seed;
 vec3 p=vec3(uv.x*cos(rot)-z*sin(rot),uv.y,uv.x*sin(rot)+z*cos(rot));
 vec3 q=p*3.8+vec3(seed,0.,tick*.077);
 float f=turbulence(q);
 float g=turbulence(p*14.+f*3.-vec3(0.,tick*.12,0.));
 float grain=noise(p*83.+f*11.+tick*.17);
 float cell=abs(g-.49);
 float light=clamp(.15+f*.38+g*.6+.33*cell+.17*grain,0.,1.);
 vec3 col=hue*(.11+1.36*pow(light,3.2));
 col+=vec3(1.,.93,.84)*smoothstep(.78,1.03,light)*.82;
 col*=.78+.26*z;
 col+=vec3(1.,1.,.98)*(.82*exp(-abs(r-.994)*95.));
 float rim=max(r-1.,0.);
 float corona=(.035+.09*f+.23*g*g);
 float plume=exp(-rim/corona*2.)*(.28+g);
 if(r>1.)col=mix(hue*1.33,vec3(1.),exp(-rim*22.));
 gl_FragColor=vec4(col,alpha*(r<1.?1.:plume));
}`;
function program(gl,vs,fs){
 const p=gl.createProgram();
 for(const [kind,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
   const s=gl.createShader(kind);gl.shaderSource(s,src);gl.compileShader(s);
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
   gl.attachShader(p,s);gl.deleteShader(s);
 }
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
 const loc={};return {p,u:key=>loc[key]??(loc[key]=gl.getUniformLocation(p,key))}
}
export function colorVec(hex){return hex.match(/[0-9a-f]{2}/ig).map(s=>parseInt(s,16)/255)}
function makeField(){
 const rand=random(808231),arr=[],gauss=()=>rand()+rand()+rand()+rand()-2;
 function put(x,y,z,r,col,a){arr.push(x,y,z,r,...col,a)}
 const hues=[[.53,.71,1],[.67,.61,1],[1,.8,.59],[.92,.96,1],[.57,.89,1]];
 for(let i=0;i<56400;i++){
   const r=.001+Math.pow(rand(),1.31)*.81,arm=Math.floor(rand()*4);
   const a=arm*Math.PI*.5+2.66*Math.log(r+.058)+.86+gauss()*(.215+.013/(r+.034));
   const [x,y,z]=slant(r*Math.cos(a),gauss()*(.014+.032*r+.021*Math.exp(-r*11)),r*Math.sin(a));
   const big=i%27===0,k=r<.12&&rand()<.63?2:Math.floor(rand()*5);
   put(x,y,z,big?6+rand()*31:.67+rand()**4*2.53,hues[k],(big?.008+rand()*.018:.095+rand()*.49)*(1-r*.91))
 }
 for(let i=0;i<7400;i++)put(gauss()*.86,gauss()*.71,gauss()*.82,1.1+rand()**5*2.18,hues[i%5],.14+rand()*.46);
 const clouds=[[-.33,.037,.1,[1,.42,.30]],[.31,-.19,-.07,[.57,.34,1]],[-.23,.199,.07,[.19,.41,1]],[.29,.23,.04,[.11,.74,.86]],[.08,.13,-.03,[.88,.26,.58]]];
 for(const [x,z,dy,c] of clouds)for(let i=0;i<298;i++){
   const s=gauss()*.115,t=gauss()*.042;
   put(...slant(x+s,dy+t+Math.sin(s*31)*.018,z+gauss()*.086),-(30+rand()*63),c,rand()*.012)
 }
 return new Float32Array(arr)
}
export class Cosmos{
 constructor(canvas){
   this.canvas=canvas;
   try{
     const gl=this.gl=canvas.getContext('webgl',{alpha:true,antialias:false,depth:false,premultipliedAlpha:true,powerPreference:'low-power'});
     if(!gl)return;
     this.init();
     canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.active=false});
     canvas.addEventListener('webglcontextrestored',()=>this.init());
   }catch(e){this.active=false;console.warn('星尘已切换到兼容渲染。',e.message)}
 }
 init(){
   const gl=this.gl;this.field=program(gl,fieldVertex,fieldFragment);this.sun=program(gl,sunVertex,sunFragment);this.planet=program(gl,globeVertex,globeFragment);
   const load=arr=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,arr,gl.STATIC_DRAW);return b};
   const arr=makeField();
   this.galaxy=load(arr);this.count=arr.length/8;
   this.quad=load(new Float32Array([-1,-1,1,-1,-1,1,1,1]));
   gl.enable(gl.BLEND);this.active=true;
 }
 resize(w,h,ratio){this.w=w;this.h=h;this.ratio=Math.min(1.55,ratio);
   if(this.gl){this.canvas.width=Math.round(w*this.ratio);this.canvas.height=Math.round(h*this.ratio)}
 }
 draw(cam,t,bodies,portrait=false,earth=false,lens={amount:0,focus:1,light:0}){
   if(!this.active)return;
   const gl=this.gl,{view:v}=cam;
   gl.viewport(0,0,this.canvas.width,this.canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
   const attrib=(shader,key,num,stride,offset)=>{const loc=gl.getAttribLocation(shader.p,key);
     gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,num,gl.FLOAT,false,stride,offset);return loc};
   const bind=(shader,x,y)=>{gl.useProgram(shader.p);gl.uniform2f(shader.u('screen'),this.w,this.h);
     gl.uniform2f(shader.u('center'),x,y);gl.uniform1f(shader.u('tick'),t)};
   if(!earth){
   const f=this.field;bind(f,cam.x,cam.y);
   gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
   gl.bindBuffer(gl.ARRAY_BUFFER,this.galaxy);
   const a=attrib(f,'aPos',4,32,0),b=attrib(f,'aTint',4,32,16);
   const turn=([x,y,z])=>portrait?[y,-x,z]:[x,y,z];
   gl.uniform3fv(f.u('rightV'),turn(cam.u));gl.uniform3fv(f.u('downV'),turn(cam.v));gl.uniform3fv(f.u('frontV'),turn(cam.w));
   gl.uniform3fv(f.u('target'),turn([v.x,v.y,v.d]));gl.uniform1f(f.u('focal'),cam.focal);
   gl.uniform1f(f.u('aperture'),lens.amount);gl.uniform1f(f.u('focus'),lens.focus);
   gl.uniform1f(f.u('zoom'),v.z);gl.uniform1f(f.u('ratio'),this.ratio);
   gl.drawArrays(gl.POINTS,0,this.count);
   gl.disableVertexAttribArray(a);gl.disableVertexAttribArray(b);
   }
   for(const star of bodies){
     if(!star.scale||star.disc<3)continue;
     const [,hue,kind,rate,tilt]=star.body;const s=kind?this.planet:this.sun;bind(s,star.px,star.py);gl.bindBuffer(gl.ARRAY_BUFFER,this.quad);
     gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
     const index=attrib(s,'corner',2,0,0);
     gl.uniform1f(s.u('seed'),kind?1.25:star.phase);gl.uniform1f(s.u('alpha'),clamp((star.disc-3)/8,0,1));
     gl.uniform1f(s.u('radius'),star.disc);if(kind){
       gl.uniform1f(s.u('sunAngle'),lens.light);gl.uniform1f(s.u('kind'),kind);gl.uniform1f(s.u('tilt'),tilt);gl.uniform1f(s.u('rate'),rate)
     }else gl.uniform3fv(s.u('hue'),colorVec(hue));
     gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.disableVertexAttribArray(index);
   }
 }
}
