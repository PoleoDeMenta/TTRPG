import json,csv,os,re,shutil,sys
from pathlib import Path
from urllib.parse import quote

ROOT=Path(__file__).resolve().parent
CSV=ROOT/'CSV'; OUT=ROOT/'SALIDA'; BACK=ROOT/'COPIAS_SEGURIDAD'
CSV.mkdir(exist_ok=True); OUT.mkdir(exist_ok=True); BACK.mkdir(exist_ok=True)
DB=json.loads((ROOT/'db.json').read_text(encoding='utf-8')) if (ROOT/'db.json').exists() else None

# CSV human-facing schemas; nested structures use JSON in one cell, explained in guide.
SCHEMAS={
'Clases.csv':('classes',['ID','Clase','Nivel','Rama','Viene de','PS','ATQ','DEF','MAG','RES','D.ATQ','D.DEF','D.MAG','D.RES','Fase','Pasiva','Familias de armas','Armaduras permitidas'],['id','name','lvl','rama','frm','hp','atq','def','mag','res','dA','dD','dM','dR','phase','passive','weapons','armors']),
'Habilidades.csv':('skills',['ID','Habilidad','Clase','Rama','Nivel','Elemento','Tipo','Objetivo','Recarga','Cargada','D.A/D.M','D.D/D.R','Alcance','Notas'],['id','name','cls','rama','lvl','elem','tipo','obj','cd','charged','dax','ddx','alc','note']),
'Equipamiento.csv':('items',
 ['ID','Nombre','Tipo','Clases permitidas','Nivel mínimo',
  'Mod. ATQ','Mod. DEF','Mod. MAG','Mod. RES',
  'Mod. D.ATQ','Mod. D.DEF','Mod. D.MAG','Mod. D.RES',
  'Mod. fase','Mod. Crítico','Elemento','Notas'],
 ['id','name','slot','allowedClasses','minLevel',
  'atq','def','mag','res','dA','dD','dM','dR',
  'phaseMod','critical','element','note']),
'Estados.csv':('states',['ID','Estado','Descripción'],['id','name','note']),
'Configuracion.csv':('config',['ID','Valor JSON','Descripción'],['id','value','description']),
'Familias.csv':('familias',['Familia','Máximo','Rango de XP'],['id','max','xpRango']),
'Enemigos.csv':('enemigos',['Familia','Variante','Rango','Fase','PS','ATQ','DEF','MAG','RES','D.ATQ','D.DEF','D.MAG','D.RES','Débil','Resiste','Absorbe','Inmune','Nº mínimo','Nº máximo'],['familia','nombre','rango','fase','ps','atq','def','mag','res','dA','dD','dM','dR','debil','resiste','absorbe','inmune','nMin','nMax']),
'Jefes.csv':('jefes',['Familia','Variante','Rango','Fase','PS','ATQ','DEF','MAG','RES','D.ATQ','D.DEF','D.MAG','D.RES','Débil','Resiste','Absorbe','Inmune'],['familia','nombre','rango','fase','ps','atq','def','mag','res','dA','dD','dM','dR','debil','resiste','absorbe','inmune']),
'Ataques enemigos.csv':('ataques_enemigos',['Familia','d10','Ataque','Tipo','Objetivo y movimiento','Alcance','Dados base','Extra R1','Extra R2','Extra R3','Extra R4','Efecto'],['familia','d10','ataque','tipo','objetivo','alcance','dados','extra0','extra1','extra2','extra3','efecto']),
'Ataques jefes.csv':('ataques_jefes',['Familia','d10','Ataque','Tipo','Objetivo y movimiento','Alcance','Dados base','Extra R1','Extra R2','Extra R3','Extra R4','Efecto'],['familia','d10','ataque','tipo','objetivo','alcance','dados','extra0','extra1','extra2','extra3','efecto']),
'Terrenos.csv':('terrenos',['ID','Terreno','Tipo de encuentro','Familias y rangos (JSON)'],['id','nombre','encuentro','familias']),
'Misiones.csv':(
    'misiones',
    ['ID','Registro','ID misión','Nº nodo','Nombre nodo',
     'Misión','Tipo','Disponible en','Tipo secundaria',
     'ID encuentro','Objeto','Descripción','Objetivo',
     'Disponible desde','Límite','Etapas','Al interactuar','Desbloquea',
     'Introducción','Objetos iniciales','Encuentro final','Texto final','Combate','Lugar','XP'],
    ['id','registro','idMision','nodo','nombreNodo',
     'nombre','tipo','disponibleEn','tipoSecundaria',
     'idEncuentro','objeto','descripcion','objetivo',
     'disponibleDesde','limite','etapas','alInteractuar','desbloquea',
     'introduccion','objetosIniciales','encuentroFinal','textoFinal','combate','lugar','xp']
),
'Encuentros de misión.csv':(
    'encuentros_mision',
    ['ID misión','ID encuentro','Nombre del encuentro','Nota',
     'Familia enemiga','Rango','Cantidad',
     'Rango 2 desde','Rango 3 desde','Rango 4 desde'],
    ['mision','id','nombre','nota','familia','rango','n',
     'rango2Desde','rango3Desde','rango4Desde']
),
'Mapas.csv':(
    'mapas',
    ['ID misión','Nombre del mapa','Archivo'],
    ['mision','nombre','archivo']
)}

