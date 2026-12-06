const $=id=>document.getElementById(id);
let db={name:'',results:[]};
let current={type:'',target:'',duration:0,round:'',start:0,timer:null,limit:0,finished:false};
let metric='cpm',leaderDuration=15;

function getClientId(){
  let id=localStorage.getItem('tsr_client_id');
  if(!id){
    id=(crypto&&crypto.randomUUID)?crypto.randomUUID():'c_'+Math.random().toString(36).slice(2)+Date.now().toString(36);
    localStorage.setItem('tsr_client_id',id);
  }
  return id;
}
const clientId=getClientId();

const cards=[
 ['⌨️','Quick Practice','Warm up with words and sentences.','quick','green'],
 ['⚡','Levels','Build skills from easy to hard.','levels','blue'],
 ['🏁','Ranking Test','Take a timed typing challenge.','ranking','orange'],
 ['✎','Custom Text','Practise with your own content.','custom','purple'],
 ['🏆','Leaderboard','Compare local ranking results.','leader','navy'],
 ['▥','Progress Chart','Track your typing journey.','progress','cyan']
];
$('cards').innerHTML=cards.map(c=>`<button class="feature ${c[4]}" data-go="${c[3]}"><span class="ico">${c[0]}</span><h3>${c[1]}</h3><p>${c[2]}</p></button>`).join('');
document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>openModule(b.dataset.go));
async function api(url,opts){const r=await fetch(url,opts);if(!r.ok)throw new Error(await r.text());return r;}
async function refresh(){
  try{
    db=await(await api('/api/data?clientId='+encodeURIComponent(clientId))).json();
    db.name=localStorage.getItem('tsr_local_name')||'';
    $('profileName').textContent=db.name||'Set profile';
  }catch(e){
    console.error('Could not load saved data:',e);
  }
}
function stopTimer(){if(current.timer)clearInterval(current.timer);current.timer=null;}
function goHome(){stopTimer();show('home');setNav('home');}
function show(id){document.querySelectorAll('.view').forEach(v=>v.classList.remove('active'));$(id).classList.add('active');window.scrollTo({top:0,behavior:'smooth'});}
function setNav(page){document.querySelectorAll('.nav-item').forEach(b=>b.classList.toggle('active',b.dataset.page===page));}
function navigate(page){if(page==='home'){goHome();return;}if(page==='learn'){show('learn');setNav('learn');return;}if(page==='practice'){openModule('quick');return;}if(page==='leaderboard'){openModule('ranking');return;}}
function requireName(){if(!db.name||!db.name.trim()){openProfile();$('profileMessage').textContent='Please save your name before starting. Your results are stored under your profile.';return false;}return true;}
function openModule(which){if(!requireName())return;setNav(which==='leader'?'leaderboard':which==='ranking'?'leaderboard':'practice');if(which==='leader'){show('leaderboard');renderLeader(15);return;}if(which==='progress'){show('progress');renderProgress();return;}show('practice');$('typingArea').classList.add('hidden');$('resultBoard').classList.add('hidden');$('moduleControls').classList.remove('hidden');let html='';
 if(which==='quick'){$('moduleTitle').textContent='Quick Practice';html=`<div class="controls"><label for="quickType">Practice type</label><select id="quickType"><option value="Word">Word practice</option><option value="Sentence">Sentence practice</option></select><button class="primary" id="generate">Generate practice →</button></div>`;}
 if(which==='levels'){$('moduleTitle').textContent='Level Practice';html=`<div class="controls"><label for="level">Choose difficulty</label><select id="level"><option>Easy</option><option>Medium</option><option>Hard</option></select><button class="primary" id="generate">Generate sentence →</button></div>`;}
 if(which==='ranking'){$('moduleTitle').textContent='Ranking Test';html=`<div class="controls"><label for="duration">Test duration</label><select id="duration"><option value="15">15 Seconds</option><option value="30">30 Seconds</option><option value="60">1 Minute</option><option value="120">2 Minutes</option></select><button class="primary" id="generate">Generate test →</button></div><p class="muted">Each duration has a shared local round text for the current day.</p>`;}
 if(which==='custom'){
     $('moduleTitle').textContent='Custom Text';
     html=`
     <div class="custom-form">
         <label for="customSource">Paste your own text</label>

         <textarea id="customSource"
         placeholder="Paste a sentence or paragraph here…"></textarea>

         <button class="primary" id="generate">
             Start practice →
         </button>
     </div>`;
 }
 $('moduleControls').innerHTML=html;$('generate').onclick=()=>generate(which);
}
const words=['journey','keyboard','bright','garden','focus','practice','wonder','simple','future','window','planet','create','sunshine','curiosity','rhythm','discover'];
const sentences={Easy:['The sun is warm and the sky is blue.','I like to read a good book every day.','Practice makes a new skill easier to learn.','A happy child plays in the garden.'],Medium:['Consistent practice helps learners develop speed and accuracy over time.','A thoughtful person checks each detail before making a decision.','Technology gives people new ways to share ideas and solve problems.','Clear communication makes teamwork easier and more productive.'],Hard:['Although progress may appear gradual, deliberate practice strengthens precision, confidence, and long-term performance.','Effective communication requires careful attention to context, clarity, structure, and the needs of an audience.','Reliable systems combine thoughtful design, consistent testing, and meaningful feedback to improve the user experience.','Developing a valuable skill requires patience, curiosity, reflection, and the willingness to learn from mistakes.']};
function random(a){return a[Math.floor(Math.random()*a.length)];}
async function generate(which){let target='',type='',duration=0,round='';if(which==='quick'){type=$('quickType').value;target=type==='Word'?random(words):random(sentences.Easy);}if(which==='levels'){type='Level';target=random(sentences[$('level').value]);}if(which==='custom'){type='Custom Text';target=$('customSource').value.trim();if(!target){alert('Please paste some text first.');return;}}
 if(which==='ranking'){duration=+$('duration').value;type='Ranking Test';try{const o=await(await api('/api/round?duration='+duration)).json();target=o.text;round=o.round;}catch(e){alert(e.message);return;}}
 startTest(type,target,duration,round);
}
function startTest(type,target,duration,round){if(!target.trim())return;stopTimer();current={type,target,duration,round,start:0,timer:null,limit:duration,finished:false};$('moduleControls').classList.add('hidden');$('resultBoard').classList.add('hidden');$('typingArea').classList.remove('hidden');$('typingInput').value='';$('typingInput').disabled=false;$('finishBtn').disabled=false;$('clock').textContent=duration?fmt(duration):'00:00';renderTarget('');updateLiveNumbers({attempted:0,correct:0,mistakes:0});$('liveStats').textContent='0 characters · 0 mistakes';$('typingInput').oninput=updateLive;$('finishBtn').onclick=finish;$('typingInput').focus();}
function fmt(s){const n=Math.max(0,Math.ceil(s));return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');}
function startClock(){if(current.start||current.finished)return;current.start=Date.now();current.timer=setInterval(()=>{const elapsed=(Date.now()-current.start)/1000;if(current.limit){$('clock').textContent=fmt(current.limit-elapsed);if(elapsed>=current.limit)finish();}else $('clock').textContent=fmt(elapsed);},200);}
function compare(){const typed=$('typingInput').value,target=current.target;let correct=0,mistakes=0;for(let i=0;i<typed.length;i++){if(i<target.length&&typed[i]===target[i])correct++;else mistakes++;}return{typed,correct,mistakes,attempted:typed.length};}
function renderTarget(typed){let out='';for(let i=0;i<current.target.length;i++){const cls=i<typed.length?(typed[i]===current.target[i]?'correct':'wrong'):(i===typed.length?'next':'');out+=`<span class="${cls}">${escapeHtml(current.target[i])}</span>`;}$('target').innerHTML=out;}
function escapeHtml(value){return String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function updateLiveNumbers(a){const elapsed=current.start?Math.max(.1,(Date.now()-current.start)/1000):0;const cpm=elapsed?a.attempted/(elapsed/60):0;const accuracy=a.attempted?100*a.correct/a.attempted:0;$('liveCpm').textContent=Math.round(cpm);$('liveAccuracy').textContent=accuracy.toFixed(1)+'%';$('liveMistakes').textContent=a.mistakes;$('liveChars').textContent=a.attempted;}
function updateLive(){if(!$('typingInput').value.length&&current.start===0)return;startClock();const a=compare();renderTarget(a.typed);$('liveStats').textContent=`${a.attempted} characters · ${a.mistakes} mistakes`;$('liveCpm').textContent=Math.round(a.attempted/Math.max(.1,(Date.now()-current.start)/60000));updateLiveNumbers(a);}
async function finish(){if(!current.target||current.finished||$('typingArea').classList.contains('hidden'))return;current.finished=true;stopTimer();const a=compare();let seconds=current.start?Math.max(.1,(Date.now()-current.start)/1000):.1;if(current.limit)seconds=Math.min(seconds,current.limit);const cpm=a.attempted/(seconds/60),wpm=cpm/5,accuracy=a.attempted?100*a.correct/a.attempted:0;$('typingInput').disabled=true;$('finishBtn').disabled=true;renderTarget(a.typed);
 $('resultBoard').classList.remove('hidden');$('resultBoard').innerHTML=`<h3 class="result-title">${a.typed===current.target?'Excellent work!':'Session complete'}</h3><p class="result-subtitle">${a.typed===current.target?'You matched the target text. Keep up the great work!':'Every attempt helps you improve. Keep practising!'}</p><div class="result-grid">${[['WPM',wpm.toFixed(1)],['CPM',cpm.toFixed(1)],['Accuracy',accuracy.toFixed(1)+'%'],['Time',seconds.toFixed(1)+' sec'],['Mistakes',a.mistakes],['Characters',a.attempted]].map(x=>`<div class="result-cell"><small>${x[0]}</small><b>${x[1]}</b></div>`).join('')}</div><p><button class="primary" id="again">↻ &nbsp; New practice</button> <button class="tab" id="homeAgain">Home</button></p>`;
 $('again').onclick=()=>{ $('moduleControls').classList.remove('hidden');$('typingArea').classList.add('hidden');$('resultBoard').classList.add('hidden');};$('homeAgain').onclick=goHome;
 try{await api('/api/result',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({type:current.type,duration:current.duration,wpm,cpm,accuracy,mistakes:a.mistakes,seconds,round:current.round,clientId})});await refresh();}catch(e){$('resultBoard').insertAdjacentHTML('beforeend',`<p class="message">Result could not be saved: ${escapeHtml(e.message)}</p>`);}}
function openProfile(){$('profileModal').classList.remove('hidden');$('nameInput').value=db.name||'';$('profileMessage').textContent='';}
$('profileBtn').onclick=openProfile;$('closeModal').onclick=()=>$('profileModal').classList.add('hidden');
$('saveName').onclick=async()=>{
  const name=$('nameInput').value.trim();
  if(!name){$('profileMessage').textContent='Please enter your name.';return;}
  try{
    localStorage.setItem('tsr_local_name',name);
    await api('/api/profile',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({name,clientId})});
    await refresh();
    $('profileModal').classList.add('hidden');
  }catch(e){$('profileMessage').textContent=e.message;}
};
function renderLeader(d){leaderDuration=d;$('leaderTabs').innerHTML=[15,30,60,120].map(v=>`<button class="tab ${v===d?'selected':''}" data-duration="${v}">${v<60?v+' sec':v/60+' min'}</button>`).join('');document.querySelectorAll('[data-duration]').forEach(b=>b.onclick=()=>renderLeader(+b.dataset.duration));const rows=db.results.filter(r=>+r.duration===d&&r.type==='Ranking Test').sort((a,b)=>b.wpm-a.wpm||b.accuracy-a.accuracy).slice(0,10);$('leaderRows').innerHTML=rows.length?rows.map((r,i)=>`<tr><td><b>${['🥇','🥈','🥉'][i]||'#'+(i+1)}</b></td><td>${escapeHtml(r.name)}</td><td>${(+r.wpm).toFixed(1)}</td><td>${(+r.accuracy).toFixed(1)}%</td></tr>`).join(''):'<tr><td colspan="4" class="muted">No ranking results yet. Complete a ranking test to appear here.</td></tr>';}
document.querySelectorAll('[data-metric]').forEach(b=>b.onclick=()=>{metric=b.dataset.metric;document.querySelectorAll('[data-metric]').forEach(x=>x.classList.toggle('selected',x===b));renderProgress();});
function renderProgress(){const rs=db.results,avg=k=>rs.length?rs.reduce((s,r)=>s+(+r[k]||0),0)/rs.length:0,best=k=>rs.length?Math.max(...rs.map(r=>+r[k]||0)):0;const unit=metric==='accuracy'?'%':metric.toUpperCase();const title=metric.toUpperCase();$('chartTitle').textContent=title+' Trend';$('metrics').innerHTML=[['Average '+unit,avg(metric).toFixed(1)+(unit==='%'?'%':'')],['Average Accuracy',avg('accuracy').toFixed(1)+'%'],['Best '+unit,best(metric).toFixed(1)+(unit==='%'?'%':'')]].map(x=>`<div class="metric"><small>${x[0]}</small><strong>${x[1]}</strong></div>`).join('');const recent=[...rs].reverse().slice(0,12);$('recentRows').innerHTML=recent.length?recent.map(r=>`<tr><td>${escapeHtml(r.date)}</td><td>${(+r.cpm).toFixed(1)}</td><td>${(+r.accuracy).toFixed(1)}%</td><td>${escapeHtml(r.type)}</td></tr>`).join(''):'<tr><td colspan="4" class="muted">No saved attempts yet. Complete a practice session to build your chart.</td></tr>';drawChart(rs,metric);}
function drawChart(rs,k){const c=$('chart'),ctx=c.getContext('2d'),w=Math.max(300,c.clientWidth),h=240,dpr=window.devicePixelRatio||1;c.width=w*dpr;c.height=h*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);const days=[];for(let i=13;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);days.push([d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-'));}const vals=days.map(day=>{const list=rs.filter(r=>r.date===day);return list.length?list.reduce((s,r)=>s+(+r[k]||0),0)/list.length:null;});const nums=vals.filter(v=>v!==null),max=Math.max(10,...nums)*1.18,left=42,right=15,top=18,bottom=35,plotW=w-left-right,plotH=h-top-bottom;ctx.strokeStyle='#e9f0eb';ctx.fillStyle='#8b9b92';ctx.font='10px DM Sans,Arial';for(let i=0;i<5;i++){const y=top+plotH*i/4;ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(w-right,y);ctx.stroke();ctx.fillText((max*(4-i)/4).toFixed(0),4,y+3);}ctx.strokeStyle='#20a9d9';ctx.lineWidth=3;ctx.lineJoin='round';ctx.beginPath();let started=false;vals.forEach((v,i)=>{if(v===null){started=false;return;}const x=left+plotW*i/13,y=top+plotH*(1-v/max);if(!started){ctx.moveTo(x,y);started=true;}else ctx.lineTo(x,y);});ctx.stroke();vals.forEach((v,i)=>{const x=left+plotW*i/13;if(i%2===0){ctx.fillStyle='#8b9b92';ctx.fillText(days[i].slice(5),x-12,h-9);}if(v!==null){const y=top+plotH*(1-v/max);ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(x,y,5,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#20a9d9';ctx.lineWidth=2.5;ctx.stroke();}});if(!nums.length){ctx.fillStyle='#87968e';ctx.font='13px DM Sans,Arial';ctx.fillText('Your real performance trend will appear here after your first attempt.',left+5,top+plotH/2);}}
window.addEventListener('resize',()=>{if($('progress').classList.contains('active'))renderProgress();});
refresh().then(()=>{if(!db.name)openProfile();});