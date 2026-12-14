import {documentFor} from './github.js?v=8';
import {extract} from './excerpt.js?v=8';

export const lifetime=7*24*60*60*1000;
const capacity=250, memory=new Map();
const usable=e=>e?.stamp>0&&Array.isArray(e.sections)&&e.sections.length&&
  e.sections.every(s=>Array.isArray(s.lines)&&s.lines.every(l=>typeof l==='string'));
export function fresh(entry,pushed,now=Date.now()){
  return !!usable(entry)&&now>=entry.stamp&&now-entry.stamp<lifetime&&(!pushed||entry.pushed===pushed);
}
let opening;
function database(){
  if(!opening)opening=new Promise(resolve=>{
    const request=indexedDB.open('sidera-reader',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('documents').createIndex('stamp','stamp');
    request.onsuccess=()=>{
      const db=request.result;
      db.onversionchange=()=>{db.close();opening=null};
      resolve(db);
    };
    request.onerror=request.onblocked=()=>resolve(null);
  }).catch(()=>null);
  return opening;
}
function remember(id,entry){
  memory.delete(id);
  memory.set(id,entry);
  if(memory.size>50)memory.delete(memory.keys().next().value);
}
export async function storeDoc(id,entry){
  if(!usable(entry))return;
  const key=id.toLowerCase();
  remember(key,entry);
  const db=await database();
  if(db)try{
    await new Promise((resolve,reject)=>{
      const tx=db.transaction('documents','readwrite'),table=tx.objectStore('documents');
      tx.oncomplete=resolve;
      tx.onerror=tx.onabort=reject;
      table.put(entry,key);
      const count=table.count();
      count.onsuccess=()=>{
        let extra=count.result-capacity;
        if(extra<=0)return;
        const cursor=table.index('stamp').openCursor();
        cursor.onsuccess=()=>{
          const row=cursor.result;
          if(row&&extra>0){extra--;row.delete();row.continue()}
        };
      };
    });
    return;
  }catch{}
  // Keep the tab usable in restricted storage contexts, including private browsing.
  try{sessionStorage.setItem('sidera:readme:'+key,JSON.stringify(entry))}catch{}
}
export async function savedDoc(id){
  const key=id.toLowerCase();
  if(memory.has(key))return memory.get(key);
  const db=await database();
  let entry;
  if(db)try{
    entry=await new Promise((resolve,reject)=>{
      const request=db.transaction('documents').objectStore('documents').get(key);
      request.onsuccess=()=>resolve(request.result);
      request.onerror=reject;
    });
  }catch{}
  // Accept a successful, older session copy on upgrade. It needs a version check.
  try{
    const legacy=JSON.parse(sessionStorage.getItem('sidera:readme:'+id)||sessionStorage.getItem('sidera:readme:'+key));
    if(usable(legacy)&&(!usable(entry)||legacy.stamp>entry.stamp)){
      entry=legacy;
      if(db)await storeDoc(id,entry);
    }
  }catch{}
  if(usable(entry)){remember(key,entry);return entry}
}
// Two separate decisions: whether to show a copy, and whether to refresh it.
// A timeout, an empty document or a 404 must never erase a readable copy.
export async function readProject(n,{signal,force=false,online=globalThis.navigator?.onLine!==false,onChange,now=Date.now}){
  const {pushed='',branch=''}=n.meta||{};
  const previous=await savedDoc(n.id);
  const emit=(state,entry=previous,message='')=>{
    if(!signal.aborted)onChange({state,entry,message});
  };
  if(signal.aborted)return;
  if(!online)return emit('offline');
  if(!force&&fresh(previous,pushed,now()))return emit('cached');
  emit(previous&&pushed&&previous.pushed!==pushed?'changed':'loading');
  try{
    const doc=await documentFor(n.id,signal,{branch,force:force||!!previous});
    if(signal.aborted)return;
    if(!doc)return emit('missing');
    const sections=extract(doc.raw);
    if(!sections.length)return emit('empty');
    const entry={stamp:now(),pushed,sections,source:doc.source};
    emit('ready',entry);
    if(previous&&!signal.aborted)n.onCompare?.(previous,entry);
    await storeDoc(n.id,entry);
  }catch(error){
    emit('error',previous,error.message);
  }
}
