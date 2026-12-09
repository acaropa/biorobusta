import 'fake-indexeddb/auto'
import {test,expect,vi} from 'vitest'
import type {Territorio} from './types'
const constraint='parcelas_biorural_superficie_total_cafe_ha_check'
const fixture=vi.hoisted(()=>({
 user:'owner',online:true,result:{error:null as null|{code:string;message:string}},calls:[] as string[],
 rows:new Map<string,Record<string,unknown>>(),territorios:[] as Territorio[],
}))
vi.mock('./supabaseClient',()=>({db:()=>({
 auth:{getSession:async()=>({data:{session:{user:{id:fixture.user}}},error:null})},
 rpc:async(_name:string,p:{p_id:string})=>{fixture.calls.push(p.p_id);return fixture.result},
 from:(table:string)=>({
  select:()=>({
   eq:(_key:string,id:string)=>({maybeSingle:async()=>({data:fixture.rows.get(id)??null,error:null})}),
   order:()=>({range:async()=>({data:fixture.territorios,error:null})}),
  }),
  insert:async(row:Record<string,unknown>&{id:string})=>{
   if(table==='parcelas_biorural'&&Number(row.superficie_total_cafe_ha)>Number(row.superficie_total_finca_ha)){
    return {error:{code:'23514',message:constraint}}
   }
   fixture.rows.set(row.id,{...row,updated_at:'v1'})
   return {error:null}
  },
  update:(row:Record<string,unknown>)=>({
   eq:(_idKey:string,id:string)=>({eq:(_versionKey:string,version:string)=>({select:async()=>{
    if(fixture.rows.get(id)?.updated_at!==version)return {data:[],error:null}
    fixture.rows.set(id,{id,...row,updated_at:'v2'})
    return {data:[{id}],error:null}
   }})}),
  }),
  upsert:async(rows:Territorio[])=>{
   fixture.territorios.push(...rows.filter(row=>!fixture.territorios.some(t=>t.id===row.id)))
   return {error:null}
  },
 }),
})}))
vi.stubGlobal('window',new EventTarget())
vi.stubGlobal('navigator',{get onLine(){return fixture.online}})
import {cargarPanamaOeste,getQueue,queueSurvey,sync,removePending} from './syncService'
import {nuevo} from './validation'
test('desconectado conserva borrador, otro usuario no lo envía y la reconexión lo vacía una vez',async()=>{
 const record=nuevo();record.actualizarMaestro=false
 fixture.online=false;await queueSurvey('owner',record);await sync('owner')
 expect((await getQueue('owner')).length).toBe(1);expect(await getQueue('other')).toHaveLength(0);expect(fixture.calls).toHaveLength(0)
 fixture.online=true;fixture.user='other';await sync('owner');expect(fixture.calls).toHaveLength(0)
 fixture.user='owner';await sync('owner');await sync('owner')
 expect(fixture.calls).toEqual([record.evaluacion.id]);expect(await getQueue('owner')).toHaveLength(0)
})
test('un conflicto queda visible en la cola sin sobrescribir la evaluación remota',async()=>{
 const record=nuevo();record.actualizarMaestro=false
 await queueSurvey('owner',record)
 fixture.result={error:{code:'40001',message:'Revisión anterior'}}
 await sync('owner')
 const items=await getQueue('owner');expect(items[0]).toMatchObject({blocked:true,error:'Revisión anterior'})
 await removePending('owner',items[0]!.id);expect(await getQueue('owner')).toHaveLength(0)
})

test.each([false,true])('reintenta una parcela rechazada y conserva cambios remotos (edición remota: %s)',async(edited)=>{
 fixture.result={error:null}
 const record=nuevo()
 record.parcela.superficie_total_finca_ha=2
 record.parcela.superficie_total_cafe_ha=3
 await queueSurvey('owner',record)
 await sync('owner')
 expect((await getQueue('owner'))[0]).toMatchObject({blocked:true,error:constraint})
 const producer=fixture.rows.get(record.productor.id)!
 if(edited)fixture.rows.set(record.productor.id,{...producer,nombre_completo:'Cambio remoto',updated_at:'ajeno'})

 record.productor.territorio_id='nuevo-territorio'
 record.parcela.superficie_total_cafe_ha=1.5
 await queueSurvey('owner',record)
 await sync('owner')
 if(edited){
  expect(fixture.rows.get(record.productor.id)).toMatchObject({nombre_completo:'Cambio remoto',territorio_id:null})
  expect((await getQueue('owner'))[0]).toMatchObject({blocked:true,error:expect.stringContaining('otro dispositivo')})
  expect(fixture.rows.has(record.parcela.id)).toBe(false)
  await removePending('owner',(await getQueue('owner'))[0]!.id)
 }else{
  expect(fixture.rows.get(record.productor.id)?.territorio_id).toBe('nuevo-territorio')
  expect(fixture.rows.get(record.parcela.id)?.superficie_total_cafe_ha).toBe(1.5)
  expect(fixture.calls).toContain(record.evaluacion.id)
  expect(await getQueue('owner')).toHaveLength(0)
 }
})

test('carga los cinco distritos, reconoce el catálogo existente y tolera cargas simultáneas',async()=>{
 const existente={id:'local',distrito:'Arraijan',corregimiento:'Arraiján (cabecera)',comunidad:'Comunidad local',lugar_poblado:'Lugar local'}
 fixture.territorios=[existente]
 await Promise.all([cargarPanamaOeste(),cargarPanamaOeste()])
 expect(fixture.territorios).toHaveLength(59)
 expect(new Set(fixture.territorios.map(t=>t.distrito))).toEqual(new Set(['Arraijan','Capira','Chame','La Chorrera','San Carlos']))
 expect(fixture.territorios).toContainEqual(existente)
 expect(fixture.territorios).toContainEqual(expect.objectContaining({distrito:'Capira',corregimiento:'El Cacao',comunidad:'Sin especificar',lugar_poblado:'Sin especificar'}))
 expect(await cargarPanamaOeste()).toBe(false)
})
