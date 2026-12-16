// Inference connectors in the paper figure's 1891 × 715 coordinate system.
// Start/end are illustrative beats in a loop, not measured execution times.
const blue='#007ebd', orange='#e87700', purple='#7733c2', green='#008571';
const routes=[
  [blue,1,13,'M184 261H209Q217 261 217 253V113Q217 104 226 104H253'],
  [orange,2,10,'M184 261H218Q225 261 225 268V313Q225 321 233 321H253'],
  [orange,3,18,'M184 261H209Q217 261 217 269V518Q217 527 226 527H254'],
  [blue,13,18,'M409 105H439'],
  [blue,18,23,'M512 105H553'],
  [blue,23,29,'M651 104H713'],
  [orange,11,18,'M322 420V523'],
  [orange,18,22,'M347 554H366'],
  [orange,22,26,'M444 554H463'],
  [orange,26,33,'M548 554H686'],
  // Each pose feeds both the feature comparison and the decoder.
  [blue,30,42,'M826 102H901Q908 102 908 109V128Q908 135 915 135H956'],
  [orange,33,48,'M826 558H902Q907 558 907 553V184Q907 172 919 172H956'],
  [blue,30,76,'M826 102H854Q861 102 861 95V26Q861 17 870 17H1435Q1444 17 1444 26V67'],
  [orange,33,78,'M826 558H879Q889 558 889 548V41Q889 31 899 31H1475Q1485 31 1485 41V70'],
  [purple,48,53,'M1125 254V286'],
  [purple,55,60,'M1186 354H1211'],
  [purple,60,68,'M1243 386V446Q1243 456 1233 456H1141Q1132 456 1132 465V480'],
  [purple,69,83,'M1298 580H1336Q1343 580 1343 573V146Q1343 138 1351 138H1394'],
  [purple,69,83,'M1298 580H1350Q1361 580 1361 591V642Q1361 653 1372 653H1401'],
  [green,83,87,'M1620 370V386']
];

const cycle='6s';
function fade(start,end){
  const edge=Math.min(1,(end-start)/4);
  const times=[0,start,start+edge,end-edge,end,100].map(x=>x/100).join(';');
  return `<animate attributeName="opacity" values="0;0;1;1;0;0" keyTimes="${times}" dur="${cycle}" repeatCount="indefinite"/>`;
}

function packet([color,start,end,path]){
  const times=`0;${start/100};${end/100};1`;
  const trail=end-start>=10?`<path d="${path}" fill="none" stroke="${color}" stroke-width="5" stroke-linecap="round" opacity=".65" pathLength="100" stroke-dasharray="6 110">
      <animate attributeName="stroke-dashoffset" values="6;6;-94;-94" keyTimes="${times}" dur="${cycle}" repeatCount="indefinite"/>
    </path>`:'';
  return `<g fill="${color}" opacity="0">
    ${fade(start,end)}${trail}
    <g>
      <animateMotion path="${path}" keyPoints="0;0;1;1" keyTimes="${times}" calcMode="linear" dur="${cycle}" repeatCount="indefinite"/>
      <circle class="halo" r="14" opacity=".24"/><circle class="pulse" r="7.5" stroke="white" stroke-width="2.4"/>
    </g>
  </g>`;
}

// The three output poses light up in order, without changing their coordinates.
function pose([x,y,start]){
  return `<g fill="${green}" opacity="0">${fade(start,start+6)}
    <circle cx="${x}" cy="${y}" r="20" opacity=".2"/><circle cx="${x}" cy="${y}" r="9"/>
  </g>`;
}

export const flow=`<svg class="signals" viewBox="0 0 1891 715" aria-hidden="true" hidden>
  ${routes.map(packet).join('\n')}
  ${[[1473,414,86],[1629,414,89],[1783,414,92]].map(pose).join('\n')}
</svg>`;
