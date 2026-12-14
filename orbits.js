// Pinhole projection. Distances and focus points share a local camera space.
export function hash(s){let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return h>>>0}
export const clamp=(v,a,b)=>Math.max(a,Math.min(v,b));
export const homeView=()=>({x:0,y:0,d:0,z:1,yaw:0,pitch:0,shiftX:0,shiftY:0});
export function camera(v,focal,cx,cy){
  const c=Math.cos(v.yaw),s=Math.sin(v.yaw),t=Math.cos(v.pitch),r=Math.sin(v.pitch);
  const u=[c,0,s],v1=[s*r,t,-c*r],w=[-s*t,r,c*t];
  const x=cx+(v.shiftX||0),y=cy+(v.shiftY||0);
  return {focal,x,y,u,v:v1,w,view:v,
    project(a,b,d,target){
      const i=a-v.x,j=b-v.y,k=d-v.d;
      const z=focal/v.z-(i*w[0]+j*w[1]+k*w[2]);
      const scale=z>focal*.037?focal/z:0;
      target.scale=scale;target.px=x+scale*(i*c+k*s);target.py=y+scale*(i*v1[0]+j*t+k*v1[2]);
      return target;
    }};
}
export const palettes=['#87c8ff','#fff09c','#62eddb','#dfacff','#fdb099','#8db5ff','#cbdfff','#ff93bc','#f8c48e','#97efc1','#eeaee4','#b0bfff'];
const languages={Python:'#6bbcff',TypeScript:'#93aaff',JavaScript:'#ffe984',Rust:'#ff9266',Java:'#faab67',Go:'#67e8f4',HTML:'#fc8973',Shell:'#8ae9ae','C++':'#ffa4c0',C:'#d0ddff','C#':'#ad82ff',Swift:'#ffa761',Markdown:'#bdd8ff',CSS:'#d095fe',Kotlin:'#da9cff',Ruby:'#ff778b'};
export function spectrum(lang){return languages[lang]||(lang?palettes[hash(lang)%palettes.length]:'#d5e0ff')}
export function day(ts){return ts?new Date(new Date(ts).valueOf()+28800000).toISOString().slice(0,10):''}
export const dayGap=(a,b)=>a&&b?Math.max(0,Math.round((Date.parse(b)-Date.parse(a))/86400000)):0;
export function storyline(nodes){
  const byDay=new Map();
  for(const n of nodes)byDay.set(n.day,(byDay.get(n.day)||0)+1);
  const scale=clamp(48/Math.max(1,nodes.length),.14,1.2);
  let total=0;
  const points=nodes.map((n,i)=>{
    const gap=dayGap(nodes[i-1]?.day,n.day),busy=byDay.get(n.day),shower=busy>=3&&nodes[i-1]?.day!==n.day;
    const start=total;
    total+=(i===0?1.8:scale*(busy>=3?.68:1))+(i===nodes.length-1?2.3:Math.min(2.9,Math.sqrt(dayGap(n.day,nodes[i+1]?.day))*.245));
    return {n,start,end:total,shower,busy,gap};
  });
  return {points,total};
}
