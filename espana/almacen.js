/* Memoria de Mundi España, aparte de la de Mundi: todo se guarda en este dispositivo (IndexedDB). Nada se envía a internet.
   No cambies el nombre de la base, del almacén ni de las claves: los datos ya guardados dependen de ellos.
   Claves: "marca/<lugar>" → {e,t} · "viaje/<id>" → {n,d,h,l,x} · "fecha/<lugar>" → "2019" o "2019-06" · "ajustes" → {...} */
const promesa=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const base=new Promise((ok,no)=>{
  const r=indexedDB.open('mundi-espana',1);
  r.onupgradeneeded=()=>r.result.createObjectStore('datos');
  r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);
});
base.catch(()=>{});
navigator.storage?.persist?.().catch(()=>{});

export async function leerTodo(){
  const s=(await base).transaction('datos').objectStore('datos');
  const[k,v]=await Promise.all([promesa(s.getAllKeys()),promesa(s.getAll())]);
  return k.map((x,i)=>[x,v[i]]);
}
/* cambios: [[clave, valor]]; un valor undefined borra. Se da por guardado cuando termina la transacción */
export async function guardar(cambios){
  const t=(await base).transaction('datos','readwrite'),s=t.objectStore('datos');
  return new Promise((ok,no)=>{
    t.oncomplete=()=>ok();t.onabort=t.onerror=()=>no(t.error);
    for(const[k,v]of cambios)v===undefined?s.delete(k):s.put(v,k);
  });
}