def val(v):
 if v is None:return ''
 if isinstance(v,(dict,list)):return json.dumps(v,ensure_ascii=False,separators=(',',':'))
 return str(v)

def write_csv(filename,rows,keys,headers):
 with (CSV/filename).open('w',encoding='utf-8-sig',newline='') as f:
  w=csv.writer(f);w.writerow(headers)
  for o in rows:w.writerow([val(o.get(k)) for k in keys])

def seed():
 if not DB: return
 for fn,(key,heads,keys) in SCHEMAS.items():
  if (CSV/fn).exists(): continue
  if key=='config': rows=[{'id':k,'value':v,'description':''} for k,v in DB['config'].items()]
  elif key=='classes':
   rows=[dict(x,phase={1:'Muy rápida',2:'Rápida',3:'Normal',4:'Lenta'}.get(x.get('phase'),x.get('phase'))) for x in DB['classes']]
  elif key=='items':
   rows=[dict(x,slot={'arma':'Arma','armadura':'Armadura','accesorio':'Accesorio','gema':'Gema','invocacion':'Invocación'}.get(x.get('slot'),x.get('slot'))) for x in DB['items']]
   for row in rows:
    if isinstance(row.get('critical'),list):
     row['critical']=';'.join(str(v) for v in row['critical'])
  elif key=='jefes': rows=[x for x in DB['enemigos'] if next((f.get('xpRango') for f in DB['familias'] if f['id']==x['familia']),None) is not None]
  elif key=='enemigos': rows=[x for x in DB['enemigos'] if next((f.get('xpRango') for f in DB['familias'] if f['id']==x['familia']),None) is None]
  elif key=='ataques_jefes': rows=[x for x in DB['mazos'] if next((f.get('xpRango') for f in DB['familias'] if f['id']==x['familia']),None) is not None]
  elif key=='ataques_enemigos': rows=[x for x in DB['mazos'] if next((f.get('xpRango') for f in DB['familias'] if f['id']==x['familia']),None) is None]
  else: rows=DB.get(key,[])
  if key in ('enemigos','jefes'):
   for row in rows:
    if row.get('ps') is None:
     row['ps']='null'
     for field in ['fase','atq','def','mag','res','dA','dD','dM','dR','debil','resiste','absorbe','inmune']:
      row[field]='null'
  # flatten attack extra[] into four friendly columns
  if key.startswith('ataques_'):
   converted=[]
   for original in rows:
    o=dict(original); ex=o.pop('extra',[0,0,0,0]); o.update({f'extra{i}':ex[i] for i in range(4)}); converted.append(o)
   rows=converted
  write_csv(fn,rows,keys,heads)

