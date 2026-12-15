// GitHub Pages serves the checked-in output. No external packages or runtime fetch
// are needed for page layout, video links, preview stills, or the results tables.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

const read = file => readFileSync(file, 'utf8').trimEnd();
function data(file, name) {
  const source = read(file);
  const prefix = 'const '+name+' = ';
  assert(source.includes(prefix),file);
  return JSON.parse(source.slice(source.indexOf(prefix)+prefix.length,-1));
}
const library = data('assets/library.js','LIBRARY');
const gallery = data('assets/gallery.js','GALLERY');
const posters = {};
const versioned = path => path+'?v='+createHash('sha256').update(readFileSync(path)).digest('hex').slice(0,12);
const escape = text => text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const links = library.programs.map(clip=>{
  assert(existsSync(clip.src),clip.src);
  const [index,encoded] = gallery.frames[clip.id];
  const bytes = Buffer.from(encoded,'base64');
  const stride = gallery.parents.length*4;
  const poster = bytes.subarray(index*stride, (index+1)*stride);
  assert.equal(poster.length,stride);
  posters[clip.id] = poster.toString('base64');
  const meta = clip.seq ? 'Sequence '+clip.seq+' · '+Math.floor(clip.start/60)+':'+String(Math.floor(clip.start%60)).padStart(2,'0') : clip.group;
  return '        <a href="'+escape(clip.src)+'">'+escape(clip.name)+' <small>'+escape(meta)+'</small></a>';
});
assert.equal(links.length,51);
assert(existsSync('assets/activities.webp'));
assert.equal(Object.keys(posters).length,links.length);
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
  PREVIEW:{parents:gallery.parents, posters},
  FILES:{frames:versioned('assets/gallery.js'),poses:versioned('assets/poses.js'),viewer:versioned('motion.js')}
};
const slots = {
  STYLE:read('style.css'),
  DATA:Object.entries(embedded).map(([k,v])=>'const '+k+' = '+JSON.stringify(v).replaceAll('<','\\u003c')+';').join('\n'),
  CLIPS:links.join('\n'),
  REAL_TABLE:'<thead><tr>'+columns.map(c=>'<th scope="col">'+c+'</th>').join('')+'</tr></thead><tbody>'+rows.join('')+'</tbody>',
  APP:read('site.js')
};
const html=read('src/page.html').replace(/\{\{([A-Z_]+)\}\}/g,(_,key)=>{
  assert(slots[key],key); return slots[key];
})+'\n';
if (process.argv.includes('--check')) assert(readFileSync('index.html','utf8')===html,'Run node build.mjs');
else writeFileSync('index.html',html);
