import {openDB,type DBSchema} from 'idb'
import {db} from './supabaseClient'
import {basePanamaOesteFaltante,idTerritorioBase} from './territorios'
import {type Bitacora,type DatosProyecto,type Equivalencia,type Eslabon,type Evaluacion,type Expediente,type Parcela,type Productor,type ResumenPublico,type Rol,type Territorio} from './types'

interface Evidence{parcelaId:string;eslabon:Eslabon;observacion:string;foto:Blob;extension:string}
type Task={id:string;uid:string;created:number;error?:string;blocked?:boolean;data:({kind:'survey';value:Expediente;productorEnviado?:Productor}|{kind:'chain';value:Evidence})}
interface FieldDB extends DBSchema{
 queue:{key:string;value:Task;indexes:{uid:string}}
 cache:{key:string;value:DatosProyecto}
 roles:{key:string;value:Rol}
}
const field=()=>openDB<FieldDB>('biorural-campo-v1',1,{upgrade(d){d.createObjectStore('queue',{keyPath:'id'}).createIndex('uid','uid');d.createObjectStore('cache');d.createObjectStore('roles')}})
const report=()=>window.dispatchEvent(new Event('biorural-sync'))
const errorText=(e:unknown)=>typeof e==='object'&&e&&'message' in e?String(e.message):'No se pudo conectar.'
const code=(e:unknown)=>typeof e==='object'&&e&&'code' in e?String(e.code):''
const blocked=(e:unknown)=>['40001','23502','23505','23514','23503','42501','22023','P0001'].includes(code(e))
const failure=(message:string,c='40001')=>Object.assign(new Error(message),{code:c})
export const rechazoSuperficieCafe=(error?:string)=>error?.includes('parcelas_biorural_superficie_total_cafe_ha_check')??false
export const mensajeSuperficieCafe='Supabase rechazó la superficie total de café. Revisa las hectáreas de café y de finca en la copia local y vuelve a guardar.'
export async function getQueue(uid:string){return (await (await field()).getAllFromIndex('queue','uid',uid)).sort((a,b)=>a.created-b.created)}
export async function getCached(uid:string){return (await field()).get('cache',uid)}
export async function getCachedRole(uid:string){return (await field()).get('roles',uid)}
export async function removePending(uid:string,id:string){
 const local=await field(),current=await local.get('queue',id);if(current?.uid===uid){await local.delete('queue',id);report()}
}
export async function getRole(uid:string){
 const result=await db().from('proyecto_usuarios').select('rol').eq('user_id',uid).eq('activo',true).maybeSingle()
 if(result.error)throw result.error;
 const role=result.data?.rol;if(role==='tecnico'||role==='coordinador'){await (await field()).put('roles',role,uid);return role}
 await (await field()).delete('roles',uid);return null
}
async function all<T>(name:string){
 const rows:T[]=[];
 for(let offset=0;;offset+=500){
  const r=await db().from(name).select('*').order('id').range(offset,offset+499)
  if(r.error)throw r.error;rows.push(...r.data as T[]);if(r.data.length<500)return rows
 }
}
export async function cargarPanamaOeste(){
 const faltantes=basePanamaOesteFaltante(await all<Territorio>('catalogos_territorio'))
 if(!faltantes.length)return false
 const rows=await Promise.all(faltantes.map(async t=>({...t,id:await idTerritorioBase(t)})))
 const r=await db().from('catalogos_territorio').upsert(rows,{onConflict:'id',ignoreDuplicates:true})
 if(r.error)throw r.error
 return true
}
export async function fetchData(uid:string){
 const [productores,parcelas,evaluaciones,territorios,equivalencias,bitacora]=await Promise.all([
 all<Productor>('productores'),all<Parcela>('parcelas_biorural'),all<Evaluacion>('evaluaciones_parcela'),
 all<Territorio>('catalogos_territorio'),all<Equivalencia>('catalogos_equivalencias'),all<Bitacora>('bitacora_cadena_valor')])
 const target=Number(import.meta.env.VITE_META_HECTAREAS)
 const result:DatosProyecto={productores,parcelas,evaluaciones,territorios,equivalencias,bitacora,meta:target>0?target:parcelas.length}
 await (await field()).put('cache',result,uid);return result
}
export async function fetchPublic(){
 const r=await db().rpc('resumen_publico');if(r.error)throw r.error;return r.data as ResumenPublico
}
export async function queueSurvey(uid:string,entry:Expediente){
 const local=await field()
 const id=uid+':survey:'+entry.evaluacion.id,previous=await local.get('queue',id)
 const survey=previous?.data.kind==='survey'?previous.data:undefined
 const productorEnviado=survey&&rechazoSuperficieCafe(previous?.error)?survey.value.productor:survey?.productorEnviado
 await local.put('queue',{id,uid,created:previous?.created??Date.now(),data:structuredClone({
  kind:'survey',value:{...entry,actualizarMaestro:entry.actualizarMaestro||!!survey?.value.actualizarMaestro},productorEnviado,
 })})
 report()
}
export async function queueEvidence(uid:string,value:Evidence){
 if(!['image/jpeg','image/png','image/webp'].includes(value.foto.type)||value.foto.size>5*1024*1024||value.foto.size===0)throw Error('Usa una foto JPG, PNG o WebP de hasta 5 MB.')
 const id=crypto.randomUUID()
 await (await field()).put('queue',{id,uid,created:Date.now(),data:{kind:'chain',value}})
 report()
}
function strip<T extends object>(value:T,...keys:string[]):Record<string,unknown>{
 return Object.fromEntries(Object.entries(value).filter(([key])=>!keys.includes(key)))
}
function normalized(v:unknown):unknown{
 if(Array.isArray(v))return v.map(normalized)
 if(v!==null&&typeof v==='object')return Object.fromEntries(Object.entries(v).sort(([a],[b])=>a.localeCompare(b)).map(([k,value])=>[k,normalized(value)]))
 return v
}
const equal=(a:unknown,b:unknown)=>JSON.stringify(normalized(a))===JSON.stringify(normalized(b))
const masterPayload=(value:Productor|Parcela)=>strip(value,'id','created_at','updated_at','plantas_productivas_total','eslabon_actual')
const matchesPayload=(row:Record<string,unknown>,payload:Record<string,unknown>)=>Object.keys(payload).every(k=>equal(row[k],payload[k]))
async function writeMaster(table:string,value:Productor|Parcela,alreadySent?:Productor){
 const payload=masterPayload(value)
 const found=await db().from(table).select('*').eq('id',value.id).maybeSingle()
 if(found.error)throw found.error
 if(!found.data){
  const create=await db().from(table).insert({id:value.id,...payload})
  if(create.error)throw create.error;return
 }
 if(matchesPayload(found.data,payload))return
 // A rejected parcel can leave the producer written. Only reuse that revision if its fields still match what we sent.
 const matchesPrior=alreadySent?.id===value.id&&matchesPayload(found.data,masterPayload(alreadySent))
 const version=matchesPrior?found.data.updated_at:value.updated_at
 if(!version||found.data.updated_at!==version)throw failure('El expediente cambió en otro dispositivo. Abre la versión actual y revisa las diferencias.')
 const update=await db().from(table).update(payload).eq('id',value.id).eq('updated_at',version).select('id')
 if(update.error)throw update.error
 if(!update.data.length)throw failure('Otro usuario actualizó el expediente mientras se guardaba.')
}
async function pushTask(task:Task){
 if(task.data.kind==='survey'){
  const {productor,parcela,evaluacion,actualizarMaestro}=task.data.value
  if(actualizarMaestro){await writeMaster('productores',productor,task.data.productorEnviado);await writeMaster('parcelas_biorural',parcela)}
  const payload=strip(evaluacion,'id','revision','updated_at','actualizado_por','factor_a_quintales','created_at','solicitud_hash','cosecha_normalizada_qq')
  const r=await db().rpc('guardar_evaluacion',{p_id:evaluacion.id,p_revision:evaluacion.revision,p_evaluacion:payload})
  if(r.error)throw r.error
 }else{
  const x=task.data.value,path=task.uid+'/'+task.id+'.'+x.extension
  const prior=await db().from('bitacora_cadena_valor').select('id').eq('id',task.id).maybeSingle()
  if(prior.error)throw prior.error;if(prior.data)return
  const upload=await db().storage.from('biorural-evidencias').upload(path,x.foto,{contentType:x.foto.type,upsert:false})
  if(upload.error&&String(upload.error.statusCode)!=='409'&&!/already exists|duplicate/i.test(upload.error.message))throw upload.error
  const r=await db().from('bitacora_cadena_valor').insert({id:task.id,parcela_id:x.parcelaId,eslabon_nuevo:x.eslabon,evidencia_url:path,observacion:x.observacion})
  if(r.error)throw r.error
 }
}
let running:Promise<void>|null=null,requested=false
export async function sync(uid:string){
 if(!navigator.onLine)return;
 requested=true;
 if(running)return running
 const task=async()=>{
  do{
   requested=false
   const local=await field();
   const session=await db().auth.getSession();
   if(session.error||session.data.session?.user.id!==uid)return;
   for(const item of await getQueue(uid)){
    if(item.blocked)continue
    try{
     await pushTask(item)
     const current=await local.get('queue',item.id)
     if(current?.created===item.created&&equal(current.data,item.data))await local.delete('queue',item.id)
    }catch(e){
     const current=await local.get('queue',item.id)
     if(current?.created===item.created&&equal(current.data,item.data))await local.put('queue',{...item,error:errorText(e),blocked:blocked(e)})
     if(!blocked(e))break
    }
   }
  }while(requested&&navigator.onLine)
 }
 running=(async()=>{if(navigator.locks)await navigator.locks.request('biorural-sync:'+uid,task);else await task()})().finally(()=>{running=null;report()})
 return running
}
export function mergePending(base:DatosProyecto,items:Awaited<ReturnType<typeof getQueue>>):DatosProyecto{
 const merge=<T extends {id:string}>(list:T[],row:T)=>[...list.filter(r=>r.id!==row.id),row]
 return items.reduce((d,item)=>{
  if(item.data.kind!=='survey'||item.blocked)return d
  const x=item.data.value
  const official=d.evaluaciones.find(row=>row.id===x.evaluacion.id&&row.estado_validacion==='validado')
  if(official)return d
  return {...d,productores:merge(d.productores,x.productor),parcelas:merge(d.parcelas,x.parcela),evaluaciones:merge(d.evaluaciones,{...x.evaluacion,estado_validacion:'borrador'})}
 },base)
}
