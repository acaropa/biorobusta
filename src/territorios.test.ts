import {PGlite} from '@electric-sql/pglite'
import {expect,test} from 'vitest'
import seed from '../supabase/panama-oeste.sql?raw'

test('la carga SQL agrega Panamá Oeste sin duplicar ni modificar ubicaciones existentes',async()=>{
 const pg=new PGlite()
 try{
  await pg.exec(`create table public.catalogos_territorio (
   id uuid primary key, distrito text not null, corregimiento text not null,
   comunidad text not null, lugar_poblado text not null, activo boolean default true,
   unique(distrito,corregimiento,comunidad,lugar_poblado)
  );
  insert into public.catalogos_territorio values (
   '2d48dad8-c5d1-4c9a-aca7-0d5e9ff83d47', 'Arraijan', 'Arraiján (cabecera)',
   'Comunidad local', 'Lugar local', true
  );`)
  await pg.exec(seed)
  await pg.exec(seed)
  const counts=await pg.query('select distrito, count(*)::int as total from public.catalogos_territorio group by distrito order by distrito')
  expect(counts.rows).toEqual([
   {distrito:'Arraijan',total:8},{distrito:'Capira',total:13},{distrito:'Chame',total:11},
   {distrito:'La Chorrera',total:18},{distrito:'San Carlos',total:9},
  ])
  const existing=await pg.query("select comunidad, lugar_poblado from public.catalogos_territorio where corregimiento = 'Arraiján (cabecera)'")
  expect(existing.rows).toEqual([{comunidad:'Comunidad local',lugar_poblado:'Lugar local'}])
 }finally{
  await pg.close()
 }
},15000)
