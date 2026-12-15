/* Single-document IDB transactions keep answer + settlement + schedule atomic. */
(function(global){
 'use strict';
 var db=null,cache=null,durable=null,chain=Promise.resolve(),active=false;
 var NAME=(global.GK_STORAGE_NAMESPACE || 'gkEnAiSystem')+'.records.v2',POINTER=(global.GK_STORAGE_NAMESPACE || 'gkEnAiSystem')+'.storage.v2';
 function open(){return new Promise(function(resolve,reject){
   var r=global.indexedDB.open(NAME,1);
   r.onupgradeneeded=function(){r.result.createObjectStore('state');};
   r.onsuccess=function(){db=r.result;db.onversionchange=function(){db.close();active=false;};resolve();};
   r.onerror=function(){reject(r.error);};r.onblocked=function(){reject(Error('数据库被其他页面占用'));};
 });}
 function read(key){return new Promise(function(resolve,reject){var tx=db.transaction('state','readonly'),r=tx.objectStore('state').get(key);r.onsuccess=function(){resolve(r.result);};r.onerror=function(){reject(r.error);};});}
 function write(values){return new Promise(function(resolve,reject){var tx=db.transaction('state','readwrite');var store=tx.objectStore('state');Object.keys(values).forEach(function(k){store.put(values[k],k);});tx.oncomplete=function(){resolve();};tx.onerror=function(){reject(tx.error || Error('数据库写入失败'));};tx.onabort=function(){reject(tx.error || Error('数据库事务已中止'));};});}
 async function initialize(legacyKey){
   if(!global.indexedDB)return {active:false,reason:'此环境不支持 IndexedDB，继续使用原存储'};
   try {
     await open();
     var current=await read('current');
     // IndexedDB is authoritative. A missing localStorage marker must never
     // restore an older browser snapshot over newer learning records.
     if(current){cache=current;durable=current;active=true;return {active:true,raw:cache};}
     var raw=null;
     try{raw=global.localStorage.getItem(legacyKey);}catch(e){}
     if(raw){var parsed=JSON.parse(raw);if(!parsed || !parsed.settings)throw Error('旧数据结构不正确，保留原值');
       // Keep the exact legacy snapshot; pointer switches only after read-back verification.
       await write({'legacy-backup':raw,'current':raw});
       if(await read('current')!==raw || await read('legacy-backup')!==raw)throw Error('迁移读回校验失败');
       cache=raw;durable=raw;
     } else {cache=null;durable=null;}
     try{global.localStorage.setItem(POINTER,'verified');}catch(e){}
     active=true;
     return {active:true,raw:cache};
   } catch(e){active=false;return {active:false,error:'数据库迁移未完成，原存储保持可用：'+e.message};}
 }
 function save(raw){
   cache=raw;
   // Preserve ordering even after a failed previous write; a later explicit save retries the full state.
   chain=chain.catch(function(){}).then(function(){return new Promise(function(resolve,reject){
     var tx=db.transaction('state','readwrite'),store=tx.objectStore('state'),r=store.get('current'),conflict=false;
     r.onsuccess=function(){
       if((r.result || null)!==durable){conflict=true;tx.abort();return;}
       store.put(raw,'current');
     };
     tx.oncomplete=function(){durable=raw;resolve();};
     tx.onabort=function(){reject(conflict?Error('其他页面已更新记录，请先导出待保存数据，再刷新并合并'):tx.error || Error('数据库事务已中止'));};
     tx.onerror=function(){reject(tx.error || Error('数据库写入失败'));};
   });});
   return chain;
 }
 global.StorageDB={initialize:initialize,save:save,flush:function(){return chain;},
   legacyBackup:function(){return db?read('legacy-backup'):Promise.resolve(null);},
   active:function(){return active;},raw:function(){return cache;}};
})(window);