def parse_cell(s,kind):
 s=s.strip()
 if s=='null': return None
 if s=='': return '' if kind=='str' else None
 if kind=='json': return json.loads(s)
 if kind=='str': return s
 if kind=='bool': return s.lower() in ('1','true','sí','si','yes')
 if kind=='num':
  try:return int(s)
  except ValueError:return float(s)
 return s

def load_table(fn):
 with (CSV/fn).open(encoding='utf-8-sig',newline='') as f:
  # Detectar automáticamente si el CSV usa comas o punto y coma.
  primera_linea=f.readline()
  delimitador=';' if primera_linea.count(';')>primera_linea.count(',') else ','
  f.seek(0)
  r=csv.DictReader(f,delimiter=delimitador)
  return list(r)

def rows(fn,key,keys,types=None):
 data=load_table(fn);out=[]
 for n,row in enumerate(data,2):
  if not any((v or '').strip() for v in row.values()):continue
  o={}
  for h,k in zip(SCHEMAS[fn][1],keys):
   raw=(row.get(h) or '').strip(); typ=(types or {}).get(k,'str')
   v=parse_cell(raw,typ)
   if v is not None or raw.lower()=='null':o[k]=v
  if fn in ('Enemigos.csv','Jefes.csv') and o.get('ps') is None and 'nombre' in o:
   o={k:v for k,v in o.items() if k in ('familia','nombre','rango','ps')}
  out.append(o)
 return out

def js(v):return json.dumps(v,ensure_ascii=False,indent=2)

def emit(name,props):
 s='// Generado automáticamente por ACTUALIZAR_DATOS.bat. No editar a mano.\nwindow.DB = window.DB || {};\n'
 for p,v in props.items():s+=f'DB.{p} = {js(v)};\n\n'
 (OUT/name).write_text(s,encoding='utf-8')

