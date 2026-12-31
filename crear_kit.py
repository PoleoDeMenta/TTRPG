import json,csv,os,re,shutil,sys
from pathlib import Path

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
# Enemigos.csv: tres tipos de fila según la columna Registro.
'Enemigos.csv:familia':('familias',['Familia','Máximo','Rango de XP','Comportamiento','Fases por PS'],['id','max','xpRango','comportamiento','fases']),
'Enemigos.csv:enemigo':('enemigos',['Familia','Variante','Rango','Fase','PS','ATQ','DEF','MAG','RES','D.ATQ','D.DEF','D.MAG','D.RES','Débil','Resiste','Absorbe','Inmune','Nº mínimo','Nº máximo'],['familia','nombre','rango','fase','ps','atq','def','mag','res','dA','dD','dM','dR','debil','resiste','absorbe','inmune','nMin','nMax']),
'Enemigos.csv:ataque':('ataques',['Familia','d10','Ataque','Tipo','Objetivo y movimiento','Alcance','Dados base','Extra R1','Extra R2','Extra R3','Extra R4','Efecto'],['familia','d10','ataque','tipo','objetivo','alcance','dados','extra0','extra1','extra2','extra3','efecto']),
'Terrenos.csv':('terrenos',['ID','Terreno','Tipo de encuentro','Familias y rangos (JSON)'],['id','nombre','encuentro','familias']),
# Misiones.csv: filas 'mision', 'nodo' y 'combate'.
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
'Misiones.csv:combate':(
    'combates',
    ['ID misión','ID encuentro','Nombre encuentro','Nota',
     'Familia enemiga','Rango','Cantidad',
     'Rango 2 desde','Rango 3 desde','Rango 4 desde'],
    ['mision','id','nombre','nota','familia','rango','n',
     'rango2Desde','rango3Desde','rango4Desde']
)}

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

def parse_rows(fn,esquema,data,types):
 _,headers,keys=SCHEMAS[esquema];out=[]
 for n,row in data:
  o={}
  for h,k in zip(headers,keys):
   raw=(row.get(h) or '').strip()
   try: v=parse_cell(raw,types.get(k,'str'))
   except ValueError: raise ValueError(f"{fn}, fila {n}, columna {h}: valor no válido '{raw}'.")
   if v is not None or raw.lower()=='null':o[k]=v
  out.append((n,o))
 return out

def read_csv(fn,esquemas):
 data=load_table(fn)
 if data:
  faltan=sorted({h for e in esquemas for h in SCHEMAS[e][1] if h not in data[0]})
  if faltan: raise ValueError(f"{fn}: faltan las columnas {', '.join(faltan)}.")
 return [(n,row) for n,row in enumerate(data,2) if any((v or '').strip() for v in row.values() if isinstance(v,str))]

def rows(fn,types):
 return [o for _,o in parse_rows(fn,fn,read_csv(fn,[fn]),types)]

def por_registro(fn,data,tipos):
 grupos={t:[] for t in tipos}
 for n,row in data:
  t=(row.get('Registro') or '').strip().lower().replace('misión','mision')
  if t not in grupos: raise ValueError(f"{fn}, fila {n}: Registro debe ser {', '.join(tipos)}.")
  grupos[t].append((n,row))
 return grupos

def js(v):return json.dumps(v,ensure_ascii=False,indent=2)

def emit(name,props):
 s='// Generado automáticamente por ACTUALIZAR_DATOS.bat. No editar a mano.\nwindow.DB = window.DB || {};\n'
 for p,v in props.items():s+=f'DB.{p} = {js(v)};\n\n'
 (OUT/name).write_text(s,encoding='utf-8')

