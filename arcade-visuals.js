const Visuals = (function visuals(){
const groups={classic:'strategy',ultimate:'strategy',connect:'strategy',gomoku:'strategy',dots:'strategy',reversi:'strategy',checkers:'strategy',chess:'strategy',battleship:'strategy',pong:'arcade',snake:'arcade',draw:'casual',golf:'casual',reaction:'arcade',uno:'casual'};
const path=(d,stroke='#a88bce',w=2)=>'<path d="'+d+'" fill="none" stroke="'+stroke+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"/>';
const rect=(x,y,w,h,fill,rx=3)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rx+'" fill="'+fill+'"/>';
const dot=(x,y,r,fill)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"/>';
const p='#b779ff',c='#66d9d1',m='#4d3b63',d='#25212e',light='#e4d6fb';
const grid=(x,y,n,k)=>Array.from({length:n-1},(_,i)=>path('M '+(x+(i+1)*k)+' '+y+' v '+(n*k)+' M '+x+' '+(y+(i+1)*k)+' h '+(n*k),m,1.5)).join('');
const cross=(x,y,k)=>path('M '+(x-k)+' '+(y-k)+' l '+(2*k)+' '+(2*k)+' M '+(x+k)+' '+(y-k)+' l '+(-2*k)+' '+(2*k),p,3);
const ring=(x,y,r)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="none" stroke="'+c+'" stroke-width="3"/>';
function art(id){if(id==='uno')return '<svg viewBox="0 0 160 100" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect width="160" height="100" fill="#110c1d"/><g stroke="#ffffff55" stroke-width="1.5"><rect x="30" y="18" width="35" height="52" rx="6" fill="#b82d47" transform="rotate(-16 47 44)"/><rect x="54" y="19" width="35" height="52" rx="6" fill="#167a4b" transform="rotate(-5 71 45)"/><rect x="76" y="19" width="35" height="52" rx="6" fill="#235bb6" transform="rotate(8 93 45)"/><rect x="98" y="20" width="35" height="52" rx="6" fill="#e8c44e" transform="rotate(20 115 46)"/></g><g font-family="system-ui" font-weight="800" font-size="18" text-anchor="middle"><text x="47" y="51" fill="white">7</text><text x="71" y="51" fill="white">2</text><text x="93" y="51" fill="white">4</text><text x="115" y="51" fill="#211909">9</text></g><rect x="0" y="96" width="40" height="4" fill="#e34d65"/><rect x="40" y="96" width="40" height="4" fill="#29c47c"/><rect x="80" y="96" width="40" height="4" fill="#4a8dff"/><rect x="120" y="96" width="40" height="4" fill="#f1d05b"/></svg>';let s='';
if(id==='classic')s=grid(63,12,3,28)+cross(77,26,7)+ring(105,26,9)+cross(105,54,7)+ring(77,82,9)+cross(133,82,7)+path('M 65 14 L145 94',p,1);
if(id==='ultimate'){for(let i=0;i<9;i++){let x=59+i%3*31,y=7+Math.floor(i/3)*31;s+=rect(x,y,29,29,i===4?'#3d245c':d,3)+grid(x+3,y+3,3,7.6)}s+=cross(73,21,7)+ring(135,21,8)+cross(104,52,7)+ring(73,83,8)}
if(id==='connect'){s=rect(41,13,128,82,'#39304d',7);for(let y=0;y<5;y++)for(let x=0;x<7;x++){let v=y===4&&x>0&&x<5?p:y===3&&x===2||y===4&&x===5||y===3&&x===4?c:'#15131a';s+=dot(51+x*18,23+y*15.5,5.5,v)}}
if(id==='gomoku'){s=grid(58,6,10,9.5);for(let i=0;i<5;i++)s+=dot(77+i*9.5,25+i*9.5,3.7,p);s+=dot(77,54,4,c)+dot(105,35,4,c)+dot(124,73,4,c)}
if(id==='dots'){for(let x=0;x<5;x++)for(let y=0;y<5;y++)s+=dot(65+x*20,12+y*20,2,light);s=rect(66,13,18,18,'#64408d',1)+rect(86,33,18,18,'#347a78',1)+s+path('M65 12 H105 V32 H65 Z M85 32 H105 V52 H85 Z',p,2)+path('M125 12 V32 H145 M65 72 H105',c,2)}
if(id==='reversi'||id==='checkers'||id==='chess'){for(let x=0;x<6;x++)for(let y=0;y<6;y++)s+=rect(57+x*16,6+y*16,16,16,(x+y)%2?'#352b43':'#514663',0);if(id==='reversi'){for(const [x,y,t] of [[2,2,p],[3,2,c],[2,3,c],[3,3,p],[4,3,p],[1,4,c]])s+=dot(65+x*16,14+y*16,6,t)}else if(id==='checkers'){for(let x=0;x<6;x++)for(const y of [0,1,4,5])if((x+y)%2)s+=dot(65+x*16,14+y*16,6,y<2?c:p)}else{s+=path('M 96 32 H114 M105 23 V41 M 95 43 Q83 55 96 65 L91 75 H119 L114 65 Q127 55 114 43 Z',p,3)+path('M68 31 H82 V42 L79 66 H71 L68 42 Z M65 66 H85',c,2.5)}}
if(id==='battleship'){s=grid(57,6,10,9.5)+rect(67,23,36,8,p,2)+rect(117,43,8,36,c,2)+rect(85,70,26,8,'#8163ae',2);for(const [x,y] of [[110,31],[75,61],[140,24]])s+=path('M'+(x-3)+' '+(y-3)+' l6 6 m0 -6 l-6 6',light,1.5);s+=dot(86,27,3,'#fff')}
if(id==='pong'){s=rect(34,10,142,88,d,5)+path('M105 16 V92',m,1.5)+rect(44,28,5,28,p)+rect(161,52,5,28,c)+dot(119,44,5,light)+path('M90 66 L113 49',m,2)}
if(id==='snake'){s=grid(45,6,10,9.5)+path('M54 32 H92 V70 H130',p,10)+path('M140 23 H112 V42 H102',c,10)+dot(74,80,5,'#d8ad6b')}
if(id==='draw'){s=rect(52,12,105,83,'#d8cde7',5)+path('M67 71 L88 39 L104 60 L120 35 L142 71 Z','#6c479a',3)+dot(81,29,7,'#8064ad')+path('M128 86 L163 48',p,8)+path('M124 90 L128 86','#e9c69c',5)}
if(id==='golf'){s=rect(36,11,138,86,'#21423d',12)+path('M47 82 Q92 15 150 40','#386457',13)+dot(151,37,8,'#131a1c')+path('M151 37 V12 L174 19 L151 26',p,2)+dot(55,80,5,light)+path('M61 77 L110 47','#b7d9c2',1.5)}
if(id==='reaction'){s=rect(36,20,138,68,d,9)+dot(64,54,12,'#764057')+dot(105,54,12,'#776246')+dot(146,54,12,c)+ring(146,54,17)}
return '<svg viewBox="0 0 210 108" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg">'+s+'</svg>'}
let audio = null;
let ambientTimer = null;
let ambientResume = null;
let ambientStep = 0;
let pageActive = true;
const ambientNodes = new Set();
const ambientControl = document.getElementById('ambientMusic');
const ambientChords = [[130.81, 196, 261.63], [146.83, 220, 293.66], [110, 164.81, 220], [123.47, 185, 246.94]];
const soundNotes = {win: [392, 523.25, 659.25, 783.99], lose: [349.23, 293.66, 220], draw: [330, 392], move: [523.25, 392]};

function audioContext() {
  const AudioContext = window.AudioContext || window.webkitAudioContext;
  if (!audio && AudioContext) audio = new AudioContext();
  return audio;
}
function ambientAllowed() {
  return pageActive && !document.hidden && ambientControl?.value === 'on';
}
function stopAmbient() {
  if (ambientTimer !== null) clearInterval(ambientTimer);
  ambientTimer = null;
  for (const node of ambientNodes) {
    try { node.stop(); } catch {}
  }
  ambientNodes.clear();
}
function playTone(context, frequency, start, duration, attack, volume, type, activeNodes) {
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + attack);
  gain.gain.exponentialRampToValueAtTime(.0001, start + duration - .02);
  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.onended = () => {
    activeNodes?.delete(oscillator);
    oscillator.disconnect();
    gain.disconnect();
  };
  oscillator.start(start);
  activeNodes?.add(oscillator);
  oscillator.stop(start + duration);
}
function ambientChord() {
  if (!ambientAllowed() || audio?.state !== 'running') {
    stopAmbient();
    return;
  }
  try {
    const chord = ambientChords[ambientStep++ % ambientChords.length];
    for (const frequency of chord) {
      playTone(audio, frequency, audio.currentTime, 3.2, .7, .011, 'sine', ambientNodes);
    }
  } catch {
    stopAmbient();
  }
}
function startAmbient() {
  if (!ambientAllowed() || ambientTimer !== null || ambientResume) return;
  const begin = () => {
    if (!ambientAllowed() || audio?.state !== 'running') return;
    ambientTimer = setInterval(ambientChord, 3200);
    ambientChord();
  };
  try {
    const context = audioContext();
    if (!context) return;
    if (context.state === 'running') {
      begin();
      return;
    }
    ambientResume = Promise.resolve(context.resume()).then(begin).catch(() => {}).finally(() => {
      ambientResume = null;
    });
  } catch {}
}
if (ambientControl) {
  try {
    ambientControl.value = window.localStorage.getItem('boer.arcade.ambient') === 'on' ? 'on' : 'off';
  } catch {}
  ambientControl.addEventListener('change', () => {
    try { window.localStorage.setItem('boer.arcade.ambient', ambientControl.value); } catch {}
    if (ambientAllowed()) startAmbient();
    else stopAmbient();
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stopAmbient();
    else if (audio?.state === 'running') startAmbient();
  });
  for (const event of ['pointerdown', 'keydown']) document.addEventListener(event, startAmbient);
  window.addEventListener('pagehide', () => {
    pageActive = false;
    stopAmbient();
  });
  window.addEventListener('pageshow', () => {
    pageActive = true;
    if (audio?.state === 'running') startAmbient();
  });
}
function sound(kind) {
  const enabled = document.getElementById('soundEnabled');
  if (!enabled?.checked || document.hidden || !pageActive) return;
  try {
    const context = audioContext();
    if (!context) return;
    const play = () => {
      if (!enabled.checked || document.hidden || !pageActive || context.state !== 'running') return;
      const start = context.currentTime;
      const notes = soundNotes[kind] || soundNotes.move;
      for (const [index, frequency] of notes.entries()) {
        playTone(context, frequency, start + index * .09, .13, .012, .045, kind === 'win' ? 'triangle' : 'sine');
      }
    };
    if (context.state === 'running') play();
    else Promise.resolve(context.resume()).then(play).catch(() => {});
  } catch {}
}
return {groups,art:id=>typeof ArcadeArt2!=='undefined'?(ArcadeArt2.render(id)||art(id)):art(id),sound,accent:id=>typeof ArcadeArt2!=='undefined'?ArcadeArt2.accents[id]||'#8f00ff':'#8f00ff'}
})();
