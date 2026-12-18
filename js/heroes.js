// Panel de héroes (v1). Mismo comportamiento que la versión anterior; solo se ha separado en su propio archivo.
(function(){
  var KEY='panel-heroes-v4', MAXST=3, XPS={1:30,2:40};
  var PHASES=['Muy rápida','Rápida','Normal','Lenta'], MOVE=[5,4,3,2];
  var ATTRS=[['ATQ','atq','ATAQUE'],['DEF','def','DEFENSA'],['MAG','mag','MAGIA'],['RES','res','RESISTENCIA']];
  var DICE=[['dA','Ataque','dATQ'],['dD','Defensa','dDEF'],['dM','Magia','dMAG'],['dR','Resistencia','dRES']];
  var SLOTS=[{id:'arma',label:'Arma'},{id:'armadura',label:'Armadura'},{id:'accesorio',label:'Accesorio'},{id:'gema',label:'Gema'},{id:'invocacion',label:'Invocación'}];

  var DB=window.DB;

  function initial(){
    return {sel:0,heroes:[
      {name:'NOMBRE 1',classId:'guerrero',xp:12,hp:10,equip:{arma:'w2',armadura:'r2',accesorio:'c2',gema:'g1',invocacion:'i1'},skills:['guarda','doble-espadazo','acometida',null],states:[{id:'quemado',r:2},{id:'prisa',r:2}]},
      {name:'NOMBRE 2',classId:'mago',xp:8,hp:4,equip:{arma:'w3',armadura:'r3',accesorio:'c1',gema:null,invocacion:null},skills:['concentracion','golpe-elemental','curacion','escudo-arcano'],states:[]},
      {name:'NOMBRE 3',classId:'picaro',xp:30,hp:7,equip:{arma:'w1',armadura:'r1',accesorio:'c3',gema:'g2',invocacion:'i2'},skills:['manos-rapidas','disparo-certero','ataque-furtivo',null],states:[{id:'freno',r:1}]},
      {name:'NOMBRE 4',classId:'monje',xp:3,hp:8,equip:{arma:null,armadura:null,accesorio:null,gema:null,invocacion:null},skills:['meditacion','palma-rapida',null,null],states:[]}
    ]};
  }
  var savedState=load(), S=savedState||initial(), picker=null, resetArmed=false;

  function load(){
    try{
      var raw=localStorage.getItem(KEY); if(!raw) return null;
      var o=JSON.parse(raw);
      if(o&&o.heroes&&o.heroes.length===4&&typeof o.sel==='number') return o;
    }catch(e){}
    return null;
  }
  function save(){ try{ localStorage.setItem(KEY,JSON.stringify(S)); }catch(e){} }

  function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
  function sg(n){return n>0?'+'+n:String(n).replace('-','−');}
  function sgz(n){return n>=0?'+'+n:String(n).replace('-','−');}
  function spanCls(d){return d>0?' class="mod"':d<0?' class="low"':'';}
  function tone(d){return d>0?' mod':d<0?' low':'';}
  function sub(base,d){return 'base '+base+' <span'+spanCls(d)+'>'+sgz(d)+'</span>';}
  function passiveHtml(t){
    var i=String(t).indexOf(': ');
    if(i<0) return esc(t);
    var eff=t.slice(i+2); eff=eff.charAt(0).toUpperCase()+eff.slice(1);
    return '<b>'+esc(t.slice(0,i))+':</b> '+esc(eff);
  }
  function cls(id){return DB.classes.filter(function(c){return c.id===id;})[0];}
  function item(id){return DB.items.filter(function(i){return i.id===id;})[0]||null;}
  function skill(id){return DB.skills.filter(function(i){return i.id===id;})[0]||null;}
  function stDef(id){return DB.states.filter(function(i){return i.id===id;})[0];}
  function hero(){return S.heroes[S.sel];}

  function normFamily(v){return String(v||'').trim().toLocaleLowerCase();}
  function itemAllowed(c,it){
    if(!it) return true;
    if(it.slot==='arma'){
      var allowed=c.weapons||[];
      return !allowed.length || allowed.indexOf(normFamily(it.family))>=0;
    }
    if(it.slot==='armadura'){
      var kind=normFamily(it.armorClass);
      if(kind==='neutra') return true;
      var allowedArmor=c.armors||[];
      return !allowedArmor.length || allowedArmor.indexOf(kind)>=0;
    }
    return true;
  }
  function cleanEquipment(h){
    var c=cls(h.classId);
    ['arma','armadura'].forEach(function(slot){var it=item(h.equip[slot]); if(it&&!itemAllowed(c,it)) h.equip[slot]=null;});
  }

  function calc(h){
    var c=cls(h.classId), b={atq:0,def:0,mag:0,res:0,dA:0,dD:0,dM:0,dR:0}, k;
    SLOTS.forEach(function(sl){var it=item(h.equip[sl.id]); if(it){for(k in b){b[k]+=it[k]||0;}}});
    // Modificadores efectivos de estados. Se aplican sobre el equipo/clase,
    // sin alterar los valores base ni acumular penalizaciones en cada render.
    (h.states||[]).forEach(function(s){
      if(s.id==='quemado' || s.id==='quemadura') b.dA-=1;
      if(s.id==='veneno') b.dM-=1;
    });
    var ph=c.phase;
    h.states.forEach(function(s){ if(s.id==='prisa') ph-=1; if(s.id==='freno') ph+=1; });
    ph=Math.max(1,Math.min(4,ph));
    return {c:c,b:b,ph:ph};
  }
  function itemChips(it){
    var out=[];
    ATTRS.forEach(function(a){ if(it[a[1]]) out.push(a[0]+' '+sg(it[a[1]])); });
    DICE.forEach(function(d){ if(it[d[0]]) out.push(d[2]+' '+sg(it[d[0]])); });
    return out;
  }
  function dpart(v,a,b){
    var o=[]; if(!v||v==='0') return o;
    var p=String(v).split('+');
    if(p.length===2){ o.push(a+' '+sg(+p[0])); o.push(b+' '+sg(+p[1])); }
    else o.push(a+'/'+b+' '+sg(+v));
    return o;
  }
  function skillChips(s){ return dpart(s.dax,'DA','DM').concat(dpart(s.ddx,'DD','DR')); }
  function skillMeta(s){
    return [s.cls,s.tipo,s.obj].concat(s.elem&&s.elem!=='—'?[s.elem]:[],['alc. '+s.alc,'recarga '+s.cd]).join(' · ');
  }
  function classLine(c){ return 'Nivel '+c.lvl+' · Rama '+c.rama+(c.frm&&c.frm!=='—'?' · viene de '+c.frm:' · clase inicial'); }
  function chain(c){
    var out=[c.name], f=c.frm, n=0;
    while(f&&f!=='—'&&n++<6){
      out.push(f);
      var p=DB.classes.filter(function(x){return x.name===f;})[0];
      f=p?p.frm:null;
    }
    return out;
  }
  function chipsHtml(arr,mod){
    if(!arr.length) return '';
    return '<div class="chips">'+arr.map(function(t){return '<span class="chip'+(mod?' mod':'')+'">'+esc(t)+'</span>';}).join('')+'</div>';
  }

  function renderHeroes(){
    $('heroes').innerHTML=S.heroes.map(function(h,i){
      return '<button class="hbtn" data-act="hero" data-a="'+i+'" aria-pressed="'+(i===S.sel)+'">'+
        '<span class="n">HÉROE '+(i+1)+'</span><span class="nm" data-name="'+i+'">'+esc(h.name||'Sin nombre')+'</span>'+
        '<span class="cl">'+esc(cls(h.classId).name)+' · '+h.hp+'/'+cls(h.classId).hp+'</span></button>';
    }).join('');
  }

  function renderGeneral(){
    var h=hero(), c=cls(h.classId), hpPct=Math.round(h.hp/c.hp*100), goal=XPS[c.lvl]||0, xpPct=goal?Math.min(100,Math.round(h.xp/goal*100)):100;
    $('general').innerHTML=
      '<div class="row"><div class="field"><label class="label" for="hname">Nombre</label>'+
      '<input id="hname" value="'+esc(h.name)+'" autocomplete="off"></div>'+
      '<div class="stepper"><div class="val"><span class="label">Nivel de clase</span><b>'+c.lvl+'</b></div></div></div>'+
      '<div class="two">'+
      '<div class="sub"><div class="meter-head"><span class="label">Puntos de salud</span><b>'+h.hp+' <span class="muted small">/ '+c.hp+'</span></b></div>'+
      '<div class="bar"><i style="width:'+hpPct+'%;background:var(--hp)"></i></div>'+
      '<div class="btnrow"><button class="btn dark" data-act="hp" data-a="-5">−5</button><button class="btn dark" data-act="hp" data-a="-1">−1</button>'+
      '<button class="btn dark" data-act="hp" data-a="1">+1</button><button class="btn dark" data-act="hp" data-a="5">+5</button></div></div>'+
      '<div class="sub"><div class="meter-head"><span class="label">Experiencia</span><b>'+h.xp+' <span class="muted small">'+(goal?'/ '+goal:'· nivel máximo')+'</span></b></div>'+
      '<div class="bar"><i style="width:'+xpPct+'%;background:var(--xp)"></i></div>'+
      '<div class="btnrow"><button class="btn dark" data-act="xp" data-a="-1">−1</button><button class="btn dark" data-act="xp" data-a="1">+1</button>'+
      '<button class="btn dark" data-act="xp" data-a="5">+5</button></div>'+
      (goal&&h.xp>=goal?'<button class="btn gold" data-act="pickClass">Hito alcanzado · Elegir evolución</button>':'')+
      '</div></div>';
  }

  function renderClase(){
    var h=hero(), r=calc(h), c=r.c, any=false;
    var attrs=ATTRS.map(function(a){
      var base=c[a[1]], bn=r.b[a[1]], tot=Math.max(0,base+bn); if(bn) any=true;
      return '<div class="tile"><span class="k">'+a[2]+'</span><span class="v'+tone(bn)+'">'+tot+'</span>'+
        '<span class="s">'+sub(base,bn)+'</span></div>';
    }).join('');
    var phMod=r.ph!==c.phase; if(phMod) any=true;
    var phD=c.phase-r.ph, mvD=MOVE[r.ph-1]-MOVE[c.phase-1];
    var dice=DICE.map(function(d){
      var base=c[d[0]], bn=r.b[d[0]], tot=Math.max(0,base+bn); if(bn) any=true;
      return '<div class="tile"><span class="k">'+d[2]+'</span><span class="v'+tone(bn)+'">'+tot+'</span>'+
        '<span class="s">'+sub(base,bn)+'</span></div>';
    }).join('');
    $('clase').innerHTML=
      '<div class="row"><div><h2>Clase</h2><div class="cls-name">'+esc(c.name)+'</div>'+
      '<div class="muted small">'+esc(classLine(c))+'</div></div>'+
      '<button class="btn ghost" data-act="pickStart">Cambiar clase de partida</button></div>'+
      '<div class="label">Habilidad pasiva</div><div class="sub">'+passiveHtml(c.passive)+'</div>'+
      '<div class="label">Atributos</div><div class="grid2">'+attrs+'</div>'+
      '<div class="label">Fase y movimiento</div><div class="grid2">'+
      '<div class="tile"><span class="k">FASE</span><span class="v txt'+tone(phD)+'">'+PHASES[r.ph-1]+'</span><span class="s">base '+PHASES[c.phase-1]+' <span'+spanCls(phD)+'>'+sgz(phD)+'</span></span></div>'+
      '<div class="tile"><span class="k">MOVIMIENTO</span><span class="v'+tone(mvD)+'">'+MOVE[r.ph-1]+'</span><span class="s">'+sub(MOVE[c.phase-1],mvD)+'</span></div></div>'+
      '<div class="label">Dados por tirada</div><div class="grid4">'+dice+'</div>'+
      '<div class="legend"><span><i class="up"></i>Valor incrementado</span><span><i class="down"></i>Valor disminuido</span></div>';
  }

  function renderEstados(){
    var h=hero(), full=h.states.length>=MAXST;
    var list=h.states.length?h.states.map(function(s,i){
      var d=stDef(s.id);
      return '<div class="state"><div class="body"><div class="t">'+esc(d.name)+'</div><div class="muted small">'+esc(d.note)+'</div></div>'+
        '<div class="stepper"><button class="btn dark" data-act="stR" data-a="'+i+'" data-b="-1" aria-label="Una ronda menos de '+esc(d.name)+'">−</button>'+
        '<div class="val"><span class="label">Rondas</span><b>'+s.r+'</b></div>'+
        '<button class="btn dark" data-act="stR" data-a="'+i+'" data-b="1" aria-label="Una ronda más de '+esc(d.name)+'">+</button>'+
        '<button class="btn dark" data-act="stDel" data-a="'+i+'" aria-label="Quitar '+esc(d.name)+'">✕</button></div></div>';
    }).join(''):'<div class="muted">Sin estados activos.</div>';
    $('estados').innerHTML=
      '<div class="row"><h2>Estados <span class="muted small">'+h.states.length+'/'+MAXST+'</span></h2>'+
      '<button class="btn" data-act="pickState"'+(full?' disabled':'')+'>Añadir estado</button></div>'+list;
  }

  function renderHabilidades(){
    var h=hero();
    $('habilidades').innerHTML='<h2>Habilidades equipadas</h2>'+h.skills.map(function(id,i){
      var s=skill(id), left=(h.cd&&h.cd[i])||0;
      return '<div class="item"><div style="display:flex;gap:10px;flex:1 1 200px;min-width:0"><span class="badge">'+(i+1)+'</span>'+
        '<div class="body"><span class="t">'+(s?esc(s.name):'Ranura vacía')+'</span>'+
        '<span class="small" style="color:var(--gold)">'+(s?esc(skillMeta(s)):'Sin habilidad')+'</span>'+
        '<span class="muted">'+(s?esc(s.note):'Elige una habilidad de la base de datos.')+'</span>'+
        (s?chipsHtml(skillChips(s),false)+(left?'<div class="chips"><span class="chip cool">En recarga · '+left+(left===1?' ronda':' rondas')+'</span></div>':''):'')+'</div></div>'+
        '<div class="acts">'+(s?(left?'<button class="btn dark" data-act="cdMinus" data-a="'+i+'" aria-label="Una ronda menos de recarga">−1 ronda</button><button class="btn dark" data-act="cdReset" data-a="'+i+'">Lista</button>':'<button class="btn gold" data-act="useSkill" data-a="'+i+'">Usada</button>'):'')+'<button class="btn dark" data-act="pickSkill" data-a="'+i+'">Cambiar</button>'+
        (s?'<button class="btn dark" data-act="clrSkill" data-a="'+i+'">Quitar</button>':'')+'</div></div>';
    }).join('');
  }

  function renderEquipo(){
    var h=hero();
    $('equipo').innerHTML='<h2>Equipo</h2>'+SLOTS.map(function(sl){
      var it=item(h.equip[sl.id]);
      return '<div class="item"><div class="body"><span class="label">'+esc(sl.label)+'</span>'+
        '<span class="t">'+(it?esc(it.name):'Sin equipar')+'</span>'+
        (it?chipsHtml(itemChips(it),true)+'<span class="muted">'+esc(it.note)+'</span>':'<span class="muted">Elige un objeto de la base de datos.</span>')+'</div>'+
        '<div class="acts"><button class="btn dark" data-act="pickEquip" data-a="'+sl.id+'">Cambiar</button>'+
        (it?'<button class="btn dark" data-act="clrEquip" data-a="'+sl.id+'">Quitar</button>':'')+'</div></div>';
    }).join('');
  }

  function renderSheet(){
    var sh=$('sheet');
    if(!picker){ sh.hidden=true; return; }
    var h=hero(), title='', hint='Las opciones salen de la base de datos del juego.', opts=[];
    if(picker.type==='class'||picker.type==='start'){
      var cur=cls(h.classId);
      var co=function(c){return {id:c.id,t:c.name,s:'Nivel '+c.lvl+' · '+c.rama+' · PS '+c.hp+' · '+PHASES[c.phase-1]+' · '+c.passive,cur:c.id===h.classId};};
      opts=[];
      if(picker.type==='class'){
        title='Elegir evolución de '+cur.name; hint='Solo las clases a las que puede evolucionar.';
        DB.classes.filter(function(c){return c.frm===cur.name;}).forEach(function(c){opts.push(co(c));});
      }else{
        title='Clase de partida'; hint='Solo para preparar la partida: reinicia XP, PS y habilidades.';
        [1,2,3].forEach(function(n){
          opts.push({head:'Nivel '+n});
          DB.classes.filter(function(c){return c.lvl===n;}).forEach(function(c){opts.push(co(c));});
        });
      }
    }else if(picker.type==='equip'){
      var sl=SLOTS.filter(function(x){return x.id===picker.slot;})[0];
      title='Elegir '+sl.label.toLowerCase();
      opts=[{id:'',t:'— Vacío —',s:'Dejar el hueco sin equipar',cur:!h.equip[sl.id]}].concat(
        DB.items.filter(function(i){return i.slot===sl.id && itemAllowed(cls(h.classId),i);}).map(function(i){
          var ch=itemChips(i).join(' · ');
          return {id:i.id,t:i.name,s:(ch?ch+' · ':'')+i.note,cur:i.id===h.equip[sl.id]};}));
    }else if(picker.type==='skill'){
      title='Elegir habilidad para la ranura '+(picker.slot+1);
      var used=h.skills.filter(function(id,i){return id&&i!==picker.slot;});
      var ch0=chain(cls(h.classId)), avail=DB.skills.filter(function(s){return used.indexOf(s.id)<0;});
      var so=function(s){var ch=skillChips(s).join(' '); return {id:s.id,t:s.name,s:skillMeta(s)+(ch?' · '+ch:'')+' · '+s.note,cur:s.id===h.skills[picker.slot]};};
      opts=[{id:'',t:'— Vacía —',s:'Dejar la ranura sin habilidad',cur:!h.skills[picker.slot]},{head:'Asociadas a la rama del héroe'}].concat(
        avail.filter(function(s){return ch0.indexOf(s.cls)>=0;}).map(so));
      hint='Solo habilidades de la clase actual y de las anteriores de su rama.';
    }else if(picker.type==='state'){
      title='Añadir estado';
      var have=h.states.map(function(s){return s.id;});
      opts=DB.states.filter(function(s){return have.indexOf(s.id)<0;}).map(function(s){return {id:s.id,t:s.name,s:s.note,cur:false};});
    }
    $('sheet-panel').innerHTML=
      '<div class="row" style="align-items:center"><h2 id="sheet-title">'+esc(title)+'</h2><button class="btn" data-act="close">Cancelar</button></div>'+
      '<div class="muted small">'+hint+'</div>'+
      opts.map(function(o){if(o.head) return '<div class="label" style="padding-top:8px">'+esc(o.head)+'</div>'; return '<button class="opt" data-act="choose" data-a="'+esc(o.id)+'"'+(o.cur?' aria-current="true"':'')+'><span class="t">'+esc(o.t)+'</span><span class="muted small">'+esc(o.s)+'</span></button>';}).join('');
    sh.hidden=false;
    var first=$('sheet-panel').querySelector('.opt'); if(first) first.focus();
  }

  function $(id){return document.getElementById(id);}
  function render(){
    S.heroes.forEach(function(x){ if(!x.cd) x.cd=[0,0,0,0]; cleanEquipment(x); });
    renderHeroes(); renderGeneral(); renderClase(); renderEstados(); renderHabilidades(); renderEquipo(); renderSheet();
    var rb=$('reset'); rb.textContent=resetArmed?'¿Seguro? Pulsa otra vez':'Restaurar héroes de ejemplo';
    save();
  }

  function act(a,x,y){
    var h=hero(), c=cls(h.classId);
    if(!h.cd) h.cd=[0,0,0,0];
    switch(a){
      case 'hero': S.sel=+x; picker=null; break;
      case 'lvl': h.level=Math.max(1,Math.min(10,h.level+(+x))); break;
      case 'hp': h.hp=Math.max(0,Math.min(c.hp,h.hp+(+x))); break;
      case 'xp': h.xp=Math.max(0,h.xp+(+x)); break;
      case 'pickClass': picker={type:'class'}; break;
      case 'pickStart': picker={type:'start'}; break;
      case 'useSkill': if(h.skills[+x]) h.cd[+x]=skill(h.skills[+x]).cd; break;
      case 'cdMinus': h.cd[+x]=Math.max(0,h.cd[+x]-1); break;
      case 'cdReset': h.cd[+x]=0; break;
      case 'pickSkill': picker={type:'skill',slot:+x}; break;
      case 'pickEquip': picker={type:'equip',slot:x}; break;
      case 'pickState': if(h.states.length<MAXST) picker={type:'state'}; break;
      case 'clrSkill': h.skills[+x]=null; h.cd[+x]=0; break;
      case 'clrEquip': h.equip[x]=null; break;
      case 'stR':
        var st=h.states[+x]; st.r+=(+y);
        if(st.r<1) h.states.splice(+x,1);
        break;
      case 'stDel': h.states.splice(+x,1); break;
      case 'close': picker=null; break;
      case 'choose':
        if(!picker) break;
        if(picker.type==='class'||picker.type==='start'){
          h.classId=x; h.xp=0; h.hp=cls(x).hp; cleanEquipment(h);
          if(picker.type==='start'){ h.skills=[null,null,null,null]; h.cd=[0,0,0,0]; }
        }
        else if(picker.type==='equip'){ h.equip[picker.slot]=x||null; }
        else if(picker.type==='skill'){ h.skills[picker.slot]=x||null; h.cd[picker.slot]=0; }
        else if(picker.type==='state'){ if(x&&h.states.length<MAXST) h.states.push({id:x,r:2}); }
        picker=null; break;
      case 'reset':
        if(!resetArmed){ resetArmed=true; render(); setTimeout(function(){ if(resetArmed){resetArmed=false; render();} },4000); return; }
        S=initial(); picker=null; resetArmed=false; break;
    }
    render();
  }

  document.addEventListener('click',function(e){
    var b=e.target.closest('[data-act]');
    if(b&&!b.disabled){ act(b.getAttribute('data-act'),b.getAttribute('data-a'),b.getAttribute('data-b')); return; }
    if(e.target===$('sheet')){ picker=null; render(); }
  });
  document.addEventListener('input',function(e){
    if(e.target.id==='hname'){
      hero().name=e.target.value; save();
      var el=document.querySelector('[data-name="'+S.sel+'"]'); if(el) el.textContent=e.target.value||'Sin nombre';
    }
  });
  document.addEventListener('keydown',function(e){
    if(e.key==='Escape'&&picker){ picker=null; render(); }
  });

  window.JRPG=window.JRPG||{};
  function nuevaPartida(classIds){
    S={sel:0,heroes:classIds.map(function(id,i){
      var c=cls(id)||DB.classes.filter(function(x){return x.lvl===1;})[0];
      return {name:'HÉROE '+(i+1),classId:c.id,xp:0,hp:c.hp,equip:{arma:null,armadura:null,accesorio:null,gema:null,invocacion:null},skills:[null,null,null,null],cd:[0,0,0,0],states:[]};
    })};
    picker=null; resetArmed=false; save(); render();
  }

  window.JRPG.heroes={
    list:function(){return S.heroes;},
    hadSaved:!!savedState,
    nuevaPartida:nuevaPartida,
    cls:cls, skill:skill, stDef:stDef, MAXST:MAXST,
    phase:function(h){return calc(h).ph;},
    maxHp:function(h){return cls(h.classId).hp;},
    save:save, render:render
  };

  render();
})();