def convert():
 required=sorted({x.split(':')[0] for x in SCHEMAS})
 missing=[x for x in required if not (CSV/x).exists()]
 if missing: raise ValueError('Faltan CSV: '+', '.join(missing))

 # Build and validate every table before writing any output.
 types={}
 for k in ['lvl','hp','atq','def','mag','res','dA','dD','dM','dR','phaseMod','cd','alc','rango','ps','max','xpRango','alcance','encuentro','limite','disponibleDesde','nodo','extra0','extra1','extra2','extra3','cantidad','n','nMin','nMax','xp','rango2Desde','rango3Desde','rango4Desde']:
  types[k]='num'

 types.update({'dax':'str','ddx':'str','charged':'bool','familias':'json','value':'json'})
 types['phaseMod'] = 'num'

 classes=rows('Clases.csv',types)

 def lista_valores(valor):
  return [v.strip().casefold() for v in str(valor or '').split(';') if v.strip()]

 for c in classes:
  c['weapons']=lista_valores(c.get('weapons'))
  c['armors']=lista_valores(c.get('armors'))

 phase_map={'Muy rápida':1,'Rápida':2,'Normal':3,'Lenta':4}
 for c in classes:
  if c.get('phase') not in phase_map: raise ValueError(f"Fase de clase no válida: {c.get('phase')}")
  c['phase']=phase_map[c['phase']]

 skills=rows('Habilidades.csv',types)
 items=rows('Equipamiento.csv',types)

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

 states=rows('Estados.csv',types)
 cfgrows=rows('Configuracion.csv',types)
 config={x['id']:x.get('value') for x in cfgrows}
 esquemas=['Enemigos.csv:familia','Enemigos.csv:enemigo','Enemigos.csv:ataque']
 bloques=por_registro('Enemigos.csv',read_csv('Enemigos.csv',esquemas),['familia','enemigo','ataque'])
 families,todos,ataques=[[o for _,o in parse_rows('Enemigos.csv','Enemigos.csv:'+t,bloques[t],types)] for t in ('familia','enemigo','ataque')]

 # Es jefe o semijefe toda familia con Rango de XP.
 jefes={f.get('id') for f in families if f.get('xpRango') is not None}
 for e in todos:
  if e['familia'] in jefes:
   e.pop('nMin',None); e.pop('nMax',None)
 enemigos_normales=[e for e in todos if e['familia'] not in jefes]
 enemigos_jefes=[e for e in todos if e['familia'] in jefes]
 def limpiar(e):
  if e.get('ps') is None and 'nombre' in e:
   return {k:v for k,v in e.items() if k in ('familia','nombre','rango','ps')}
  return e
 enemigos_normales=[limpiar(e) for e in enemigos_normales]
 enemies=enemigos_normales+[limpiar(e) for e in enemigos_jefes]

 for x in ataques:x['extra']=[x.pop(f'extra{i}',0) for i in range(4)]
 mazos=[x for x in ataques if x['familia'] not in jefes]+[x for x in ataques if x['familia'] in jefes]
 terrenos=rows('Terrenos.csv',types)
 bloques=por_registro('Misiones.csv',read_csv('Misiones.csv',['Misiones.csv','Misiones.csv:combate']),['mision','nodo','combate'])
 registros_mision=[o for _,o in parse_rows('Misiones.csv','Misiones.csv',sorted(bloques['mision']+bloques['nodo']),types)]
 encounter_rows=parse_rows('Misiones.csv','Misiones.csv:combate',bloques['combate'],types)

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

 # Combates: una fila por tipo de enemigo del grupo.
 for m in misiones: m['fijos']=[]
 encuentros_por_clave={}

 for rownum,e in encounter_rows:
  mid=str(e.get('mision') or '').strip()
  eid=str(e.get('id') or '').strip()

  if mid not in misiones_por_id:
   raise ValueError(f"Misiones.csv, fila {rownum}: ID misión desconocido '{mid}'.")

  if not eid:
   raise ValueError(f"Misiones.csv, fila {rownum}: falta el ID encuentro.")

  clave=(mid,eid)

  if clave not in encuentros_por_clave:
   if not str(e.get('nombre') or '').strip():
    raise ValueError(f"Misiones.csv, fila {rownum}: falta el nombre del encuentro.")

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
   # En las filas siguientes, nombre y nota pueden dejarse vacíos.
   for campo in ('nombre','nota'):
    valor=str(e.get(campo) or '').strip()
    if valor and valor!=grupo[campo]:
     raise ValueError(f"Misiones.csv, fila {rownum}: el nombre y la nota del encuentro {eid} no coinciden con su primera fila.")

  familia=str(e.get('familia') or '').strip()

  if familia:
   if e.get('n') is None or int(e['n'])<1:
    raise ValueError(f"Misiones.csv, fila {rownum}: Cantidad debe ser un entero mayor que cero.")

   if e.get('rango') is not None and int(e['rango'])<1:
    raise ValueError(f"Misiones.csv, fila {rownum}: Rango debe ser positivo o dejarse vacío para elegirlo al iniciar.")

   umbrales=[
    e.get('rango2Desde'),
    e.get('rango3Desde'),
    e.get('rango4Desde')
   ]

   if any(v is not None for v in umbrales):
    if e.get('rango') is None or int(e['rango'])!=1:
     raise ValueError(f"Misiones.csv, fila {rownum}: la evolución automática debe comenzar en Rango 1.")

    if any(v is None for v in umbrales):
     raise ValueError(f"Misiones.csv, fila {rownum}: debes indicar los tres umbrales de evolución.")

    if not (1<int(umbrales[0])<int(umbrales[1])<int(umbrales[2])):
     raise ValueError(f"Misiones.csv, fila {rownum}: los umbrales deben estar en orden creciente.")

   grupo['enemigos'].append({
    'familia':familia,
    'rango':e.get('rango'),
    'n':int(e['n']),
    'rangosDesde':umbrales if any(v is not None for v in umbrales) else None
   })

  elif e.get('rango') is not None or e.get('n') is not None:
   raise ValueError(f"Misiones.csv, fila {rownum}: no indiques Rango ni Cantidad si Familia enemiga está vacía.")

 # Los combates de nodo y el encuentro final deben existir y tener enemigos.
 for m in misiones:
  usados=[(n['combate'],f"Nodo {n['id']}") for n in m['nodos'] if n['combate']]
  final=str(m.get('encuentroFinal') or '').strip()
  if final: usados.append((final,f"Misión {m.get('id')} (Encuentro final)"))
  for eid,origen in usados:
   grupo=encuentros_por_clave.get((m.get('id'),eid))
   if not grupo or not grupo['enemigos']:
    raise ValueError(f"{origen}: no hay enemigos para el encuentro '{eid}' en Misiones.csv.")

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

 # Basic integrity checks
 for label,arr in [('Clases',classes),('Habilidades',skills),('Equipamiento',items),('Familias',families),('Terrenos',terrenos),('Misiones',misiones)]:
  ids=[x.get('id') for x in arr if x.get('id')]
  if len(ids)!=len(set(ids)): raise ValueError(f'{label}: hay IDs duplicados.')

 family_names={x['id'] for x in families}
 for (mid,eid),grupo in encuentros_por_clave.items():
  for enemigo in grupo['enemigos']:
   if enemigo['familia'] not in family_names: raise ValueError(f"Encuentro {eid} de misión {mid}: familia desconocida '{enemigo['familia']}'.")

 if len(family_names)!=len(families): raise ValueError('Enemigos.csv: hay familias duplicadas.')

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
 print('Conversión correcta. Archivos generados en SALIDA.')

if __name__=='__main__':
 try:
  convert()
 except Exception as e:
  print('ERROR:',e);sys.exit(1)