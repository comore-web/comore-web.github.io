import assert from 'node:assert/strict';

// Paper Tables 1, 4 and 5. Durations refer to the real recordings, not the edited videos.
const recordings={'01':'1.97','02':'1.38','04':'7.92','05':'7.92'};
const amass=['Walk','Run','Backward walk','Side walk','Crouch walk','Lateral jump','In-place jump','Long jump','Kick','Box'];
const ranks=['1st','2nd','3rd'];
const captions={Real:'Real-world recordings',BEAT2:'BEAT2 gestures',AMASS:'AMASS motions'};

export function results({scores,programs},escape){
  return Object.entries(captions).map(([key,label])=>{
    const real=key==='Real';
    const rows=scores[key];
    const clips=programs.filter(v=>v.group===key);
    const headers=real
      ? Object.entries(recordings).map(([id,minutes])=>'Seq. '+id+'<small>'+minutes+' min</small>')
      : clips.map((clip,i)=>{
          // The synthetic columns follow the same a–t order as the source videos.
          const letters=key==='BEAT2'?'abcdefghij':'klmnopqrst';
          assert.equal(clip.id,key.toLowerCase()+'_'+letters[i]);
          return key==='BEAT2'?escape(clip.name).replace(' ','<br>'):amass[i].replace(' ','<br>');
        });
    assert.equal(headers.length,real?4:10);
    assert.equal(rows.length,7);
    assert.equal(new Set(rows.map(row=>row[0])).size,rows.length);
    for(const [, ...values] of rows){
      assert.equal(values.length,headers.length);
      assert(values.every(value=>/^\d+\.\d{2}$/.test(value)));
    }
    const columns=headers.map((_,j)=>rows.map(row=>Number(row[j+1])).sort((a,b)=>a-b));
    const body=rows.map(([method,...values])=>{
      const ours=method==='CoMoRe';
      const marker=ours?' <span>(Ours)</span>':method==='EgoAllo'?'<sup>†</sup>':'';
      const cells=values.map((value,j)=>{
        const rank=columns[j].indexOf(Number(value));
        if(rank>=ranks.length)return '<td>'+value+'</td>';
        return `<td><span class="rank-${rank+1}">${value}<span class="sr-only">, ${ranks[rank]}</span></span></td>`;
      });
      return `            <tr${ours?' class="ours"':''}><th scope="row">${escape(method)}${marker}</th>${cells.join('')}</tr>`;
    });
    const note=real
      ? 'All methods were fine-tuned on real data. <sup>†</sup> EgoAllo uses head tracking only.'
      : 'Virtual sensors with ideal head tracking. Baselines use official pretrained weights; CoMoRe was fine-tuned on real data.';
    return `      <div class="result-panel" data-key="${key}"${real?'':' hidden'}>
        <div class="score-scroll" role="region" tabindex="0" aria-label="${label} results">
          <table>
            <caption class="sr-only">${label} · World-frame MPJPE in millimeters, lower is better</caption>
            <thead><tr><th scope="col">Method</th>${headers.map(h=>'<th scope="col">'+h+'</th>').join('')}</tr></thead>
            <tbody>
${body.join('\n')}
            </tbody>
          </table>
        </div>
        <div class="result-foot">
          <p>${note}</p>
          <div class="rank-key" role="group" aria-label="Rank within each column">${ranks.map((r,i)=>'<span class="rank-'+(i+1)+'">'+r+'</span>').join('')}</div>
        </div>
      </div>`;
  }).join('\n');
}
