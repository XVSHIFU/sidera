import {inspect} from './study.js';
// A small local reading guide. Classify the author's lead, never the install
// instructions or a list of dependencies. Hide fields with no supporting text.
const profiles=[
  [/\b(?:vector (?:search|database|store)|embedding database)\b|向量数据库/i,
   '向量检索工具','根据内容的相似程度查找相关数据。','要给搜索或问答系统接入相似度检索的开发者。'],
  [/\b(?:local.first|self.hosted|personal) (?:knowledge base|knowledge management)|知识库管理/i,
   '管理知识库的工具','把文档和资料整理到可以反复查阅的知识库中。','需要积累资料和反复查阅文档的个人或团队。'],
  [/\b(?:workflow automation|automate (?:your )?workflows|automation platform)\b|工作流自动化/i,
   '工作流自动化工具','将重复执行的操作串成可以多次运行的流程。','需要在多个工具之间反复处理同类任务的人。'],
  [/\b(?:screen recorder|screen recording (?:software|app|tool))\b|录屏工具/i,
   '屏幕录制工具','把屏幕上的操作过程录成视频。','制作演示、教程或问题复现视频的人。'],
  [/\b(?:text.to.speech|speech synthesis)\b|语音合成/i,
   '语音合成工具','把输入的文字转换成语音。','制作有声内容或开发语音应用的人。'],
  [/\b(?:speech.to.text|audio transcription|speech recognition)\b|语音转写/i,
   '语音转写工具','把语音内容整理成文字。','需要整理录音、字幕或会议内容的人。'],
  [/\b(?:diagramming|data visualization|visualization library|charting library)\b|数据可视化/i,
   '数据可视化工具','以图形展示数据之间的关系。','需要用图形解释数据的人。'],
  [/\b(?:API (?:testing|development) (?:tool|platform)|HTTP client)\b|接口调试工具/i,
   'HTTP 接口工具','向接口发送请求并查看响应。','需要接入或测试网络接口的开发者。'],
  [/\b(?:virtual whiteboard|infinite canvas|whiteboard app)\b|在线白板/i,
   '数字白板','在画布上组织图形和想法。','需要梳理思路、讲解流程或交流设计的人。'],
  [/\b(?:agentic|AI.powered|AI) search engine\b|智能搜索引擎/i,
   'AI 搜索工具','通过提问检索和整理相关信息。','需要围绕一个问题查找资料的人。'],
  [/\b(?:object storage|file synchroni[sz]ation|file sync tool)\b|文件同步工具/i,
   '管理文件的工具','','需要在多个环境中管理文件的人。'],
  [/\b(?:large language model|LLM) (?:inference|serving)|\b(?:serving|run) (?:large language models|LLMs) locally/i,
   '运行大语言模型的工具','加载语言模型并生成输出。','需要部署语言模型的开发者。'],
  [/\b(?:linux distribution|linux distro)\b/i,
   'Linux 发行版','把系统组件和常用软件组合成一套 Linux 环境。','想尝试不同 Linux 工作环境的人。'],
  [/curated (?:list|collection)|collection of (?:articles|projects|resources)|curates? open.source projects|精选.{1,12}(?:资源|清单)/i,
   '按主题整理的资源清单','可以从同一份目录查找项目和参考资料。','想比较同类项目、寻找入门资料的人。'],
  [/design vocabulary for (?:your )?coding agent|design skills? for/i,
   '给编程助手使用的界面设计指南','给助手更具体的设计要求，也可以用它检查已有界面。','用 AI 制作网页的设计师和开发者。'],
  [/workflows? for coding.agent|orchestrat\w* (?:your |multiple )?coding agents|runtime your coding agents/i,
   '管理多个编程助手的工具','把不同助手的开发任务放到一起管理。','需要同时安排多个编程任务的开发者。'],
  [/specification and documentation for agent skills/i,
   '关于智能体技能的规范文档','了解技能的文件结构和约定，让不同工具能读懂同一份技能。','编写技能或开发智能体工具的人。'],
  [/desktop shell for (?:the )?.{1,25}coding agent/i,
   '给编程助手用的桌面界面','通过桌面窗口使用编程助手。','想在桌面上操作编程助手的开发者。'],
  [/AI agent toolkit|agent development kit/i,
   '智能体开发工具包','用已有组件搭建自己的智能体。','需要在应用中接入 AI 的开发者。'],
  [/skill[s ]+for |agent skills?|plugin suite for|技能集合/i,
   '一套扩展工具能力的技能或插件','可以查看已有扩展如何组织和复用。','希望给现有工具增加功能的使用者和开发者。'],
  [/coding[- ]agents?\b|coding assistant|agentic coding|AI 编程助手|编程智能体/i,
   'AI 编程助手','可以把编程任务交给助手，在项目中配合它写代码。','希望用 AI 辅助开发的程序员。'],
  [/markdown (?:text )?editor|markdown\s*编辑器/i,
   'Markdown 编辑器','用纯文本编写带有标题、列表等格式的文档。','经常写技术文章、笔记或项目文档的人。'],
  [/note[- ]taking|note[- ]?book app|笔记(?:应用|软件|工具)/i,
   '用来记录和整理笔记的应用','把零散的想法和资料存放到一起，方便以后查阅。','需要长期积累个人笔记的人。'],
  [/\bcode editor\b|代码编辑器/i,
   '代码编辑器','可以在同一处阅读和修改源代码。','日常需要阅读、修改代码的开发者。'],
  [/\b(?:integrated development environment|IDE)\b|集成开发环境/i,
   '集成开发环境','在同一个工作区里编辑和管理项目代码。','希望把常用开发工具集中在一起的程序员。'],
  [/terminal emulator|cross.platform terminal|SSH workspace|终端模拟器/i,
   '终端工具','在终端里运行命令，管理命令行工作环境。','经常使用命令行的开发者和运维人员。'],
  [/web browser extension|(?:firefox|chrome|browser) (?:extension|add.on)|浏览器扩展/i,
   '浏览器扩展','通过扩展给浏览器添加功能。','想在浏览器中直接完成相关操作的人。'],
  [/virtual machines?|VM launcher|虚拟机管理/i,
   '虚拟机工具','在一台设备上运行另一个系统环境。','需要跨系统开发或测试的人。'],
  [/linux kernel|linux 内核/i,
   'Linux 内核源码','可以从源码了解 Linux 怎样管理进程、内存和设备。','学习操作系统或参与内核开发的人。'],
  [/system (?:information|info) (?:tool|utility)|neofetch.like/i,
   '系统信息查看工具','集中查看当前设备和操作系统的信息。','经常需要核对开发环境或设备配置的人。'],
  [/SRE agent/i,
   '辅助排查服务故障的 AI 工具','帮助分析线上服务的运行问题。','负责服务可靠性和日常运维的工程师。'],
  [/clipboard manager|text expander for/i,
   '提高日常输入效率的工具','减少重复的复制和输入操作。','经常需要复用文字片段的人。'],
  [/configuration.*zsh|managing your zsh/i,
   '管理 Zsh 配置的框架','把命令行的常用设置集中起来维护。','在终端中使用 Zsh 的人。'],
  [/system design interview|design large.scale systems|系统设计面试/i,
   '系统设计学习资料','学习如何设计大规模系统，也可以用来准备系统设计面试。','学习服务架构或准备技术面试的开发者。'],
  [/\bcurriculum\b|learn (?:coding|programming)|master programming|编程教程/i,
   '编程学习资料','按项目中的课程或练习学习编程。','想跟着案例动手学习的人。'],
  [/(?:database|storage) engine|(?:embedded|relational|SQL|vector) database|数据库引擎/i,
   '数据库引擎','为应用保存和查询数据。','需要选择数据存储方案的应用开发者。'],
  [/static site generator|静态网站生成器/i,
   '静态网站生成器','把内容文件转换成可以直接发布的网页。','维护博客、文档站或个人网站的人。'],
  [/web (?:framework|application framework)|framework for building web|web 开发框架/i,
   'Web 开发框架','为开发 Web 应用提供基础结构。','负责开发网站或网络服务的程序员。'],
  [/(?:generative |building |rendering )?(?:user interfaces?|UI) (?:framework|library)|library for (?:building |rendering )?user interfaces/i,
   '构建用户界面的开发工具','用代码描述界面，让应用把它呈现给用户。','编写应用界面和交互的开发者。'],
  [/reverse proxy|反向代理/i,
   '反向代理工具','将客户端的请求转交给后端服务。','需要管理服务入口的开发和运维人员。'],
  [/task (?:manager|management)|to.do list|待办事项/i,
   '任务管理工具','记录待办事项，跟踪任务进度。','需要安排和回顾日常任务的人。'],
  [/package manager|软件包管理/i,
   '软件包管理工具','管理项目或系统依赖的软件包。','需要维护开发环境的程序员。'],
  [/\b(?:LLM|AI) (?:agent )?(?:toolkit|SDK)|agent development kit|智能体开发框架/i,
   'AI 应用开发工具包','把模型或智能体能力接到自己的应用里。','正在开发 AI 应用的程序员。']
];
const features=[
  [/code editing|edit source code/i,'编辑代码'],
  [/code (?:editing, )?navigation|navigate (?:through |your )?(?:the )?(?:code|project)/i,'在代码间跳转'],
  [/lightweight debugging|built.in debugg(?:er|ing)|interactive debugging/i,'调试程序'],
  [/multi(?:ple|[- ])(?:device|platform) sync|syncs? files (?:between|across)/i,'在不同设备间同步文件'],
  [/syntax highlighting/i,'高亮显示代码语法'],
  [/real.time collaboration|collaborative editing/i,'多人实时协作编辑'],
  [/version history/i,'回看历史版本'],
  [/optical character recognition|extracts? text from images/i,'从图片中识别文字'],
  [/automatically transcribe|transcribes? audio/i,'把音频转成文字'],
  [/drag.and.drop/i,'通过拖放操作'],
  [/runs? (?:entirely )?(?:in (?:your |the )?browser|client.side)/i,'直接在浏览器中运行'],
  [/streaming responses|stream tokens/i,'逐步显示模型输出'],
  [/semantic search/i,'按语义查找相关内容'],
  [/real.time monitoring/i,'实时监控运行状态'],
  [/interactive (?:demos?|examples?)/i,'运行交互式示例'],
  [/convert(?:s|ing)? (?:images|image files)/i,'转换图片格式'],
  [/automatic backups?|automated backups?/i,'自动备份数据'],
  [/understands? (?:your |the )?(?:codebase|code base)|explores? (?:your |the )?codebase/i,'理解项目代码'],
  [/edits? (?:your )?files|modif(?:y|ies) files/i,'修改文件'],
  [/(?:runs?|executes?) (?:shell |terminal )?commands/i,'执行命令'],
  [/search(?:es)? the web|web search/i,'搜索网页'],
  [/manages? long.running tasks/i,'管理耗时任务'],
  [/sync capabilities|sync(?:s)? (?:across|between|your)|multi.device sync/i,'在设备间同步内容'],
  [/end.to.end encrypt/i,'对数据进行端到端加密'],
  [/full.text search/i,'全文搜索'],
  [/real.time preview|live preview/i,'实时预览'],
  [/works? offline|offline.first|offline support/i,'离线使用'],
  [/self.host(?:ed|ing|able)/i,'在自己的服务器上部署'],
  [/export (?:to |as )?PDF/i,'导出 PDF'],
  [/local.first|stored locally/i,'在本地保存数据']
];
const zh=s=>/[\u3400-\u9fff]/.test(s)&&!/[ぁ-ヿ]/.test(s);
const end=s=>/[。！？….!?]$/.test(s)?s:s+'。';
function concise(s){
  const text=s.replace(/^[•·:：\s-]+/,'').trim();
  if(text.length<130)return end(text);
  const cut=text.slice(0,129).match(/^(.{18,}[。！？])/)?.[1];
  return cut||text.slice(0,115).replace(/[、，。]$/,'')+'…';
}
function candidate(s){
  return !/^(?:简体中文|中文|English|日本語|安装|下载|目录|欢迎|注意|赞助|鸣谢|许可|版权|文档链接|截图|快速开始|license|install|documentation|copyright|this project is archived|see |please |welcome |learn more|getting started|quick start|available for|build from)/i.test(s)&&
    !/^(?:[\p{Emoji_Presentation}\s]{0,10})(?:update|news|公告|通知|声明|警告|最新|版本记录)/iu.test(s)&&
    !/^[^a-z\u3400-\u9fff]*v?\d+\.\d+/i.test(s)&&!/(?:\|| \u00b7 ).*(?:\|| \u00b7 )/.test(s);
}
export function overview(n,sections=[],curated=''){
  const {positive,proof,context}=inspect(n,sections);
  const lead=positive.filter(p=>p.section>=0&&candidate(p.text)).map(p=>p.text);
  const desc=(n.desc||'').trim();
  const src=positive.map(p=>p.text).filter(candidate);
  const subject=positive.filter(p=>p.lead||p.product||/intro|what is|overview|about|简介|介绍|概述/i.test(p.title))
    .map(p=>p.text).filter(line=>!/\b(?:isn.t|not a|doesn.t|do not|no longer|alternative to|inspired by|unlike)\b/i.test(line)&&candidate(line));
  const profile=subject.map(line=>profiles.find(([re])=>re.test(line))).find(Boolean);
  const chinese=src.flatMap(s=>s.split(/(?<=[。！？])\s*/)).filter(s=>zh(s)&&candidate(s)&&(s.match(/[\u3400-\u9fff]/g)||[]).length>=7);
  const first=chinese.find(s=>!s.endsWith('…')&&!/^(?:适合|面向|适用于)/.test(s))||chinese[0]||'';
  const english=([...lead,desc].find(s=>!zh(s)&&candidate(s)&&s.length>=26&&/[a-z]{3} [a-z]{2}/i.test(s))||'').slice(0,430);
  const info=src.slice(0,14).filter(line=>!/\b(?:not|no|never|without|cannot|unsupported|planned|coming soon|doesn.t|won.t)\b/i.test(line)).join(' ');
  const conversion=info.match(/\bconvert(?:s|ing)? (Markdown|HTML|JPE?G|PNG|WebP|SVG|CSV|JSON|YAML|PDF|DOCX|XML|text)(?: files?)? (?:to|into) (Markdown|HTML|JPE?G|PNG|WebP|SVG|CSV|JSON|YAML|PDF|DOCX|XML|text)\b/i);
  const terminal=/\b(?:terminal|TUI|CLI)\b/i.test(info);
  const coding=profile?.[1]==='AI 编程助手';
  const actions=features.filter(([match])=>match.test(info)).map(([,value])=>value);
  let what='',use='',who='',fallback=false;
  if(curated){
    const [line,...rest]=curated.split(/(?<=。)/);
    what=line;use=rest.join('');
  }
  if(!what&&first)what=concise(first);
  if(!what&&conversion){
    what=n.name+' 是一款'+(terminal?'命令行':'文件')+'转换工具。';
    use='把 '+conversion[1]+' 转换为 '+conversion[2]+'。';
  }
  if(!what&&profile){
    const tool=profile[1];
    let prefix=/^(?:一|按主题)/.test(tool)?'':/资料|指南|源码/.test(tool)?'一份':'一款';
    if(coding&&terminal)prefix='一款能在终端里运行的';
    const title=english.match(/^([a-z0-9][a-z0-9+ ._-]{1,48}) is /i)?.[1];
    const normalize=v=>v.replace(/[-_.\s]+/g,'').toLowerCase();
    const name=title&&normalize(title)===normalize(n.name)?title:n.name;
    what=name+' 是'+prefix+(/^[A-Za-z]/.test(tool)?' ':'')+tool+'。';
  }
  if(!what){
    fallback=true;
    const tags=(n.topics||[]).slice(0,3);
    what=desc||english||(tags.length?'项目主题包括 '+tags.join('、')+'。':'作者暂未提供可摘录的项目简介。');
  }
  const purpose=chinese.find(s=>s!==first&&!/^(?:适合|面向|适用于)/.test(s)&&/可以|帮助|用于|支持|提供|方便|通过|解决|允许/.test(s)&&!s.startsWith(first.slice(0,8)));
  const audience=chinese.find(s=>s!==first&&/^(?:适合|面向|为.{2,16}设计|适用于)/.test(s));
  if(!use&&purpose&&purpose!==audience)use=concise(purpose);
  if(!use&&actions.length){
    use='可以'+actions.slice(0,4).join('、')+'。';
    if(coding&&actions.includes('理解项目代码')&&actions.includes('修改文件')&&actions.includes('执行命令')){
      use='它能读懂项目代码，直接修改文件、执行命令'+(actions.includes('搜索网页')?'，也能搜索网页':'')+'。';
    }
  }
  if(!use&&profile&&!curated)use=profile[2];
  if(!use&&!curated){
    const exact=proof.find(p=>p.features&&!p.caveat&&p.text!==what&&p.text!==english&&p.text!==desc);
    if(exact){
      const sentence=exact.text.split(/(?<=[.!?])\s+/).find(s=>s.length<210&&s.length>=21);
      if(sentence)use=sentence;
    }
  }
  who=audience?concise(audience):profile?.[3]||'';
  if(!audience&&coding&&terminal){
    who=/\b(?:CI|continuous integration)\b/i.test(info)?
      '在终端写代码，或想把编程任务接入持续集成（CI）流程的开发者。':
      '习惯在终端里阅读和修改代码的开发者。';
  }
  const audienceWords=[
    [/designers?/,'设计师'],[/students?/,'学生'],[/researchers?/,'研究人员'],[/(?:developers?|programmers?)/,'开发者'],
    [/teachers?|educators?/,'教师'],[/writers?|authors?/,'写作者'],[/data scientists?/,'数据科学家'],[/beginners?/,'初学者']
  ];
  const stated=info.match(/\b(?:built|designed|intended|ideal|created|made) for ([^.!?;]{3,85})/i)?.[1]?.toLowerCase();
  const direct=stated?audienceWords.filter(([re])=>re.test(stated)).map(([,name])=>name):[];
  if(!audience&&direct.length)who=direct.join('、')+'。';
  if(english&&what===english)fallback=true;
  return {what,use,who,english,fallback,proof,context,inferred:!!who&&!audience&&!direct.length};

}

// Translation stays on this device. A language pack is only downloaded on a click.
const pair={sourceLanguage:'en',targetLanguage:'zh'};
export async function translatorStatus(){
  try{return await globalThis.Translator?.availability(pair)||'unavailable'}
  catch{return 'unavailable'}
}
export async function translateLead(english,signal,progress){
  const translator=await globalThis.Translator.create({...pair,signal,monitor(m){
    m.addEventListener('downloadprogress',e=>progress(Math.round(e.loaded*100)));
  }});
  try{
    if(signal.aborted)throw signal.reason;
    return await translator.translate(english,{signal});
  }finally{translator.destroy()}
}
