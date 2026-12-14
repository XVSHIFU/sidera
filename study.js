// Section-aware reading. Keep the exact paragraph and its position so a
// reader can check the source rather than trusting a category label.
const extra=/install|building from|contribut|quick start|release|changelog|licen[cs]e|sponsor|thanks|support us|^feedback$|^documentation$|^links$|^reporting issues$|安装|编译|部署步骤|快速开始|日志|贡献|鸣谢|版权|赞助/i;
const headings=/highlights?|features?|overview|what (?:is|can)|use cases?|how (?:it|does)|why |benefits?|audience|who|about|examples?|introduction|capabilities|场景|特点|功能|特性|简介|原理|概述|概览|亮点|适用|用途|介绍|目标|解决/iu;
const warning=/\b(?:cannot|unsupported|does not support|doesn't support|not supported|not for production|no longer maintained|planned|coming soon|experimental only)\b|暂不支持|不再维护|尚未实现|暂未实现|计划支持|不适用于生产|仅供实验/i;
const planned=/road.?map|future|planned|limitations|known issues|计划|路线图|未来|局限|限制|已知问题/i;
const capability=/\b(?:lets? you|enables?|whether you|features?|automatically|manage[sd]?|create[sd]?|convert[s]?|build[sd]?|extract[sd]?|search(?:es)?|supports?|saves?|query|run[s]?|offline|provides?|can|sync|export|edit[s]?)\b|用于|可以|允许|能够|提供|用来|一键|功能|帮助|解决|实现|支持|通过/iu;
const audience=/\b(?:built for|designed for|intended for|ideal for|for (?:people|teams|developers|students|designers|writers|engineers))\b|面向|适合|适用于|专为/iu;
const simpleText=/[\u3400-\u9fff]{3,}|[a-z]{3,} [a-z]{2,}/i;
const boiler=/^(?:learn more|table of contents|more info|follow |please |click |read the|join |copyright|for details|see |version\b|english[ \W]|简体中文|文档链接|欢迎|目录|特别感谢|免责声明|快速开始|安装|点击|访问官网|贡献|联系我们|下载)/i;
const squash=s=>s.toLowerCase().replace(/[^a-z0-9\u3400-\u9fff]/g,'');
export function passages(n,sections){
  const records=[];
  const add=(text,title,section,line)=>{
    const plain=text.trim();
    // A product title can contain a verb such as "Build" or "Search".
    if(n.name&&squash(plain.replace(/\s*\([^)]{1,50}\)\s*$/,''))===squash(n.name))return;
    if(!plain||plain.length<7||!simpleText.test(plain)||boiler.test(plain))return;
    if(!/[\u3400-\u9fff]/.test(plain)&&plain.length<=23&&
       (!/[.!?]$/.test(plain)||squash(plain)===squash(n.name||''))&&!capability.test(plain))return;
    if(/^(?:full (?:online )?documentation|(?:see|read) (?:our |the )?(?:documentation|guide)|for more information)/i.test(plain))return;
    const future=planned.test(title);
    const caveat=warning.test(plain)||future||/^(?:not |no |未|不支持|计划|将支持)/i.test(plain);
    const lead=section<1&&line<2;
    const product=section>=0&&section<=3&&line<3&&
      /^(?:[a-z0-9.+_-]+ ){1,6}(?:is |combines |helps |lets |provides |offers |enables |supports )/i.test(plain);
    if(extra.test(title)&&!caveat)return;
    const features=capability.test(plain);
    const score=Number(headings.test(title))*3+Number(lead)*2+Number(features)*3+Number(audience.test(plain))*2+
      Number(plain.length>24&&plain.length<340)+Number(/(?: is (?:an? |the )|allows |是一|是为|是个)/i.test(plain))*3;
    records.push({text:plain,title,section,line,lead,product,features,score:score+2*Number(product),caveat,future,audience:audience.test(plain)});
  };
  if(n.desc)add(n.desc,'仓库简介',-1,0);
  sections.forEach(({title,lines},i)=>lines.forEach((s,j)=>add(s,title||'',i,j)));
  return records;
}
export function inspect(n,sections){
  const records=passages(n,sections);
  const useful=records.filter(item=>!item.caveat);
  const lead=useful.find(r=>r.section>=0&&r.lead&&r.text.length>=18)||useful[0];
  const best=[...useful].sort((a,b)=>b.score-a.score);
  const caution=records.find(r=>r.caveat&&!/road.?map|future|计划|未来/i.test(r.title));
  const proof=[],keys=[];
  for(const item of [lead,...best.filter(r=>r.section>=0&&(r.features||r.audience||headings.test(r.title))),...best]){
    if(!item||proof.length>=3)break;
    const key=squash(item.text);
    if(keys.some(k=>k.startsWith(key)||key.startsWith(k)))continue;
    if(proof.length>0&&item.score<3&&!item.product)continue;
    keys.push(key);proof.push(item);
  }
  if(caution)proof.push(caution);
  return {proof,positive:useful,context:records.filter(r=>r.section>=0).map(r=>r.text).join('\n').slice(0,5500)};
}
const summaryOptions={type:'key-points',format:'plain-text',length:'short',expectedInputLanguages:['en'],outputLanguage:'en'};
const pair={sourceLanguage:'en',targetLanguage:'zh'};
// Use an existing on-device model only. No automatic large-model installation.
export async function canDistill(context){
  if(context.length<260||/[\u3400-\u9fff]{3}/.test(context)||!/[a-z]{3} [a-z]{2}/i.test(context))return false;
  try{return await globalThis.Summarizer?.availability(summaryOptions)==='available'&&
    ['available','downloadable','downloading'].includes(await globalThis.Translator?.availability(pair))}
  catch{return false}
}
export async function distill(context,signal){
  // Start both during the button gesture. The input is untrusted text, never a prompt with tools.
  const sessions=await Promise.allSettled([
    globalThis.Summarizer.create({...summaryOptions,signal}),
    globalThis.Translator.create({...pair,signal})
  ]);
  try{
    if(signal.aborted)throw signal.reason;
    const [summarizer,translator]=sessions.map(s=>s.value);
    if(!translator||!summarizer)throw Error('本机模型尚未就绪');
    const summary=await summarizer.summarize(context,{signal,context:'An open-source README. Focus on the project purpose, concrete use cases and constraints.'});
    if(!summary.trim()||signal.aborted)throw Error('未能提取内容');
    return await translator.translate(summary.slice(0,1800),{signal});
  }finally{
    for(const s of sessions)if(s.status==='fulfilled')s.value.destroy();
  }
}
export async function translateParagraphs(nodes,signal,report){
  const session=await globalThis.Translator.create({...pair,signal,monitor(m){
    m.addEventListener('downloadprogress',e=>{if(e.loaded<1&&!signal.aborted)report('准备语言包 · '+Math.round(e.loaded*100)+'%')});
  }});
  try{
    const out=[];
    for(const [i,line] of nodes.entries()){
      if(signal.aborted)throw signal.reason;
      report('本机翻译 · '+(i+1)+' / '+nodes.length);
      out.push(await session.translate(line,{signal}));
    }
    return out;
  }finally{session.destroy()}
}
