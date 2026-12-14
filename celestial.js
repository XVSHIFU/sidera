import {catalog,patterns} from './astrodata.js';
import {hash,clamp} from './orbits.js';
const rad=Math.PI/180;
const abbr='And Ant Aps Aqr Aql Ara Ari Aur Boo Cae Cam Cnc CVn CMa CMi Cap Car Cas Cen Cep Cet Cha Cir Col Com CrA CrB Crv Crt Cru Cyg Del Dor Dra Equ Eri For Gem Gru Her Hor Hya Hyi Ind Lac Leo LMi Lep Lib Lup Lyn Lyr Men Mic Mon Mus Nor Oct Oph Ori Pav Peg Per Phe Pic Psc PsA Pup Pyx Ret Sge Sgr Sco Scl Sct Ser Sex Tau Tel Tri TrA Tuc UMa UMi Vel Vir Vol Vul'.split(' ');
const chinese='仙女 唧筒 天燕 宝瓶 天鹰 天坛 白羊 御夫 牧夫 雕具 鹿豹 巨蟹 猎犬 大犬 小犬 摩羯 船底 仙后 半人马 仙王 鲸鱼 蝘蜓 圆规 天鸽 后发 南冕 北冕 乌鸦 巨爵 南十字 天鹅 海豚 剑鱼 天龙 小马 波江 天炉 双子 天鹤 武仙 时钟 长蛇 水蛇 印第安 蝎虎 狮子 小狮 天兔 天秤 豺狼 天猫 天琴 山案 显微镜 麒麟 苍蝇 矩尺 南极 蛇夫 猎户 孔雀 飞马 英仙 凤凰 绘架 双鱼 南鱼 船尾 罗盘 网 天箭 人马 天蝎 玉夫 盾牌 巨蛇 六分仪 金牛 望远镜 三角 南三角 杜鹃 大熊 小熊 船帆 室女 飞鱼 狐狸'.split(' ');
export const constellation=code=>chinese[abbr.indexOf(code)]?chinese[abbr.indexOf(code)]+'座':code;
const ca=Math.cos(.45),sa=Math.sin(.45),cs=Math.cos(.31),sn=Math.sin(.31);
export const slant=(x,y,z)=>[x*cs+(y*ca+z*sa)*sn,-x*sn+(y*ca+z*sa)*cs,z*ca-y*sa];
export function direction(ra,dec){
  const a=ra*rad,b=dec*rad,x=Math.cos(a)*Math.cos(b),y=Math.sin(a)*Math.cos(b),z=Math.sin(b);
  // Standard ICRS -> Galactic rotation, then roll the galactic disc in the viewport.
  const l=-.0548755604*x-.8734370902*y-.4838350155*z,
        m= .4941094279*x-.4448296300*y+.7469822445*z,
        n=-.8676661490*x-.1980763734*y+.4559837762*z;
  return slant(m,-n,l);
}
export const stars=catalog.map(([hip,ra,dec,mag,bv,pc,cn,en,con])=>{
  const vec=direction(ra,dec),ly=pc*3.261563777;
  const r=ly?clamp(.144+.145*Math.log10(ly/4),.135,.578):.459;
  const xyz=vec.map(k=>k*r);
  return {hip,ra,dec,mag,bv,ly,cn,en,con,vec,xyz,name:cn||en||'HIP '+hip};
});
export const byHip=new Map(stars.map(s=>[s.hip,s]));
export const skyRegions=[
  {id:'UMa',name:'北斗七星',ra:185.5,dec:56.5,span:32},
  {id:'Ori',name:'猎户座',ra:83.7,dec:5,span:38},
  {id:'Cas',name:'仙后座',ra:15,dec:60.5,span:24}
].map(r=>({...r,paths:patterns[r.id].map(p=>p.map(hip=>byHip.get(hip)))}));
export const known=stars.filter(n=>n.ly&&n.con&&(n.cn||n.en));
export const distance=n=>n.ly?'约 '+(n.ly<10?n.ly.toFixed(1):Math.round(n.ly).toLocaleString('zh-CN'))+' 光年':'';
export const label=n=>[n.name,constellation(n.con),distance(n)].filter(Boolean).join(' · ');
export function projectOriginal(star,q=1.09){
 const [x,y,z]=star.xyz;return [x/(1/q-z),y/(1/q-z)]
}
export function assignStars(account,rows,fixed){
 const key='sidera-v5-stars-'+account.toLowerCase();
 let prev={};
 try{prev=JSON.parse(localStorage.getItem(key))||{}}catch{}
 const saved=new Map(Object.entries(prev)),used=new Set(),ids=rows.map(r=>r[0].toLowerCase()),mapping=new Map();
 const alloc=(id,star)=>{used.add(star.hip);mapping.set(id,star);saved.set(id,star.hip)};
 for(const id of ids){
   const s=byHip.get(fixed[id]||saved.get(id));
   if(s&&!used.has(s.hip))alloc(id,s)
 }
 const blocked=new Set([...saved.values(),...Object.values(fixed)]);
 const slots=stars.filter(s=>s.ly&&s.con&&!used.has(s.hip)&&!blocked.has(s.hip));
 slots.sort((a,b)=>(!!b.cn+!!b.en)-(!!a.cn+!!a.en)||a.mag-b.mag);
 const filled=Array.from(mapping.values(),s=>projectOriginal(s));
 for(const id of ids.slice().reverse())if(!mapping.has(id)){
    const seed=hash(id);
    let best=-Infinity,index=-1;
    // As a collection grows, distribute new projects without a quadratic search.
    if(filled.length>255&&slots.length)index=seed%Math.min(560,slots.length);
    else for(let j=0;j<Math.min(filled.length>120?20:64,slots.length);j++){
      const k=(seed%Math.min(300,slots.length)+j*7)%Math.min(700,slots.length),s=slots[k];
      const [x,y]=projectOriginal(s);
      let dist=.12;
      for(const [px,py] of filled)dist=Math.min(dist,(px-x)**2+(py-y)**2);
      const merit=Math.min(.25,Math.sqrt(dist))-.036*s.mag+(s.cn?.03:0)+(s.en?.04:0)-Math.max(0,Math.abs(x)-.39,Math.abs(y)-.20)*1.2;
      if(merit>best){best=merit;index=k}
    }
    const s=index>=0?slots.splice(index,1)[0]:used.size<stars.length?stars.find(n=>!used.has(n.hip)):null;
    if(s){alloc(id,s);filled.push(projectOriginal(s))}
    else{
      // Beyond the catalogue, use explicitly synthetic positions and no astronomical metadata.
      const k=hash('v5-'+id),vec=direction(seed%36000/100,Math.asin(k/2147483648-1)/rad);
      mapping.set(id,{vec,xyz:vec.map(x=>x*(.16+(seed%33)/100)),name:'自由星位',con:'',ly:0})
    }
 }
 try{localStorage.setItem(key,JSON.stringify(Object.fromEntries(saved)))}catch{}
 return mapping
}
export const homes={
 'xvshifu/xvsf':['琥珀环行星','#ffc171',1,.18,-.295],
 'xvshifu/myenv':['海洋行星','#65dffe',2,.25,.24],
 'xvshifu/guichu':['风暴巨行星','#b79cff',3,.12,-.18],
 'xvshifu/desktopfan':['冰封行星','#b3eaff',4,.085,.35]
};
export function bodyFor(n){
 const seed=hash(n.id),key=n.id.toLowerCase(),spin=.06+seed%13*.006;
 if(homes[key])return homes[key];
 if(n.self)return Object.values(homes)[seed%4];
 const tilt=(seed%126-63)/100;
 if(n.archived)return ['白矮星','#d8edff',0,.048,tilt];
 if(n.recent)return ['原恒星','#ffa874',0,.15,tilt];
 if(n.stars>=100000)return ['蓝巨星',seed%2?'#8badff':'#79d7ff',0,spin,tilt];
 if(n.stars>=30000)return ['金色恒星','#ffc269',0,spin,tilt];
 return ['恒星',n.spectrum,0,spin,tilt]
}
