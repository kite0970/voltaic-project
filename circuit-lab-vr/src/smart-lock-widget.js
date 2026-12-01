import {lockModules} from './smart-lock-config.js';
import {shelfBanks,widgetPageSize} from './shelves.js';
const category={power:'power',board:'smartLock',rfid:'smartLock',keypad:'smartLock',lcd:'smartLock',servo:'drive',led:'light',resistor:'passive',buzzer:'light'};
export const lockWidgetBanks=shelfBanks.map(bank=>({...bank,items:lockModules.filter(m=>category[m.kind]===bank.id).map(m=>({id:'lock-'+m.id,moduleId:m.id,label:m.name,kind:m.kind,supported:true}))})).filter(b=>b.items.length);
export function nextLockWidgetLocation(data){
 const next=lockModules.find(m=>!data.modules.some(n=>n.id===m.id));if(!next)return null;
 const bank=lockWidgetBanks.find(b=>b.items.some(a=>a.moduleId===next.id)),index=bank.items.findIndex(a=>a.moduleId===next.id);
 return{assetId:'lock-'+next.id,moduleId:next.id,bankId:bank.id,page:Math.floor(index/widgetPageSize),label:`오른쪽 부품 위젯 · ${bank.title} · ${next.name}`};
}
