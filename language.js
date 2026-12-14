import {spectrum} from './orbits.js';
// Public GitHub Pages runs without a server. Only observed primary languages are grouped.
export function languageGroups(rows){
  const totals=new Map();
  for(const row of rows){
    const lang=row[3]||'未标注语言';totals.set(lang,(totals.get(lang)||0)+1)
  }
  const languages=[...totals.keys()].sort((a,b)=>totals.get(b)-totals.get(a)||a.localeCompare(b,'en'));
  const ids=new Map(languages.map((name,i)=>[name,i+7]));
  for(const row of rows)row[4]=[ids.get(row[3]||'未标注语言')];
  return {extra:languages.map(name=>({name,color:name==='未标注语言'?'#c8d8f3':spectrum(name)})),byLanguage:true}
}