def convert():
 required=list(SCHEMAS)
 missing=[x for x in required if not (CSV/x).exists()]
 if missing: raise ValueError('Faltan CSV: '+', '.join(missing))

 # Build and validate every table before writing any output.
 types={}
 for k in ['lvl','hp','atq','def','mag','res','dA','dD','dM','dR','phaseMod','cd','alc','rango','ps','max','xpRango','alcance','encuentro','limite','disponibleDesde','nodo','extra0','extra1','extra2','extra3','cantidad','n','nMin','nMax','xp','rango2Desde','rango3Desde','rango4Desde']:
  types[k]='num'

 types.update({'dax':'str','ddx':'str','charged':'bool','familias':'json','value':'json'})
 types['phaseMod'] = 'num'

 classes=rows('Clases.csv','classes',SCHEMAS['Clases.csv'][2],types)

 def lista_valores(valor):
  return [v.strip().casefold() for v in str(valor or '').split(';') if v.strip()]

 for c in classes:
  c['weapons']=lista_valores(c.get('weapons'))
  c['armors']=lista_valores(c.get('armors'))

 phase_map={'Muy rápida':1,'Rápida':2,'Normal':3,'Lenta':4}
 for c in classes:
  if c.get('phase') not in phase_map: raise ValueError(f"Fase de clase no válida: {c.get('phase')}")
  c['phase']=phase_map[c['phase']]

 skills=rows('Habilidades.csv','skills',SCHEMAS['Habilidades.csv'][2],types)
 items=rows('Equipamiento.csv','items',SCHEMAS['Equipamiento.csv'][2],types)

 for item in items:
  # Elementos de gemas, armas, armaduras o cualquier otro equipo.
  # Se admiten varios elementos separados por punto y coma.
  raw_elements = str(item.get('element') or '').strip()
  if raw_elements:
   item['element'] = [
    value.strip().casefold()
    for value in raw_elements.split(';')
    if value.strip()
   ]
  else:
   item.pop('element', None)

 for item in items:
  item['allowedClasses'] = [
   v.strip().casefold()
   for v in str(item.get('allowedClasses') or '').split(';')
   if v.strip()
  ]

  # Modificadores de crítico: valores adicionales separados por punto y coma.
  raw_critical = str(item.get('critical') or '').strip()
  if raw_critical:
   try:
    critical_values = [int(v.strip()) for v in raw_critical.split(';')]
   except ValueError:
    raise ValueError(
     f"El objeto {item.get('name')}: Mod. Crítico debe contener números enteros separados por ';'."
    )
   if any(v < 1 for v in critical_values):
    raise ValueError(
     f"El objeto {item.get('name')}: los valores de Mod. Crítico deben ser mayores que cero."
    )
   item['critical'] = critical_values
  else:
   item.pop('critical', None)

  nivel = str(item.get('minLevel') or '').strip()
  if nivel and (not nivel.isdigit() or int(nivel) not in (1, 2, 3)):
   raise ValueError(
    f"El objeto {item.get('name')}: el Nivel mínimo debe ser 1, 2 o 3."
   )
  item['minLevel'] = int(nivel) if nivel else 1

 for item in items:
  item['slot']={'arma':'arma','armadura':'armadura','accesorio':'accesorio','gema':'gema','invocacion':'invocacion','invocación':'invocacion'}.get(item.get('slot','').strip().lower(),item.get('slot'))

 states=rows('Estados.csv','states',SCHEMAS['Estados.csv'][2],types)
 cfgrows=rows('Configuracion.csv','config',SCHEMAS['Configuracion.csv'][2],types)
 config={x['id']:x.get('value') for x in cfgrows}
 families=rows('Familias.csv','familias',SCHEMAS['Familias.csv'][2],types)
 enemigos_normales=rows('Enemigos.csv','enemigos',SCHEMAS['Enemigos.csv'][2],types)
 enemies=enemigos_normales+rows('Jefes.csv','jefes',SCHEMAS['Jefes.csv'][2],types)

 def attacks(fn):
  a=rows(fn,'ataques',SCHEMAS[fn][2],types)
  for x in a:x['extra']=[x.pop(f'extra{i}',0) for i in range(4)]
  return a

 mazos=attacks('Ataques enemigos.csv')+attacks('Ataques jefes.csv')
 terrenos=rows('Terrenos.csv','terrenos',SCHEMAS['Terrenos.csv'][2],types)
 registros_mision=rows('Misiones.csv','misiones',SCHEMAS['Misiones.csv'][2],types)

 misiones=[]
 nodos=[]

 for registro in registros_mision:
  tipo_registro=str(registro.get('registro') or '').strip().lower()

  if tipo_registro=='mision':
   registro.pop('registro',None)
   registro.pop('idMision',None)
   registro.pop('nodo',None)
   registro.pop('nombreNodo',None)
   registro['nodos']=[]
   misiones.append(registro)

  elif tipo_registro=='nodo':
   nodos.append(registro)

  else:
   raise ValueError(
    f"Fila {registro.get('id')}: Registro debe ser 'mision' o 'nodo'."
   )

 misiones_por_id={m.get('id'):m for m in misiones}

 for nodo in nodos:
  mid=str(nodo.get('idMision') or '').strip()

  if mid not in misiones_por_id:
   raise ValueError(
    f"Nodo {nodo.get('id')}: no existe la misión '{mid}'."
   )

  if nodo.get('nodo') is None or int(nodo['nodo'])<1:
   raise ValueError(
    f"Nodo {nodo.get('id')}: indica un número de nodo positivo."
   )

  if not str(nodo.get('nombreNodo') or '').strip():
   raise ValueError(
    f"Nodo {nodo.get('id')}: falta el nombre del nodo."
   )

  mision=misiones_por_id[mid]

  if any(int(n.get('nodo'))==int(nodo['nodo']) for n in mision['nodos']):
   raise ValueError(
    f"Misión {mid}: el nodo {nodo['nodo']} está duplicado."
   )

  mision['nodos'].append({
   'id':nodo.get('id'),
   'nodo':int(nodo['nodo']),
   'nombre':nodo['nombreNodo'],
   'descripcion':nodo.get('descripcion',''),
   'objetivo':nodo.get('objetivo',''),
   'alInteractuar':nodo.get('alInteractuar',''),
   'desbloquea':[v.strip() for v in str(nodo.get('desbloquea') or '').split(';') if v.strip()],
   'combate':str(nodo.get('combate') or '').strip()
  })

 for mision in misiones:
  mision['nodos'].sort(key=lambda n:n['nodo'])

 # Validar tipos y relaciones entre misiones.
 misiones_por_id={m.get('id'):m for m in misiones}

 # Cada misión que desbloquea un nodo debe ser una secundaria de su principal.
 for m in misiones:
  for n in m['nodos']:
   for sid in n['desbloquea']:
    sec=misiones_por_id.get(sid)
    if not sec or str(sec.get('tipo') or '').strip().lower()!='secundaria':
     raise ValueError(f"Nodo {n['id']}: '{sid}' no es una misión secundaria.")
    if m['id'] not in [v.strip() for v in str(sec.get('disponibleEn') or '').split(';')]:
     raise ValueError(f"Nodo {n['id']}: la misión {sid} no está disponible en {m['id']}.")

 for m in misiones:
  tipo=str(m.get('tipo') or '').strip().lower()
  disponible=str(m.get('disponibleEn') or '').strip()
  subtipo=str(m.get('tipoSecundaria') or '').strip().lower()
  encuentro=str(m.get('idEncuentro') or '').strip()
  objeto=str(m.get('objeto') or '').strip()
  desde=m.get('disponibleDesde')
  limite=m.get('limite')

  if tipo and tipo not in ('principal','secundaria'):
   raise ValueError(f"Misión {m.get('id')}: el Tipo debe ser principal o secundaria.")

  if tipo=='secundaria':
   if not disponible:
    raise ValueError(f"Misión secundaria {m.get('id')}: indica al menos una misión principal en Disponible en.")

   principales=[]
   for mid in disponible.split(';'):
    mid=mid.strip()
    principal=misiones_por_id.get(mid)

    if not principal or str(principal.get('tipo') or '').strip().lower()!='principal':
     raise ValueError(f"Misión secundaria {m.get('id')}: '{mid}' no existe o no es una misión principal.")

    principales.append(principal)

   if subtipo not in ('combate','objeto'):
    raise ValueError(f"Misión secundaria {m.get('id')}: Tipo secundaria debe ser combate u objeto.")

   if subtipo=='objeto' and not objeto:
    raise ValueError(f"Misión secundaria {m.get('id')}: indica el objeto que hay que conseguir.")

   if desde is not None and int(desde)<1:
    raise ValueError(f"Misión secundaria {m.get('id')}: Disponible desde debe ser una casilla igual o superior a 1.")

   if limite is not None and int(limite)<1:
    raise ValueError(f"Misión secundaria {m.get('id')}: Límite debe ser una casilla igual o superior a 1.")

   if desde is not None and limite is not None and int(desde)>int(limite):
    raise ValueError(f"Misión secundaria {m.get('id')}: Disponible desde no puede ser posterior al Límite.")

   for principal in principales:
    limite_principal=principal.get('limite')
    if limite_principal is not None:
     if desde is not None and int(desde)>int(limite_principal):
      raise ValueError(f"Misión secundaria {m.get('id')}: Disponible desde supera el límite de la misión principal {principal.get('id')}.")
     if limite is not None and int(limite)>int(limite_principal):
      raise ValueError(f"Misión secundaria {m.get('id')}: su Límite supera el de la misión principal {principal.get('id')}.")

  elif disponible or subtipo or encuentro or objeto or desde is not None:
   raise ValueError(f"Misión {m.get('id')}: los campos de secundaria solo se utilizan en misiones secundarias.")

 # Las etapas se editan como intervalos sencillos separados por punto y coma: 1-9;10-16;17-23.
 for m in misiones:
  raw=str(m.get('etapas') or '').strip()
  etapas=[]
  if raw:
   for tramo in raw.split(';'):
    tramo=tramo.strip()
    match=re.fullmatch(r'(\d+)\s*-\s*(\d+)',tramo)
    if not match: raise ValueError(f"Misión {m.get('id')}: etapa no válida '{tramo}'. Usa el formato 1-9;10-16.")
    inicio,fin=map(int,match.groups())
    if inicio<1 or fin<inicio or fin>int(m.get('limite') or 0): raise ValueError(f"Misión {m.get('id')}: intervalo de etapa fuera del límite o invertido: {tramo}.")
    etapas.append([inicio,fin])
  m['etapas']=etapas

 # Los encuentros se describen en una segunda tabla: una fila por enemigo del grupo.
 encounter_rows=rows('Encuentros de misión.csv','encuentros_mision',SCHEMAS['Encuentros de misión.csv'][2],types)
 for m in misiones: m['fijos']=[]
 encuentros_por_clave={}

 for rownum,e in enumerate(encounter_rows,2):
  mid=str(e.get('mision') or '').strip()
  eid=str(e.get('id') or '').strip()

  if mid not in misiones_por_id:
   raise ValueError(f"Encuentros de misión.csv, fila {rownum}: ID misión desconocido '{mid}'.")

  if not eid:
   raise ValueError(f"Encuentros de misión.csv, fila {rownum}: falta el ID encuentro.")

  if not str(e.get('nombre') or '').strip():
   raise ValueError(f"Encuentros de misión.csv, fila {rownum}: falta el nombre del encuentro.")

  clave=(mid,eid)

  if clave not in encuentros_por_clave:
   grupo={
    'id':eid,
    'nombre':str(e['nombre']).strip(),
    'nota':str(e.get('nota') or '').strip(),
    'enemigos':[]
   }
   encuentros_por_clave[clave]=grupo
   misiones_por_id[mid].setdefault('fijos',[]).append(grupo)
  else:
   grupo=encuentros_por_clave[clave]
   if grupo['nombre']!=str(e['nombre']).strip() or grupo['nota']!=str(e.get('nota') or '').strip():
    raise ValueError(f"Encuentros de misión.csv, fila {rownum}: el nombre y la nota deben repetirse igual en todas las filas del encuentro {eid}.")

  familia=str(e.get('familia') or '').strip()

  if familia:
   if e.get('n') is None or int(e['n'])<1:
    raise ValueError(f"Encuentros de misión.csv, fila {rownum}: Cantidad debe ser un entero mayor que cero.")

   if e.get('rango') is not None and int(e['rango'])<1:
    raise ValueError(f"Encuentros de misión.csv, fila {rownum}: Rango debe ser positivo o dejarse vacío para elegirlo al iniciar.")

   umbrales=[
    e.get('rango2Desde'),
    e.get('rango3Desde'),
    e.get('rango4Desde')
   ]

   if any(v is not None for v in umbrales):
    if e.get('rango') is None or int(e['rango'])!=1:
     raise ValueError(f"Encuentros de misión.csv, fila {rownum}: la evolución automática debe comenzar en Rango 1.")

    if any(v is None for v in umbrales):
     raise ValueError(f"Encuentros de misión.csv, fila {rownum}: debes indicar los tres umbrales de evolución.")

    if not (1<int(umbrales[0])<int(umbrales[1])<int(umbrales[2])):
     raise ValueError(f"Encuentros de misión.csv, fila {rownum}: los umbrales deben estar en orden creciente.")

   grupo['enemigos'].append({
    'familia':familia,
    'rango':e.get('rango'),
    'n':int(e['n']),
    'rangosDesde':umbrales if any(v is not None for v in umbrales) else None
   })

  elif e.get('rango') is not None or e.get('n') is not None:
   raise ValueError(f"Encuentros de misión.csv, fila {rownum}: no indiques Rango ni Cantidad si Familia enemiga está vacía.")

 # Los combates de nodo y el encuentro final deben existir y tener enemigos.
 for m in misiones:
  usados=[(n['combate'],f"Nodo {n['id']}") for n in m['nodos'] if n['combate']]
  final=str(m.get('encuentroFinal') or '').strip()
  if final: usados.append((final,f"Misión {m.get('id')} (Encuentro final)"))
  for eid,origen in usados:
   grupo=encuentros_por_clave.get((m.get('id'),eid))
   if not grupo or not grupo['enemigos']:
    raise ValueError(f"{origen}: no hay enemigos para el encuentro '{eid}' en Encuentros de misión.csv.")

 # El lugar de una secundaria es un nodo de alguna de sus principales.
 for m in misiones:
  lugar=str(m.get('lugar') or '').strip()
  if not lugar: continue
  if str(m.get('tipo') or '').strip().lower()!='secundaria':
   raise ValueError(f"Misión {m.get('id')}: Lugar solo se usa en secundarias.")
  for mid in str(m.get('disponibleEn') or '').split(';'):
   principal=misiones_por_id.get(mid.strip())
   if not principal or not any(n['id']==lugar for n in principal['nodos']):
    raise ValueError(f"Misión {m.get('id')}: el Lugar '{lugar}' no es un nodo de la misión {mid.strip()}.")

 # Comprobar que los encuentros de las secundarias existen
 # dentro de alguna de sus misiones principales disponibles.
 for m in misiones:
  if str(m.get('tipoSecundaria') or '').strip().lower() == 'combate':
   eid=str(m.get('idEncuentro') or '').strip()
   if eid:
    disponibles=[
     mid.strip()
     for mid in str(m.get('disponibleEn') or '').split(';')
     if mid.strip()
    ]
    if not any((mid,eid) in encuentros_por_clave for mid in disponibles):
     raise ValueError(
      f"Misión secundaria {m['id']}: no existe el encuentro '{eid}' "
      f"en ninguna de sus misiones principales disponibles ({', '.join(disponibles)})."
     )

 # Mapas asociados a cada misión.
 mapas_rows=rows('Mapas.csv','mapas',SCHEMAS['Mapas.csv'][2],types)
 mapas_misiones={}

 base_mapas='https://dhzodmmfwrmnpgknrjxr.supabase.co/storage/v1/object/public/mapas/'

 for num, mapa in enumerate(mapas_rows,2):
  mid=str(mapa.get('mision') or '').strip()
  nombre=str(mapa.get('nombre') or '').strip()
  archivo=str(mapa.get('archivo') or '').strip()

  if mid not in misiones_por_id:
   raise ValueError(
    f"Mapas.csv, fila {num}: no existe la misión '{mid}'."
   )

  if not nombre:
   raise ValueError(f"Mapas.csv, fila {num}: falta el nombre del mapa.")

  if not archivo:
   raise ValueError(f"Mapas.csv, fila {num}: falta el archivo de imagen.")

  if Path(archivo).name != archivo or archivo in ('.','..'):
   raise ValueError(
    f"Mapas.csv, fila {num}: indica solo el nombre del archivo, sin carpetas."
   )

  extension=Path(archivo).suffix.lower()

  if extension not in ('.jpg','.jpeg','.png','.webp'):
   raise ValueError(
    f"Mapas.csv, fila {num}: formato no válido. Usa JPG, PNG o WEBP."
   )

  mapas_misiones.setdefault(mid,[]).append({
   'nombre':nombre,
   'url':base_mapas+quote(archivo)
  })

 # Basic integrity checks
 for label,arr in [('Clases',classes),('Habilidades',skills),('Equipamiento',items),('Familias',families),('Terrenos',terrenos),('Misiones',misiones)]:
  ids=[x.get('id') for x in arr if x.get('id')]
  if len(ids)!=len(set(ids)): raise ValueError(f'{label}: hay IDs duplicados.')

 family_names={x['id'] for x in families}
 for (mid,eid),grupo in encuentros_por_clave.items():
  for enemigo in grupo['enemigos']:
   if enemigo['familia'] not in family_names: raise ValueError(f"Encuentro {eid} de misión {mid}: familia desconocida '{enemigo['familia']}'.")

 for x in enemies+mazos:
  if x.get('familia') not in family_names: raise ValueError(f"Familia desconocida: {x.get('familia')}")

 for x in enemigos_normales:
  if x.get('fase') not in (None,'','Muy rápida','Rápida','Normal','Lenta'):
   raise ValueError(f"Fase de enemigo no válida: {x.get('fase')}")

  for campo, etiqueta in [('nMin','Nº mínimo'),('nMax','Nº máximo')]:
   valor=x.get(campo)

   if valor is None or not isinstance(valor,(int,float)) or int(valor)!=valor:
    raise ValueError(f"{x.get('nombre')}, rango {x.get('rango')}: {etiqueta} debe ser un número entero.")

   if valor<1:
    raise ValueError(f"{x.get('nombre')}, rango {x.get('rango')}: {etiqueta} debe ser al menos 1.")

  if x['nMax']<x['nMin']:
   raise ValueError(f"{x.get('nombre')}, rango {x.get('rango')}: Nº máximo no puede ser inferior al mínimo.")

 class_names={x.get('name') for x in classes}
 for x in skills:
  if x.get('cls') not in class_names: raise ValueError(f"La habilidad {x.get('name')} referencia una clase inexistente: {x.get('cls')}")

 rangos_por_familia={}
 for x in mazos:
  if not re.fullmatch(r'(?:[1-9]|10)(?:-(?:[1-9]|10))?',str(x.get('d10',''))): raise ValueError(f"Rango d10 no válido: {x.get('d10')}")
  partes=[int(v) for v in x['d10'].split('-')]
  inicio,fin=(partes[0],partes[-1])
  if inicio>fin: raise ValueError('Rango d10 invertido.')
  rangos_por_familia.setdefault(x['familia'],[]).append((inicio,fin))

 for familia,intervalos in rangos_por_familia.items():
  intervalos.sort()
  esperado=1
  for inicio,fin in intervalos:
   if inicio<esperado: raise ValueError(f"{familia}: los rangos d10 se solapan.")
   if inicio>esperado: raise ValueError(f"{familia}: falta cubrir el resultado {esperado} del d10.")
   esperado=fin+1
  if esperado!=11: raise ValueError(f"{familia}: los ataques deben cubrir del 1 al 10 (falta desde {esperado}).")

 for x in items:
  if x.get('slot') not in ('arma','armadura','accesorio','gema','invocacion'):raise ValueError(f"Tipo de equipo no válido: {x.get('slot')}")

 # Backup current generated files, then replace outputs atomically-ish.
 for f in OUT.glob('*.js'): shutil.copy2(f,BACK/(f.stem+'_anterior.js'))
 emit('clases.js',{'classes':classes})
 emit('habilidades.js',{'skills':skills})
 emit('equipamiento.js',{'items':items})
 emit('estados.js',{'states':states})
 emit('bestiario.js',{'familias':families,'enemigos':enemies,'mazos':mazos})
 emit('mundo.js',{'config':config,'terrenos':terrenos,'misiones':misiones})
 emit('mapas.js',{'mapasMisiones':mapas_misiones})
 print('Conversión correcta. Archivos generados en SALIDA.')

if __name__=='__main__':
 try:
  seed()
  if '--convertir' in sys.argv:convert()
  else:print('Plantillas y CSV iniciales preparados en CSV.')
 except Exception as e:
  print('ERROR:',e);sys.exit(1)