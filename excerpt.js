// Select plain text from the author’s introduction and a few relevant sections.
// Deliberately no HTML renderer, URL opening, badge fetching or remote translation.
const mdLink=/\[([^\]\n]{1,350})\]\((?:[^()\n]|\([^()\n]{1,300}\)){1,1100}\)/g;
const clean=s=>s
 .replace(/!\[[^\]]{0,250}\]\([^)\n]{0,1200}\)/g,'')
 .replace(mdLink,'$1').replace(/\[([^\]]{1,200})\]\[[^\]]{0,120}\]/g,'$1')
 .replace(/^\s*\[[^\]]+\]:\s*\S+.*/,'')
 .replace(/<\/?[a-z!][^>]{0,800}>/gi,' ')
 .replace(/https?:\/\/[^\s)]+/gi,'')
 .replace(/(\*\*|__|~~|\x60+)/g,'')
 .replace(/(^|\s)\*([^*\n]+)\*(?=\s|$)/g,'$1$2')
 .replace(/^\s*(?:[-+*>]|\d+[.)])\s+/,'')
 .replace(/&(?:nbsp|ensp|emsp);/g,' ').replace(/&amp;/g,'&')
 .replace(/[\s·|／•—–-]+$/,'').replace(/\s+/g,' ').trim();
const skip=/^(?:[^a-z0-9\u3400-\u9fff]*)(?:donate|sponsors?|contents?|table of contents|contributors?|license|badges?|links|star history|changelog|acknowledg|contributing|screenshots?|quick links|中文文档|目录|赞助|致谢|贡献|更新记录|许可证|友情链接|项目截图|免责声明)/i;
const priority=/features?|highlights?|what is|capabilities|introduction|how it works|overview|about|why|功能|介绍|特色|简介|特性|亮点|可以|概览|用途|原理|场景/i;
export function extract(raw){
  const sections=[{title:'',lines:[]}];
  let fence='',current=sections[0];
  const source=raw.slice(0,80000).replace(/^\uFEFF/,'').replace(/^---\r?\n[\s\S]{0,3500}?\r?\n---\r?\n/,'')
    .replace(/<!--[\s\S]*?(?:-->|$)/g,'').replace(/<(?:script|style|svg|picture|iframe)\b[^>]*>[\s\S]*?<\/(?:script|style|svg|picture|iframe)>/ig,'')
    .replace(/<h([1-6])[^>]*>/ig,'\n## ').replace(/<\/h[1-6]>|<\/p>|<br\s*\/?>/ig,'\n');
  for(const row of source.split(/\r?\n/)){
    const s=row.slice(0,1800).trim();
    if(!s)continue;
    if(/^(\x60{3}|~~~)/.test(s)){if(!fence)fence=s[0];else if(s[0]===fence)fence='';continue}
    if(fence||/^(?:\||={2,}$|-{2,}$|\[!|[!*]?\[.*\]\(.*\)\s*$)/.test(s))continue;
    if(/^#{1,6}\s+/.test(s)){
      const title=clean(s.replace(/^#+\s*/,'')).slice(0,72);
      if(!title)continue;
      current={title,lines:[]};sections.push(current);continue;
    }
    if(current.lines.length>=10||/^ {4}\S/.test(row)||/\bshields\.io|img\.shields|^\s*[\x60$]/i.test(s))continue;
    const line=clean(s);
    if(!line||/[:：]$/.test(line)||line.length<6||/^[^a-z0-9\u3400-\u9fff]{0,50}$/i.test(line)||line.split(/[|·]/).length>3||/^(?:npm |yarn |git |# |pip |sudo |docker |<|[!/{}])/i.test(line))continue;
    if(line.length<19&&!/[\u3400-\u9fff]/.test(line)&&!/^[-*] /.test(s))continue;
    const text=line.length<=350?line:line.slice(0,345).trim()+'…';
    if(!current.lines.includes(text))current.lines.push(text);
  }
  const found=sections.filter(x=>x.lines.length&&!skip.test(x.title));
  if(!found.length)return [];
  const rest=found.slice(1).sort((a,b)=>Number(priority.test(b.title))-Number(priority.test(a.title)));
  return [found[0],...rest.slice(0,3)].map((x,i)=>({title:x.title,lines:x.lines.slice(0,i===0?3:5)}));
}
