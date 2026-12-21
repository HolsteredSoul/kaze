// Wind Dojo shares the campaign's dialogs, input labels and menu navigation.
(() => {
  'use strict';
  const names=['Twin Cut','Still Guard','Sky Splitter','Reed Heron','Iron Ox','Storm Fox'];
  const drills=['Tap twice in rhythm','Turn a strike aside','Spend focus in midair'];
  const use=['When a blade lands, send a second cut on the gold rings.',
    'Stay grounded. Tap blade on the gold diamond to turn fire back.',
    'Earn two focus with Twin Cuts or guards. Jump and cut through an open ward.'];
  const marks=r=>r?1+(r.honors&1)+(r.honors>>1):0;
  const total=records=>records.slice(3).reduce((n,r)=>n+marks(r),0);
  function rank(records){
    return total(records)===9?'Wind master':['Novice','Initiate','Defender','Adept','Duelist','Blademaster','Wind champion'][records.length];
  }
  const focus=n=>['◇ ◇','◆ ◇','◆ ◆'][n];

  function create({$,button,icon,text,stamp,dialog}){
    function menu(records,art){
      const current=records.length<6?records.length:
        3+Math.max(0,records.slice(3).findIndex(r=>marks(r)<3));
      function tile(name,i){
        const r=records[i], locked=i>records.length;
        const status=r?(i<3?'Learned':'★'.repeat(marks(r))+'☆'.repeat(3-marks(r)))+' · '+stamp(r.time):
          locked?icon('lock')+' Locked':i<3?'Train →':'Spar →';
        return '<button class="boutTile" data-action="bout-'+i+'"'+(locked?' disabled':'')+(i===current?' data-next':'')+'>'+
          (i<3?icon(['blade','seal','jump'][i])+'<b>'+name+'</b><span>'+drills[i]+'</span>':
            '<canvas width="480" height="270" aria-hidden="true"></canvas><b>'+name+'</b>')+
          '<small>'+status+'</small></button>';
      }
      const row=i=>'<div class="boutRow">'+names.slice(i,i+3).map((n,j)=>tile(n,i+j)).join('')+'</div>';
      dialog('dojo',rank(records)+' · '+Math.min(3,records.length)+'/3 techniques · '+total(records)+'/9 marks','Wind Dojo',
        row(0)+'<div class="eyebrow">Sparring partners</div>'+row(3)+
        '<div class="boutRow dojoFoot">'+button('title',icon('back')+' Title')+button('guide',icon('guide')+' Blade guide')+
        button('stage-3',icon('dragon')+' Dragon’s Wake')+'</div>');
      $('paper').querySelectorAll('.boutTile canvas').forEach((canvas,i)=>{
        const c=canvas.getContext('2d');
        c.scale(.375,.375);
        KazeDojoArt.preview(c,art,i+3);
      });
    }
    function next(){return $('paper').querySelector('[data-next]')}
    function neighbor(el,offset){
      const rows=[...$('paper').querySelectorAll('.boutRow')];
      const row=rows.indexOf(el.parentNode),col=[...el.parentNode.children].indexOf(el);
      for(let n=1;n<=rows.length;n++){
        const target=rows[(row+offset*n+rows.length)%rows.length];
        const choices=[...target.children];
        const pick=choices.findLast((e,i)=>i<=col&&!e.disabled)||choices.find(e=>!e.disabled);
        if(pick)return pick;
      }
    }
    function guide(k){
      dialog('guide','Wind Dojo · Blade guide','Read your opponent',
        '<div class="dojoGuide"><p>Move with <b>'+k.move+'</b>. Jump with <b>'+k.jump+'</b> and press again to dash. Attack with <b>'+k.blade+'</b>.</p>'+
        '<p><b>Twin Cut</b> · Land a cut. Release and tap again when the gold rings appear.</p>'+
        '<p><b>Still Guard</b> · Stay grounded. Tap blade on the gold diamond. Jump red sweeps or move clear.</p>'+
        '<p><b>Sky Splitter</b> · Each Twin Cut or guard fills one diamond. With both full, jump and tap blade at close range.</p>'+
        '<p>Win to advance. Earn extra marks for taking no hits and for landing all three techniques in a win. Try 75% pace from Pause.</p>'+
        '<p>Lessons also unlock these techniques in Dragon’s Wake. Guard fire and strike the open ward.</p></div>'+button('back',icon('back')+' Back'));
    }
    function pause(d,prefs,disconnected){
      dialog('pause',disconnected?'Controller disconnected':'Wind Dojo · '+names[d.index],'Paused',
        button('resume','Resume','brush')+button('restart','Try again')+button('guide','Blade guide')+button('dojo','Wind Dojo')+
        '<div class="options"><button data-action="slow" aria-pressed="'+prefs.slow+'">Pace '+(prefs.slow?'75%':'100%')+'</button>'+
        '<button data-action="sound" aria-pressed="'+!prefs.mute+'">Sound '+(prefs.mute?'off':'on')+'</button></div>');
    }
    function results(d,records,before){
      const i=d.index,r=records[i];
      const tip=d.guards===0?'Stay on the ground and tap blade on the gold diamond.':
        d.twins===0?'After a guard, tap blade once and again on the rings.':
        d.splits===0?'With both diamonds full, jump and tap blade up close.':'Jump the low sweep and attack as your partner recovers.';
      const earned=d.won&&marks(r)>marks(before[i]);
      const honors=d.lesson?'<b>Dragon’s Wake</b> · '+use[i]:d.won?
        '<b>'+(earned?'Marks earned':'Marks held')+' · '+total(records)+'/9</b><br>'+
        ['Victory','No hits','All three techniques'].map((name,j)=>((!j||r.honors&j)?'★ ':'☆ ')+name).join('　'):tip;
      const stats=d.lesson?'':'<div class="dojoStats">Twin Cuts '+d.twins+'　 Guards '+d.guards+'　 Splitters '+d.splits+'　 Hits taken '+d.hitsTaken+'</div>';
      dialog('boutEnd',names[i]+' · '+rank(records),d.lesson?'Technique learned':d.won?'Duel won':'Duel lost',
        '<div class="boutScore">'+stamp(d.clock)+(r?'　 Best '+stamp(r.time):'')+stats+'<p>'+honors+'</p></div>'+
        (!d.won?button('restart','Try again','brush'):i===5?button('stage-3','Dragon’s Wake','brush'):button('bout-'+(i+1),names[i+1],'brush'))+
        '<div class="dojoFoot">'+(d.won?button('restart','Replay'):'')+button('dojo','Wind Dojo')+button('title','Title')+'</div>');
    }
    function prepare(d){
      function bar(id,name){
        return '<div class="dojoBar"><div>'+name+'<span id="'+id+'Count"></span></div><div class="dojoGauge"><b id="'+id+'"></b></div></div>';
      }
      $('boutHUD').innerHTML='<div class="dojoBars">'+bar('myLife',d.lesson?'Lesson '+(d.index+1)+' · '+names[d.index]:'Kaze')+
        bar('theirLife',names[3+d.index%3])+'</div><div id="boutPrompt"><b id="coach"></b><span id="boutKeys"></span></div>';
    }
    function draw(d,k){
      const r=d.rival;
      function health(id,f){
        text($(id+'Count'),d.lesson?'':f.hp+' / '+f.maxHp);
        $(id).style.transform='scaleX('+f.hp/f.maxHp+')';
      }
      health('myLife',d.player); health('theirLife',r);
      const cue=$('coach');
      cue.classList.toggle('now',d.twin||r.parry);
      text(cue,d.hint);
      text($('boutKeys'),k.move+' Move　'+k.jump+' Jump　'+(k.blade==='Blade'?'Blade':k.blade+' Cut')+(d.index>=2?'　'+focus(d.focus)+' Focus':''));
    }
    function dragon(g,k){
      const b=g.boss,cue=$('bladeCue');
      cue.hidden=!b.arena||!!g.dead;
      if(cue.hidden)return;
      cue.classList.toggle('now',!!b.guardWave||b.twinReady);
      text(cue,(g.training>=3?focus(b.focus)+'　':'')+(b.guardWave?'Still Guard · '+k.blade:b.twinReady?'Twin Cut · '+k.blade:
        g.time<b.readyAt?'Recover your stance':
        b.focus===2&&b.open?'Sky Splitter · '+(g.player.grounded?k.jump+' + ':'')+k.blade:
        b.open?'Wind blade · '+k.blade:g.training>=2?'Guard on gold':'Cut again on gold'));
    }
    return {menu,next,neighbor,guide,pause,results,prepare,draw,dragon};
  }
  globalThis.KazeDojoUI={create,names};
})();
