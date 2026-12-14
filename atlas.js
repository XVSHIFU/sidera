import {assignStars,bodyFor,constellation,homes} from './celestial.js';
import {fixed} from './addresses.js';
import {day,hash,spectrum} from './orbits.js';

export const groups=[
  {name:'Apps & Interests',color:'#ffab81'},
  {name:'Security & Pentesting',color:'#72caff'},
  {name:'AI & Agents',color:'#be9bff'},
  {name:'Learning & Resources',color:'#ffd47f'},
  {name:'DSH-插件',color:'#ff95bb'},
  {name:'Developer & System Tools',color:'#74ebd2'},
  {name:'未分组',color:'#d4e6ff'}
];
const starKey=r=>r[0].toLowerCase(),primary=r=>r[4].at(-1)??6;

export const short=n=>n>=1000000?(n/1e6).toFixed(1).replace(/\.0$/,'')+'m':n>=1000?(n/1000).toFixed(1).replace(/\.0$/,'')+'k':String(n);
export const number=n=>n.toLocaleString('en-US');
export function random(seed){
  return ()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
}
export function createAtlas(account,rows){
  const edges=[],positions=assignStars(account,rows,fixed);
  const nodes=rows.map((r,index)=>{
    const [id,stars,forks,lang,sets,desc,date,archived=false,topics=[],meta={}]=r,[owner,name]=id.split('/'),g=primary(r);
    const rng=random(hash(id));
    const self=owner.toLowerCase()===account.toLowerCase();
    const born=day(date);
    const node={id,name,owner,meta,stars,forks,lang,sets,desc,date,g,index,self,archived,topics,day:born,
      recent:!!date&&Math.abs(Date.now()-Date.parse(date))<1000*3600*24*14,
      depth:(rng()-.5)*.32+.075*Math.sin(g*1.8),phase:rng()*6.28,color:groups[g].color,spectrum:spectrum(lang),
      strength:Math.min(1,Math.log10(1+stars)/5.8),url:'https://github.com/'+id};
    const sky=node.astro=positions.get(starKey(r)),[x,y,z]=sky.xyz;
    node.depth=z;node.u=720+1250*x/(1.68-z);node.v=446+768*y/(1.62-z);
    node.body=bodyFor(node);node.space=[sky.name,sky.en,constellation(sky.con),sky.hip?'HIP '+sky.hip:''].filter(Boolean).join(' ');
    return node;
  });
  // Join each cluster by short local branches when highlighted.
  for(let g=0;g<groups.length;g++){
    if(g===6)continue;
    const pool=nodes.filter(r=>r.sets.includes(g)).sort((a,b)=>b.stars-a.stars);
    const connected=[];
    for(const n of pool){
      let closest=Infinity,link;
      for(let j=Math.max(0,connected.length-96);j<connected.length;j++){
        const o=connected[j];
        const a=n.astro.xyz,b=o.astro.xyz;
        const d=(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2;
        if(d<closest){closest=d;link=o}
      }
      if(link)edges.push({g,a:n,b:link,faint:closest>.135});
      connected.push(n);
    }
  }
  const ordered=[...nodes].sort((a,b)=>b.stars-a.stars);
  // Every visitor gets a few distinctive worlds, even if none are their own.
  const bodies=Object.values(homes);
  ordered.forEach((r,i)=>{
    r.rank=i;
    if(!r.self&&!r.archived&&!r.body[2]&&i<Math.min(4,Math.max(1,Math.ceil(nodes.length/12))))r.body=bodies[i];
    r.space+=' '+r.body[0]
  });
  return {nodes,edges,ordered};
}
export function match(r,q){
  return !q||[r.id,r.lang,r.desc,r.space,r.body[0],...r.topics,...r.sets.map(s=>groups[s].name)].join(' ').toLowerCase().includes(q.trim().toLowerCase());
}
export function member(r,g){return g===-2?r.self:g<0||g===6&&!r.sets.length||r.sets.includes(g)}
