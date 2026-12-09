import type {Territorio} from './types'

const panamaOeste = {
 'Arraiján': ['Arraiján', 'Burunga', 'Cerro Silvestre', 'Juan Demóstenes Arosemena', 'Nuevo Emperador', 'Santa Clara', 'Veracruz', 'Vista Alegre'],
 'Capira': ['Capira', 'Caimito', 'Campana', 'Cermeño', 'Cirí de los Sotos', 'Cirí Grande', 'El Cacao', 'La Trinidad', 'Las Ollas Arriba', 'Lídice', 'Santa Rosa', 'Villa Carmen', 'Villa Rosario'],
 'Chame': ['Chame', 'Bejuco', 'Buenos Aires', 'Cabuya', 'Chicá', 'El Líbano', 'Las Lajas', 'Nueva Gorgona', 'Punta Chame', 'Sajalices', 'Sorá'],
 'La Chorrera': ['Amador', 'Arosemena', 'Barrio Balboa', 'Barrio Colón', 'El Arado', 'El Coco', 'Feuillet', 'Guadalupe', 'Herrera', 'Hurtado', 'Iturralde', 'La Represa', 'Los Díaz', 'Mendoza', 'Obaldía', 'Playa Leona', 'Puerto Caimito', 'Santa Rita'],
 'San Carlos': ['San Carlos', 'El Espino', 'El Higo', 'Guayabito', 'La Ermita', 'La Laguna', 'Las Uvas', 'Los Llanitos', 'San José'],
}

export const SIN_DETALLE_TERRITORIAL = 'Sin especificar'
const clave = (nombre: string) => nombre.trim().normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/\s+\(cabecera\)$/, '')

export function basePanamaOesteFaltante(catalogo: Territorio[]): Omit<Territorio, 'id'>[] {
 const faltantes: Omit<Territorio, 'id'>[] = []
 for (const [distrito, corregimientos] of Object.entries(panamaOeste)) {
  const delDistrito = catalogo.filter(t => clave(t.distrito) === clave(distrito))
  for (const corregimiento of corregimientos) {
   if (delDistrito.some(t => clave(t.corregimiento) === clave(corregimiento))) continue
   faltantes.push({
    distrito: delDistrito.find(t => t.activo !== false)?.distrito ?? distrito,
    corregimiento,
    comunidad: SIN_DETALLE_TERRITORIAL,
    lugar_poblado: SIN_DETALLE_TERRITORIAL,
   })
  }
 }
 return faltantes
}

export async function idTerritorioBase({distrito,corregimiento}: Pick<Territorio, 'distrito'|'corregimiento'>){
 // Stable IDs let two coordinators load the same catalogue without creating duplicate rows.
 const nombre=new TextEncoder().encode(JSON.stringify(['biorural.panama-oeste',clave(distrito),clave(corregimiento)]))
 const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',nombre)).slice(0,16)
 bytes[6]=(bytes[6]!&0x0f)|0x80
 bytes[8]=(bytes[8]!&0x3f)|0x80
 const hex=Array.from(bytes,n=>n.toString(16).padStart(2,'0')).join('')
 return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-')
}
