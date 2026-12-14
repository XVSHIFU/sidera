import {groups} from './atlas.js';
import {languageGroups} from './language.js';

export function activate(state){
  groups.splice(7,Infinity,...(state.extra||[]));
}
export function mergeLists(rows){
  return languageGroups(rows);
}
export async function getLists(){
  return null;
}
