// The campaign map and journal are views of the same save. Film slot 7
// remains Home waters, so chapter numbers never double as gallery indices.
(() => {
  'use strict';
  const J=KazeJourneys, P=KazePaths;
  const goals=[
    'A year ago, Kaze’s brother Ren vanished with the fleet. Now the young courier has his letter.',
    'Follow the gold fleck in Ren’s letter to the citadel.',
    'Trace the chains across the moon. What holds the fleet?',
    'Cut three bindings to free the dragon. Watch for fire.',
    'Ring the blue bells so Ren can find the lost boat.',
    'The sky gates are frozen. Carry a live coal from the peak.',
    'Take the ember through three rings to thaw the fleet.',
    'Three taps at the window. Follow the thread of Aya, Kaze’s mother.',
    'Find out why Aya’s name is caught in the loom.',
    'Release Aya’s last thread to send every sailor’s name home.'
  ];
  function create({button,icon,dialog,images,numeral,names,landscapes,recordTime}) {
    const image=key=>'<img alt="" src="'+images[key].src+'">';
    const art=[...landscapes,'tide','moon','stars'];
    const chapter=i=>numeral[i]+' · '+names[i];
    const done=(p,i)=>!!(i<7?p.clears&(1<<i):p.windClears&(1<<(i-7)));
    const back=()=>button('title',icon('back')+' Title','back');
    const footer=(...links)=>'<div class="folioFoot">'+links.join('')+'</div>';
    function destination(p) {
      if(P.renPending(p.paths))return ['Continue as Ren','The crossing · Steer past the reefs and answer Kaze with two knocks.'];
      const fork=P.pending(p.paths);
      if(fork!==null)return ['Choose Your Path',chapter(fork)+' · '+P.chapters[fork].decision.title];
      const i=J.resume(p);
      if(i===null)return ['Journey Complete','Ten chapters delivered. Revisit your route or begin a new journey on the map.'];
      if(i===0&&!p.clears&&!p.windClears)return ['Begin Journey',goals[0]];
      return ['Continue · '+numeral[i],names[i]+' · '+(i===0?'Return to the beginning of Kaze’s journey.':goals[i])];
    }
    function map(p,route,practice=false,sailed='') {
      const ren=P.renPending(p.paths),fork=P.pending(p.paths);
      const next=ren||fork!==null?-1:J.resume(p);
      const world=P.world(p.paths,7);
      const cells=names.map((name,i)=>{
        const open=J.available(p,i),r=i<7?p.bests[i]:p.wind[i-7];
        const current=!practice&&next===i;
        const action=practice?'practice-'+i:i<7?'stage-'+i:'wind-'+(i-7);
        const progress=!open?icon('lock')+' Clear '+numeral[i-1]:
          current?'▶ Next':practice?'Practice':done(p,i)?'✓ Clear':r?'Replay':'Open';
        return '<button class="stop'+(current?' current':'')+'" '+(open?'':'disabled')+' data-action="'+action+'">'+
          image(art[i])+([0,4,7].includes(i)?'<em>Act '+(i===0?'I':i===4?'II':'III')+'</em>':'')+
          '<b>'+chapter(i)+'</b><small>'+progress+
          (r?' <span>'+icon('seal')+r.seals+'/3</span>':'')+'</small></button>';
      });
      const status=ren?'▶ Take the helm':world.rescued?'✓ Boat rescued':world.answered?'✓ Answered':
        P.renSkipped(p.paths)?'Skipped':done(p,4)?'Earlier voyage':'After V';
      const crossing='<button class="stop crossing'+(ren&&!practice?' current':'')+'" '+
        (practice?'data-action="ren"':ren?'data-action="begin"':'disabled')+'>'+
        image('send')+'<b>Ren’s crossing</b><small>'+(practice?'Sail for practice':status)+'</small></button>';
      const path=practice?button('rehearse',image('storm')+'<b>Try a path</b><small>IV–V · Spoilers</small>','stop'):
        J.available(p,7)?button('wind',image('stars')+'<b>Act III path</b><small>'+ (route==='gale'?'Gale':'Beacon')+' · Change</small>','stop'):
        '<div class="stop sealed">'+icon('lock')+'<b>Act III path</b><small>Clear VII</small></div>';
      const grid='<div class="itinerary"><div id="levels">'+cells.slice(0,7).join('')+'</div>'+
        crossing+cells.slice(7).join('')+path+'</div>';
      const count=names.filter((_,i)=>done(p,i)).length;
      const tips=practice?sailed||'Play unlocked chapters, sail as Ren or try a path. Story and records stay unchanged.':
        !ren&&fork!==null?button('begin','Choose Your Path · '+P.chapters[fork].decision.title,'pendingChoice')+
          '<span>Starting a chapter leaves this choice open.</span>':
        '✓ This journey　 '+icon('seal')+' Best seals　 ·　 Complete a chapter to open the next.';
      dialog(practice?'free':'chapters',practice?'Practice · No progress saved':count+' of 10 chapters · This journey',
        practice?'Free Play':'Journey Map','<div class="mapNote">'+tips+'</div>'+grid+
        (practice?footer(back(),button('chapters','Journey Map','back')):
          footer(back(),button('gallery','Story scenes','back'),button('journal','Journal','back'),
            '<button id="ahead" class="back" data-action="ahead">Jump ahead</button>',
            count?button('renew','New Journey','back'):'')));
    }
    function ahead() {
      dialog('ahead','Story spoilers · Progress is saved','Jump ahead',
        '<p class="instructions">Start later in the story. Skipped chapters and films stay locked until earned. For practice without saving, use Free Play.</p>'+
        [['wake','wake','IV · Dragon’s Wake'],['act2','act2','Act II · The Bellwater'],['act3','wind','Act III · The Forgotten Wind']].map(([id,key,label])=>
          '<button id="'+id+'" class="brush" data-action="'+key+'">'+label+'</button>').join('')+
        footer(button('chapters',icon('back')+' Journey Map','back'),back()));
    }
    function settings(p) {
      const options=[['slow','Game pace',p.slow,'75%','100%'],['clock','Run timer',p.clock],
        ['ghost','Best ghost',p.ghost],['sound','Sound',!p.mute]];
      dialog('settings','Applies to all chapters','Settings',
        '<div class="toggles">'+options.map(([id,label,on,yes='On',no='Off'])=>
          '<button data-action="'+id+'" aria-pressed="'+on+'">'+label+'<b>'+(on?yes:no)+'</b></button>').join('')+
        '</div><p class="instructions">75% pace slows play. A ghost shows your fastest run on a matching course.</p>'+back());
    }
    function letters(p) {
      const m=P.memory(p.paths,7);
      const entries=[['day','From Aya’s satchel','For my daughter Kaze, on her first round',
        'A wind courier carries a sailor’s words home. Look for the lamp in the window. If you’re the last one back, you’ll find mine burning for you.','Mother']];
      const add=(i,...entry)=>{if(done(p,i))entries.push([art[i],...entry])};
      add(0,'The plum seal','Kaze’s notebook · I',
        'Mother died at sea before Ren sailed. I took her satchel, her plum seal and the long round along the cliffs. Today, after a year, a letter came for me.','Kaze');
      add(1,'Inside the crane','A scrap in Ren’s hand · II',
        'Kaze, the sky swallowed our fleet. I folded this the way Mother taught us. If it finds you, send it back. I’ll know you’re coming.','Ren');
      add(2,'Three chains','Kaze’s notebook · III',
        'Each time the chain tightened I heard a sound like a shuttle striking wood. Underneath it, a dragon trying to speak.','Kaze');
      add(3,'The binding','Kaze’s notebook · IV',
        'Even when the dragon begged me to come closer, the chains forced fire from its throat. I found a plum mark in the last knot. Mother had been this way.','Kaze');
      if(m.answered)entries.push(['send','Two knocks','From the rail · Ren’s crossing',
        'You heard me! '+(m.rescued?'A child in the boat I towed knocked back too. He thinks we speak a secret language.':'Just like the nights we whispered through the wall until dawn.')+' Bring a coal. The gates won’t thaw on their own.','Ren']);
      else if(P.renSkipped(p.paths))entries.push(['send','By paper crane','Kaze’s notebook · V',
        'No answer from the rail. A crane brought word of the frozen gates. I’ll climb the peak for a coal.','Kaze']);
      add(5,'A warm letter','Kaze’s notebook · VI','I folded Ren’s letter round the ember. It flew ahead, a tiny orange star.','Kaze');
      add(6,'One lamp left','After Home waters · VII',
        'Ren reached for the lamp. “Leave it,” I said. Some families still wait for word. Mother used to stay up with them. Tonight we stayed too.','Kaze');
      add(7,'The supper call','Kaze’s notebook · VIII',
        'Three taps and we’d come running to the table. I know Mother is dead. But when I touch that thread I hear her again. Whose other names are caught with hers?','Kaze');
      add(8,'The unfinished round','The dragon’s account · IX',
        'My loom carried word of those who died at sea. Ice drew the threads tight around me and froze the gates. One knot remains. Every name is tied to Aya’s.','The dragon');
      add(9,'A reply for Aya','After the last delivery · X',
        'Mother, I let go. A woman on the pier heard her son’s name, then folded his coat and took it inside. Ren set out your bowl. Three taps. We both answered.','Kaze');
      return entries;
    }
    function journal(p,tab='letters',index) {
      const tabs=[['letters','Letters'],['people','People'],['gear','Rewards'],['records','Records']];
      const strip='<div class="folioTabs">'+tabs.map(([id,label])=>'<button data-action="read-'+id+'" aria-pressed="'+(id===tab)+'">'+label+'</button>').join('')+'</div>';
      let page;
      if(tab==='letters'){
        const entries=letters(p);
        const n=index??entries.length-1;
        const [key,title,tag,body,signed]=entries[n];
        const turn=(dir,label,disabled)=>'<button '+(disabled?'disabled':'')+' data-action="letter-'+(n+dir)+'">'+label+'</button>';
        page='<div class="letter">'+image(key)+'<div><small>'+tag+'</small><h3>'+title+'</h3><p>'+body+'</p><em>— '+signed+'</em></div></div>'+
          '<div class="turn">'+turn(-1,'‹ Earlier',!n)+'<b>'+(n+1)+' / '+entries.length+'</b>'+turn(1,'Later ›',n===entries.length-1)+'</div>';
      }else if(tab==='people'){
        const m=P.memory(p.paths,7),home=done(p,6)||!!p.windClears;
        const list=[
          ['Kaze',m.sash==='gale'?'Flew Ren’s sash as a pennant.':m.sash==='beacon'?'Made lamp wicks from Ren’s sash.':home?'A wind courier following in Aya’s footsteps.':'A wind courier searching for her brother.'],
          ['Ren',p.windClears?'Kept a light burning for Kaze.':home?'Home with Kaze.':m.answered?'Answered with two knocks.':P.renPending(p.paths)?'At the helm. Waiting for your crossing.':P.renSkipped(p.paths)?'No answer. A crane brought word instead.':done(p,4)?'Kaze’s brother, beyond the frozen gates.':'Kaze’s brother. Missing for a year.'],
          ['Aya',done(p,9)?'Her last round is complete.':done(p,0)||done(p,7)?'Their late mother. Her lamp guided sailors home.':'Their mother. Kaze inherited her courier’s satchel.']
        ];
        if(done(p,3))list.push(['The dragon',m.helped&&m.aid==='gale'?'Freed. Helped part the mist at sea.':'Freed from the three bindings.']);
        if(m.helped&&m.aid!=='gale')list.push(['The families','Guided down from the roofs. Their boats came to help.']);
        if(m.rescued)list.push(['The little boat','Ren towed the boat to safety.']);
        if(m.harbor!=='neutral')list.push(['The harbor',m.harbor==='beacon'?'Kaze lit the shoals.':'Kaze opened a lane of wind.']);
        page='<dl>'+list.map(([key,detail])=>'<div><dt>'+key+'</dt><dd>'+detail+'</dd></div>').join('')+'</dl>';
      }else if(tab==='gear'){
        const sum=records=>records.reduce((n,r)=>n+(r?.seals||0),0);
        const fleet=sum(p.bests),wind=sum(p.wind);
        const marks=p.dojo.slice(3).reduce((n,r)=>n+1+(r.honors&1)+(r.honors>>1),0);
        const next=(n,items)=>{const prize=items.find(([cost])=>cost>n);return prize?(prize[0]-n)+' more for '+prize[1]:'All earned'};
        page='<h3>'+KazeEquipment.rank(fleet)+' · '+fleet+' / 21 seals</h3><p>I–VII　 '+next(fleet,[[3,'Seal compass'],[6,'Lookout'],[12,'Sun paper'],[21,'Master courier']])+'</p>'+
          KazeEquipment.summary(fleet)+'<h3>Wind seals · '+wind+' / 9</h3><p>VIII–X　 '+next(wind,[[3,'Seal map'],[6,'Squall clock'],[9,'Aurora trail']])+'</p>'+
          '<p>3 · Seal map　　 6 · Squall clock　　 9 · Aurora trail</p>'+
          '<p>Wind Dojo　 '+Math.min(p.dojo.length,3)+' / 3 techniques　 '+marks+' / 9 marks</p>';
      }else{
        page='<div class="ledger">'+names.map((_,i)=>{
          const r=i<7?p.bests[i]:p.wind[i-7];
          return '<div><b>'+chapter(i)+'</b><span>'+(r?recordTime(r,i)+'　'+icon('seal')+r.seals+'/3　'+icon('star')+r.motes: '—')+'</span></div>';
        }).join('')+'</div><p>Lifetime bests · Time, seals and motes. Old times are from earlier courses.</p>';
      }
      dialog('journal','Courier Journal · '+tabs.find(([key])=>key===tab)[1],'Courier Journal',strip+'<div class="folio">'+page+'</div>'+
        footer(back(),button('chapters','Journey Map','back'),button('gallery','Story scenes','back')));
    }
    return {destination,map,ahead,settings,journal};
  }
  globalThis.KazeCourier={create};
})();
