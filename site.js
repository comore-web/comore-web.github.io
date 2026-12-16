(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  // These large scripts enhance the loaded page; none may delay its controls.
  function loadScript(src,priority='auto'){
    return new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.fetchPriority=priority;
      script.src=src;
      script.onload=()=>{resolve(script.frames);script.remove();};
      script.onerror=()=>{script.remove();reject(new Error('Unable to load '+src));};
      document.head.append(script);
    });
  }
  const groups = {Real: 'Real world', BEAT2: 'BEAT2', AMASS: 'AMASS'};
  const videos = LIBRARY.programs;
  const collection = key => videos.filter(v=>v.group===key);
  const format = value => {
    const s=Math.max(0,Math.floor(value || 0));
    return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
  };
  function makeTabs(container, callback, showCounts=false) {
    for (const [key,label] of Object.entries(groups)) {
      const button = document.createElement('button');
      button.type='button'; button.textContent=label;
      button.insertAdjacentHTML('afterbegin',`<svg aria-hidden="true"><use href="#collection-${key}"/></svg>`);
      button.dataset.key=key;
      if(showCounts){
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
  const resultSets=$('#result-sets');
  makeTabs(resultSets,key=>{
    activate(resultSets,key);
    for(const panel of document.querySelectorAll('.result-panel')) panel.hidden=panel.dataset.key!==key;
  });
  activate(resultSets,'Real');
  const baselines = {
    Real: ['GAIP','DynaIP','EgoAllo','ProbIP6','TIP','DragPoser'],
    BEAT2: ['TransPose','ProbIP4','FIP','DynaIP','DragPoser','ProbIP6'],
    AMASS: ['TransPose','ProbIP4','FIP','DynaIP','DragPoser','ProbIP6']
  };
  // The color stops and endpoint convention are identical to the released MP4s.
  const stops=[[0,0,114,178],[100,69,164,195],[250,229,198,83],[375,236,132,59],[500,200,45,54]];
  const palette=Array.from({length:501},(_,mm)=>{
    const right=stops.findIndex((p,i)=>i>0 && p[0]>=mm);
    const a=stops[right-1], b=stops[right], t=(mm-a[0])/(b[0]-a[0]);
    return 'rgb('+[1,2,3].map(i=>Math.round(a[i]+t*(b[i]-a[i]))).join(',')+')';
  });
  const colorAt=mm=>palette[Math.min(500,Math.round(mm))];
  const clip=$('#clip'), player=$('#player'), screen=$('.screen');
  const canvas=$('#zoom'), context=canvas.getContext('2d');
  const stereoToggle=$('#with-stereo');
  const eyes=Array.from(document.querySelectorAll('.eyes canvas'),c=>c.getContext('2d'));
  const baseline=$('#baseline'), search=$('#search'), list=$('#clips');
  const time=$('#clip-time'), speed=$('#speed');
  const control=$('#clip-play');
  let current=null, full=false, frameRequest=0;

  // Native 1920 x 1080 layouts. Draw from one decoded frame, never independent clocks.
  function draw() {
    if(!current || full || clip.readyState<2) return;
    const real = current.group==='Real';
    const w=real?334:452, h=real?410:419;
    const W=canvas.width, H=canvas.height;
    const paired=real && stereoToggle.checked;
    if(paired) eyes.forEach((ctx,i)=>ctx.drawImage(clip,24,177+412*i,448,336,0,0,448,336));
    const inset=paired?0:W*.022, gap=paired?12:W*.013;
    const cells=baseline.value?[0,baseline.selectedIndex,7]:[0,7];
    const tiny=canvas.clientWidth>0 && canvas.clientWidth/cells.length<200;
    const dw=(W-2*inset-(cells.length-1)*gap)/cells.length, dh=dw*h/w;
    const top=paired?0:(H*.906-dh)/2;
    context.fillStyle='#f4f7fc';
    context.fillRect(0,0,W,H);
    cells.forEach((cell,i)=>{
      const sx=(real?496:32)+(real?348:468)*(cell%4);
      const sy=(real?116:118)+(real?428:435)*(cell>>2);
      const x=inset+i*(dw+gap);
      const skip=tiny?76:0, header=skip*dw/w;
      context.drawImage(clip,sx,sy+skip,w,h-skip,x,top+header,dw,dh-header);
      if(tiny){
        // Only the title region changes; original frame readouts remain in Full grid.
        context.fillStyle=cell===7?'#eff8fd':'white';
        context.fillRect(x,top,dw,header);
        context.font='600 '+Math.min(header*.78,13*W/canvas.clientWidth)+'px Inter, Arial, sans-serif';
        context.textAlign='center';context.textBaseline='middle';
        context.fillStyle=cell===7?'#1845c4':'#263953';
        context.fillText(cell===7?'CoMoRe':cell===0?'GT':baseline.value,x+dw/2,top+header*.53,dw*.96);
      }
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
    if (!current) return;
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
    $('#eye-switch').hidden=full || !current.seq;
    $('#all-btn').setAttribute('aria-pressed',String(full));
    $('#focus-btn').setAttribute('aria-pressed',String(!full));
    refresh();
  }
  // Stills and the leading loop travel with the page. Other loops load per clip.
  const comparison=$('#comparison');
  const pauseButton=$('#previews-play');
  const lessMotion=matchMedia('(prefers-reduced-motion: reduce)');
  let playing=!lessMotion.matches;
  let filter='Real', animation=0, previous=0;
  const items=[];
  const frameMs=1000/30;
  const connection=navigator.connection;
  const conserve=connection?.saveData || /2g/.test(connection?.effectiveType);
  const orderOfBones=[1,2,3,4,14,15,16,17,9,10,11,12,13,5,6,7,8,18,19,20,21];
  function decode(s){
    if(Uint8Array.fromBase64) return Uint8Array.fromBase64(s);
    const str=atob(s), bytes=new Uint8Array(str.length);
    for(let i=0;i<str.length;i++) bytes[i]=str.charCodeAt(i);
    return bytes;
  }
  function setLoop(item,encoded){
    const packed=decode(encoded), {stride}=PREVIEW;
    const plane=packed.length/4, length=packed.length/stride;
    if(length!==Math.ceil(item.sourceFrames/2)) throw new Error('Incomplete preview');
    // Reverse build.mjs packing, including unsigned byte wraparound.
    const samples=new Uint8Array(packed.length);
    for(let i=0;i<samples.length;i++){
      samples[i]=packed[(i%4)*plane+(i>>2)]+(i<stride?0:samples[i-stride]);
    }
    item.samples=samples;
    item.length=length;
    item.animated=true;
    pauseButton.hidden=false;
  }
  function drawPose(ctx,bytes,start,method){
    ctx.setTransform(1.5,0,0,1.5,0,0);
    ctx.clearRect(0,0,192,240);
    ctx.lineCap='round';
    function lines(k,ghost){
      const base=start+k*88;
      const x=j=>bytes[base+j*4], y=j=>bytes[base+j*4+1];
      const err=j=>(bytes[base+j*4+2]+256*bytes[base+j*4+3])/10;
      // A coordinate of 255 marks a missing joint, never a valid projection.
      let present=false;
      for(const j of orderOfBones){
        const p=PREVIEW.parents[j];
        if(x(j)===255 || x(p)===255) continue;
        const far=j<5 || j>=14 && j<=17;
        ctx.strokeStyle=ghost?'#cbd5df':k?colorAt((err(p)+err(j))/2):far?'#758196':'#33445b';
        ctx.lineWidth=ghost?2.7:j>=9 && j<=12?7.1:5.8;
        ctx.beginPath();ctx.moveTo(x(p),y(p));ctx.lineTo(x(j),y(j));ctx.stroke();
      }
      for(let j=0;j<22;j++){
        if(x(j)===255 || (ghost && j!==13)) continue;
        present=true;
        ctx.fillStyle=ghost?'#cbd5df':k?colorAt(err(j)):'#33445b';
        ctx.beginPath();ctx.arc(x(j),y(j),j===13?9:3.8,0,Math.PI*2);ctx.fill();
      }
      if(!ghost && !present){
        ctx.fillStyle='#596577';
        ctx.font='600 20px Inter, sans-serif';
        ctx.textAlign='center';
        ctx.fillText('No GT',96,124);
      }
    }
    if(method) lines(0,true);
    lines(method,false);
  }
  function drawPreview(item) {
    if(!item.contexts){
      item.contexts=Array.from(item.element.querySelectorAll('.methods canvas'),c=>c.getContext('2d'));
    }
    const start=item.animated?item.frame*PREVIEW.stride:0;
    item.contexts.forEach((ctx,m)=>drawPose(ctx,item.samples,start,m));
    if(item.video.seq) drawEyes(item);
  }
  function drawEyes(item){
    const page=Math.floor(item.frame/PREVIEW.pageSize);
    if(item.near && (item.visible || (!conserve && previewsActive()))) loadPage(item,page);
    const sheet=item.pages?.get(page)?.image;
    const image=sheet || item.mini;
    const stereo=item.element.querySelector('.stereo');
    if(!image){
      if(stereo.dataset.state==='ready') stereo.dataset.state='loading';
      return;
    }
    if(!item.views){
      item.views=Array.from(stereo.querySelectorAll('canvas'),c=>c.getContext('2d'));
    }
    // Both resolutions have every sample, including any cuts in the MP4.
    const index=sheet?item.frame%PREVIEW.pageSize:item.frame;
    const columns=sheet?6:24;
    const w=image.width/(columns*2), h=w*3/4;
    const x=index%columns*2*w, y=Math.floor(index/columns)*h;
    item.views.forEach((ctx,i)=>ctx.drawImage(image,x+i*w,y,w,h,0,0,192,144));
    if(stereo.dataset.state!=='ready') stereo.dataset.state='ready';
  }
  function loadLoop(item,priority='auto'){
    const info=PREVIEW.posters[item.video.id];
    if(item.animated || info.inline) return;
    if(!item.loop){
      item.loop=loadScript(info.src,priority).then(encoded=>{
        setLoop(item,encoded);
        schedule();
      }).catch(()=>{item.loop=null;}); // A later visit can retry.
    }
    return item.loop;
  }
  function prepare(item){
    if(!item.samples) item.samples=decode(PREVIEW.posters[item.video.id].still);
    drawPreview(item);
    if(observer) loadLoop(item);
  }
  function readSheet(src,priority){
    const image=new Image();
    image.fetchPriority=priority;
    image.decoding='async';
    return new Promise(resolve=>{
      image.onload=async()=>{
        if(image.decode) await image.decode().catch(()=>{});
        resolve(image);
      };
      image.onerror=()=>resolve(null);
      image.src=src;
    });
  }
  function loadEyes(item){
    const info=PREVIEW.posters[item.video.id];
    if(!info.mini || item.mini) return;
    if(!item.loading){
      item.loading=readSheet(info.mini,'low').then(image=>{
        item.loading=null;
        item.mini=image;
        if(image && !item.element.hidden && item.samples) drawPreview(item);
      });
    }
    return item.loading;
  }
  // Always paint the matching frame from the compact timeline while the
  // detailed sheet loads. Keep at most the current and next page per near row.
  function loadPage(item,page){
    const urls=PREVIEW.posters[item.video.id].eyes;
    const pages=item.pages ??= new Map();
    const next=(page+1)%urls.length;
    const prefetch=!conserve && previewsActive();
    if(!pages.has(page) || (prefetch && !pages.has(next))){
      for(const key of pages.keys()) if(key!==page && key!==next) pages.delete(key);
      const request=index=>{
        if(pages.has(index)) return;
        const entry={};
        pages.set(index,entry);
        readSheet(urls[index],index===page?'auto':'low').then(image=>{
          if(!image || pages.get(index)!==entry) return;
          entry.image=image;
          if(!item.element.hidden && index===Math.floor(item.frame/PREVIEW.pageSize)) drawPreview(item);
        });
      };
      request(page);
      if(prefetch) request(next);
    }
  }
  let paintGroup=0, pendingSteps=0;
  const groupsPerPass=6;
  function tick(now){
    const steps=Math.floor((now-previous)/frameMs);
    if(steps>0){
      previous+=steps*frameMs;
      pendingSteps+=steps;
      // Every loaded loop advances, including rows outside the viewport.
      for(const item of items){
        if(!item.animated) continue;
        // Keep the source timebase: a final unpaired sample lasts 1/30 s.
        const last=item.frame;
        item.position=(item.position+steps)%item.sourceFrames;
        item.frame=Math.floor(item.position/2);
        // Spread far-away paints across ticks. The approach band always shows
        // the current frame, including on a jump to a distant row.
        if(item.element.hidden) continue;
        if(item.near ? item.frame!==last : pendingSteps>=2 && item.group===paintGroup) drawPreview(item);
      }
      if(pendingSteps>=2){
        pendingSteps%=2;
        paintGroup=(paintGroup+1)%groupsPerPass;
      }
    }
    animation=requestAnimationFrame(tick);
  }
  const previewsActive=()=>playing && !document.hidden && !$('dialog[open]');
  function schedule(){
    const active=previewsActive();
    if(active && !conserve && observer){
      warmEyes();
      // Dynamically inserted scripts can delay the page load event. Only
      // nearby rows need scripts before then, not the entire gallery.
      if(document.readyState==='complete') warmLoops();
    }
    if(active&&!animation){
      previous=performance.now();
      animation=requestAnimationFrame(tick);
    }
    if(!active&&animation){cancelAnimationFrame(animation);animation=0;}
  }
  function playback(enabled){
    playing=enabled;
    pauseButton.querySelector('use').setAttribute('href',playing?'#pause':'#play');
    pauseButton.querySelector('span').textContent=playing?'Pause previews':'Play previews';
    schedule();
  }
  pauseButton.onclick=()=>playback(!playing);
  lessMotion.onchange=e=>playback(!e.matches);
  window.addEventListener('load',schedule,{once:true});
  document.addEventListener('visibilitychange',schedule);
  for(const dialog of document.querySelectorAll('dialog'))dialog.addEventListener('close',schedule);
  // Scrolling only prioritizes downloads. It never stops or resets playback.
  const observer=window.IntersectionObserver && new IntersectionObserver(entries=>{
    for(const e of entries){
      const item=e.target.closest('article').preview;
      item.visible=e.isIntersecting;
      if(e.isIntersecting){
        prepare(item);
        loadEyes(item);
      }
    }
    schedule();
  });
  const loader=window.IntersectionObserver && new IntersectionObserver(entries=>{
    for(const e of entries){
      const item=e.target.preview;
      item.near=e.isIntersecting;
      if(item.near){
        prepare(item);
        if(previewsActive() && !conserve) loadEyes(item);
      }else item.pages?.clear();
    }
  },{rootMargin:conserve?'400px 0px':'400px 0px 700px'});
  const {first}=PREVIEW;
  const order=[...first.map(id=>videos.find(v=>v.id===id)),...videos.filter(v=>!first.includes(v.id))];
  const tiles=document.createDocumentFragment();
  const realClips=collection('Real');
  pauseButton.hidden=true;
  for(const v of order){
    const el=document.createElement('article');
    el.dataset.id=v.id;
    el.innerHTML='<button class="play-row" type="button"><strong></strong><small></small></button><div class="strip"><div class="methods"></div></div>';
    const title=el.querySelector('.play-row');
    title.setAttribute('aria-haspopup','dialog');
    title.querySelector('strong').textContent=v.name;
    title.querySelector('small').textContent=PREVIEW.posters[v.id].label ?? v.group+' · '+format(Math.round(v.duration));
    title.onclick=()=>choose(v);
    const row=el.querySelector('.methods');
    if(v.seq){
      const stereo=document.createElement('button');
      stereo.type='button';stereo.className='stereo';
      stereo.style.setProperty('--poster-row',100*realClips.indexOf(v)/(realClips.length-1)+'%');
      stereo.setAttribute('aria-label','Watch '+v.name+' with both headset views');
      stereo.innerHTML=['L','R'].map(side=>'<span class="lens"><canvas width="192" height="144"></canvas><span>'+side+'</span></span>').join('');
      stereo.onclick=()=>choose(v);
      row.before(stereo);
    }
    ['GT',...baselines[v.group],'CoMoRe'].forEach((name,m)=>{
      const cell=document.createElement('button');
      cell.type='button';
      cell.setAttribute('aria-label',v.name+' · '+name+' · Play comparison');
      cell.innerHTML='<canvas width="288" height="360" aria-hidden="true"></canvas><span></span>';
      cell.lastChild.textContent=name;
      cell.onclick=()=>choose(v,m===0||m===7?undefined:name);
      row.append(cell);
    });
    el.preview={element:el,video:v,frame:0,position:0,sourceFrames:Math.round(v.duration*30),group:items.length%groupsPerPass};
    if(PREVIEW.posters[v.id].inline) setLoop(el.preview,PREVIEW.posters[v.id].inline);
    items.push(el.preview);
    tiles.append(el);
    if(observer){loader.observe(el);observer.observe(el.querySelector('.strip'));}
    else {el.preview.near=true;prepare(el.preview);loadEyes(el.preview);}
  }
  list.style.setProperty('--poster-height',realClips.length*100+'%');
  list.replaceChildren(tiles);
  // Background lanes start at page entry. Keep visible requests independent
  // so scrolling or switching collections never waits behind the warm-up queue.
  function warmer(queue,load){
    let busy=false;
    return async function warm(){
      if(busy || !queue.length) return;
      busy=true;
      try{
        while(queue.length && previewsActive()){
          const index=queue.findIndex(item=>item.near && !item.element.hidden);
          const [item]=queue.splice(Math.max(0,index),1);
          await load(item);
        }
      }finally{busy=false;}
    };
  }
  // After nearby clips, warm the start of both synthetic tabs for a quick switch.
  const synthetic=Object.keys(groups).filter(key=>key!=='Real')
    .flatMap(key=>items.filter(item=>item.video.group===key).slice(0,2));
  const warmLoops=warmer([...synthetic,...items.slice(1).filter(i=>!synthetic.includes(i))],
    item=>loadLoop(item,'low'));
  const warmEyes=warmer(items.filter(i=>i.video.seq),loadEyes);
  function updateList(key=filter){
    const top=$('.tools').getBoundingClientRect().top;
    const backToStart=top<=1 && $('#explorer').getBoundingClientRect().top<0;
    filter=key;
    activate($('#collections'),key);
    const q=search.value.trim().toLowerCase();
    let found=0;
    for(const {element,video:v} of items){
      const matches=key===v.group &&
        (v.name+' '+groups[v.group]+' '+v.seq+' '+format(v.start)).toLowerCase().includes(q);
      element.hidden=!matches;
      if(matches) found++;
    }
    $('#count').textContent=found+(found===1?' clip':' clips');
    $('#empty').hidden=found>0;
    if(backToStart) $('#explorer').scrollIntoView({behavior:'instant',block:'start'});
  }
  makeTabs($('#collections'),key=>{search.value=''; updateList(key);},true);
  search.oninput=()=>updateList();
  $('#clear-search').onclick=()=>{search.value='';updateList();search.focus();};
  updateList();
  playback(playing);
  function choose(v,selected) {
    const previous=selected || (current?baseline.value:'ProbIP6');
    const names=baselines[v.group];
    current=v;
    baseline.replaceChildren(new Option("None",""),...names.map(name=>new Option(name,name)));
    baseline.value=!previous||names.includes(previous)?previous:'ProbIP6';
    resizeComparison();
    clip.pause();
    comparison.showModal();
    schedule();
    updateFlow();
    grid(false);
    $('#clip-name').textContent=v.name;
    $('#clip-note').textContent = v.seq ?
      'Real · Sequence '+v.seq+' at '+format(v.start)+'. Redacted PICO views are for context only.'+(v.edited?' Intervals without predictions are cut.':'') :
      v.group+' · Virtual sensors with ideal head tracking. Panels share a viewpoint and scale.';
    $('.error').hidden=true;
    $('#original').href=$('#video-link').href=v.src;
    context.clearRect(0,0,canvas.width,canvas.height);
    for(const ctx of eyes) ctx.clearRect(0,0,448,336);
    clip.src=v.src;
    clip.preload='auto';
    clip.load();
    clip.playbackRate=Number(speed.value);
    sync();
    safePlay(clip);
  }
  comparison.onclose=()=>{
    clip.pause();
    if(frameRequest){
      if(clip.cancelVideoFrameCallback) clip.cancelVideoFrameCallback(frameRequest);
      else cancelAnimationFrame(frameRequest);
      frameRequest=0;
    }
    player.classList.remove('large');
  };
  control.onclick=toggle;
  screen.onclick=e=>{if(!e.target.closest('a'))toggle();};
  time.oninput=()=>{clip.currentTime=Number(time.value);sync();};
  speed.onchange=()=>clip.playbackRate=Number(speed.value);
  function resizeComparison(){
    const paired=current.seq && stereoToggle.checked;
    player.classList.toggle('with-stereo',Boolean(paired));
    player.classList.toggle('pair',!baseline.value);
    canvas.width=paired?(baseline.value?1026:680):1536;
    canvas.height=paired?410:(baseline.value?864:1152);
  }
  stereoToggle.onchange=baseline.onchange=()=>{resizeComparison();draw();};
  if(window.ResizeObserver) new ResizeObserver(draw).observe(canvas);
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

  const diagram=$('#diagram-view'), image=diagram.querySelector('img');
  const viewport=diagram.querySelector('.diagram-scroll'), size=$('#diagram-size');
  const pipeline=$('#pipeline .diagram-art'), signals=pipeline.querySelector('.signals');
  const flowButton=diagram.querySelector('.flow-control');
  const canAnimate=typeof signals.pauseAnimations==='function';
  let flowPlaying=!lessMotion.matches, inView=true;
  function updateFlow(){
    if(!canAnimate)return;
    const expanded=diagram.contains(signals);
    const visible=expanded ? diagram.open && image.complete :
      inView && !pipeline.closest('.flipped') && !$('dialog[open]') && pipeline.querySelector('img').complete;
    if(flowPlaying && visible && !document.hidden) signals.unpauseAnimations();
    else signals.pauseAnimations();
    const label=flowPlaying?'Pause animation':'Play animation';
    flowButton.querySelector('use').setAttribute('href',flowPlaying?'#pause':'#play');
    flowButton.hidden=!expanded;
    flowButton.title=label;
    flowButton.setAttribute('aria-label',label);
  }
  // Preserve the SVG clock between the card and the enlarged view.
  function moveFlow(expand){
    if(!canAnimate)return;
    const time=signals.getCurrentTime();
    (expand?image.parentElement:pipeline).append(signals);
    signals.setCurrentTime(time);
    updateFlow();
  }
  if(canAnimate){
    signals.pauseAnimations();
    signals.setCurrentTime(0);
    signals.removeAttribute('hidden');
    flowButton.onclick=()=>{flowPlaying=!flowPlaying;updateFlow();};
    lessMotion.addEventListener('change',e=>{flowPlaying=!e.matches;updateFlow();});
    if('IntersectionObserver' in window){
      inView=false;
      new IntersectionObserver(([entry])=>{
        inView=entry.isIntersecting;
        updateFlow();
      }).observe(pipeline);
    }
    pipeline.querySelector('img').addEventListener('load',updateFlow);
    image.addEventListener('load',updateFlow);
    document.addEventListener('visibilitychange',updateFlow);
    for(const modal of [diagram,comparison]){
      modal.addEventListener('close',()=>{
        if(modal===diagram && diagram.contains(signals))moveFlow(false);
        else updateFlow();
      });
    }
    updateFlow();
  }
  // The header actions stay outside the rotating faces and keep their own focus.
  for(const card of document.querySelectorAll('.system section')){
    const button=card.querySelector('.flip'), label=button.querySelector('.flip-label span');
    const front=card.querySelector('.card-front'), back=card.querySelector('.card-back');
    const title=card.querySelector('h2').textContent;
    function flip(showDetails){
      card.classList.toggle('flipped',showDetails);
      button.setAttribute('aria-expanded',String(showDetails));
      label.textContent=showDetails?'Back':'Details';
      button.setAttribute('aria-label',title+': '+button.firstElementChild.textContent+' — '+label.textContent);
      front.setAttribute('aria-hidden',String(showDetails));
      back.setAttribute('aria-hidden',String(!showDetails));
      if(card.contains(pipeline))updateFlow();
    }
    button.onclick=()=>flip(!card.classList.contains('flipped'));
    card.addEventListener('keydown',e=>{if(e.key==='Escape')flip(false);});
    flip(false);
    card.classList.add('flippable');
    button.hidden=false;
  }
  function showActual(actual){
    viewport.classList.toggle('actual',actual);
    size.textContent=actual?'Fit to screen':'Zoom in';
    viewport.scrollTo(0,0);
  }
  size.onclick=()=>showActual(!viewport.classList.contains('actual'));
  for(const link of document.querySelectorAll('.diagram')){
    link.setAttribute('aria-haspopup','dialog');
    link.onclick=e=>{
      if(e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      const card=link.closest('section'), source=card.querySelector('.card-front img');
      $('#diagram-title').textContent=card.querySelector('h2').textContent;
      image.alt=source.alt;
      image.src=link.href;
      diagram.showModal();
      if(pipeline.contains(source))moveFlow(true);
      else updateFlow();
      showActual(window.innerWidth<900);
      size.hidden=+source.getAttribute('width')<=window.innerWidth*.96-24 && +source.getAttribute('height')<=window.innerHeight*.95-80;
      schedule();
    };
  }
  document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
  for(const d of document.querySelectorAll('dialog')) {
    d.onclick=e=>{
      if(e.target!==d)return;
      const r=d.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) d.close();
    };
  }

  const copy=$('#copy-bib'), bib=$('#bibtex');
  let resetCopy;
  copy.hidden=false;
  copy.onclick=async()=>{
    const status=copy.querySelector('span');
    clearTimeout(resetCopy);
    try{
      await navigator.clipboard.writeText(bib.textContent);
      status.textContent='Copied';
    }catch{
      const range=document.createRange();
      range.selectNodeContents(bib);
      const selection=window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      status.textContent='Text selected';
    }
    resetCopy=setTimeout(()=>{status.textContent='Copy BibTeX';},2400);
  };
})();
