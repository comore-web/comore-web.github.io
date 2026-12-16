// GitHub Pages serves the checked-in output. No external packages or runtime fetch
// are needed for page layout, video links, preview stills, or the results tables.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

const read = file => readFileSync(file, 'utf8').trimEnd();
const checking=process.argv.includes('--check');
function output(file,content) {
  if(checking) assert.equal(readFileSync(file,'utf8'),content,'Run node build.mjs: '+file);
  else writeFileSync(file,content);
}
function data(file, name) {
  const source = read(file);
  const prefix = name+' = ';
  assert(source.includes(prefix),file);
  return JSON.parse(source.slice(source.indexOf(prefix)+prefix.length,-1));
}
const library = data('assets/library.js','LIBRARY');
const parents = data('assets/poses.js','MOTION').parents;
assert.equal(parents.length,22);
const stride = parents.length * 8 * 4; // Eight poses with x, y, and a little-endian error in tenths of mm.
const pageSize = 60; // 6 x 10 stereo pairs per full-resolution sheet.
const posters = {};
const versioned = path => path+'?v='+createHash('sha256').update(readFileSync(path)).digest('hex').slice(0,12);
// Gallery display order only; keep the source order for chapters, stereo posters and tables.
const first=['real_04_07','real_04_05','real_04_12','real_05_15','real_02_01','real_01_01','real_01_03','real_05_12'];
// Store byte differences from the same joint in the previous frame. Keeping
// x, y and the two error bytes in separate planes makes HTTP gzip more effective.
function pack(bytes) {
  const packed=Buffer.alloc(bytes.length);
  const plane=bytes.length/4;
  for(let i=0;i<bytes.length;i++){
    packed[(i%4)*plane+(i>>2)]=bytes[i]-(i<stride?0:bytes[i-stride]);
  }
  return packed.toString('base64');
}
if(!checking) mkdirSync('assets/previews',{recursive:true});
for(let part=0;part<5;part++){
  const frames=data('assets/loops/'+part+'.js','document.currentScript.frames');
  for(const [id,[index,encoded]] of Object.entries(frames)){
    assert(/^[a-z0-9_]+$/.test(id));
    const bytes=Buffer.from(encoded,'base64');
    assert.equal(bytes.length%stride,0);
    const clip=library.programs.find(v=>v.id===id);
    assert(clip && index===0 && !posters[id],id);
    assert.equal(bytes.length/stride,Math.ceil(Math.round(clip.duration*30)/2),id+' must cover the entire MP4');
    const packed=pack(bytes);
    if(id===first[0]){
      // The first clip can move even if the connection stalls after the HTML.
      posters[id]={index,inline:packed};
    }else{
      const file='assets/previews/'+id+'.js';
      output(file,'document.currentScript.frames = "'+packed+'";\n');
      const still=bytes.subarray(index*stride,(index+1)*stride).toString('base64');
      posters[id]={index,still,src:versioned(file)};
    }
  }
}
const escape = text => text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const links = library.programs.map(clip=>{
  assert(existsSync(clip.src),clip.src);
  const preview=posters[clip.id];
  assert(preview,clip.id);
  if(clip.group==='Real'){
    const seconds=Math.round(clip.duration);
    const mm=String(Math.floor(seconds/60)).padStart(2,'0');
    const ss=String(seconds%60).padStart(2,'0');
    preview.label='Real · '+clip.seq+' | '+mm+':'+ss;
    const base='assets/eyes/'+clip.id;
    preview.mini=versioned(base+'-mini.webp');
    const count=Math.ceil(Math.round(clip.duration*30)/(pageSize*2));
    preview.eyes=Array.from({length:count},(_,i)=>versioned(base+(i?'-'+i:'')+'.webp'));
  }
  return '        <a href="'+escape(clip.src)+'">'+escape(clip.name)+' <small>'+escape(preview.label ?? clip.group)+'</small></a>';
});
assert.equal(links.length,51);
assert(existsSync('assets/activities.webp'));
assert.equal(Object.keys(posters).length,links.length);
assert(first.every(id=>posters[id]));
// Keep the three collections navigable even before the animated gallery loads.
const fallback = [...new Set(library.programs.map(v=>v.group))].map(group=>{
  const clips=links.filter((_,i)=>library.programs[i].group===group);
  const label=group==='Real'?'Real world':escape(group);
  return '        <details name="motions"'+(group==='Real'?' open':'')+'><summary>'+label+' · '+clips.length+'</summary>\n'+clips.join('\n')+'\n        </details>';
});
const real = library.scores.Real;
const columns = ['Method','Seq. 01','Seq. 02','Seq. 04','Seq. 05'];
const rows = real.map(([name,...values])=>{
  assert.equal(values.length,columns.length-1);
  const cells = values.map((v,i)=>{
    const best = Number(v)===Math.min(...real.map(r=>Number(r[i+1])));
    return '<td'+(best?' class="best"':'')+'>'+escape(v)+'</td>';
  });
  return '<tr><th scope="row">'+escape(name)+'</th>'+cells.join('')+'</tr>';
});
const embedded = {
  LIBRARY:library,
  PREVIEW:{parents, posters, stride, first, pageSize},
  FILES:{poses:versioned('assets/poses.js'),viewer:versioned('motion.js')}
};
const slots = {
  STYLE:read('style.css')+'\n.lens{background-image:url(data:image/webp;base64,'+
    readFileSync('assets/eyes/posters.webp').toString('base64')+')}',
  DATA:Object.entries(embedded).map(([k,v])=>'const '+k+' = '+JSON.stringify(v).replaceAll('<','\\u003c')+';').join('\n'),
  CLIPS:fallback.join('\n'),
  REAL_TABLE:'<thead><tr>'+columns.map(c=>'<th scope="col">'+c+'</th>').join('')+'</tr></thead><tbody>'+rows.join('')+'</tbody>',
  APP:read('site.js')
};
const html=read('src/page.html').replace(/\{\{([A-Z_]+)\}\}/g,(_,key)=>{
  assert(slots[key],key); return slots[key];
})+'\n';
output('index.html',html);
