(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const groups = {Real: 'Real world', BEAT2: 'BEAT2', AMASS: 'AMASS'};
  const videos = LIBRARY.programs;
  const collection = key => videos.filter(v=>v.group===key);
  const format = value => {
    const s=Math.max(0,Math.floor(value || 0));
    return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
  };
  function makeTabs(container, callback, count) {
    for (const [key,label] of Object.entries(groups)) {
      const button = document.createElement('button');
      button.type='button'; button.textContent=label;
      button.dataset.key=key;
      if (count) {
        const n=document.createElement('span');
        n.textContent=collection(key).length;
        button.append(n);
      }
      button.onclick=()=>callback(key);
      container.append(button);
    }
  }
  function activate(container,key) {
    for (const b of container.children) b.setAttribute('aria-pressed',String(b.dataset.key===key));
  }
  const baselines = {
    Real: ['GAIP','DynaIP','EgoAllo','ProbIP6','TIP','DragPoser'],
    BEAT2: ['TransPose','ProbIP4','FIP','DynaIP','DragPoser','ProbIP6'],
    AMASS: ['TransPose','ProbIP4','FIP','DynaIP','DragPoser','ProbIP6']
  };
  const clip=$('#clip'), player=$('#player'), screen=$('.screen');
  const canvas=$('#zoom'), context=canvas.getContext('2d');
  const baseline=$('#baseline'), search=$('#search'), list=$('#clips');
  const time=$('#clip-time'), speed=$('#speed'), heroMenu=$('#motion-select');
  const control=$('#clip-play');
  const overview=$('#overview'), movie=$('#overview video'), chapters=$('#chapters');
  let current=null, full=false, frameRequest=0;

  // Native 1920 x 1080 layouts. Draw from one decoded frame, never independent clocks.
  function draw() {
    if(full || clip.readyState<2) return;
    const real = current.group==='Real';
    const w=real?334:452, h=real?410:419;
    const W=canvas.width, H=canvas.height;
    const inset=W*.022, gap=W*.013;
    const dw=(W-2*inset-2*gap)/3, dh=dw*h/w;
    const top=(H*.906-dh)/2;
    context.fillStyle='#f4f7fc';
    context.fillRect(0,0,W,H);
    [0,baseline.selectedIndex+1,7].forEach((cell,i)=>{
      const sx=(real?496:32)+(real?348:468)*(cell%4);
      const sy=(real?116:118)+(real?428:435)*(cell>>2);
      const x=inset+i*(dw+gap);
      context.drawImage(clip,sx,sy,w,h,x,top,dw,dh);
    });
  }
  function onFrame() {
    frameRequest=0;
    if (clip.paused || full || document.hidden) return;
    draw();
    frameRequest = clip.requestVideoFrameCallback ?
      clip.requestVideoFrameCallback(onFrame) : requestAnimationFrame(onFrame);
  }
  function sync() {
    const playing=!clip.paused;
    control.querySelector('use').setAttribute('href',playing?'#pause':'#play');
    control.setAttribute('aria-label',playing?'Pause':'Play');
    const duration=Number.isFinite(clip.duration)?clip.duration:current.duration;
    time.max=duration; time.value=clip.currentTime;
    time.style.setProperty('--pct',100*clip.currentTime/duration+'%');
    $('#clock').textContent=format(clip.currentTime)+' / '+format(Math.round(duration));
  }
  function refresh() {
    draw();
    if(!frameRequest) onFrame();
    sync();
  }
  function safePlay(v) {
    v.play().catch(err=>{
      if(err.name!=='AbortError' && v===clip) sync();
    });
  }
  function toggle() {
    if(clip.paused) safePlay(clip);
    else clip.pause();
  }
  function grid(show) {
    full=show;
    player.classList.toggle('full',full);
    baseline.disabled=full;
    $('.under label').style.visibility=full?'hidden':'visible';
    $('#all-btn').setAttribute('aria-pressed',String(full));
    $('#focus-btn').setAttribute('aria-pressed',String(!full));
    refresh();
  }
  function updateList(scroll) {
    const q=search.value.trim().toLowerCase();
    const shown=collection(current.group).filter(v=>
      (v.name+' '+v.seq+' '+format(v.start)).toLowerCase().includes(q));
    $('#count').textContent=shown.length;
    const old=list.scrollTop;
    list.replaceChildren();
    if(!shown.length) {
      const text=document.createElement('p');
      text.textContent='No matching clips. Try a different action or clear the search.';
      list.append(text);
    }
    for(const v of shown) {
      const item=document.createElement('button');
      item.innerHTML='<svg aria-hidden="true"><use href="#play"/></svg><span></span><time></time>';
      item.setAttribute('aria-current',String(v===current));
      item.dataset.id=v.id;
      item.querySelector('span').textContent=v.name;
      const label=document.createElement('small');
      label.textContent=v.seq?'Sequence '+v.seq+' · '+format(v.start):v.group+' · Virtual sensors';
      item.querySelector('span').append(label);
      item.querySelector('time').textContent=format(Math.round(v.duration));
      item.onclick=()=>{
        if (v===current) {clip.currentTime=0; safePlay(clip);}
        else choose(v,true);
        if (innerWidth<=870) $('.watch-head').scrollIntoView({block:'start'});
      };
      list.append(item);
    }
    list.scrollTop=scroll?0:old;
    const active=list.querySelector('[aria-current=true]');
    if (scroll && active) {
      const rel=active.getBoundingClientRect().top-list.getBoundingClientRect().top;
      if (rel>list.clientHeight-active.clientHeight) list.scrollTop=rel-list.clientHeight*.35;
    }
  }
  function choose(v,autoplay=false,reveal=false) {
    const switched=current?.group!==v.group;
    current=v;
    if(switched){
      const previous=baseline.value;
      const names=baselines[v.group];
      baseline.replaceChildren(...names.map(name=>new Option(name,name)));
      baseline.value=names.includes(previous)?previous:'ProbIP6';
      activate($('#collections'),v.group);
    }
    if(switched || reveal) search.value='';
    if(switched || reveal || !list.querySelector('[data-id="'+v.id+'"]')) updateList(true);
    else for(const el of list.querySelectorAll('button')) el.setAttribute('aria-current',String(el.dataset.id===v.id));
    $('#clip-name').textContent=v.name;
    $('#clip-note').textContent = v.seq ?
      'Real recording · Sequence '+v.seq+' at '+format(v.start)+'. Optical reference and synchronized predictions.'+(v.edited?' Unavailable predictions are cut from this clip.':'') :
      v.group+' · Virtual sensors with ideal head tracking. Panels share a viewpoint and scale.';
    $('.error').hidden=true;
    $('#original').href=$('#video-link').href=v.src;
    context.clearRect(0,0,canvas.width,canvas.height);
    clip.src=v.src;
    clip.preload='auto';
    clip.load();
    clip.playbackRate=Number(speed.value);
    sync();
    if(autoplay) safePlay(clip);
  }
  canvas.width=1536;canvas.height=864;
  makeTabs($('#collections'),key=>{
    if (key!==current.group) choose(collection(key)[0],!clip.paused);
  },true);
  search.oninput=()=>updateList(false);
  control.onclick=toggle;
  screen.onclick=e=>{if(!e.target.closest('a'))toggle();};
  time.oninput=()=>{clip.currentTime=Number(time.value);sync();};
  speed.onchange=()=>clip.playbackRate=Number(speed.value);
  baseline.onchange=draw;
  $('#all-btn').onclick=()=>grid(true);
  $('#focus-btn').onclick=()=>grid(false);
  $('#expand').onclick=async()=>{
    if(document.fullscreenElement) return document.exitFullscreen();
    if (player.classList.contains('large')) {player.classList.remove('large');return;}
    if (player.requestFullscreen) {
      try{await player.requestFullscreen();return;}catch{}
    }
    player.classList.add('large');
  };
  document.addEventListener('keydown',e=>{if(e.key==='Escape')player.classList.remove('large');});
  clip.onerror=()=>{$('.error').hidden=false;};
  for(const type of ['loadeddata','play','pause','seeked','loadedmetadata']) clip.addEventListener(type,refresh);
  clip.ontimeupdate=sync;
  document.addEventListener('visibilitychange',refresh);
  $('#explore-button').onclick=()=>{
    choose(videos.find(v=>v.id===heroMenu.value),true,true);
  };
  choose(videos.find(v=>v.id==='real_04_12'));

  function table(key) {
    activate($('#sets'),key);
    const intro={
      Real:'CoMoRe has the lowest world-frame joint error on each of four real recordings from two participants.',
      BEAT2:'On ten gesture clips with virtual sensors, CoMoRe has the lowest error on eight. DynaIP leads on Zhao 111 and ProbIP6 on Sophie 73.',
      AMASS:'CoMoRe places in the top three on all ten motions. It leads on backward walking, crouch walking, the forward long jump and boxing.'
    };
    $('#result-intro').textContent=intro[key];
    $('#result-note').textContent=key==='Real'?
      'Methods were fine-tuned on real data. EgoAllo uses only head tracking. Sequences 01 and 02 use a 30 Hz evaluation grid, and 04 and 05 use 120 Hz. The comparison uses common valid frames without root alignment.':
      'Virtual observations include an ideal head pose. The baselines use official pretrained weights. Results refer to the synthetic comparison in the paper, not an independent real-world test.';
    const columns=key==='Real'?['Seq. 01','Seq. 02','Seq. 04','Seq. 05']:collection(key).map(v=>v.name);
    const rows=LIBRARY.scores[key];
    const scores=$('#scores');
    scores.replaceChildren();
    scores.setAttribute('aria-label',groups[key]+' world-frame MPJPE in millimeters');
    const header=scores.createTHead().insertRow();
    function th(row,scope,name){
      const t=document.createElement('th'); t.scope=scope; t.textContent=name;row.append(t);
    }
    ['Method',...columns].forEach(label=>th(header,'col',label));
    const body=scores.createTBody();
    for(const [name,...values] of rows){
      const tr=body.insertRow();th(tr,'row',name);
      values.forEach((value,j)=>{
        const cell=tr.insertCell();cell.textContent=value;
        if(+value===Math.min(...rows.map(x=>+x[j+1]))) {
          cell.className='best';cell.setAttribute('aria-label',value+', lowest');
        }
      });
    }
    scores.parentElement.scrollLeft=0;
  }
  makeTabs($('#sets'),table,false);table('Real');

  const stages=[...document.querySelectorAll('.stages details')];
  stages.forEach((item,index)=>{
    item.addEventListener('toggle',()=>{
      if(!item.open) return;
      stages.forEach(other=>{if(other!==item)other.open=false;});
      $('#equipment').hidden=index!==0;
      $('#pipeline').hidden=index===0;
    });
    item.querySelector('summary').onclick=event=>{if(item.open)event.preventDefault();};
  });
  function modal(dialog) {
    clip.pause();
    dialog.showModal();
  }
  $('#open-figure').onclick=()=>{
    const img=$('.diagrams img:not([hidden])');
    const enlarged=$('#figure img'); enlarged.src=img.src; enlarged.alt=img.alt;
    modal($('#figure'));
  };
  const chapterData=[
    [0,'Introduction'],[4,'Wearable setup & animated pipeline'],[11,'Real recordings'],
    [435.9666667,'BEAT2'],[490.9666667,'AMASS'],
    ...videos.map(v=>[v.chapter,(v.seq?'Sequence '+v.seq:v.group)+' · '+v.name])
  ].sort((a,b)=>a[0]-b[0]);
  for(const [t,label] of chapterData) chapters.add(new Option(format(t)+'   '+label,t));
  chapters.onchange=()=>{movie.currentTime=Number(chapters.value); safePlay(movie);};
  movie.ontimeupdate=()=>{
    if(document.activeElement!==chapters)
      chapters.selectedIndex=chapterData.findLastIndex(([t])=>t<=movie.currentTime+.005);
  };
  $('#overview-button').onclick=()=>{modal(overview);safePlay(movie);};
  $('#play-method').onclick=()=>{modal(overview);movie.currentTime=4;safePlay(movie);};
  overview.onclose=()=>movie.pause();
  document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
  for(const d of document.querySelectorAll('dialog')) {
    d.onclick=e=>{if(e.target===d)d.close();};
  }
})();
