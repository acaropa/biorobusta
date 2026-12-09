-- Ejecutar en el SQL Editor de Supabase después de crear catalogos_territorio.
-- Las filas base solo indican distrito y corregimiento.
begin;

lock table public.catalogos_territorio in share row exclusive mode;

with base(id, distrito, corregimiento) as (
  values
    ('3bab9eff-7ef3-8f58-9089-e0f37a2fda7a'::uuid, 'Arraiján', 'Arraiján'),
    ('9f94cd26-2afd-8dc1-a69e-8de4a32f7073'::uuid, 'Arraiján', 'Burunga'),
    ('fa76488a-bddf-886e-a689-05ebab4f9b55'::uuid, 'Arraiján', 'Cerro Silvestre'),
    ('55b39d7b-091d-8c68-8da4-df5d37343f7e'::uuid, 'Arraiján', 'Juan Demóstenes Arosemena'),
    ('57151cc9-9596-8f4e-8272-605deb208da0'::uuid, 'Arraiján', 'Nuevo Emperador'),
    ('af4e5223-8eea-8c85-b994-0ffe4f33bdfe'::uuid, 'Arraiján', 'Santa Clara'),
    ('255b3539-4658-8201-93c6-b2edbda351ab'::uuid, 'Arraiján', 'Veracruz'),
    ('93fcf304-63b7-814b-b626-1c266eeb077e'::uuid, 'Arraiján', 'Vista Alegre'),
    ('c944dc81-f0fd-872d-85fd-af9e4d09e126'::uuid, 'Capira', 'Capira'),
    ('12b3b0e7-f464-82ed-8507-f928e5a22805'::uuid, 'Capira', 'Caimito'),
    ('820bb979-6ff0-879e-bb3c-e32625d28fa7'::uuid, 'Capira', 'Campana'),
    ('efa7ad0e-6b7b-8e7b-bbd1-2e248c7a08f3'::uuid, 'Capira', 'Cermeño'),
    ('7156cef4-8d5e-8ac5-8be1-474b3b9c1745'::uuid, 'Capira', 'Cirí de los Sotos'),
    ('3c18038c-4e59-85a4-aa5f-a8b25f166c42'::uuid, 'Capira', 'Cirí Grande'),
    ('4b8a07e6-7827-88d2-84c0-f7bc6c6a57b2'::uuid, 'Capira', 'El Cacao'),
    ('c1fabbf6-bed5-89ff-8204-efd5b6c9f4dd'::uuid, 'Capira', 'La Trinidad'),
    ('c85ab47b-09fc-83bc-8c81-84130273b280'::uuid, 'Capira', 'Las Ollas Arriba'),
    ('3d564df3-f9f9-8d90-827a-cf20e080c839'::uuid, 'Capira', 'Lídice'),
    ('9b5c3ca9-9946-860c-ae2a-3272bbe4fc39'::uuid, 'Capira', 'Santa Rosa'),
    ('208ab70e-615b-8b40-9043-72e13a805bbe'::uuid, 'Capira', 'Villa Carmen'),
    ('4c34f1ac-b176-8109-afe5-4f892fe09e96'::uuid, 'Capira', 'Villa Rosario'),
    ('7b5ccf2d-d606-8dea-b6d2-0488693a451f'::uuid, 'Chame', 'Chame'),
    ('62877b11-3d8e-8db5-a44b-7865c37264f7'::uuid, 'Chame', 'Bejuco'),
    ('b88883c8-9d87-8745-892d-ff021c14b93e'::uuid, 'Chame', 'Buenos Aires'),
    ('becfa430-b504-8300-b084-80844e61b468'::uuid, 'Chame', 'Cabuya'),
    ('f616573a-67cc-84b2-a286-3a509de7344e'::uuid, 'Chame', 'Chicá'),
    ('c118abf7-4ce8-8b6f-9479-b7ae0dcd3b5d'::uuid, 'Chame', 'El Líbano'),
    ('96b13a1f-7678-82bf-b3ff-60b30d023435'::uuid, 'Chame', 'Las Lajas'),
    ('94521ae4-1089-8295-a5af-14834a954478'::uuid, 'Chame', 'Nueva Gorgona'),
    ('4469af02-22fe-899f-aeed-64c72a292c10'::uuid, 'Chame', 'Punta Chame'),
    ('a771341f-9f74-86f2-b52e-b90f23babec7'::uuid, 'Chame', 'Sajalices'),
    ('cdff2346-b820-878d-a5e1-9fb694937014'::uuid, 'Chame', 'Sorá'),
    ('1cc7f101-d13c-8fc0-a761-9def5c6797a9'::uuid, 'La Chorrera', 'Amador'),
    ('40b090b5-c264-8a1f-b5c0-ff5955731a56'::uuid, 'La Chorrera', 'Arosemena'),
    ('17bc6523-f4e6-8031-9f6b-9ee445eddeb5'::uuid, 'La Chorrera', 'Barrio Balboa'),
    ('6f844505-12d7-89e3-a398-02c93ed1d708'::uuid, 'La Chorrera', 'Barrio Colón'),
    ('e69fb6a8-40e5-82d4-9f92-a1d5dbd215bb'::uuid, 'La Chorrera', 'El Arado'),
    ('0c1c7f4e-58cb-8692-b5b1-502d230c4630'::uuid, 'La Chorrera', 'El Coco'),
    ('cdce8a40-f9af-81c1-bbfb-c5cd8303fc50'::uuid, 'La Chorrera', 'Feuillet'),
    ('565fedc8-bad7-82b1-8e23-77e0dc677711'::uuid, 'La Chorrera', 'Guadalupe'),
    ('dd7183fe-6404-83dc-967e-edf66cda25d2'::uuid, 'La Chorrera', 'Herrera'),
    ('a45e8a7b-324b-8bc3-b2cd-59902cc46e6b'::uuid, 'La Chorrera', 'Hurtado'),
    ('68f840dc-4a96-8087-b9a0-f5e6f8d5f75b'::uuid, 'La Chorrera', 'Iturralde'),
    ('80b8bc30-ea19-8e70-b6fc-f4b3850c097d'::uuid, 'La Chorrera', 'La Represa'),
    ('09f362c7-95de-82d4-a8e7-1f0edf38d303'::uuid, 'La Chorrera', 'Los Díaz'),
    ('cb59513f-20a1-82ea-9e90-a7bd9e80b61b'::uuid, 'La Chorrera', 'Mendoza'),
    ('26dd1c61-4d86-82db-9d69-d54fe551a930'::uuid, 'La Chorrera', 'Obaldía'),
    ('03477ba8-3331-8f00-adc5-d66e3a92c074'::uuid, 'La Chorrera', 'Playa Leona'),
    ('82a680ba-27ce-8e9b-be40-f4cacba9f8fa'::uuid, 'La Chorrera', 'Puerto Caimito'),
    ('2cdff707-b7fb-86bb-97da-bf85868540dd'::uuid, 'La Chorrera', 'Santa Rita'),
    ('13a21076-bddf-82fe-8bc2-61e8a923e48b'::uuid, 'San Carlos', 'San Carlos'),
    ('9e35a1ef-2837-8e34-9c0a-4aee40f9e0ab'::uuid, 'San Carlos', 'El Espino'),
    ('8c4e6b3e-8cd6-8897-bdf2-dfec5fcfa15a'::uuid, 'San Carlos', 'El Higo'),
    ('d58f6aa0-307b-837e-9fdc-0b6f12e07aae'::uuid, 'San Carlos', 'Guayabito'),
    ('fc2f0495-9e20-8190-8689-142526989a4e'::uuid, 'San Carlos', 'La Ermita'),
    ('e411c451-bdf5-8bce-976d-0769a393db68'::uuid, 'San Carlos', 'La Laguna'),
    ('5116a9cb-1567-8d50-b2b8-2530fba9f8ec'::uuid, 'San Carlos', 'Las Uvas'),
    ('b31bda5d-087c-849d-bbdc-b1c7093f5b67'::uuid, 'San Carlos', 'Los Llanitos'),
    ('9a1ce442-0356-88c8-a58c-7bd0c990099e'::uuid, 'San Carlos', 'San José')
),
existentes as (
  select id, distrito, activo,
         translate(lower(btrim(distrito)), 'áéíóúüñ', 'aeiouun') as distrito_clave,
         regexp_replace(translate(lower(btrim(corregimiento)), 'áéíóúüñ', 'aeiouun'),
                        '[[:space:]]+[(]cabecera[)]$', '') as corregimiento_clave
  from public.catalogos_territorio
),
claves as (
  select base.*,
         translate(lower(distrito), 'áéíóúüñ', 'aeiouun') as distrito_clave,
         translate(lower(corregimiento), 'áéíóúüñ', 'aeiouun') as corregimiento_clave
  from base
)
insert into public.catalogos_territorio (id, distrito, corregimiento, comunidad, lugar_poblado)
select b.id,
       coalesce(
         (select t.distrito from existentes t
          where t.distrito_clave = b.distrito_clave and t.activo is distinct from false
          order by t.id limit 1),
         b.distrito
       ),
       b.corregimiento, 'Sin especificar', 'Sin especificar'
from claves b
where not exists (
  select 1 from existentes t
  where t.distrito_clave = b.distrito_clave and t.corregimiento_clave = b.corregimiento_clave
)
on conflict (id) do nothing;

commit;
