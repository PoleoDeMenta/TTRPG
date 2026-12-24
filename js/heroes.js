
// Panel de héroes y sincronización compartida con Supabase.
(function(){
  var KEY='panel-heroes-v4', MAXST=3, XPS={1:30,2:40};
  var PHASES=['Muy rápida','Rápida','Normal','Lenta'], MOVE=[5,4,3,2];
  var ATTRS=[['ATQ','atq','ATAQUE'],['DEF','def','DEFENSA'],['MAG','mag','MAGIA'],['RES','res','RESISTENCIA']];
  var DICE=[['dA','Ataque','dATQ'],['dD','Defensa','dDEF'],['dM','Magia','dMAG'],['dR','Resistencia','dRES']];
  var SLOTS=[{id:'arma',label:'Arma'},{id:'armadura',label:'Armadura'},{id:'accesorio',label:'Accesorio'},{id:'gema',label:'Gema'},{id:'invocacion',label:'Invocación'}];

  var DB=window.DB;
  var SESSION=null;
  var supabase=JRPG.supabase;
  var remoteReady=false;
  var remoteSaving={},remotePending={},remoteVersion={};
  var remoteRows=[];
  var remotePlayers=[];
  var channel=null;
  var nameTimer=null;
  var actionNotice='';
  var remoteActions = [];
  var actionChannel = null;
  var onSetupStatus = null;
  var combatModifiers = {
    J1: [],
    J2: [],
    J3: [],
    J4: []
  };

  function checkSetupStatus(){
    var complete=S.heroes.length===4&&S.heroes.every(function(h,i){
      var name=String(h.name||'').trim();
      return !!h.classId&&!!name&&name!=='HÉROE '+(i+1);
    });

    if(typeof onSetupStatus==='function'){
      onSetupStatus(complete);
    }
  }

  function initial(){
    return {
      sel:0,
      heroes:[1,2,3,4].map(function(n){
        return {
          name:'HÉROE '+n,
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

  var savedState=load(), S=savedState||initial(), picker=null, resetArmed=false;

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

    (heroKey&&combatModifiers[heroKey]?combatModifiers[heroKey]:[]).forEach(function(m){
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

  // --- Sincronización remota ---

  function isDirector(){
    if(!SESSION) return false;
    if(SESSION.role==='director'||SESSION.isDirector===true) return true;
    var p=remotePlayers.filter(function(x){return x.id===SESSION.playerId;})[0];
    return !!p&&p.role==='director';
  }

  function visibleIndexes(){
    if(!SESSION||isDirector()) return [0,1,2,3];
    var indexes=[];
    remoteRows.forEach(function(row){
      if(row.assigned_player_id===SESSION.playerId){
        var n=parseInt(String(row.hero_key).replace('J',''),10)-1;
        if(n>=0&&n<4) indexes.push(n);
      }
    });
    return indexes;
  }

  function blankHero(index,name){
    return {
      name:name||'HÉROE '+(index+1),
      classId:null,
      xp:0,
      hp:0,
      equip:{arma:null,armadura:null,accesorio:null,gema:null,invocacion:null},
      skills:[null,null,null,null],
      cd:[0,0,0,0],
      states:[]
    };
  }

  function normaliseHero(data,index,displayName){
    var h=blankHero(index,displayName);
    if(!data||typeof data!=='object') return h;

    h.name=data.name||displayName||h.name;
    h.classId=data.classId||null;
    h.xp=Number(data.xp)||0;
    h.hp=Number(data.hp)||0;
    h.equip=Object.assign(h.equip,data.equip||{});
    h.skills=Array.isArray(data.skills)?data.skills.slice(0,4):h.skills;
    h.cd=Array.isArray(data.cd)?data.cd.slice(0,4):h.cd;
    h.states=Array.isArray(data.states)?data.states:[];
    while(h.skills.length<4) h.skills.push(null);
    while(h.cd.length<4) h.cd.push(0);
    return h;
  }

  function heroData(h){
    return {
      name:h.name,
      classId:h.classId,
      xp:h.xp,
      hp:h.hp,
      equip:h.equip,
      skills:h.skills,
      cd:h.cd,
      states:h.states
    };
  }

  async function loadCombatModifiers(){
    if(!SESSION||!supabase) return;

    try{
      var result=await supabase.from('jrpg_games')
        .select('combat_data')
        .eq('id',SESSION.gameId)
        .single();

      if(result.error) throw result.error;

      var data=result.data.combat_data||{};
      var mods=data.modifiers||{};

      ['J1','J2','J3','J4'].forEach(function(key){
        combatModifiers[key]=Array.isArray(mods[key])?mods[key]:[];
      });

      render();
      if(JRPG.combate) JRPG.combate.render();
    }catch(error){
      console.error('Error cargando modificadores:',error.message||error);
    }
  }

  async function saveCombatModifiers(h){
    if(!SESSION||!supabase) return;

    var heroIndex=S.heroes.indexOf(h);
    if(heroIndex<0) return;

    var heroKey='J'+(heroIndex+1);

    try{
      var result=await supabase.rpc('jrpg_set_combat_modifiers',{
        p_game_id:SESSION.gameId,
        p_hero_key:heroKey,
        p_modifiers:combatModifiers[heroKey]
      });

      if(result.error) throw result.error;

      render();
    }catch(error){
      console.error('Error guardando modificadores:',error.message||error);
      alert('No se pudieron guardar los modificadores: '+(error.message||error));
    }
  }

  async function saveRemote(h){
    if(!SESSION||!remoteReady||!supabase||!h) return;

    var index=S.heroes.indexOf(h);
    if(index<0) return;

    var key='J'+(index+1);
    var allowed=isDirector()||remoteRows.some(function(row){
      return row.hero_key===key&&row.assigned_player_id===SESSION.playerId;
    });
    if(!allowed) return;

    remoteVersion[key]=(remoteVersion[key]||0)+1;

    // Si ya hay un guardado en curso, se repite al terminar.
    if(remoteSaving[key]){
      remotePending[key]=true;
      return;
    }

    remoteSaving[key]=true;
    try{
      do{
        remotePending[key]=false;
        var result=await supabase.rpc('jrpg_save_hero',{
          p_game_id:SESSION.gameId,
          p_hero_key:key,
          p_hero_data:heroData(S.heroes[index])
        });
        if(result.error) throw result.error;
      }while(remotePending[key]);
    }catch(error){
      console.error('Error guardando '+key+' en Supabase:',error.message||error);
    }finally{
      remoteSaving[key]=false;
      // Invalida las lecturas lanzadas mientras se guardaba.
      remoteVersion[key]++;
    }
  }

  async function loadRemote(){
    if(!SESSION||!supabase) return;

    try{
      var versiones=Object.assign({},remoteVersion);
      var results=await Promise.all([
        supabase.from('jrpg_heroes')
          .select('hero_key, display_name, assigned_player_id, hero_data')
          .eq('game_id',SESSION.gameId),
        supabase.from('jrpg_players')
          .select('id, display_name, role')
          .eq('game_id',SESSION.gameId),
        supabase.from('jrpg_actions')
          .select('hero_key, skill_id, status')
          .eq('game_id',SESSION.gameId)
      ]);

      if(results[0].error) throw results[0].error;
      if(results[1].error) throw results[1].error;
      if(results[2].error) throw results[2].error;

      remoteRows=results[0].data||[];
      remotePlayers=results[1].data||[];
      remoteActions=results[2].data||[];

      remoteRows.forEach(function(row){
        var index=parseInt(String(row.hero_key).replace('J',''),10)-1;
        if(index<0||index>3) return;

        var incoming=normaliseHero(row.hero_data,index,row.display_name);
        // No pisar cambios locales posteriores a esta lectura.
        if(remoteSaving[row.hero_key]||
          remoteVersion[row.hero_key]!==versiones[row.hero_key]) return;

        if(JSON.stringify(heroData(S.heroes[index]))!==JSON.stringify(heroData(incoming))){
          S.heroes[index]=incoming;
        }
      });

      var visible=visibleIndexes();
      if(visible.length&&!visible.includes(S.sel)) S.sel=visible[0];

      remoteReady=true;
      checkSetupStatus();

      // No redibujar la ficha mientras se está editando el nombre.
      if(document.activeElement.id!=='hname'){
        render();
      }
    }catch(error){
      console.error('Error cargando héroes:',error.message||error);
    }
  }

  function mount(session,statusCallback){
    SESSION=session;
    onSetupStatus=statusCallback||null;
    remoteReady=false;

    if(channel){
      supabase.removeChannel(channel);
      channel=null;
    }

    if(actionChannel){
      supabase.removeChannel(actionChannel);
      actionChannel=null;
    }

    loadRemote();
    loadCombatModifiers();

    channel=supabase
      .channel('jrpg-heroes-'+session.gameId)
      .on('postgres_changes',{
        event:'*',
        schema:'public',
        table:'jrpg_heroes',
        filter:'game_id=eq.'+session.gameId
      },function(){
        loadRemote();
      })
      .on('postgres_changes',{
        event:'*',
        schema:'public',
        table:'jrpg_players',
        filter:'game_id=eq.'+session.gameId
      },function(){
        loadRemote();
      })
      .on('postgres_changes',{
        event:'UPDATE',
        schema:'public',
        table:'jrpg_games',
        filter:'id=eq.'+session.gameId
      },function(){
        loadCombatModifiers();
      })
      .subscribe(function(status,error){
        console.log('Realtime héroes:',status,error||'');
      });

    actionChannel=supabase
      .channel('jrpg-hero-actions-'+session.gameId)
      .on('postgres_changes',{
        event:'*',
        schema:'public',
        table:'jrpg_actions',
        filter:'game_id=eq.'+session.gameId
      },function(){
        loadRemote();
      })
      .subscribe(function(status,error){
        console.log('Realtime acciones héroes:',status,error||'');
      });
  }

  function renderEmptyAccess(){
    $('heroes').innerHTML='';
    $('general').innerHTML='<div class="sub"><h2>Esperando héroes</h2><p class="muted">Todavía no tienes ningún héroe reservado. Cuando reserves uno aparecerá aquí.</p></div>';
    $('clase').innerHTML='';
    $('estados').innerHTML='';
    $('habilidades').innerHTML='';
    $('equipo').innerHTML='';
    $('sheet').hidden=true;
  }

  // --- Renderizado de fichas ---

  function renderHeroes(){
    var indexes=visibleIndexes();
    $('heroes').innerHTML=indexes.map(function(i){
      var h=S.heroes[i], c=cls(h.classId);
      var row=remoteRows.filter(function(r){return r.hero_key==='J'+(i+1);})[0];
      var owner=row&&row.assigned_player_id
        ?remotePlayers.filter(function(p){return p.id===row.assigned_player_id;})[0]
        :null;

      return '<button class="hbtn" data-act="hero" data-a="'+i+'" aria-pressed="'+(i===S.sel)+'">'+
        '<span class="n">HÉROE '+(i+1)+'</span>'+
        '<span class="nm" data-name="'+i+'">'+esc(h.name||'Sin nombre')+'</span>'+
        '<span class="cl">'+(c?esc(c.name)+' · '+h.hp+'/'+c.hp:'Sin clase')+'</span>'+
        (isDirector()?'<span class="muted small">'+(owner?'Jugador: '+esc(owner.display_name):'Sin jugador asignado')+'</span>':'')+
        '</button>';
    }).join('');
  }

  function renderGeneral(){
    var h=hero(), c=cls(h.classId);

    if(!c){
      $('general').innerHTML=
        '<div class="row"><div class="field"><label class="label" for="hname">Nombre</label>'+
        '<input id="hname" value="'+esc(h.name)+'" autocomplete="off"></div></div>'+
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
    var mods=heroKey?combatModifiers[heroKey]||[]:[];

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

  function renderEstados(){
    var h=hero(), full=h.states.length>=MAXST;
    var list=h.states.length?h.states.map(function(s,i){
      var d=stDef(s.id);
      if(!d) return '';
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
    var h=hero(), c=cls(h.classId);
    var heroKey='J'+(S.heroes.indexOf(h)+1);

    $('habilidades').innerHTML='<h2>Habilidades equipadas</h2>'+
      (actionNotice?'<p class="muted">'+esc(actionNotice)+'</p>':'')+
      (!c?'<p class="muted">Elige primero una clase para aprender habilidades.</p>':'')+
      h.skills.map(function(id,i){
        var s=skill(id), left=(h.cd&&h.cd[i])||0;
        var charging=remoteActions.some(function(a){
          return a.hero_key===heroKey&&
            a.skill_id===id&&
            a.status==='charging';
        });

        var action='';
        if(s&&SESSION&&!isDirector()){
          action='<button class="btn gold" data-act="prepareSkill" data-a="'+i+'"'+(left||charging?' disabled':'')+'>Preparar acción</button>';
        }else if(s&&!SESSION){
          action='<button class="btn gold" data-act="useSkill" data-a="'+i+'">Usada</button>';
        }

        return '<div class="item"><div style="display:flex;gap:10px;flex:1 1 200px;min-width:0"><span class="badge">'+(i+1)+'</span>'+
          '<div class="body"><span class="t">'+(s?esc(s.name):'Ranura vacía')+'</span>'+
          '<span class="small" style="color:var(--gold)">'+(s?esc(skillMeta(s)):'Sin habilidad')+'</span>'+
          '<span class="muted">'+(s?esc(s.note):'Elige una habilidad de la base de datos.')+'</span>'+
          (s?chipsHtml(skillChips(s),false)+(charging?'<div class="chips"><span class="chip cool">En carga</span></div>':(left?'<div class="chips"><span class="chip cool">En recarga · '+left+(left===1?' ronda':' rondas')+'</span></div>':'')):'')+
          '</div></div>'+
          '<div class="acts">'+action+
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
    var indexes=visibleIndexes();
    if(SESSION&&!isDirector()&&!indexes.length){
      renderEmptyAccess();
      save();
      return;
    }

    if(indexes.length&&!indexes.includes(S.sel)) S.sel=indexes[0];

    S.heroes.forEach(function(x){
      if(!x.cd) x.cd=[0,0,0,0];
      if(!x.states) x.states=[];
      cleanEquipment(x);
    });

    renderHeroes();
    renderGeneral();
    renderClase();
    renderEstados();
    renderHabilidades();
    renderEquipo();
    renderSheet();

    var rb=$('reset');
    if(rb) rb.textContent=resetArmed?'¿Seguro? Pulsa otra vez':'Restaurar héroes de ejemplo';
    save();
  }

  async function prepareSkill(slot){
    var h=hero();
    var id=h.skills[slot];
    var s=skill(id);

    if(!s||!SESSION||isDirector()) return;

    if((h.cd[slot]||0)>0){
      actionNotice='Esta habilidad todavía está en recarga.';
      render();
      return;
    }

    actionNotice='Enviando acción...';
    render();

    try{
      var game=await supabase.from('jrpg_games')
        .select('combat_round')
        .eq('id',SESSION.gameId)
        .single();

      if(game.error) throw game.error;

      var result=await supabase.rpc('jrpg_save_action',{
        p_game_id:SESSION.gameId,
        p_hero_key:'J'+(S.heroes.indexOf(h)+1),
        p_round:game.data.combat_round,
        p_action_type:s.charged?'charged':'skill',
        p_skill_id:id,
        p_target:''
      });

      if(result.error) throw result.error;

      actionNotice=s.charged
        ?'Habilidad cargada preparada. Esperando al director.'
        :'Acción preparada. Esperando al director.';
    }catch(error){
      console.error('Error preparando acción:',error);
      actionNotice='No se pudo preparar la acción: '+(error.message||error);
    }

    render();
  }

  function act(a,x,y){
    var h=hero();
    if(!h) return;
    var c=cls(h.classId);
    if(!h.cd) h.cd=[0,0,0,0];

    var changed=false;

    switch(a){
      case 'hero':
        S.sel=+x;
        picker=null;
        break;
      case 'lvl':
        h.level=Math.max(1,Math.min(10,h.level+(+x)));
        changed=true;
        break;
      case 'hp':
        if(c){h.hp=Math.max(0,Math.min(c.hp,h.hp+(+x)));changed=true;}
        break;
      case 'xp':
        h.xp=Math.max(0,h.xp+(+x));
        changed=true;
        break;
      case 'pickClass':
        picker={type:'class'};
        break;
      case 'pickStart':
        picker={type:'start'};
        break;
      case 'prepareSkill':
        prepareSkill(+x);
        return;
      case 'useSkill':
        if(h.skills[+x]){h.cd[+x]=skill(h.skills[+x]).cd;changed=true;}
        break;
      case 'cdMinus':
        h.cd[+x]=Math.max(0,h.cd[+x]-1);
        changed=true;
        break;
      case 'cdReset':
        h.cd[+x]=0;
        changed=true;
        break;
      case 'pickSkill':
        picker={type:'skill',slot:+x};
        break;
      case 'pickEquip':
        picker={type:'equip',slot:x};
        break;
      case 'pickState':
        if(h.states.length<MAXST) picker={type:'state'};
        break;
      case 'clrSkill':
        h.skills[+x]=null;
        h.cd[+x]=0;
        changed=true;
        break;
      case 'clrEquip':
        h.equip[x]=null;
        changed=true;
        break;
      case 'stR':
        var st=h.states[+x];
        if(st){
          st.r+=(+y);
          if(st.r<1) h.states.splice(+x,1);
          changed=true;
        }
        break;
      case 'stDel':
        h.states.splice(+x,1);
        changed=true;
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
          changed=true;
        }else if(picker.type==='equip'){
          h.equip[picker.slot]=x||null;
          changed=true;
        }else if(picker.type==='skill'){
          h.skills[picker.slot]=x||null;
          h.cd[picker.slot]=0;
          changed=true;
        }else if(picker.type==='state'){
          if(x&&h.states.length<MAXST){
            h.states.push({id:x,r:2});
            changed=true;
          }
        }
        picker=null;
        break;
      case 'reset':
        if(SESSION) return;
        if(!resetArmed){
          resetArmed=true;
          render();
          setTimeout(function(){
            if(resetArmed){resetArmed=false;render();}
          },4000);
          return;
        }
        S=initial();
        picker=null;
        resetArmed=false;
        changed=true;
        break;
    }

    render();
    checkSetupStatus();
    if(changed) saveRemote(h);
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

        combatModifiers[heroKey]=combatModifiers[heroKey]||[];

        var mods=combatModifiers[heroKey];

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
              combatModifiers[heroKey]=mods.filter(function(m){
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
          saveCombatModifiers(h);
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
            combatModifiers[heroKey]=mods;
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
        saveCombatModifiers(h);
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
      checkSetupStatus();

      var el=document.querySelector('[data-name="'+S.sel+'"]');
      if(el) el.textContent=e.target.value||'Sin nombre';

      if(nameTimer) clearTimeout(nameTimer);
      nameTimer=setTimeout(function(){
        saveRemote(hero());
      },500);
    }
  });

  document.addEventListener('keydown',function(e){
    if(e.key==='Escape'&&picker){
      picker=null;
      render();
    }
  });

  function nuevaPartida(classIds){
    if(SESSION) return;

    S={
      sel:0,
      heroes:classIds.map(function(id,i){
        var c=cls(id)||DB.classes.filter(function(x){return x.lvl===1;})[0];
        return {
          name:'HÉROE '+(i+1),
          classId:c.id,
          xp:0,
          hp:c.hp,
          equip:{arma:null,armadura:null,accesorio:null,gema:null,invocacion:null},
          skills:[null,null,null,null],
          cd:[0,0,0,0],
          states:[]
        };
      })
    };
    picker=null;
    resetArmed=false;
    save();
    render();
    checkSetupStatus();
  }

  window.JRPG=window.JRPG||{};
  window.JRPG.heroes={
    list:function(){return S.heroes;},
    hadSaved:!!savedState,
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
    saveRemote:function(h){return saveRemote(h);},
    render:render,
    mount:mount
  };

  render();
})();
