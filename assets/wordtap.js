(()=>{
'use strict';
const lex=ACADEMY_WORDS;
const MAX=Math.max(...Object.keys(lex).map(x=>x.length));
const han=/[\p{Script=Han}]/u, chunks=/[\p{Script=Han}]+/gu;
const phrases=new Map();
const clean=s=>String(s||'').normalize('NFKC').trim().replace(/[。？?！!]+$/u,'');
for(const q of BANK){for(const [cn,py,th] of [[q.q,q.qp,q.qt],[q.a,q.ap,q.th]]){if(cn&&th)phrases.set(clean(cn),{cn,py,th});}}
let enabled=true;try{enabled=localStorage.getItem('eyequest-wordtap')!=='off'}catch(e){}
const app=document.getElementById('app');
const make=(t,c,txt)=>{let n=document.createElement(t);if(c)n.className=c;if(txt!=null)n.textContent=txt;return n};
const dialog=make('dialog','word-dictionary');dialog.id='wordDictionary';dialog.setAttribute('aria-labelledby','wordTitle');
const head=make('div','wd-head');head.append(make('span','wd-kicker','✦ CRYSTAL DICTIONARY · คลังคำศัพท์'));
const close=make('button','wd-close','×');close.type='button';close.setAttribute('aria-label','ปิดพจนานุกรม');close.onclick=()=>dialog.close();head.append(close);
const body=make('div','wd-body');const title=make('h2','wd-title');title.id='wordTitle';title.lang='zh-Hans';const py=make('div','wd-py');const meaning=make('div','wd-meaning');const info=make('p','wd-info');const parts=make('div','wd-parts');const phrase=make('div','wd-phrase');
const actions=make('div','wd-actions');const speak=make('button','btn small flat','🔊 ฟังเสียงจีน');speak.type='button';speak.onclick=()=>{if(!('speechSynthesis' in window)){info.textContent='เบราว์เซอร์นี้ไม่รองรับการอ่านเสียง';return}try{speechSynthesis.cancel();let u=new SpeechSynthesisUtterance(title.textContent);u.lang='zh-CN';u.rate=.8;let v=speechSynthesis.getVoices().find(v=>/^zh[-_]CN/i.test(v.lang));if(v)u.voice=v;u.onerror=()=>{info.textContent='เครื่องนี้อาจไม่มีเสียงภาษาจีน กรุณาตรวจการตั้งค่าเสียงของอุปกรณ์'};speechSynthesis.speak(u)}catch(e){info.textContent='ไม่สามารถเปิดเสียงในอุปกรณ์นี้ได้'}};
const done=make('button','btn primary small','กลับไปทำข้อสอบ');done.type='button';done.onclick=()=>dialog.close();actions.append(speak,done);body.append(title,py,meaning,info,parts,phrase,actions);dialog.append(head,body);document.body.append(dialog);dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
speak.hidden=!('speechSynthesis' in window);
let priorFocus=null;dialog.addEventListener('close',()=>{if(priorFocus?.isConnected)priorFocus.focus({preventScroll:true});});
function showWord(word, context, source){priorFocus=source;const item=lex[word];title.textContent=word;py.textContent=item?.[0]||'—';meaning.textContent=item?.[1]||'ยังไม่มีคำแปลเฉพาะคำนี้ในคลัง';info.textContent=item?'ความหมายใช้สำหรับทบทวนศัพท์ ไม่ใช่การบอกว่าตัวเลือกถูกหรือผิด':'คำนี้ยังไม่ได้จัดทำคำแปล ไม่เดาความหมายให้ผิดบริบท';parts.replaceChildren();phrase.replaceChildren();
if(word.length>1){const chars=[...word].filter(c=>lex[c]);if(chars.length){parts.append(make('div','wd-small','แยกอักษร'));let row=make('div','wd-chiprow');for(const c of chars){let b=make('button','wd-part',c+' · '+lex[c][1]);b.type='button';b.onclick=()=>showWord(c,context,source);row.append(b)}parts.append(row)}}
// Full-sentence translation is shown only on question or revealed answer content, not ungraded options.
const inOption=source?.closest('#options,.final-options,.raid-options');const full=!inOption&&phrases.get(clean(context));if(full){phrase.append(make('div','wd-small','คำแปลประโยคจากคลังข้อสอบ'),make('p','',full.th))}
if(!dialog.open)dialog.showModal();document.dispatchEvent(new CustomEvent('academy-word-open',{detail:word}));}
function split(s){let out=[],i=0;while(i<s.length){let w='';for(let n=Math.min(MAX,s.length-i);n>0;n--){let k=s.slice(i,i+n);if(lex[k]){w=k;break}}if(!w)w=[...s.slice(i)][0];out.push(w);i+=w.length}return out}
const allowed='#inkPractice .ink-q,#inkPractice .ink-answer,#battleArena .raid-question,#battleArena .raid-option-text,#battleArena .raid-feedback,.explain-v6,#qtext,#answer,#options .optext,#detailBox,#compareBox,#studyContent,#resultReview,#finalExam .final-question h2,#finalExam .final-choice,#finalExam .final-instant,#finalExam .final-review';
function decorate(root){if(!root||root.nodeType!==1)return;const areas=[];if(root.matches(allowed))areas.push(root);areas.push(...root.querySelectorAll(allowed));for(const area of areas){let walker=document.createTreeWalker(area,NodeFilter.SHOW_TEXT,{acceptNode(n){let p=n.parentElement;if(!p||!han.test(n.nodeValue||'')||p.closest('.wd-word,.pinyin,.final-py,.final-th,.thai,script,style,input,textarea,select,option,svg,[aria-hidden="true"]'))return NodeFilter.FILTER_REJECT;if(p.closest('button')&&!p.closest('.optext,.final-choice'))return NodeFilter.FILTER_REJECT;return NodeFilter.FILTER_ACCEPT}});let nodes=[];while(walker.nextNode())nodes.push(walker.currentNode);for(const n of nodes){let text=n.nodeValue,frag=document.createDocumentFragment(),last=0;for(const m of text.matchAll(chunks)){frag.append(document.createTextNode(text.slice(last,m.index)));for(const word of split(m[0])){let span=make('span','wd-word',word);span.dataset.word=word;span.dataset.context=text;span.lang='zh-Hans';span.tabIndex=enabled?0:-1;frag.append(span)}last=m.index+m[0].length}frag.append(document.createTextNode(text.slice(last)));n.replaceWith(frag)}}}
const bar=make('aside','wd-floating');const toggle=make('button','wd-toggle');toggle.type='button';bar.append(toggle);bar.id='wordTools';document.body.append(bar);
function update(){document.body.classList.toggle('wd-enabled',enabled);const nextLabel=enabled?'แตะศัพท์ · เปิด':'แตะศัพท์ · ปิด';if(toggle.textContent!==nextLabel)toggle.textContent=nextLabel;toggle.setAttribute('aria-pressed',String(enabled));toggle.title='เปิด/ปิดพจนานุกรมแตะคำจีน';for(const el of document.querySelectorAll('.wd-word'))el.tabIndex=enabled?0:-1;try{localStorage.setItem('eyequest-wordtap',enabled?'on':'off')}catch(e){};const hideBar=!['quiz','study','result','finalExam','inkPractice','battleArena'].some(id=>{let e=document.getElementById(id);return e&&!e.hidden});if(bar.hidden!==hideBar)bar.hidden=hideBar;}
toggle.onclick=()=>{enabled=!enabled;update()};
function intercept(e){if(!enabled||dialog.open)return;
if(currentView==='quiz'&&session&&(session.mode==='exam'||(!session.answered&&e.target.closest?.('#options'))))return;
if(currentView==='battle'&&e.target.closest?.('.raid-options button:not(:disabled)'))return;
if(currentView==='final'&&e.target.closest?.('.final-options button:not(:disabled)'))return;
const span=e.target.closest?.('.wd-word');if(!span)return;e.preventDefault();e.stopImmediatePropagation();showWord(span.dataset.word,span.dataset.context,span)}
document.addEventListener('click',intercept,true);
document.addEventListener('keydown',e=>{if(e.target.classList?.contains('wd-word')&&['Enter',' '].includes(e.key))intercept(e)},true);
// Disabled choices may suppress click dispatch; pointerup still allows dictionary inspection.
document.addEventListener('pointerup',e=>{if(e.target.closest?.('button:disabled')&&e.target.closest?.('.wd-word'))intercept(e)},true);
let pending=false;const observer=new MutationObserver(()=>{if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;decorate(app);update()})});observer.observe(app,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['hidden']});decorate(app);update();
})();
