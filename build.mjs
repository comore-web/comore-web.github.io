// GitHub Pages serves the checked-in output. No external packages or runtime fetch
// are needed for page layout, video links, preview stills, or the results tables.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

const read = file => readFileSync(file, 'utf8').trimEnd();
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
const posters = {};
const versioned = path => path+'?v='+createHash('sha256').update(readFileSync(path)).digest('hex').slice(0,12);
const loops = Array.from({length:5},(_,i)=>versioned('assets/loops/'+i+'.js'));
for(const [part,url] of loops.entries()){
  const frames=data(url.split('?')[0],'document.currentScript.frames');
  for(const [id,[index,encoded]] of Object.entries(frames)){
    const bytes=Buffer.from(encoded,'base64');
    assert.equal(bytes.length%stride,0);
    assert(index>=0 && index<bytes.length/stride && !posters[id],id);
    const still=bytes.subarray(index*stride,(index+1)*stride).toString('base64');
    posters[id]={part,index,still};
  }
}
const escape = text => text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const links = library.programs.map(clip=>{
  assert(existsSync(clip.src),clip.src);
  const preview=posters[clip.id];
  assert(preview,clip.id);
  if(clip.group==='Real') preview.eyes=versioned('assets/eyes/'+clip.id+'.webp');
  const meta = clip.seq ? 'Sequence '+clip.seq+' · '+Math.floor(clip.start/60)+':'+String(Math.floor(clip.start%60)).padStart(2,'0') : clip.group;
  return '        <a href="'+escape(clip.src)+'">'+escape(clip.name)+' <small>'+escape(meta)+'</small></a>';
});
assert.equal(links.length,51);
assert(existsSync('assets/activities.webp'));
assert.equal(Object.keys(posters).length,links.length);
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
  PREVIEW:{parents, posters, stride},
  FILES:{loops,poses:versioned('assets/poses.js'),viewer:versioned('motion.js')}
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
if (process.argv.includes('--check')) assert(readFileSync('index.html','utf8')===html,'Run node build.mjs');
else writeFileSync('index.html',html);
