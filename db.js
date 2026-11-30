(function(){
const NAME="timeline-companion-db",STORE="conversations";
function open(){return new Promise((ok,no)=>{const r=indexedDB.open(NAME,1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains(STORE))r.result.createObjectStore(STORE,{keyPath:"id"});};r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});}
window.TimelineDB={
async all(){const d=await open();return new Promise((ok,no)=>{const r=d.transaction(STORE).objectStore(STORE).getAll();r.onsuccess=()=>{d.close();ok(r.result||[])};r.onerror=()=>{d.close();no(r.error)}})},
async putMany(items){const d=await open();return new Promise((ok,no)=>{const tx=d.transaction(STORE,"readwrite"),s=tx.objectStore(STORE);items.forEach(x=>s.put(x));tx.oncomplete=()=>{d.close();ok(items.length)};tx.onerror=()=>{d.close();no(tx.error)}})},
async put(item){return this.putMany([item])}
};})();