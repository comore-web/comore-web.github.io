/* Draw the published project's real-sequence CoMoRe poses, not a generated walk cycle.
   Each replica is a different instant; spacing is illustrative, not world position. */
(() => {
  const canvas = document.querySelector('#pose');
  const ctx = canvas.getContext('2d');
  const menu = document.querySelector('#motion-select');
  const slider = document.querySelector('#hero-time');
  const toggle = document.querySelector('#hero-play');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let clip, angle, index, dragStart, previous = 0, raf = 0, visible = false;
  let running = !reduced.matches;
  const colorAt = document.currentScript.colorAt;
  const circle = (x,y,r,fill) => {
    ctx.fillStyle = fill;
    ctx.beginPath(); ctx.arc(x,y,r,0,2*Math.PI); ctx.fill();
  };
  function line(a,b,w,color) {
    ctx.lineWidth = w;
    ctx.strokeStyle = color;
    ctx.beginPath(); ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1]); ctx.stroke();
  }
  function project(offset, slot) {
    const n = clip.poses.length;
    const frame = clip.poses[(index - offset + n) % n];
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const k = slot / 5, scale = (.70 + .30*k) * (clip.id === 'real_04_07' ? .186 : .226);
    const baseX = 112+slot*96, baseY = 446 + k*58;
    return MOTION.parents.map((_,j) => {
      const x=frame[3*j], y=frame[3*j+1], z=frame[3*j+2];
      const depth = z*cos-x*sin;
      return [baseX + scale*(x*cos+z*sin), baseY-scale*(y-.102*depth), depth];
    });
  }
  function render() {
    const w = canvas.width, h = canvas.height;
    ctx.setTransform(w/800,0,0,h/556,0,0);
    ctx.clearRect(0,0,800,556);
    ctx.lineCap = 'round';
    const separation = clip.id === 'real_04_12' ? 5 : 8;
    const poses = Array.from({length:6},(_,i)=>project((5-i)*separation,i));
    // Depth cues under the time strip.
    ctx.save();
    ctx.translate(402,472); ctx.scale(1,.21);
    const pool = ctx.createRadialGradient(0,0,12,0,0,380);
    pool.addColorStop(0,'#2653c52e'); pool.addColorStop(1,'#1c6df100');
    circle(0,0,380,pool);
    for (const r of [325,351,380]) {
      ctx.lineWidth=1.4; ctx.strokeStyle='#798fe337'; ctx.beginPath();
      ctx.arc(0,0,r,0,2*Math.PI); ctx.stroke();
    }
    ctx.restore();
    // Fading arcs through the same joint across displayed instants.
    for (const j of [3,7,13,17,21]) {
      const pathColor = ctx.createLinearGradient(38,0,600,0);
      pathColor.addColorStop(0,'#6064ff0a');
      pathColor.addColorStop(.66,'#6691ff55');
      pathColor.addColorStop(1,'#5affed99');
      ctx.lineWidth=1.2; ctx.strokeStyle=pathColor;
      ctx.beginPath();
      for(let i=0;i<=separation*5;i++) {
        const p=project(separation*5-i,i/separation)[j];
        if (i===0 || (index-separation*5+i)===0) ctx.moveTo(p[0],p[1]);
        else ctx.lineTo(p[0],p[1]);
      }
      ctx.stroke();
    }
    poses.forEach((points, slot) => {
      const primary=slot===5, k=.64+.36*(slot/5);
      const errors=clip.errors[(index-(5-slot)*separation+clip.poses.length)%clip.poses.length];
      ctx.globalAlpha=[.36,.46,.59,.72,.85,1][slot];
      const skeleton = MOTION.parents.map((p,j) => [p,j]).slice(1)
        .sort((a,b) => points[a[1]][2]-points[b[1]][2]);
      const [x,y] = points[13];
      for (const [p,j] of skeleton) {
        const width=k*(primary?10:7.8);
        line(points[p],points[j],width+1.5,'#b9deff4a');
        line(points[p],points[j],width,colorAt((errors[j]+errors[p])/2));
      }
      points.forEach(([px,py],j) => {
        if (j===13 || j===9 || j===10 || j===14 || j===18) return;
        const size=(primary?7:5.5)*k;
        circle(px,py,size+1,'#d5ebff9a');
        circle(px,py,size,colorAt(errors[j]));
      });
      circle(x,y-6*k,k*19,'#b9deffad');
      circle(x,y-6*k,k*17,colorAt(errors[13]));
      circle(x,y-6*k,k*10,'#0e2444');
      ctx.globalAlpha=1;
    });
    slider.value=index;
    slider.style.setProperty('--pct',index*100/(clip.poses.length-1)+'%');
  }

  function tick(t) {
    if (!running || !visible || document.hidden || !canvas.closest('dialog').open) {
      raf = 0; return;
    }
    const dt = 1000/(MOTION.fps*.68);
    if (t-previous>=dt) {
      index=(index+1)%clip.poses.length;
      render();
      previous=t-((t-previous)%dt);
    }
    raf=requestAnimationFrame(tick);
  }
  function schedule() {
    toggle.querySelector('use').setAttribute('href',running?'#pause':'#play');
    toggle.setAttribute('aria-label',running?'Pause animation':'Play animation');
    if (!raf && running && visible) raf=requestAnimationFrame(tick);
  }
  new ResizeObserver(()=>{
    const dpr=Math.min(devicePixelRatio||1,2);
    canvas.width=Math.round(canvas.offsetWidth*dpr);
    canvas.height=Math.round(canvas.offsetHeight*dpr);
    render();
  }).observe(canvas);
  new IntersectionObserver(([e])=>{ visible=e.isIntersecting; schedule(); }).observe(canvas);
  document.addEventListener('visibilitychange',schedule);
  document.querySelectorAll('dialog').forEach(d=>d.addEventListener('close',schedule));
  MOTION.clips.forEach(c=>menu.add(new Option(c.label,c.id)));
  function choose() {
    clip=MOTION.clips[menu.selectedIndex];
    index=clip.initial; angle=clip.angle; slider.max=clip.poses.length-1;
    render(); schedule();
  }
  menu.onchange=choose;
  toggle.onclick=()=>{running=!running;schedule();};
  slider.oninput=()=>{running=false;index=Number(slider.value);render();schedule();};
  canvas.onpointerdown=e=>{
    dragStart={x:e.clientX,a:angle};
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{
    if(!dragStart) return;
    angle=dragStart.a+(e.clientX-dragStart.x)/canvas.clientWidth*2*Math.PI;
    render();
  };
  canvas.onlostpointercapture=()=>dragStart=null;
  canvas.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault(); angle+=e.key==='ArrowLeft'?-.16:.16; render();
  };
  choose();
})();
