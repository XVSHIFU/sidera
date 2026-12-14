// Ray/sphere and inclined annulus intersections. A positive z coordinate faces the camera.
export const globeVertex=`
attribute vec2 corner;
uniform vec2 center,screen;
uniform float radius;
varying highp vec2 uv;
void main(){
 uv=corner*2.5;
 vec2 pos=center+radius*uv;
 gl_Position=vec4((pos/screen*2.-1.)*vec2(1.,-1.),0.,1.);
}`;
export const globeFragment=`
precision highp float;
varying highp vec2 uv;
uniform float tick,alpha,seed,kind,tilt,rate,sunAngle;
float h(vec3 p){p=fract(p*vec3(.1031,.11369,.13787));p+=dot(p,p.yzx+19.19);return fract((p.x+p.y)*p.z);}
float noise(vec3 p){
 vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),
 mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);
}
float fbm(vec3 p){
 float f=0.,a=.52;
 for(int i=0;i<7;i++){f+=noise(p)*a;p=p.yzx*2.09+vec3(3.2,1.03,8.9);a*=.49;}
 return f;
}
vec3 spin(vec3 p,float a){
 return vec3(p.x*cos(a)-p.z*sin(a),p.y,p.z*cos(a)+p.x*sin(a));
}
vec2 turn(vec2 p,float a){return vec2(cos(a)*p.x-sin(a)*p.y,sin(a)*p.x+cos(a)*p.y);}
float belt(float d){
 float broad=smoothstep(1.225,1.39,d)*(1.-smoothstep(1.91,2.17,d));
 broad*=1.-.91*smoothstep(1.697,1.704,d)*(1.-smoothstep(1.748,1.756,d));
 return broad*(.71+.113*sin(d*48.)+.1*sin(d*227.)+.075*sin(d*392.)+.094*sin(d*120.))+
        .22*exp(-abs(d-2.205)*210.)+.29*exp(-abs(d-1.207)*196.);
}
void main(){
 float r=length(uv);
 bool amber=kind<1.5,ocean=kind>1.5&&kind<2.5,storm=kind>2.5&&kind<3.5,ice=kind>3.5;
 vec3 rim=amber?vec3(1.,.60,.245):ocean?vec3(.12,.65,1.):storm?vec3(.62,.34,1.):vec3(.48,.86,1.);
 vec2 plane=turn(uv,-tilt);
 vec3 light=normalize(vec3(turn(vec2(-.79,-.6),sunAngle-tilt),.35));
 float lift=amber?.316:ice?.243:.18;
 float cc=sqrt(1.-lift*lift);
 vec3 normal=vec3(0.,cc,-lift);
 float depth=plane.y*cc/lift;
 vec3 pp=vec3(plane,depth);
 float rr=length(pp),ring=0.;
 vec3 rings=vec3(0.);
 if((amber||ice)&&rr>1.16&&rr<2.28){
   float dist=length(pp+light*max(0.,dot(-pp,light)));
   float sh=.13+.87*smoothstep(.91,1.09,dist);
   ring=belt(rr);
   if(ice)ring*=.21+.61*pow(noise(pp*91.),2.);
   rings=mix(rim*.82,vec3(1.,.944,.857),ring)*sh;
 }
 if(r>1.24&&ring<.001)discard;
 vec3 col=vec3(0.);float cover=0.;
 float z=sqrt(max(0.,1.-r*r));
 if(r<1.){
   vec3 n=vec3(plane,z);
   vec3 q=spin(vec3(n.x,dot(n,normal),dot(n,vec3(0.,lift,cc))),seed*.35+tick*rate);
   float nd=dot(n,light);
   float lambert=pow(max(nd,0.),.61);
   float edge=pow(1.-z,2.35);
   vec3 mat=vec3(0.);
   float gleam=0.;
   if(ocean){
     float terrain=fbm(q*3.6+vec3(4.,seed,0.));
     float m=fbm(q*18.+terrain*3.);
     float coast=smoothstep(.52,.535,terrain);
     vec3 water=mix(vec3(.018,.083,.216),vec3(.04,.58,.69),smoothstep(.27,.53,terrain));
     vec3 ground=mix(vec3(.081,.236,.127),vec3(.67,.63,.43),smoothstep(.29,.75,m));
     vec3 u=spin(q,-tick*.019);
     u.xz=turn(u.xz,u.y*.13+.047*sin(u.y*12.));
     float t=fbm(u*5.2+vec3(0.,9.,0.));
     float cloud=smoothstep(.46,.7,fbm(u*14.+vec3(t*5.,t*4.,0.))+.26*t-.122);
     mat=mix(water,ground,coast);
     mat=mix(mat,vec3(.92,.98,1.),smoothstep(.75,.92,abs(q.y)+m*.125));
     mat=mix(mat,vec3(1.06,1.09,1.16),cloud*.90);
     gleam=pow(max(dot(reflect(-light,n),vec3(0.,0.,1.)),0.),42.)*(1.-cloud)*(1.-coast);
     col+=vec3(1.,.659,.28)*smoothstep(.78,.87,noise(q*161.))*coast*(1.-cloud)*(1.-smoothstep(-.45,.08,nd))*.68;
   }else if(ice){
     float a=fbm(q*5.+seed);
     float f=fbm(q*18.+a*3.4);
     float cracks=1.-smoothstep(.001,.041,abs(a-.49)+.03*f);
     float s=abs(f-.475)*2.;
     mat=mix(vec3(.046,.21,.33),vec3(.87,.97,1.12),smoothstep(.26,.72,f+.46*a-.153));
     mat=mix(mat,vec3(.78,.92,1.02),.55*smoothstep(.22,.62,s*2.));
     mat*=.71+noise(q*125.)*.45;
     mat=mix(mat,vec3(.026,.12,.29),cracks*.86);
     col+=rim*cracks*.29;
     gleam=.56*pow(max(dot(reflect(-light,n),vec3(0.,0.,1.)),0.),9.);
   }else{
     vec3 u=q;
     if(storm){
       vec2 v=q.xy-vec2(-.25,.29);
       float rho=length(v*vec2(.74,1.64));
       if(q.z>0.)u.xy=turn(v,3.2*exp(-rho*7.))+vec2(-.25,.29);
     }
     float qv=fbm(u*4.+seed);
     float jet=u.y+(.071+.058*float(storm))*(qv-.49)+.017*sin(u.x*8.+qv*8.);
     float swirl=fbm(vec3(u.x*5.+tick*.021,jet*33.,u.z*5.)+qv);
     float band=.5+.21*sin(jet*22.+sin(jet*34.)*.32+swirl*3.)+.18*sin(jet*57.+swirl*3.8)+.074*sin(jet*147.)+.056*sin(jet*294.);
     band=.39*band+.92*swirl+.27*qv-.28;
     if(storm){
       mat=mix(vec3(.112,.048,.28),vec3(.637,.381,.891),smoothstep(.19,.61,band));
       mat=mix(mat,vec3(1.04,.802,.952),smoothstep(.57,.875,band));
       float d=length((q.xy-vec2(-.25,.29))*vec2(.75,1.64));
       if(q.z>0.)mat=mix(mat,mix(vec3(.17,.05,.25),vec3(1.,.62,.83),.55+.41*sin(86.*d+swirl*4.)),(1.-smoothstep(.09,.16,d))*.91);
     }else{
       mat=mix(vec3(.363,.116,.037),vec3(.938,.56,.233),smoothstep(.19,.59,band));
       mat=mix(mat,vec3(1.14,1.02,.76),smoothstep(.55,.82,band));
     }
   }
   if(amber||ice){
     float k=-dot(n,normal)/dot(light,normal);
     if(k>0.)lambert*=1.-belt(length(n+light*k))*(ice?.27:.79);
   }
   col+=mat*(.065+1.09*lambert)+vec3(.808,.938,1.)*gleam;
   col+=rim*edge*(.28+1.14*smoothstep(-.42,.8,nd));
   col+=rim*.051*max(0.,n.x-n.y*.3);
   cover=1.;
 }else{
    float side=smoothstep(-.91,.78,dot(normalize(uv),normalize(turn(vec2(-.79,-.6),sunAngle))));
    col=rim;cover=(.13+.71*side)*(exp(-(r-1.)*77.)+.206*exp(-(r-1.)*12.));
 }
 if(ring>0.&&(r>=1.||depth>z)){
    if(r<1.)col=mix(col,rings,min(ring,1.));else col=(col*cover*(1.-ring)+rings*ring)/max(.001,cover*(1.-ring)+ring);
    cover=cover*(1.-ring)+ring;
 }
 gl_FragColor=vec4(col,alpha*clamp(cover,0.,1.));
}`;
