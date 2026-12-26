
// Panel de héroes. Todo se guarda en este dispositivo.
(function(){
  var KEY='panel-heroes-v4', MAXST=3, XPS={1:30,2:40};
  var PHASES=['Muy rápida','Rápida','Normal','Lenta'], MOVE=[5,4,3,2];
  var ATTRS=[['ATQ','atq','ATAQUE'],['DEF','def','DEFENSA'],['MAG','mag','MAGIA'],['RES','res','RESISTENCIA']];
  var DICE=[['dA','Ataque','dATQ'],['dD','Defensa','dDEF'],['dM','Magia','dMAG'],['dR','Resistencia','dRES']];
  var SLOTS=[{id:'arma',label:'Arma'},{id:'armadura',label:'Armadura'},{id:'accesorio',label:'Accesorio'},{id:'gema',label:'Gema'},{id:'invocacion',label:'Invocación'}];

  var DB=window.DB;
  function emptyMods(){return {J1:[],J2:[],J3:[],J4:[]};}

  function initial(){
    return {
      sel:0,
      mods:emptyMods(),
      heroes:[1,2,3,4].map(function(n){
        return {
          name:'Héroe '+n,
          player:'',
          classId:null,
          xp:0,
          hp:0,
          equip:{arma:null,armadura:null,accesorio:null,gema:null,invocacion:null},
          skills:[null,null,null,null],
          cd:[0,0,0,0],
          states:[]
        };
      })
    };
  }

  var S=load()||initial(), picker=null;
  S.mods=S.mods||emptyMods();

  function load(){
    try{
      var raw=localStorage.getItem(KEY);
      if(!raw) return null;
      var o=JSON.parse(raw);
      if(o&&o.heroes&&o.heroes.length===4&&typeof o.sel==='number') return o;
    }catch(e){}
    return null;
  }

  function save(){
    try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){}
  }

  function esc(s){
    return String(s).replace(/[&<>"']/g,function(c){
      return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
    });
  }

  function sg(n){return n>0?'+'+n:String(n).replace('-','−');}
  function sgz(n){return n>=0?'+'+n:String(n).replace('-','−');}
  function spanCls(d){return d>0?' class="mod"':d<0?' class="low"':'';}
  function tone(d){return d>0?' mod':d<0?' low':'';}
  function sub(base,d){return 'base '+base+' <span'+spanCls(d)+'>'+sgz(d)+'</span>';}

  function passiveHtml(t){
    var i=String(t).indexOf(': ');
    if(i<0) return esc(t);
    var eff=t.slice(i+2);
    eff=eff.charAt(0).toUpperCase()+eff.slice(1);
    return '<b>'+esc(t.slice(0,i))+':</b> '+esc(eff);
  }

  function cls(id){return DB.classes.filter(function(c){return c.id===id;})[0];}
  function item(id){return DB.items.filter(function(i){return i.id===id;})[0]||null;}
  function skill(id){return DB.skills.filter(function(i){return i.id===id;})[0]||null;}
  function stDef(id){return DB.states.filter(function(i){return i.id===id;})[0];}
  function hero(){return S.heroes[S.sel];}
  function $(id){return document.getElementById(id);}

  function normFamily(v){return String(v||'').trim().toLocaleLowerCase();}

  function itemAllowed(c,it){
    if(!it) return true;
    if(!c) return false;

    // Nivel mínimo del objeto (vacío equivale a nivel 1).
    var minLevel=Number(it.minLevel)||1;
    if((Number(c.lvl)||1)<minLevel) return false;

    // Clases permitidas. Si está vacío, cualquiera puede usarlo.
    var allowed=it.allowedClasses||[];
    if(typeof allowed==='string'){
      allowed=allowed.split(';');
    }
    allowed=allowed.map(function(name){
      return normFamily(name);
    }).filter(Boolean);

    if(!allowed.length) return true;

    // La clase actual y todas sus clases antecesoras.
    var ancestry=chain(c).map(function(name){
      return normFamily(name);
    });

    return allowed.some(function(name){
      return ancestry.indexOf(name)>=0;
    });
  }

  function cleanEquipment(h){
    var c=cls(h.classId);
    if(!c) return;

    SLOTS.forEach(function(slot){
      var it=item(h.equip[slot.id]);
      if(it&&!itemAllowed(c,it)) h.equip[slot.id]=null;
    });
  }

  function calc(h){
    var c=cls(h.classId), b={atq:0,def:0,mag:0,res:0,dA:0,dD:0,dM:0,dR:0}, k;
    SLOTS.forEach(function(sl){
      var it=item(h.equip[sl.id]);
      if(it){for(k in b){b[k]+=it[k]||0;}}
    });
    (h.states||[]).forEach(function(s){
      if(s.id==='quemado'||s.id==='quemadura') b.dA-=1;
      if(s.id==='veneno') b.dM-=1;
    });

    var heroIndex=S.heroes.indexOf(h);
    var heroKey=heroIndex>=0?'J'+(heroIndex+1):null;

    (heroKey&&S.mods[heroKey]?S.mods[heroKey]:[]).forEach(function(m){
      if(Object.prototype.hasOwnProperty.call(b,m.stat)){
        b[m.stat]+=Number(m.amount)||0;
      }
    });

    var ph=c.phase;

    // Modificadores de fase del equipo.
    SLOTS.forEach(function(sl){
      var it=item(h.equip[sl.id]);
      if(it) ph-=Number(it.phaseMod)||0;
    });
    (h.states||[]).forEach(function(s){
      if(s.id==='prisa') ph-=1;
      if(s.id==='freno') ph+=1;
    });
    ph=Math.max(1,Math.min(4,ph));
    return {c:c,b:b,ph:ph};
  }

  function itemChips(it){
    var out=[];
    ATTRS.forEach(function(a){
      if(it[a[1]]) out.push({text:a[0]+' '+sg(it[a[1]]),mod:it[a[1]]>0,low:it[a[1]]<0});
    });
    DICE.forEach(function(d){
      if(it[d[0]]) out.push({text:d[2]+' '+sg(it[d[0]]),mod:it[d[0]]>0,low:it[d[0]]<0});
    });
    if(it.phaseMod) out.push({text:'FASE '+sg(it.phaseMod),mod:it.phaseMod>0,low:it.phaseMod<0});

    if(Array.isArray(it.critical)&&it.critical.length){
      out.push({text:'Crítico '+it.critical.join(', '),mod:true,low:false});
    }else if(it.critical!==undefined&&it.critical!==null&&it.critical!==''){
      out.push({text:'Crítico '+it.critical,mod:true,low:false});
    }

    return out;
  }

  function dpart(v,a,b){
    var o=[];
    if(!v||v==='0') return o;
    var p=String(v).split('+');
    if(p.length===2){
      o.push(a+' '+sg(+p[0]));
      o.push(b+' '+sg(+p[1]));
    }else o.push(a+'/'+b+' '+sg(+v));
    return o;
  }

  function skillChips(s){return dpart(s.dax,'DA','DM').concat(dpart(s.ddx,'DD','DR'));}
  function skillMeta(s){return [s.cls,s.tipo,s.obj].concat(s.elem&&s.elem!=='—'?[s.elem]:[],['alc. '+s.alc,'recarga '+s.cd]).join(' · ');}
  function classLine(c){return 'Nivel '+c.lvl+' · Rama '+c.rama+(c.frm&&c.frm!=='—'?' · viene de '+c.frm:' · clase inicial');}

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
    return '<div class="chips">'+arr.map(function(t){
      if(typeof t==='string'){
        return '<span class="chip'+(mod?' mod':'')+'">'+esc(t)+'</span>';
      }
      return '<span class="chip'+(t.mod?' mod':t.low?' low':'')+'">'+esc(t.text)+'</span>';
    }).join('')+'</div>';
  }

  // --- Renderizado de fichas ---

  function renderHeroes(){
    $('heroes').innerHTML=[0,1,2,3].map(function(i){
      var h=S.heroes[i], c=cls(h.classId);
      return '<button class="hbtn" data-act="hero" data-a="'+i+'" aria-pressed="'+(i===S.sel)+'">'+
        '<span class="n">HÉROE '+(i+1)+'</span>'+
        '<span class="nm" data-name="'+i+'">'+esc(h.name||'Sin nombre')+'</span>'+
        '<span class="cl">'+(c?esc(c.name)+' · '+h.hp+'/'+c.hp:'Sin clase')+'</span>'+
        (h.player?'<span class="cl">'+esc(h.player)+'</span>':'')+
        '</button>';
    }).join('');
  }

  function renderGeneral(){
    var h=hero(), c=cls(h.classId);

    if(!c){
      $('general').innerHTML=
        '<div class="row"><div class="field"><label class="label" for="hname">Nombre</label>'+
        '<input id="hname" value="'+esc(h.name)+'" autocomplete="off"></div>'+
        '<div class="field"><label class="label" for="hplayer">Jugador</label>'+
      '<input id="hplayer" value="'+esc(h.player||'')+'" autocomplete="off" placeholder="Sin asignar"></div>'+'</div>'+
        '<div class="sub"><h3>Héroe sin clase</h3>'+
        '<p class="muted">Todavía no se ha elegido una clase para este héroe.</p>'+
        '<button class="btn gold" data-act="pickStart">Elegir clase inicial</button></div>';
      return;
    }

    var hpPct=Math.round(h.hp/c.hp*100);
    var goal=XPS[c.lvl]||0;
    var xpPct=goal?Math.min(100,Math.round(h.xp/goal*100)):100;

    $('general').innerHTML=
      '<div class="row"><div class="field"><label class="label" for="hname">Nombre</label>'+
      '<input id="hname" value="'+esc(h.name)+'" autocomplete="off"></div>'+
      '<div class="field"><label class="label" for="hplayer">Jugador</label>'+
      '<input id="hplayer" value="'+esc(h.player||'')+'" autocomplete="off" placeholder="Sin asignar"></div>'+
      '<div class="stepper"><div class="val"><span class="label">Nivel de clase</span><b>'+c.lvl+'</b></div></div></div>'+
      '<div class="two">'+
      '<div class="sub"><div class="meter-head"><span class="label">Puntos de salud</span><b>'+h.hp+' <span class="muted small">/ '+c.hp+'</span></b></div>'+
      '<div class="bar"><i style="width:'+hpPct+'%;background:var(--mod)"></i></div>'+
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
    var h=hero(), c=cls(h.classId);

    if(!c){
      $('clase').innerHTML=
        '<h2>Clase</h2>'+
        '<p class="muted">Este héroe todavía no tiene clase asignada.</p>'+
        '<button class="btn gold" data-act="pickStart">Elegir clase inicial</button>';
      return;
    }

    var r=calc(h);
    var heroIndex=S.heroes.indexOf(h);
    var heroKey=heroIndex>=0?'J'+(heroIndex+1):null;
    var mods=heroKey?S.mods[heroKey]||[]:[];

    function totalMod(stat){
      return mods.reduce(function(total,m){
        return total+(m.stat===stat?(Number(m.amount)||0):0);
      },0);
    }

    function modButton(stat,amount,small){
      var active=totalMod(stat);
      var selected=(amount>0&&active>0)||(amount<0&&active<0);
      var smallStyle='width:24px;height:24px;min-width:24px;min-height:24px;padding:0;display:inline-flex;align-items:center;justify-content:center;border-radius:6px;line-height:1';

      return '<button class="btn '+(selected?'gold':'ghost')+'" '+
        'data-act="adjustMod" data-stat="'+stat+'" data-amount="'+amount+'" '+
        'style="'+(small?smallStyle:'min-width:30px;padding:3px 9px')+'">'+
        (amount>0?'+':'−')+'</button>';
    }

    var attrs=ATTRS.map(function(a){
      var base=c[a[1]], bn=r.b[a[1]], tot=Math.max(1,Math.min(20,base+bn));
      return '<div class="tile"><span class="k">'+a[2]+'</span>'+
        '<div style="display:flex;align-items:center;justify-content:center;gap:7px">'+
        modButton(a[1],-1)+
        '<span class="v'+tone(bn)+'">'+tot+'</span>'+
        modButton(a[1],1)+
        '</div><span class="s">'+sub(base,bn)+'</span></div>';
    }).join('');

    var phD=c.phase-r.ph, mvD=MOVE[r.ph-1]-MOVE[c.phase-1];

    var dice=DICE.map(function(d){
      var base=c[d[0]], bn=r.b[d[0]], tot=Math.max(0,base+bn);
      return '<div class="tile"><span class="k">'+d[2]+'</span>'+
        '<span class="v'+tone(bn)+'">'+tot+'</span>'+
        '<span class="s">'+sub(base,bn)+'</span>'+
        '<div style="display:flex;justify-content:center;gap:8px;margin-top:6px">'+
        modButton(d[0],-1)+modButton(d[0],1)+
        '</div></div>';
    }).join('');

    // Crítico: valor base 1 + modificadores del equipo.
    var criticalEquipment=[];
    SLOTS.forEach(function(sl){
      var it=item(h.equip[sl.id]);
      if(!it||it.critical===undefined||it.critical===null||it.critical==='') return;

      var values=Array.isArray(it.critical)
        ?it.critical
        :String(it.critical).split(';');

      values.forEach(function(value){
        var n=Number(value);
        if(Number.isFinite(n)&&n>1&&criticalEquipment.indexOf(n)<0){
          criticalEquipment.push(n);
        }
      });
    });

    criticalEquipment.sort(function(a,b){return a-b;});

    var criticalMod=totalMod('critical');
    var criticalValues=[1].concat(criticalEquipment);

    // Los ajustes manuales añaden críticos consecutivos.
    if(criticalMod>0){
      for(var ci=0;ci<criticalMod;ci++){
        criticalValues.push(Math.max.apply(null,criticalValues)+1);
      }
    }

    criticalValues.sort(function(a,b){return a-b;});

    var criticalHtml=
      '<span>Dados por tirada · '+
      '<span class="'+(criticalEquipment.length||criticalMod!==0?'mod':'')+'">Crítico '+criticalValues.join(', ')+'</span></span>'+
      '<span style="float:right;display:flex;gap:5px">'+
      modButton('critical',-1,true)+
      modButton('critical',1,true)+
      '</span>';
    $('clase').innerHTML=
      '<div class="row"><div><h2>Clase</h2><div class="cls-name">'+esc(c.name)+'</div>'+
      '<div class="muted small">'+esc(classLine(c))+'</div></div>'+
      '<button class="btn ghost" data-act="pickStart">Cambiar clase de partida</button></div>'+
      '<div class="label">Habilidad pasiva</div><div class="sub">'+passiveHtml(c.passive)+'</div>'+
      '<div class="label">Atributos</div><div class="grid2">'+attrs+'</div>'+
      '<div class="label">Fase y movimiento</div><div class="grid2">'+
      '<div class="tile"><span class="k">FASE</span><span class="v txt'+tone(c.phase-r.ph)+'">'+PHASES[r.ph-1]+'</span><span class="s">base '+PHASES[c.phase-1]+'</span></div>'+
      '<div class="tile"><span class="k">MOVIMIENTO</span><span class="v'+tone(mvD)+'">'+MOVE[r.ph-1]+'</span><span class="s">'+sub(MOVE[c.phase-1],mvD)+'</span></div></div>'+
      '<div class="label">'+criticalHtml+'</div><div class="grid4">'+dice+'</div>'+
      '<div class="legend"><span><i class="up"></i>Valor incrementado</span><span><i class="down"></i>Valor disminuido</span></div>';
  }

  function renderHabilidades(){
    var h=hero(), c=cls(h.classId);

    $('habilidades').innerHTML='<h2>Habilidades equipadas</h2>'+
      (!c?'<p class="muted">Elige primero una clase para aprender habilidades.</p>':'')+
      h.skills.map(function(id,i){
        var s=skill(id);

        return '<div class="item"><div style="display:flex;gap:10px;flex:1 1 200px;min-width:0"><span class="badge">'+(i+1)+'</span>'+
          '<div class="body"><span class="t">'+(s?esc(s.name):'Ranura vacía')+'</span>'+
          '<span class="small" style="color:var(--gold)">'+(s?esc(skillMeta(s)):'Sin habilidad')+'</span>'+
          '<span class="muted">'+(s?esc(s.note):'Elige una habilidad de la base de datos.')+'</span>'+
          (s?chipsHtml(skillChips(s),false):'')+
          '</div></div>'+
          '<div class="acts">'+
          (c?'<button class="btn dark" data-act="pickSkill" data-a="'+i+'">Cambiar</button>'+
          (s?'<button class="btn dark" data-act="clrSkill" data-a="'+i+'">Quitar</button>':''):'')+'</div></div>';
      }).join('');
  }

  function renderEquipo(){
    var h=hero(), c=cls(h.classId);
    $('equipo').innerHTML='<h2>Equipo</h2>'+
      (!c?'<p class="muted">Elige primero una clase para equipar objetos.</p>':'')+
      SLOTS.map(function(sl){
        var it=item(h.equip[sl.id]);
        return '<div class="item"><div class="body"><span class="label">'+esc(sl.label)+'</span>'+
          '<span class="t">'+(it?esc(it.name):'Sin equipar')+'</span>'+
          (it?chipsHtml(itemChips(it),true)+'<span class="muted">'+esc(it.note)+'</span>':'<span class="muted">Elige un objeto de la base de datos.</span>')+'</div>'+
          '<div class="acts">'+(c?'<button class="btn dark" data-act="pickEquip" data-a="'+sl.id+'">Cambiar</button>':'')+
          (it?'<button class="btn dark" data-act="clrEquip" data-a="'+sl.id+'">Quitar</button>':'')+'</div></div>';
      }).join('');
  }

  function renderSheet(){
    var sh=$('sheet');
    if(!picker){sh.hidden=true;return;}

    var h=hero(), title='', hint='Las opciones salen de la base de datos del juego.', opts=[];

    if(picker.type==='class'||picker.type==='start'){
      var cur=cls(h.classId);
      var co=function(c){
        return {id:c.id,t:c.name,s:'Nivel '+c.lvl+' · '+c.rama+' · PS '+c.hp+' · '+PHASES[c.phase-1]+' · '+c.passive,cur:c.id===h.classId};
      };
      opts=[];
      if(picker.type==='class'){
        if(!cur){picker=null;sh.hidden=true;return;}
        title='Elegir evolución de '+cur.name;
        hint='Solo las clases a las que puede evolucionar.';
        DB.classes.filter(function(c){return c.frm===cur.name;}).forEach(function(c){opts.push(co(c));});
      }else{
        title='Clase de partida';
        hint='Solo para preparar la partida: reinicia XP, PS y habilidades.';
        [1,2,3].forEach(function(n){
          opts.push({head:'Nivel '+n});
          DB.classes.filter(function(c){return c.lvl===n;}).forEach(function(c){opts.push(co(c));});
        });
      }
    }else if(picker.type==='equip'){
      var sl=SLOTS.filter(function(x){return x.id===picker.slot;})[0];
      title='Elegir '+sl.label.toLowerCase();
      opts=[{id:'',t:'— Vacío —',s:'Dejar el hueco sin equipar',cur:!h.equip[sl.id]}].concat(
        DB.items.filter(function(i){return i.slot===sl.id&&itemAllowed(cls(h.classId),i);}).map(function(i){
          var ch=itemChips(i).map(function(t){return t.text;}).join(' · ');
          return {id:i.id,t:i.name,s:(ch?ch+' · ':'')+i.note,cur:i.id===h.equip[sl.id]};
        }));
    }else if(picker.type==='skill'){
      title='Elegir habilidad para la ranura '+(picker.slot+1);
      var used=h.skills.filter(function(id,i){return id&&i!==picker.slot;});
      var ch0=chain(cls(h.classId));
      var avail=DB.skills.filter(function(s){return used.indexOf(s.id)<0;});
      var so=function(s){
        var ch=skillChips(s).join(' ');
        return {id:s.id,t:s.name,s:skillMeta(s)+(ch?' · '+ch:'')+' · '+s.note,cur:s.id===h.skills[picker.slot]};
      };
      opts=[{id:'',t:'— Vacía —',s:'Dejar la ranura sin habilidad',cur:!h.skills[picker.slot]},{head:'Asociadas a la rama del héroe'}].concat(
        avail.filter(function(s){return ch0.indexOf(s.cls)>=0;}).map(so));
      hint='Solo habilidades de la clase actual y de las anteriores de su rama.';
    }else if(picker.type==='state'){
      title='Añadir estado';
      var have=h.states.map(function(s){return s.id;});
      opts=DB.states.filter(function(s){return have.indexOf(s.id)<0;}).map(function(s){
        return {id:s.id,t:s.name,s:s.note,cur:false};
      });
    }

    $('sheet-panel').innerHTML=
      '<div class="row" style="align-items:center"><h2 id="sheet-title">'+esc(title)+'</h2><button class="btn" data-act="close">Cancelar</button></div>'+
      '<div class="muted small">'+hint+'</div>'+
      opts.map(function(o){
        if(o.head) return '<div class="label" style="padding-top:8px">'+esc(o.head)+'</div>';
        return '<button class="opt" data-act="choose" data-a="'+esc(o.id)+'"'+(o.cur?' aria-current="true"':'')+'><span class="t">'+esc(o.t)+'</span><span class="muted small">'+esc(o.s)+'</span></button>';
      }).join('');

    sh.hidden=false;
    var first=$('sheet-panel').querySelector('.opt');
    if(first) first.focus();
  }

  function render(){
    S.heroes.forEach(function(x){
      if(!x.cd) x.cd=[0,0,0,0];
      if(!x.states) x.states=[];
      cleanEquipment(x);
    });

    renderHeroes();
    renderGeneral();
    renderClase();
    renderHabilidades();
    renderEquipo();
    renderSheet();

    save();
  }

  function act(a,x,y){
    var h=hero();
    if(!h) return;
    var c=cls(h.classId);
    if(!h.cd) h.cd=[0,0,0,0];

        switch(a){
      case 'hero':
        S.sel=+x;
        picker=null;
        break;
      case 'lvl':
        h.level=Math.max(1,Math.min(10,h.level+(+x)));
        break;
      case 'hp':
        if(c){h.hp=Math.max(0,Math.min(c.hp,h.hp+(+x)));}
        break;
      case 'xp':
        h.xp=Math.max(0,h.xp+(+x));
        break;
      case 'pickClass':
        picker={type:'class'};
        break;
      case 'pickStart':
        picker={type:'start'};
        break;
      case 'pickSkill':
        picker={type:'skill',slot:+x};
        break;
      case 'pickEquip':
        picker={type:'equip',slot:x};
        break;
      case 'clrSkill':
        h.skills[+x]=null;
        h.cd[+x]=0;
        break;
      case 'clrEquip':
        h.equip[x]=null;
        break;
      case 'close':
        picker=null;
        break;
      case 'choose':
        if(!picker) break;
        if(picker.type==='class'||picker.type==='start'){
          h.classId=x;
          h.xp=0;
          h.hp=cls(x).hp;
          cleanEquipment(h);
          if(picker.type==='start'){
            h.skills=[null,null,null,null];
            h.cd=[0,0,0,0];
          }
        }else if(picker.type==='equip'){
          h.equip[picker.slot]=x||null;
        }else if(picker.type==='skill'){
          h.skills[picker.slot]=x||null;
          h.cd[picker.slot]=0;
        }else if(picker.type==='state'){
          if(x&&h.states.length<MAXST){
            h.states.push({id:x,r:2});
          }
        }
        picker=null;
        break;
    }

    render();
  }

  document.addEventListener('click',function(e){
    var b=e.target.closest('[data-act]');
    if(b&&!b.disabled){
      var action=b.getAttribute('data-act');

      if(action==='adjustMod'){
        var h=hero();
        var heroIndex=S.heroes.indexOf(h);
        var heroKey=heroIndex>=0?'J'+(heroIndex+1):null;
        var stat=b.getAttribute('data-stat');
        var amount=Number(b.getAttribute('data-amount'));

        if(!heroKey) return;

        S.mods[heroKey]=S.mods[heroKey]||[];

        var mods=S.mods[heroKey];

                if(['atq','def','mag','res'].indexOf(stat)>=0){
          var currentClass=cls(h.classId);
          var currentValue=currentClass[stat]+calc(h).b[stat];

          if(currentValue+amount<1||currentValue+amount>20){
            return;
          }
        }

        // El crítico solo admite ajustes manuales positivos.
        // El mínimo siempre es 1 y el equipo no se modifica.
        if(stat==='critical'){
          var existingCritical=mods.filter(function(m){
            return m.stat==='critical';
          })[0];

          var currentCritical=existingCritical
            ?Math.max(0,Number(existingCritical.amount)||0)
            :0;

          var nextCritical=Math.max(0,currentCritical+amount);

          if(existingCritical){
            if(nextCritical===0){
              S.mods[heroKey]=mods.filter(function(m){
                return m.stat!=='critical';
              });
            }else{
              existingCritical.amount=nextCritical;
            }
          }else if(nextCritical>0){
            mods.push({
              id:String(Date.now()),
              name:'Ajuste manual',
              stat:'critical',
              amount:nextCritical
            });
          }

          render();
          return;
        }

        var existing=mods.filter(function(m){
          return m.stat===stat;
        })[0];

        if(existing){
          existing.amount=(Number(existing.amount)||0)+amount;
          if(existing.amount===0){
            mods=mods.filter(function(m){
              return m.stat!==stat;
            });
            S.mods[heroKey]=mods;
          }
        }else{
          mods.push({
            id:String(Date.now()),
            name:'Ajuste manual',
            stat:stat,
            amount:amount
          });
        }

        render();
        return;
      }

      act(action,b.getAttribute('data-a'),b.getAttribute('data-b'));
      return;
    }

    if(e.target===$('sheet')){
      picker=null;
      render();
    }
  });

  document.addEventListener('input',function(e){
    if(e.target.id==='hname'){
      hero().name=e.target.value;
      save();
      var el=document.querySelector('[data-name="'+S.sel+'"]');
      if(el) el.textContent=e.target.value||'Sin nombre';
    }else if(e.target.id==='hplayer'){
      hero().player=e.target.value;
      save();
    }
  });

  document.addEventListener('change',function(e){
    if(e.target.id==='hplayer') render();
  });

  document.addEventListener('keydown',function(e){
    if(e.key==='Escape'&&picker){
      picker=null;
      render();
    }
  });

  // lista: cuatro objetos {name, player, classId}.
  function nuevaPartida(lista){
    S=initial();
    lista.forEach(function(d,i){
      var c=cls(d.classId), x=S.heroes[i];
      x.name=String(d.name||'').trim()||'Héroe '+(i+1);
      x.player=String(d.player||'').trim();
      x.classId=c.id;
      x.hp=c.hp;
    });
    picker=null;
    save();
    render();
  }

  window.JRPG=window.JRPG||{};
  window.JRPG.heroes={
    list:function(){return S.heroes;},
    passiveHtml:passiveHtml,
    PHASES:PHASES,
    MOVE:MOVE,
    nuevaPartida:nuevaPartida,
    cls:cls,
    skill:skill,
    stDef:stDef,
    MAXST:MAXST,
    phase:function(h){return h&&h.classId?calc(h).ph:null;},
    stats:function(h){
      if(!h||!h.classId) return null;
      var c=cls(h.classId);
      var r=calc(h);
      if(!c) return null;
      return {
        atq:Math.max(1,Math.min(20,c.atq+r.b.atq)),
        def:Math.max(1,Math.min(20,c.def+r.b.def)),
        mag:Math.max(1,Math.min(20,c.mag+r.b.mag)),
        res:Math.max(1,Math.min(20,c.res+r.b.res)),
        dA:Math.max(0,c.dA+r.b.dA),
        dD:Math.max(0,c.dD+r.b.dD),
        dM:Math.max(0,c.dM+r.b.dM),
        dR:Math.max(0,c.dR+r.b.dR)
      };
    },
    maxHp:function(h){var c=h&&cls(h.classId);return c?c.hp:0;},
    xpGoal:function(h){
      var c=h&&cls(h.classId);
      return c?(XPS[c.lvl]||0):0;
    },
    save:save,
    render:render
  };

  render();
})();
