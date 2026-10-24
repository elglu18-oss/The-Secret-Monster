(() => {
  'use strict';

  const IMG = 'assets/images/';
  const REWARD_STAR = `${IMG}rewards/mission-star.png`;
  const CERTIFICATE_IMAGE = `${IMG}rewards/monster_expert_certificate.png`;
  const AUDIO_MANIFEST = window.SECRET_MONSTER_AUDIO || {};
  const FOX = Object.freeze({
    welcome:'fox-welcome.png', teacher:'fox-teacher.png', megaphone:'fox-speak (2).png',
    thumbsUp:'fox-well-done.png', thinking:'fox-thinking.png', celebrating:'fox-celebrate.png',
    trophy:'fox-trophy.png', grade4:'fox-grade-4.png', grade5:'fox-grade-5.png'
  });
  const FOX_PATH = pose => `${IMG}fox/${FOX[pose]}`;
  const praiseFeedback = [
    ['feedback.praise.brilliant','Brilliant!'],['feedback.praise.fantastic','Fantastic!'],
    ['feedback.praise.excellent','Excellent!'],['feedback.praise.greatJob','Great job!'],
    ['feedback.praise.wellDone','Well done!'],['feedback.praise.thatsRight',"That's right!"],
    ['feedback.praise.super','Super!'],['feedback.praise.doingGreat',"You're doing great!"]
  ];
  const incorrectFeedback = [
    ['feedback.incorrect.tryAgain','Try again!'],
    ['feedback.incorrect.haveAnotherGo','Not quite. Have another go!'],
    ['feedback.incorrect.listenAgain','Listen again!']
  ];
  const words = ['head','eyes','ears','nose','mouth','arms','hands','legs','feet','tummy'];
  const originalVocabularyCards=Object.freeze({
    head:'monster_head_original.png',
    feet:'monster_feet_original.png',
    tummy:'monster_tummy_original.png'
  });
  const vocabularyImage=(word,source='dictionary')=>originalVocabularyCards[word]
    ?`${IMG}dictionary/${originalVocabularyCards[word]}`
    :`${IMG}${source}/${word}.png`;
  const missions = [
    {id:'listen', title:'LISTEN & TAP', cover:'listen_and_tap.png'},
    {id:'fix', title:'FIX THE MONSTER', cover:'fix_the_monster.png'},
    {id:'count', title:'COUNT THE BODY PARTS', cover:'count_body_parts.png'},
    {id:'moves', title:'COLOUR THE MONSTER', cover:'colour_the_monster.png'},
    {id:'missing', title:'MONSTER MEMORY', cover:'monster_memory.png'},
    {id:'finalExam', title:'GET A 5 FROM FOX!', cover:'get_a_5_from_fox.png'}
  ];
  const defaultState = {dictionaryVisited:false, quizPassed:false, quizScore:0, missions:[], finaleUnlocked:false, finalExamBest:0, certificateUnlocked:false, muted:false};
  let state = loadState();
  state.finaleUnlocked=missions.every(m=>state.missions.includes(m.id));
  let quiz = null;
  let currentMission = null;
  let timers = [];
  let homeGreetingPlayed = false;
  let homeIntroPlaying = false;
  let adventurePromptPlayed = false;
  let finaleAudioPlayed = false;
  let lastPraise = -1;
  let lastIncorrect = -1;
  let goodbyeIndex = 0;
  let certificateName = '';

  const $ = (s, root=document) => root.querySelector(s);
  const $$ = (s, root=document) => [...root.querySelectorAll(s)];
  const shuffle = arr => {
    const copy=[...arr];
    for(let i=copy.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]];}
    return copy;
  };
  const sample = (arr,n,exclude=[]) => shuffle(arr.filter(x=>!exclude.includes(x))).slice(0,n);
  const delay = (fn,ms) => {const t=setTimeout(fn,ms);timers.push(t);return t;};
  const showRewardFeedback = (element,message) => {
    const star=new Image();star.src=REWARD_STAR;star.alt='';star.className='feedback-star-icon';star.setAttribute('aria-hidden','true');
    element.replaceChildren(star,document.createTextNode(` ${message}`));
  };
  const clearTimers = () => {timers.forEach(clearTimeout);timers=[];};
  const rotateFeedback = (items,lastIndex) => {
    let index=Math.floor(Math.random()*items.length);
    if(items.length>1&&index===lastIndex)index=(index+1+Math.floor(Math.random()*(items.length-1)))%items.length;
    return {index,key:items[index][0],text:items[index][1]};
  };

  function loadState(){
    try{return {...defaultState,...JSON.parse(localStorage.getItem('secretMonsterState')||'{}')}}catch{return {...defaultState}}
  }
  function saveState(){
    state.finaleUnlocked=missions.every(m=>state.missions.includes(m.id));
    localStorage.setItem('secretMonsterState',JSON.stringify(state));
    renderProgress();
  }

  const audio = {
    active:false,
    voices:[],
    context:null,
    clip:null,
    token:0,
    warned:new Set(),
    currentInstruction:null,
    init(){
      this.active=true;
      if('speechSynthesis' in window)this.voices=speechSynthesis.getVoices();
      if(!this.context&&('AudioContext' in window||'webkitAudioContext' in window))this.context=new (window.AudioContext||window.webkitAudioContext)();
      if(this.context?.state==='suspended')this.context.resume();
    },
    pathFor(key){return String(key||'').split('.').reduce((value,part)=>value?.[part],AUDIO_MANIFEST)||null;},
    warn(key,reason){
      const id=`${key}:${reason}`;if(this.warned.has(id))return;this.warned.add(id);
      console.warn(`[The Secret Monster audio] ${reason}: ${key}. Using en-GB speech synthesis.`);
    },
    _speak(text,rate=.88,onEnd=null,token=this.token){
      if(state.muted||!this.active||!('speechSynthesis' in window))return false;
      const u=new SpeechSynthesisUtterance(text);u.lang='en-GB';u.rate=rate;u.pitch=1.08;
      this.voices=speechSynthesis.getVoices();
      u.voice=this.voices.find(v=>v.lang.toLowerCase()==='en-gb')||this.voices.find(v=>v.lang.toLowerCase().startsWith('en'))||null;
      if(onEnd){let finished=false;const done=()=>{if(finished||token!==this.token)return;finished=true;onEnd();};u.onend=done;u.onerror=done;}
      speechSynthesis.speak(u);return true;
    },
    speak(text,rate=.88,onEnd=null){
      if(state.muted||!this.active)return false;
      this.stop();const token=this.token;return this._speak(text,rate,onEnd,token);
    },
    play(key,text,rate=.88,onEnd=null,remember=true){
      if(state.muted||!this.active)return false;
      this.stop();
      if(remember)this.currentInstruction={key,text,rate};
      const token=this.token,path=this.pathFor(key);
      if(!path){this.warn(key,'Missing or intentionally incompatible recording');return this._speak(text,rate,onEnd,token);}
      const clip=new Audio(path);let finished=false;this.clip=clip;clip.preload='auto';
      const complete=()=>{if(finished||token!==this.token)return;finished=true;this.clip=null;onEnd?.();};
      const fallback=()=>{
        if(finished||token!==this.token)return;finished=true;clip.pause();this.clip=null;this.warn(key,'Unreadable or blocked recording');
        if(!this._speak(text,rate,onEnd,token))onEnd?.();
      };
      clip.onended=complete;clip.onerror=fallback;
      const attempt=clip.play();attempt?.catch(fallback);return true;
    },
    replay(){
      const item=this.currentInstruction;return item?this.play(item.key,item.text,item.rate,null,true):false;
    },
    success(){
      if(state.muted||!this.active||!this.context)return;
      const now=this.context.currentTime;
      [523.25,659.25,783.99].forEach((frequency,i)=>{
        const oscillator=this.context.createOscillator(),gain=this.context.createGain();
        oscillator.type='sine';oscillator.frequency.value=frequency;
        gain.gain.setValueAtTime(.0001,now+i*.09);gain.gain.exponentialRampToValueAtTime(.13,now+i*.09+.018);gain.gain.exponentialRampToValueAtTime(.0001,now+i*.09+.2);
        oscillator.connect(gain);gain.connect(this.context.destination);oscillator.start(now+i*.09);oscillator.stop(now+i*.09+.22);
      });
    },
    stop(clearCurrent=false){
      this.token++;if(this.clip){this.clip.pause();this.clip.removeAttribute('src');this.clip.load();this.clip=null;}
      if('speechSynthesis' in window)speechSynthesis.cancel();if(clearCurrent)this.currentInstruction=null;
    }
  };
  if('speechSynthesis' in window)speechSynthesis.addEventListener?.('voiceschanged',()=>audio.voices=speechSynthesis.getVoices());

  function playAudioSequence(items,onDone){
    let index=0;
    const next=()=>{
      if(index>=items.length){onDone?.();return;}
      const item=items[index++];
      const advance=()=>item.pauseAfter?delay(next,item.pauseAfter):next();
      if(!audio.play(item.key,item.text,item.rate||.88,advance,false))advance();
    };
    next();
  }

  Object.values(FOX).forEach(file=>{const image=new Image();image.src=`${IMG}fox/${file}`;});

  const foxGuide = {
    token:0,
    timers:new Set(),
    cancel(){
      this.token++;this.timers.forEach(clearTimeout);this.timers.clear();
      $$('.fox-particles').forEach(el=>el.remove());
      $$('[data-fox-guide]').forEach(el=>{el.classList.remove('fox-reaction-happy','fox-reaction-thinking','fox-reaction-celebrate');el.src=FOX_PATH('teacher');el.dataset.foxPose='teacher';});
    },
    later(fn,ms){const id=setTimeout(()=>{this.timers.delete(id);fn();},ms);this.timers.add(id);return id;},
    element(target){return typeof target==='string'?$(target):target;},
    apply(target,pose,motion=''){
      const el=this.element(target);if(!el)return null;
      el.src=FOX_PATH(pose);el.dataset.foxPose=pose;el.classList.remove('fox-reaction-happy','fox-reaction-thinking','fox-reaction-celebrate');
      if(motion)el.classList.add(`fox-reaction-${motion}`);return el;
    },
    particles(target,type){
      const el=this.element(target);if(!el?.parentElement)return;
      const host=el.parentElement,hostRect=host.getBoundingClientRect(),rect=el.getBoundingClientRect(),layer=document.createElement('div');
      host.classList.add('fox-effect-host');layer.className=`fox-particles fox-${type}`;
      layer.style.left=`${rect.left-hostRect.left}px`;layer.style.top=`${rect.top-hostRect.top}px`;layer.style.width=`${rect.width}px`;layer.style.height=`${rect.height}px`;
      layer.innerHTML=Array.from({length:type==='confetti'?16:10},(_,i)=>`<i style="--i:${i};--x:${(i*31+5)%96}%;--y:${(i*47+2)%90}%"></i>`).join('');host.appendChild(layer);
    },
    react(type,{element,defaultPose='teacher',text='',audioKey=null,onDone=null}={}){
      this.cancel();audio.stop();const token=this.token;let phrase=text;
      let finished=false;
      const finish=(pose=defaultPose)=>{if(finished||token!==this.token)return;finished=true;this.apply(element,pose);onDone?.();};
      if(type==='correct'){
        if(!audioKey){const chosen=rotateFeedback(praiseFeedback,lastPraise);lastPraise=chosen.index;audioKey=chosen.key;phrase=chosen.text;}
        this.apply(element,'thumbsUp','happy');audio.success();
        if(audio.play(audioKey,phrase,.88,finish,false))this.later(()=>finish(),10000);else finish();
      }else if(type==='incorrect'){
        if(!audioKey){const chosen=rotateFeedback(incorrectFeedback,lastIncorrect);lastIncorrect=chosen.index;audioKey=chosen.key;phrase=chosen.text;}
        this.apply(element,'thinking','thinking');
        if(audio.play(audioKey,phrase,.88,finish,false))this.later(()=>finish(),10000);else finish();
      }else if(type==='instruction'){
        this.apply(element,'megaphone');const ended=()=>finish('teacher');
        const played=audioKey?audio.play(audioKey,phrase,.88,ended):audio.speak(phrase,.88,ended);
        if(played)this.later(ended,10000);else ended();
      }else if(type==='complete'){
        this.apply(element,'celebrating','celebrate');this.particles(element,'sparkles');audio.success();
        phrase=phrase||'You did it!';audioKey=audioKey||'feedback.youDidIt';
        const complete=()=>finish('celebrating');
        if(audio.play(audioKey,phrase,.88,complete,false))this.later(complete,10000);else complete();
      }else if(type==='final'){
        this.apply(element,'trophy','celebrate');this.particles(element,'confetti');audio.success();
        if(audioKey)audio.play(audioKey,phrase||"You're amazing!",.88,null,false);
      }
      return phrase;
    }
  };

  function showScreen(id){
    clearTimers();foxGuide.cancel();audio.stop(true);
    $$('.screen').forEach(s=>s.classList.toggle('active',s.id===id));
    const homeButton=$('#homeButton');
    homeButton.classList.toggle('hidden',id==='homeScreen');
    window.scrollTo({top:0,behavior:'smooth'});
  }
  function renderProgress(){
    $$('[data-progress]').forEach(el=>{
      el.innerHTML=missions.map((mission,i)=>`<span class="piece ${state.missions.includes(mission.id)?'earned':''}" aria-label="Mission ${i+1} star ${state.missions.includes(mission.id)?'earned':'not earned'}"><img src="${REWARD_STAR}" alt="" aria-hidden="true" draggable="false"></span>`).join('');
    });
    $('#soundButton').textContent=state.muted?'×':'♪';
    $('#soundButton').setAttribute('aria-label',state.muted?'Turn sound on':'Turn sound off');
  }

  function renderDictionary(){
    $('#wordGrid').innerHTML=words.map(word=>`<button class="word-card" data-word="${word}" aria-label="Listen to ${word}"><span class="audio-dot" aria-hidden="true">♪</span><img class="vocabulary-illustration" src="${vocabularyImage(word)}" alt=""></button>`).join('');
    $$('.word-card').forEach(card=>card.addEventListener('click',()=>{
      $$('.word-card').forEach(c=>c.classList.remove('speaking'));void card.offsetWidth;card.classList.add('speaking');
      const word=card.dataset.word;$('#dictionaryBubble').textContent=word.toUpperCase();foxGuide.react('instruction',{element:'#dictionaryFox',text:word,audioKey:`vocabulary.${word}`});
      clearTimeout(card._speakingTimer);card._speakingTimer=delay(()=>card.classList.remove('speaking'),750);
    }));
  }

  function makePips(el,count,current){
    el.innerHTML=Array.from({length:count},(_,i)=>`<i class="${i<current?'done':i===current?'current':''}"></i>`).join('');
  }

  function startQuiz(){
    if(!$('#quizChoices'))restoreQuizPanel();
    state.dictionaryVisited=true;saveState();
    quiz={items:sample(words,5),index:0,score:0,locked:false};
    showScreen('quizScreen');renderQuizQuestion();
  }
  function renderQuizQuestion(){
    const answer=quiz.items[quiz.index];quiz.locked=false;
    makePips($('#quizPips'),5,quiz.index);foxGuide.apply('#quizFox','teacher');
    $('#quizPrompt').textContent=`Find the ${answer}!`;$('#quizFeedback').textContent='';
    const options=shuffle([answer,...sample(words,2,[answer])]);
    $('#quizChoices').innerHTML=options.map(w=>`<button class="choice-card" data-answer="${w}" aria-label="${w}"><img class="vocabulary-illustration" src="${vocabularyImage(w)}" alt="${w}"></button>`).join('');
    $$('#quizChoices .choice-card').forEach(btn=>btn.addEventListener('click',()=>answerQuiz(btn,answer)));
    delay(()=>foxGuide.react('instruction',{element:'#quizFox',text:`Find the ${answer}!`,audioKey:`mission1.find.${answer}`}),220);
  }
  function answerQuiz(btn,answer){
    if(quiz.locked)return;quiz.locked=true;
    const correct=btn.dataset.answer===answer;
    if(correct){quiz.score++;btn.classList.add('correct');const praise=foxGuide.react('correct',{element:'#quizFox'});showRewardFeedback($('#quizFeedback'),praise);}
    else{btn.classList.add('wrong');$('#quizFeedback').textContent='Try again!';foxGuide.react('incorrect',{element:'#quizFox'});}
    $$('#quizChoices button').forEach(b=>b.disabled=true);
    delay(()=>{quiz.index++;quiz.index<5?renderQuizQuestion():showQuizResult();},1600);
  }
  function showQuizResult(){
    const pass=quiz.score>=4;state.quizScore=Math.max(state.quizScore,quiz.score);state.quizPassed=state.quizPassed||pass;saveState();
    const perfect=quiz.score===5;const title=perfect?'GRADE 5! EXCELLENT!':quiz.score===4?'GRADE 4! WELL DONE!':"LET'S PRACTISE!";
    $('#quizScreen .quiz-panel').innerHTML=`<div class="result-card"><img class="result-star" src="${REWARD_STAR}" alt="Golden star"><img id="resultFox" data-fox-guide src="${FOX_PATH(pass?'celebrating':'thinking')}" alt="Fox teacher"><h3>${title}</h3><p>You found ${quiz.score} of 5 pictures.</p><div class="result-actions">${pass?'<button class="primary-button" id="goAdventure">START THE ADVENTURE</button>':'<button class="secondary-button" id="backDictionary">PICTURE DICTIONARY</button><button class="primary-button" id="retryQuiz">TRY AGAIN</button>'}</div></div>`;
    makePips($('#quizPips'),5,5);foxGuide.react(pass?'complete':'incorrect',{element:'#resultFox',audioKey:pass?'feedback.youDidIt':null});
    $('#goAdventure')?.addEventListener('click',openAdventure);$('#retryQuiz')?.addEventListener('click',()=>{restoreQuizPanel();startQuiz()});$('#backDictionary')?.addEventListener('click',()=>{restoreQuizPanel();showScreen('dictionaryScreen')});
  }
  function restoreQuizPanel(){
    $('#quizScreen .quiz-panel').innerHTML=`<div class="quiz-guide"><img id="quizFox" data-fox-guide src="${FOX_PATH('teacher')}" alt="Fox teacher"><div><button class="listen-button" id="quizReplay">♪ LISTEN AGAIN</button><p class="prompt-text" id="quizPrompt">Find the nose!</p></div></div><div class="choice-grid" id="quizChoices"></div><div class="inline-feedback" id="quizFeedback" aria-live="polite"></div>`;
    $('#quizReplay').addEventListener('click',()=>quiz&&foxGuide.react('instruction',{element:'#quizFox',text:`Find the ${quiz.items[quiz.index]}!`,audioKey:`mission1.find.${quiz.items[quiz.index]}`}));
  }

  function renderMissionCards(){
    const coreComplete=missions.slice(0,5).every(m=>state.missions.includes(m.id));
    const artwork=m=>`<img class="mission-cover-image" src="${IMG}covers/${m.cover}" alt="${m.title} illustrated mission cover">`;
    $('#missionGrid').innerHTML=missions.map((m,i)=>{
      const complete=state.missions.includes(m.id),locked=m.id==='finalExam'&&!coreComplete,hasCertificate=m.id==='finalExam'&&state.certificateUnlocked;
      return `<article class="mission-card mission-${i+1} ${complete?'complete':''} ${locked?'locked':''}">${complete?'<span class="complete-badge" aria-label="Complete"></span>':''}${artwork(m)}<div class="mission-card-body"><h3>${m.title}</h3><div class="mission-card-actions"><button data-mission="${m.id}" ${locked?'disabled aria-disabled="true"':''}>${locked?'LOCKED':complete?'PLAY AGAIN':'PLAY'} <span aria-hidden="true">▶</span></button>${hasCertificate?'<button class="mission-certificate-button" data-certificate>VIEW CERTIFICATE</button>':''}</div>${locked?'<p class="mission-lock-note">Complete Missions 1–5 to unlock</p>':''}</div></article>`;
    }).join('');
    $$('[data-mission]').forEach(b=>b.addEventListener('click',()=>startMission(b.dataset.mission)));
    $('[data-certificate]')?.addEventListener('click',()=>showFinalExamCertificate(showSavedFinalExamResults));
    $('#finaleCallout').classList.toggle('hidden',!state.finaleUnlocked);
  }
  function openAdventure(){
    renderMissionCards();showScreen('adventureScreen');
    if(!adventurePromptPlayed){
      adventurePromptPlayed=true;
      delay(()=>audio.play('home.chooseMission','Choose a mission!',.88,null,false),180);
    }
  }
  function startMission(id){
    if(id==='finalExam'&&!missions.slice(0,5).every(m=>state.missions.includes(m.id))){openAdventure();return;}
    currentMission=id;const m=missions.find(x=>x.id===id);$('#missionTitle').textContent=m.title;$('#missionKicker').textContent=`MISSION ${missions.indexOf(m)+1}`;$('#missionPips').classList.toggle('fix-star-pips',id==='fix');$('#missionPips').classList.toggle('moves-star-pips',id==='moves');$('#missionPips').classList.toggle('memory-star-pips',id==='missing');showScreen('missionScreen');
    $('#missionPips').classList.toggle('exam-pips',id==='finalExam');
    ({listen:startListenMission,fix:startFixMission,count:startCountMission,moves:startMovesMission,missing:startMissingMission,finalExam:startFinalExam})[id]();
  }
  function missionComplete(id,completionTitle='',celebrationText='You did it!'){
    const isNew=!state.missions.includes(id);if(isNew){state.missions.push(id);saveState();}
    const pipCount=id==='fix'?10:id==='count'?8:id==='moves'?9:id==='missing'?3:5;makePips($('#missionPips'),pipCount,pipCount);
    if(id==='fix'){
      const starMessage=isNew?'YOU EARNED A STAR!':'YOUR STAR IS SAFE!';
      $('#missionContent').innerHTML=`<div class="mission-complete fix-complete"><span class="fix-complete-sparkles" aria-hidden="true">${Array.from({length:12},(_,i)=>`<i style="--i:${i}"></i>`).join('')}</span><div class="fix-complete-card"><h3>YOU FIXED THE MONSTER!</h3><div class="fix-complete-characters"><img class="fix-complete-fox" id="completionFox" data-fox-guide src="${FOX_PATH('celebrating')}" alt="Happy fox celebrating"><img class="fix-complete-monster" src="${IMG}monster/monster_03.png" alt="The completed blue monster with its head, hands, legs and feet"><div class="fix-complete-reward"><img class="fix-complete-star" src="${REWARD_STAR}" alt="Golden reward star"><strong>${starMessage}</strong></div></div><p class="fix-complete-praise">FANTASTIC! WELL DONE!</p><div class="fix-complete-actions"><button class="secondary-button" id="fixAdventure">BACK TO ADVENTURE</button><button class="primary-button" id="fixPlayAgain">PLAY AGAIN</button></div></div></div>`;
      window.scrollTo({top:0,behavior:'smooth'});
      foxGuide.apply('#completionFox','celebrating','celebrate');
      foxGuide.particles('#completionFox','sparkles');
      if(isNew){
        playAudioSequence([
          {key:'mission2.complete',text:'The monster is fixed!'},
          {key:'feedback.magicStar',text:"You've earned a magic star!"}
        ]);
      }
      $('#fixAdventure').addEventListener('click',openAdventure);
      $('#fixPlayAgain').addEventListener('click',()=>startMission('fix'));
      return;
    }
    const movesFinale=id==='moves'?`<div class="colour-finale-monster" id="colourFinaleMonster" aria-label="Your finished colourful monster ready to dance">${colourMonsterSvg({nose:'#ef4058',ears:'#ff8fc8',tummy:'#ff8fc8',arms:'#a45be5',hands:'#ffd94f',feet:'#ff963d',legs:'#408ff0'},'colour-monster-svg')}</div>`:'';
    const returnToAdventure=id==='moves'||id==='missing';
    const missionDoneLabel=returnToAdventure?'BACK TO ADVENTURE':state.finaleUnlocked?'SEE THE MAGIC REVEAL':'BACK TO ADVENTURE';
    $('#missionContent').innerHTML=`<div class="mission-complete ${id==='moves'?'moves-complete':''} ${id==='missing'?'memory-complete':''}"><div><img class="completion-fox" id="completionFox" data-fox-guide src="${FOX_PATH('celebrating')}" alt="Fox celebrating">${movesFinale}<img class="result-star" src="${REWARD_STAR}" alt="Magic star"><h3>${completionTitle||(isNew?'MISSION STAR FOUND!':'BRILLIANT REPLAY!')}</h3><p>${isNew?`Mission star earned! ${state.missions.length} of 6 stars are glowing.`:'Your star is already safe.'}</p><button class="primary-button" id="missionDone">${missionDoneLabel} ▶</button></div></div>`;
    if(returnToAdventure)window.scrollTo({top:0,behavior:'smooth'});
    const completionAudio={listen:'feedback.missionComplete',fix:'mission2.complete',count:'mission3.complete',missing:'mission5.complete'};
    if(id==='moves'){
      foxGuide.apply('#completionFox','celebrating','celebrate');foxGuide.particles('#completionFox','sparkles');
      const afterDance=()=>{if(isNew)audio.play('feedback.magicStar',"You've earned a magic star!",.88,null,false);};
      const startDance=()=>{
        const finishedMonster=$('#colourFinaleMonster .colour-monster-svg');
        finishedMonster?.classList.add('dancing');$('#colourFinaleMonster')?.setAttribute('aria-label','Your finished colourful monster dancing');
        if(!audio.play('mission4.dance','The monster is dancing!',.88,afterDance,false))afterDance();
      };
      if(!audio.play('mission4.ready','The monster is ready!',.88,startDance,false))startDance();
    }else if(isNew)foxGuide.react('complete',{element:'#completionFox',text:celebrationText,audioKey:completionAudio[id]||'feedback.youDidIt',onDone:()=>{
      audio.play('feedback.magicStar',"You've earned a magic star!",.88,null,false);
    }});
    else foxGuide.apply('#completionFox','celebrating','celebrate');
    const destination=returnToAdventure?openAdventure:state.finaleUnlocked?openFinale:openAdventure;
    $('#missionDone').addEventListener('click',event=>{
      const button=event.currentTarget;if(button.disabled)return;button.disabled=true;
      const moreMissionsRemain=!state.finaleUnlocked&&state.missions.length<6;
      if(isNew&&moreMissionsRemain&&audio.play('feedback.anotherMission','Ready for another mission?',.88,destination,false))return;
      destination();
    });
  }

  function startListenMission(){
    const session={items:sample(words,5),index:0,lastPos:-1,locked:false};
    const next=(playInstruction=true)=>{
      if(session.index===5){missionComplete('listen');return}
      const answer=session.items[session.index];let opts=shuffle([answer,...sample(words,3,[answer])]);
      if(opts.indexOf(answer)===session.lastPos){opts.push(opts.shift())}session.lastPos=opts.indexOf(answer);session.locked=false;
      makePips($('#missionPips'),5,session.index);
      const speakInstruction=()=>foxGuide.react('instruction',{element:'#listenFox',text:`Find the ${answer}!`,audioKey:`mission1.find.${answer}`});
      $('#missionContent').innerHTML=`<div class="mission-area"><div class="mission-guide"><img id="listenFox" data-fox-guide src="${FOX_PATH('teacher')}" alt="Fox teacher"><div><button class="listen-button" id="listenReplay">♪ LISTEN AGAIN</button><h3>Listen, then tap the right picture!</h3></div></div><div class="mission-choice-grid" id="listenChoices">${opts.map(w=>`<button class="choice-card" data-word="${w}"><img class="vocabulary-illustration" src="${vocabularyImage(w)}" alt="${w}"></button>`).join('')}</div><div class="inline-feedback" id="listenFeedback"></div></div>`;
      $('#listenReplay').addEventListener('click',speakInstruction);
      $$('#listenChoices button').forEach(btn=>btn.addEventListener('click',()=>{
        if(session.locked)return;
        if(btn.dataset.word===answer){session.locked=true;btn.classList.add('correct');const praise=foxGuide.react('correct',{element:'#listenFox'});showRewardFeedback($('#listenFeedback'),praise);delay(()=>{session.index++;next()},1100)}
        else{session.locked=true;btn.classList.add('wrong');$('#listenFeedback').textContent='Try again — you can do it!';foxGuide.react('incorrect',{element:'#listenFox',onDone:()=>{btn.classList.remove('wrong');session.locked=false;}})}
      }));if(playInstruction)delay(speakInstruction,180);return speakInstruction;
    };
    const firstInstruction=next(false);
    playAudioSequence([{key:'mission1.intro',text:'Listen and tap. Listen carefully, then tap the right picture!'}],()=>{
      if(session.index===0&&!session.locked)firstInstruction();
    });
  }

  const fixWords=['head','eyes','ears','nose','mouth','tummy','hands','arms','legs','feet'];
  const fixPartImage=word=>originalVocabularyCards[word]
    ?`${IMG}dictionary/${originalVocabularyCards[word]}`
    :`${IMG}monster/${word}.png`;
  function startFixMission(){
    const session={items:shuffle(fixWords),index:0,lastPos:-1,locked:false,dragging:false,failed:0};
    const promptText={head:'Give the monster one head!',eyes:'Give the monster two eyes!',ears:'Give the monster two ears!',nose:'Give the monster one nose!',mouth:'Give the monster one mouth!',tummy:'Give the monster one tummy!',hands:'Give the monster two hands!',arms:'Give the monster two arms!',legs:'Give the monster two legs!',feet:'Give the monster two feet!'};
    const promptFor=word=>promptText[word];
    const renderRound=(playInstruction=true)=>{
      if(session.index===session.items.length){missionComplete('fix','YOU FIXED THE MONSTER!','You did it! Fantastic!');return;}
      const answer=session.items[session.index];
      let options=shuffle([answer,...sample(words,3,[answer])]);
      if(options.indexOf(answer)===session.lastPos)options=[...options.slice(1),options[0]];
      session.lastPos=options.indexOf(answer);session.locked=false;session.dragging=false;session.failed=0;
      makePips($('#missionPips'),fixWords.length,session.index);
      $('#missionContent').innerHTML=`<div class="mission-area fix-listen-game"><div class="mission-guide fix-guide"><img id="fixFox" data-fox-guide src="${FOX_PATH('teacher')}" alt="Fox teacher"><div><button class="listen-button" id="fixReplay">♪ LISTEN AGAIN</button><h3>Listen, then drag the right picture!</h3></div></div><div class="fix-playfield"><section class="fix-monster-stage" aria-label="Happy blue monster"><span class="fix-stage-stars" aria-hidden="true">✦ ✧ ✦</span><img class="fix-big-monster" id="fixMonster" src="${IMG}monster/monster_03.png" alt="A complete smiling blue monster"></section><section class="fix-magic-stage"><div class="magic-drop" id="fixMagicCircle" aria-label="Magic drop circle"><span class="magic-rings" aria-hidden="true"></span><span class="magic-symbol" aria-hidden="true"></span><span class="sr-only">Drop a picture here</span></div></section></div><div class="fix-card-row" id="fixCards">${options.map(word=>`<button class="fix-picture-card" data-word="${word}" data-correct="${word===answer}" aria-label="${word} picture card"><img src="${fixPartImage(word)}" alt="${word}"></button>`).join('')}</div><div class="fix-round-status" id="fixFeedback" aria-live="polite">Drag a picture into the magic circle.</div></div>`;
      const replay=$('#fixReplay'),circle=$('#fixMagicCircle'),monster=$('#fixMonster');
      const speakInstruction=()=>foxGuide.react('instruction',{element:'#fixFox',text:promptFor(answer),audioKey:`mission2.give.${answer}`});
      replay.addEventListener('click',()=>{if(!session.locked)speakInstruction();});

      const isInsideCircle=event=>{
        const rect=circle.getBoundingClientRect(),x=event.clientX-(rect.left+rect.width/2),y=event.clientY-(rect.top+rect.height/2);
        return Math.hypot(x,y)<=Math.min(rect.width,rect.height)*.58;
      };
      $$('.fix-picture-card').forEach(card=>card.addEventListener('pointerdown',event=>{
        if(session.locked||session.dragging||event.button>0)return;event.preventDefault();audio.init();session.dragging=true;
        const rect=card.getBoundingClientRect(),proxy=document.createElement('div');
        proxy.className='fix-card-proxy';proxy.style.width=`${rect.width}px`;proxy.style.height=`${rect.height}px`;proxy.innerHTML=card.innerHTML;document.body.appendChild(proxy);
        card.classList.add('is-dragging-source');card.setPointerCapture(event.pointerId);
        const move=pointerEvent=>{
          proxy.style.transform=`translate3d(${pointerEvent.clientX-rect.width/2}px,${pointerEvent.clientY-rect.height/2}px,0)`;
          circle.classList.toggle('drop-hot',isInsideCircle(pointerEvent));
        };
        const finish=pointerEvent=>{
          card.removeEventListener('pointermove',move);card.removeEventListener('pointerup',finish);card.removeEventListener('pointercancel',cancel);card.releasePointerCapture?.(pointerEvent.pointerId);circle.classList.remove('drop-hot');
          const dropped=pointerEvent.type!=='pointercancel'&&isInsideCircle(pointerEvent);
          if(!dropped){session.dragging=false;proxy.remove();card.classList.remove('is-dragging-source');return;}
          session.dragging=false;session.locked=true;replay.disabled=true;
          if(card.dataset.word!==answer){
            proxy.remove();card.classList.remove('is-dragging-source');card.classList.add('wrong');session.failed++;
            $('#fixFeedback').textContent=session.failed>1?'Listen once more, then try again!':'Try again!';
            foxGuide.react('incorrect',{element:'#fixFox',onDone:()=>{card.classList.remove('wrong');session.locked=false;replay.disabled=false;}});return;
          }
          const targetRect=circle.getBoundingClientRect(),targetX=targetRect.left+(targetRect.width-rect.width)/2,targetY=targetRect.top+(targetRect.height-rect.height)/2;
          proxy.classList.add('snapping');proxy.style.transform=`translate3d(${targetX}px,${targetY}px,0) scale(.82)`;circle.classList.add('drop-success');
          const sparkleBurst=document.createElement('span');sparkleBurst.className='magic-sparkle-burst';sparkleBurst.setAttribute('aria-hidden','true');sparkleBurst.innerHTML=Array.from({length:8},(_,i)=>`<i style="--i:${i}"></i>`).join('');circle.appendChild(sparkleBurst);
          const answerImage=document.createElement('img');answerImage.className='magic-answer';answerImage.src=fixPartImage(answer);answerImage.alt='';circle.appendChild(answerImage);
          card.classList.add('is-resolving');monster.classList.add('monster-happy');
           showRewardFeedback($('#fixFeedback'),`${answer.toUpperCase()}!`);session.index++;makePips($('#missionPips'),fixWords.length,session.index);
           foxGuide.react('correct',{element:'#fixFox'});
          delay(()=>proxy.remove(),280);
          if(session.index===fixWords.length){delay(()=>monster.classList.add('monster-finale'),760);delay(renderRound,1800);}
          else delay(renderRound,1200);
        };
        const cancel=pointerEvent=>{session.dragging=false;card.removeEventListener('pointermove',move);card.removeEventListener('pointerup',finish);card.removeEventListener('pointercancel',cancel);card.releasePointerCapture?.(pointerEvent.pointerId);circle.classList.remove('drop-hot');proxy.remove();card.classList.remove('is-dragging-source');};
        card.addEventListener('pointermove',move);card.addEventListener('pointerup',finish);card.addEventListener('pointercancel',cancel);move(event);
      }));
      if(playInstruction)delay(speakInstruction,220);return speakInstruction;
    };
    const firstInstruction=renderRound(false);
    playAudioSequence([
      {key:'mission2.intro',text:'Let us fix the monster!'},
      {key:'mission2.instruction',text:'Listen, then drag the right picture into the magic circle.'}
    ],()=>{if(session.index===0&&!session.locked)firstInstruction();});
  }

  const countMonsterImage='monster_03.png';
  const countQuestions=[
    {part:'eyes',answer:3},{part:'ears',answer:2},{part:'noses',answer:1,answerPart:'nose'},
    {part:'mouths',answer:1,answerPart:'mouth'},{part:'arms',answer:2},{part:'hands',answer:2},
    {part:'legs',answer:2},{part:'feet',answer:2}
  ];
  function startCountMission(){
    const session={items:shuffle(countQuestions),index:0,locked:false};
    const next=(playInstruction=true)=>{
      if(session.index===countQuestions.length){missionComplete('count');return}const q=session.items[session.index];session.locked=false;makePips($('#missionPips'),countQuestions.length,session.index);
      const answers=shuffle([q.answer,...sample([1,2,3,4,5],2,[q.answer])]);
      $('#missionContent').innerHTML=`<div class="mission-area"><div class="mission-guide"><img id="countFox" data-fox-guide src="${FOX_PATH('teacher')}" alt="Fox teacher"><div><button class="listen-button" id="countReplay">♪ LISTEN AGAIN</button><h3>How many ${q.part}?</h3></div></div><div class="count-layout"><img class="count-monster" src="${IMG}monster/${countMonsterImage}" alt="Complete blue monster with three eyes"><div class="number-grid">${answers.map(n=>`<button class="number-button" data-number="${n}">${n}</button>`).join('')}</div></div><div class="inline-feedback" id="countFeedback"></div></div>`;
      const speakQuestion=()=>foxGuide.react('instruction',{element:'#countFox',text:`How many ${q.part}?`,audioKey:`mission3.question.${q.part}`});
      $('#countReplay').addEventListener('click',()=>{if(!session.locked)speakQuestion();});
      $$('.number-button').forEach(btn=>btn.addEventListener('click',()=>{
        if(session.locked)return;if(+btn.dataset.number===q.answer){
          session.locked=true;btn.classList.add('correct');
          showRewardFeedback($('#countFeedback'),`${q.answer} ${q.answerPart||q.part}!`);
          foxGuide.react('correct',{element:'#countFox',onDone:()=>{session.index++;next();}});
        }else{session.locked=true;btn.classList.add('wrong');$('#countFeedback').textContent='Try again!';foxGuide.react('incorrect',{element:'#countFox',onDone:()=>{btn.classList.remove('wrong');session.locked=false;}})}}));
      if(playInstruction)delay(speakQuestion,180);return speakQuestion;
    };
    const firstQuestion=next(false);
    playAudioSequence([
      {key:'mission3.intro',text:"Let's count the monster's body parts!"},
      {key:'mission3.instruction',text:'Look carefully, count the body parts, then choose the right number.'}
    ],()=>{if(session.index===0&&!session.locked)firstQuestion();});
  }

  const colourPalette=Object.freeze({
    red:'#ef4058',blue:'#408ff0',green:'#4fcf78',yellow:'#ffd94f',pink:'#ff8fc8',purple:'#a45be5',orange:'#ff963d'
  });
  const colourQuestions=[
    {part:'nose',colour:'red',round:'LITTLE ARTIST'},
    {part:'ears',colour:'pink',round:'LITTLE ARTIST'},
    {part:'tummy',colour:'green',round:'LITTLE ARTIST'},
    {part:'arms',colour:'purple',round:'MAGIC PAINTER'},
    {part:'hands',colour:'yellow',round:'MAGIC PAINTER'},
    {part:'feet',colour:'orange',round:'MAGIC PAINTER'},
    {part:'legs',colour:'blue',round:'RAINBOW CHALLENGE'},
    {part:'ears',colour:'orange',round:'RAINBOW CHALLENGE'},
    {part:'tummy',colour:'pink',round:'RAINBOW CHALLENGE'}
  ];
  function colourMonsterSvg(colours={},className='colour-monster-svg'){
    const fill=part=>colours[part]||({ears:'#39c9d1',arms:'#35c5d3',hands:'#6bdce0',legs:'#39c2cd',feet:'#61d7d5',nose:'#76d7c5',tummy:'#a6f0ce'}[part]);
    const target=(part,content)=>`<g class="monster-part monster-${part}" data-part="${part}" role="button" tabindex="0" aria-label="${part}" style="--part-colour:${fill(part)}">${content}</g>`;
    return `<svg class="${className}" viewBox="0 0 520 560" xmlns="http://www.w3.org/2000/svg" aria-label="Friendly three-eyed monster with colourable body parts">
      <defs><filter id="monsterShadow" x="-30%" y="-30%" width="160%" height="180%"><feDropShadow dx="0" dy="12" stdDeviation="10" flood-color="#1f0b55" flood-opacity=".32"/></filter><linearGradient id="monsterBody" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#63e5e0"/><stop offset="1" stop-color="#159ebd"/></linearGradient><linearGradient id="hornGold" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff082"/><stop offset=".48" stop-color="#ffc53d"/><stop offset="1" stop-color="#e88a25"/></linearGradient></defs>
      <g filter="url(#monsterShadow)">
        ${target('legs','<rect class="paint-fill" x="188" y="418" width="58" height="92" rx="27"/><rect class="paint-fill" x="274" y="418" width="58" height="92" rx="27"/>')}
        ${target('feet','<ellipse class="paint-fill" cx="207" cy="510" rx="58" ry="30"/><ellipse class="paint-fill" cx="313" cy="510" rx="58" ry="30"/>')}
        ${target('ears','<ellipse class="paint-fill" cx="91" cy="205" rx="55" ry="71" transform="rotate(-25 91 205)"/><ellipse class="paint-fill" cx="429" cy="205" rx="55" ry="71" transform="rotate(25 429 205)"/><ellipse class="ear-inner" cx="92" cy="207" rx="25" ry="39" transform="rotate(-25 92 207)"/><ellipse class="ear-inner" cx="428" cy="207" rx="25" ry="39" transform="rotate(25 428 207)"/>')}
        ${target('arms','<path class="paint-fill" d="M137 303C88 303 59 340 57 393c-1 26 12 39 31 39 18 0 25-15 25-36 1-27 13-44 39-49z"/><path class="paint-fill" d="M383 303c49 0 78 37 80 90 1 26-12 39-31 39-18 0-25-15-25-36-1-27-13-44-39-49z"/>')}
        ${target('hands','<circle class="paint-fill" cx="77" cy="423" r="38"/><circle class="paint-fill" cx="443" cy="423" r="38"/><path class="hand-line" d="M55 412l-12-18m26 10-3-24m18 27 9-19M465 412l12-18m-26 10 3-24m-18 27-9-19"/>')}
        <path class="monster-body" d="M124 236C124 135 180 82 260 82s136 53 136 154v115c0 92-54 126-136 126s-136-34-136-126z"/>
        <path class="fur-edge" d="M144 149l-20-15 8 25-24 4 23 12-15 20 27-5M376 149l20-15-8 25 24 4-23 12 15 20-27-5"/>
        ${target('tummy','<ellipse class="paint-fill tummy-fill" cx="260" cy="360" rx="91" ry="103"/>')}
        <path class="horn" d="M174 112c-34-31-29-77-9-96 12 36 35 51 64 58z"/><path class="horn" d="M346 112c34-31 29-77 9-96-12 36-35 51-64 58z"/>
        <g class="monster-eyes" aria-hidden="true"><ellipse cx="192" cy="190" rx="47" ry="55"/><ellipse cx="260" cy="169" rx="49" ry="58"/><ellipse cx="328" cy="190" rx="47" ry="55"/><circle cx="198" cy="198" r="19"/><circle cx="260" cy="178" r="20"/><circle cx="322" cy="198" r="19"/><circle class="eye-glint" cx="205" cy="190" r="6"/><circle class="eye-glint" cx="267" cy="169" r="6"/><circle class="eye-glint" cx="329" cy="190" r="6"/></g>
        ${target('nose','<ellipse class="paint-fill nose-fill" cx="260" cy="239" rx="30" ry="23"/><ellipse class="nose-shine" cx="250" cy="231" rx="8" ry="5"/>')}
        <path class="monster-smile" d="M211 274c13 38 83 38 98 0"/><path class="monster-tooth" d="M236 290l12 19 10-22m26 3-12 19-10-22"/>
      </g>
    </svg>`;
  }
  function startMovesMission(){
    const session={index:0,selected:null,locked:false,colours:{}};
    $('#missionContent').innerHTML=`<div class="mission-area colour-game"><header class="colour-guide"><img id="movesFox" data-fox-guide src="${FOX_PATH('teacher')}" alt="Fox teacher"><div class="colour-guide-copy"><p class="colour-round" id="colourRound"></p><h3 id="colourPrompt"></h3><button class="listen-button" id="moveReplay">♪ LISTEN AGAIN</button></div></header><section class="colour-stage"><span class="colour-stage-stars" aria-hidden="true"></span><div class="colour-monster-wrap" id="colourMonster">${colourMonsterSvg()}</div><div class="colour-sparkles" id="colourSparkles" aria-hidden="true"></div></section><div class="paint-pots" id="paintPots" aria-label="Choose a paint colour">${Object.entries(colourPalette).map(([name,value])=>`<button class="paint-pot" data-colour="${name}" style="--paint:${value}" aria-label="${name} paint"><span class="paint-lid"></span><span class="paint-can"><i></i></span><strong>${name.toUpperCase()}</strong></button>`).join('')}</div><div class="colour-feedback" id="moveFeedback" aria-live="polite">Choose a colour, then touch the monster.</div></div>`;
    const replay=$('#moveReplay'),feedback=$('#moveFeedback'),monster=$('#colourMonster');
    const speakQuestion=()=>{
      const q=colourQuestions[session.index];if(!q)return;
      audio.init();foxGuide.react('instruction',{element:'#movesFox',text:`Colour the ${q.part} ${q.colour}!`,audioKey:`mission4.question.${q.part}${q.colour[0].toUpperCase()+q.colour.slice(1)}`});
    };
    const renderQuestion=()=>{
      if(session.index===colourQuestions.length){missionComplete('moves','COLOUR MAGIC COMPLETE!','Fantastic! Your monster is ready!');return;}
      const q=colourQuestions[session.index],round=Math.floor(session.index/3)+1;
      session.selected=null;session.locked=false;makePips($('#missionPips'),colourQuestions.length,session.index);
      $('#colourRound').textContent=`ROUND ${round} OF 3 · ${q.round}`;
      $('#colourPrompt').textContent=`Colour the ${q.part} ${q.colour}!`;
      $$('.paint-pot').forEach(pot=>{pot.classList.remove('selected','wrong');pot.setAttribute('aria-pressed','false');pot.disabled=false;});
      $$('.monster-part',monster).forEach(part=>part.classList.remove('wrong'));
      feedback.textContent='Choose a colour, then touch the monster.';
      delay(speakQuestion,220);
    };
    const encourage=(element,message,onDone)=>{
      session.locked=true;element?.classList.add('wrong');feedback.textContent=message;
      foxGuide.react('incorrect',{element:'#movesFox',onDone:()=>{element?.classList.remove('wrong');session.locked=false;onDone?.();}});
    };
    $$('.paint-pot').forEach(pot=>pot.addEventListener('click',()=>{
      if(session.locked)return;audio.init();const q=colourQuestions[session.index],chosen=pot.dataset.colour;
      if(chosen!==q.colour){encourage(pot,'Try another colour!',()=>{session.selected=null;pot.setAttribute('aria-pressed','false');});return;}
      session.selected=chosen;$$('.paint-pot').forEach(item=>{const selected=item===pot;item.classList.toggle('selected',selected);item.setAttribute('aria-pressed',String(selected));});
      feedback.textContent=`${chosen.toUpperCase()} is ready — now touch the ${q.part}!`;
    }));
    const choosePart=part=>{
      if(session.locked)return;audio.init();const q=colourQuestions[session.index];
      if(!session.selected){encourage(part,'Choose a paint pot first!');return;}
      if(part.dataset.part!==q.part){encourage(part,`That is not the ${q.part}. Try again!`);return;}
      if(session.selected!==q.colour){encourage(part,'Try another colour!');return;}
      session.locked=true;session.colours[q.part]=colourPalette[q.colour];part.style.setProperty('--part-colour',colourPalette[q.colour]);part.classList.add('painted');
      $('#colourSparkles').classList.remove('burst');void $('#colourSparkles').offsetWidth;$('#colourSparkles').classList.add('burst');
      session.index++;makePips($('#missionPips'),colourQuestions.length,session.index);showRewardFeedback(feedback,`${q.part.toUpperCase()} ${q.colour.toUpperCase()}!`);
      foxGuide.react('correct',{element:'#movesFox',onDone:()=>delay(renderQuestion,350)});
    };
    $$('.monster-part',monster).forEach(part=>{
      part.addEventListener('click',()=>choosePart(part));
      part.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' '){event.preventDefault();choosePart(part);}});
    });
    replay.addEventListener('click',()=>{if(!session.locked)speakQuestion();});
    playAudioSequence([
      {key:'mission4.intro',text:"Let's colour the monster!"},
      {key:'mission4.instruction',text:'Listen and choose the right colour!'}
    ],()=>{if(session.index===0&&!session.locked)renderQuestion();});
    makePips($('#missionPips'),colourQuestions.length,0);
    $('#colourRound').textContent='ROUND 1 OF 3 · LITTLE ARTIST';$('#colourPrompt').textContent='Get your paint pots ready!';
  }

  const memoryParts=['head','eyes','ears','nose','mouth','tummy','hands','arms','legs','feet'];
  const memoryRoundPairs=[4,5,6];
  function startMissingMission(){
    const session={round:0,token:0,open:[],locked:false,matches:0};
    const playMemoryInstruction=onDone=>playAudioSequence([
      {key:'mission5.turnTwoCards',text:'Turn over two cards.'},
      {key:'mission5.findPair',text:'Find a pair of matching pictures.'}
    ],onDone);
    const renderRound=(playInstruction=true)=>{
      const token=++session.token;
      if(session.round===memoryRoundPairs.length){
        missionComplete('missing','MONSTER MEMORY COMPLETE!','Fantastic! You found all the pairs!');return;
      }
      const pairCount=memoryRoundPairs[session.round];
      const chosen=sample(memoryParts,pairCount);
      const deck=shuffle(chosen.flatMap((part,pairIndex)=>[
        {id:`${part}-${pairIndex}-a`,part},{id:`${part}-${pairIndex}-b`,part}
      ]));
      session.open=[];session.locked=false;session.matches=0;
      makePips($('#missionPips'),memoryRoundPairs.length,session.round);
      $('#missionContent').innerHTML=`<div class="mission-area memory-game"><div class="memory-guide"><img id="memoryFox" data-fox-guide src="${FOX_PATH('teacher')}" alt="Fox teacher"><div><span class="memory-round-label">ROUND ${session.round+1} OF 3</span><h3>FIND THE PAIRS!</h3><button class="listen-button" id="memoryReplay">♪ LISTEN AGAIN</button></div><div class="memory-counter" id="memoryCounter" aria-live="polite"><span>PAIRS</span><strong>0 / ${pairCount}</strong></div></div><div class="memory-grid cards-${deck.length}" id="memoryGrid" aria-label="Memory matching cards">${deck.map((card,index)=>`<button class="memory-card" data-card-id="${card.id}" data-part="${card.part}" aria-label="Memory card ${index+1}, face down"><span class="memory-card-inner"><span class="memory-card-face memory-card-back"><img class="memory-card-back-art" src="${IMG}memory/memory_card_back.png" alt="" aria-hidden="true" draggable="false"></span><span class="memory-card-face memory-card-front"><img class="vocabulary-illustration" src="${vocabularyImage(card.part,'monster')}" alt="" draggable="false"></span></span></button>`).join('')}</div><div class="memory-feedback" id="memoryFeedback" aria-live="polite">Turn over two cards!</div></div>`;
      const updateCounter=()=>{$('#memoryCounter strong').textContent=`${session.matches} / ${pairCount}`;};
      const finishRound=()=>{
        if(token!==session.token)return;
        session.locked=true;makePips($('#missionPips'),memoryRoundPairs.length,session.round+1);
        $('#memoryFeedback').textContent=`Round ${session.round+1} complete!`;
        $$('.memory-card.matched').forEach(card=>card.classList.add('round-celebrate'));
        foxGuide.react('complete',{element:'#memoryFox',text:'You found all the pairs!',audioKey:'mission5.allPairsFound',onDone:()=>{
          if(token!==session.token)return;session.round++;renderRound();
        }});
      };
      const resolvePair=()=>{
        const [first,second]=session.open;
        if(!first||!second||token!==session.token)return;
        if(first.dataset.part===second.dataset.part){
          first.classList.add('matched');second.classList.add('matched');
          first.disabled=true;second.disabled=true;session.open=[];session.matches++;updateCounter();
          $('#memoryFeedback').textContent="It's a match!";
          foxGuide.react('correct',{element:'#memoryFox',text:"It's a match!",audioKey:'mission5.match',onDone:()=>{
            if(token!==session.token)return;
            if(session.matches===pairCount)finishRound();
            else{session.locked=false;$('#memoryFeedback').textContent='Find another pair!';}
          }});
        }else{
          $('#memoryFeedback').textContent='Not a match. Try again!';
          foxGuide.react('incorrect',{element:'#memoryFox',text:'Not a match. Try again!',audioKey:'mission5.noMatch',onDone:()=>{
            if(token!==session.token)return;
            first.classList.remove('flipped');second.classList.remove('flipped');
            first.setAttribute('aria-label',`${first.getAttribute('aria-label').split(',')[0]}, face down`);
            second.setAttribute('aria-label',`${second.getAttribute('aria-label').split(',')[0]}, face down`);
            session.open=[];session.locked=false;$('#memoryFeedback').textContent='Keep looking!';
          }});
        }
      };
      $('#memoryReplay').addEventListener('click',()=>{if(!session.locked)playMemoryInstruction();});
      $$('.memory-card-front img').forEach(image=>image.addEventListener('error',()=>{
        const card=image.closest('.memory-card');card.disabled=true;card.classList.add('asset-missing');$('#memoryFeedback').textContent='A monster picture could not load.';
      }));
      $$('.memory-card').forEach(card=>card.addEventListener('click',()=>{
        if(session.locked||card.classList.contains('flipped')||card.classList.contains('matched')||token!==session.token)return;
        card.classList.add('flipped');card.setAttribute('aria-label',`${card.getAttribute('aria-label').split(',')[0]}, picture revealed`);session.open.push(card);
        foxGuide.apply('#memoryFox','megaphone');
        if(session.open.length===2){
          session.locked=true;
          if(!audio.play(`vocabulary.${card.dataset.part}`,card.dataset.part,.88,resolvePair,false))resolvePair();
        }else audio.play(`vocabulary.${card.dataset.part}`,card.dataset.part,.88,null,false);
      }));
      $('#memoryFeedback').textContent='Turn over two cards!';
      if(playInstruction){
        if(session.round===0)playAudioSequence([
          {key:'mission5.intro',text:"Let's play Monster Memory!"},
          {key:'mission5.turnTwoCards',text:'Turn over two cards.'},
          {key:'mission5.findPair',text:'Find a pair of matching pictures.'}
        ]);
        else playAudioSequence([
          {key:'mission5.rememberPictures',text:'Remember the pictures you have seen.'},
          {key:'mission5.findPair',text:'Find another pair.'}
        ]);
      }
    };
    renderRound();
  }

  const finalExamCountPool=[
    {id:'count-eyes',part:'eyes',answer:3},
    {id:'count-ears',part:'ears',answer:2},
    {id:'count-nose',part:'nose',spokenPart:'noses',answer:1},
    {id:'count-mouth',part:'mouth',spokenPart:'mouths',answer:1},
    {id:'count-arms',part:'arms',answer:2}
  ];
  function buildFinalExam(){
    const examVocabulary=shuffle(words),listenWords=examVocabulary.slice(0,4),monsterWords=examVocabulary.slice(4,7);
    const recordedPrompts={
      nose:{prompt:'Touch your nose!',audioKey:'mission6.prompt.nose'},
      ears:{prompt:'Touch your ears!',audioKey:'mission6.prompt.ears'},
      hands:{prompt:'Show your hands!',audioKey:'mission6.prompt.hands'},
      feet:{prompt:'Show your feet!',audioKey:'mission6.prompt.feet'}
    };
    return shuffle([
      ...listenWords.map(word=>({id:`listen-${word}`,type:'listen',word,answer:word,prompt:`Find the ${word}!`,audioKey:`mission1.find.${word}`})),
      ...monsterWords.map(word=>({id:`monster-${word}`,type:'monster',word,answer:word,...(recordedPrompts[word]||{prompt:`Find the ${word}!`,audioKey:`mission1.find.${word}`})})),
      ...sample(finalExamCountPool,3).map(question=>({...question,type:'count',prompt:`How many ${question.spokenPart||question.part}?`,audioKey:question.part==='eyes'||question.part==='ears'?`mission6.count.${question.part}`:`mission3.question.${question.spokenPart||question.part}`}))
    ]);
  }
  const certificateFilename=value=>{
    const safe=String(value||'').trim().normalize('NFKC').toLowerCase().replace(/[<>:"/\\|?*\u0000-\u001f]+/g,'-').replace(/\s+/g,'-').replace(/^[. -]+|[. -]+$/g,'').slice(0,60);
    return `monster-expert-${safe}.png`;
  };
  const loadCertificateImage=source=>new Promise((resolve,reject)=>{
    const image=new Image();
    image.addEventListener('load',()=>resolve(image),{once:true});
    image.addEventListener('error',()=>reject(new Error('The certificate artwork could not be loaded.')),{once:true});
    image.src=source;
    if(image.complete&&image.naturalWidth)resolve(image);
  });
  const waitForCertificatePreview=image=>{
    if(image?.complete&&image.naturalWidth)return Promise.resolve(image);
    return new Promise((resolve,reject)=>{
      image.addEventListener('load',()=>resolve(image),{once:true});
      image.addEventListener('error',()=>reject(new Error(`Could not load the certificate preview: ${image.src}`)),{once:true});
    });
  };
  function drawCertificateName(context,name,width,height){
    const maxWidth=width*.35,minimumSize=height*.026;
    let size=height*.055;context.textAlign='center';context.textBaseline='middle';context.fillStyle='#5a189f';
    do{context.font=`900 ${size}px "Trebuchet MS", Arial, sans-serif`;if(context.measureText(name).width<=maxWidth)break;size-=1;}while(size>minimumSize);
    context.fillText(name,width*.465,height*.355);
  }
  async function downloadCertificatePng(button,status){
    const input=$('#certificateName'),preview=$('#certificateArtwork'),name=String(input?.value||'').trim();
    if(!name){status.textContent="Please enter the child's name before downloading.";input?.focus();return;}
    button.disabled=true;button.textContent='PREPARING DOWNLOAD…';status.textContent='Creating your high-quality certificate…';
    try{
      await Promise.all([document.fonts?.ready||Promise.resolve(),waitForCertificatePreview(preview)]);
      const source=window.SECRET_MONSTER_CERTIFICATE_IMAGE||CERTIFICATE_IMAGE;
      const artwork=await loadCertificateImage(source),canvas=document.createElement('canvas');canvas.width=artwork.naturalWidth;canvas.height=artwork.naturalHeight;
      const context=canvas.getContext('2d',{alpha:false});if(!context)throw new Error('Canvas rendering is unavailable in this browser.');
      context.drawImage(artwork,0,0,canvas.width,canvas.height);drawCertificateName(context,name,canvas.width,canvas.height);
      const blob=await new Promise((resolve,reject)=>{try{canvas.toBlob(value=>value?resolve(value):reject(new Error('The browser could not create the PNG.')),'image/png',1);}catch(error){reject(error);}});
      const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=certificateFilename(name);link.hidden=true;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
      status.textContent='Certificate download started!';
    }catch(error){console.error('[The Secret Monster certificate] Export failed.',error);status.textContent=`Download failed: ${error.message}`;}
    finally{button.disabled=false;button.textContent='DOWNLOAD CERTIFICATE ↓';}
  }
  function showSavedFinalExamResults(){
    const examMission=missions.find(m=>m.id==='finalExam'),score=Number(state.finalExamBest)||0,expert=score>=9,passed=score>=7;
    currentMission='finalExam';$('#missionTitle').textContent=examMission.title;$('#missionKicker').textContent='MISSION 6';
    $('#missionPips').classList.remove('fix-star-pips','moves-star-pips','memory-star-pips');$('#missionPips').classList.add('exam-pips');
    showScreen('missionScreen');makePips($('#missionPips'),10,10);
    const grade=expert?'5':passed?'4':'',title=expert?'EXCELLENT!':passed?'WELL DONE!':'KEEP PRACTISING!',foxPose=expert?'grade5':passed?'grade4':'thinking';
    $('#missionContent').innerHTML=`<div class="exam-results ${expert?'expert':''} ${passed?'passed':'needs-practice'}"><span class="exam-result-stars" aria-hidden="true"></span><img id="examResultFox" data-fox-guide src="${FOX_PATH(foxPose)}" alt="Fox teacher"><div class="exam-grade-wrap">${grade?`<strong class="exam-big-grade">${grade}</strong>`:''}<h3>${title}</h3><p>Your best result is <b>${score}</b> of 10 answers.</p><p class="exam-best">BEST SCORE: ${score} / 10</p></div><div class="exam-result-actions"><button class="primary-button" id="viewCertificate">VIEW CERTIFICATE</button><button class="secondary-button" id="examReplay">PLAY AGAIN</button><button class="secondary-button" id="examAdventure">BACK TO ADVENTURE</button></div></div>`;
    foxGuide.apply('#examResultFox',foxPose,expert||passed?'celebrate':'thinking');
    $('#viewCertificate').addEventListener('click',()=>showFinalExamCertificate(showSavedFinalExamResults));
    $('#examReplay').addEventListener('click',startFinalExam);$('#examAdventure').addEventListener('click',openAdventure);
  }
  function showFinalExamCertificate(onBack=openAdventure){
    const examMission=missions.find(m=>m.id==='finalExam');
    currentMission='finalExam';$('#missionTitle').textContent=examMission.title;$('#missionKicker').textContent='MISSION 6';
    $('#missionPips').classList.remove('fix-star-pips','moves-star-pips','memory-star-pips');$('#missionPips').classList.add('exam-pips');
    showScreen('missionScreen');makePips($('#missionPips'),10,10);
    $('#missionContent').innerHTML=`<div class="exam-certificate-screen"><section class="exam-certificate" id="examCertificate" aria-label="Fox School Certificate — Monster Expert"><img class="certificate-artwork" id="certificateArtwork" src="${CERTIFICATE_IMAGE}" alt="Monster Expert certificate with Helen, the fox mascot, a golden five, and the From HelenFox signature"><input class="certificate-name" id="certificateName" maxlength="40" autocomplete="name" aria-label="Child's name"></section><div class="certificate-actions"><button class="secondary-button" id="certificateBack">BACK TO RESULTS</button><button class="primary-button certificate-download" id="downloadCertificate">DOWNLOAD CERTIFICATE ↓</button><p class="certificate-download-status" id="certificateDownloadStatus" aria-live="polite"></p></div></div>`;
    const input=$('#certificateName'),downloadButton=$('#downloadCertificate'),status=$('#certificateDownloadStatus');input.value=certificateName;
    const fitName=()=>{const length=Array.from(input.value.trim()).length;input.classList.toggle('long-name',length>18);input.classList.toggle('very-long-name',length>28);};
    input.addEventListener('input',()=>{certificateName=input.value;fitName();status.textContent='';});fitName();
    downloadButton.addEventListener('click',()=>downloadCertificatePng(downloadButton,status));
    $('#certificateBack').addEventListener('click',onBack);
    window.scrollTo({top:0,behavior:'smooth'});
  }
  function startFinalExam(){
    const session={questions:buildFinalExam(),index:0,score:0,locked:false,token:0};
    const renderCertificate=()=>showFinalExamCertificate(renderResults);
    const renderResults=()=>{
      const score=session.score,passed=score>=7,expert=score>=9;
      state.finalExamBest=Math.max(Number(state.finalExamBest)||0,score);
      const isNewMission=passed&&!state.missions.includes('finalExam');
      if(isNewMission)state.missions.push('finalExam');
      if(expert)state.certificateUnlocked=true;
      saveState();makePips($('#missionPips'),10,10);
      const grade=expert?'5':passed?'4':'',title=expert?'EXCELLENT!':passed?'WELL DONE!':'KEEP PRACTISING!';
      const foxPose=expert?'grade5':passed?'grade4':'thinking';
      const certificateButton=state.certificateUnlocked?'<button class="primary-button" id="viewCertificate">VIEW CERTIFICATE</button>':'';
      $('#missionContent').innerHTML=`<div class="exam-results ${expert?'expert':''} ${passed?'passed':'needs-practice'}"><span class="exam-result-stars" aria-hidden="true"></span><img id="examResultFox" data-fox-guide src="${FOX_PATH(foxPose)}" alt="Fox teacher"><div class="exam-grade-wrap">${grade?`<strong class="exam-big-grade">${grade}</strong>`:''}<h3>${title}</h3><p>You found <b>${score}</b> of 10 answers.</p><p class="exam-best">BEST SCORE: ${state.finalExamBest} / 10</p></div><div class="exam-result-actions">${certificateButton}<button class="secondary-button" id="examReplay">${passed?'PLAY AGAIN':'TRY AGAIN'}</button><button class="secondary-button" id="examAdventure">BACK TO ADVENTURE</button></div></div>`;
      if(isNewMission&&state.finaleUnlocked)foxGuide.react('complete',{element:'#examResultFox',text:"You've completed all six missions!",audioKey:'final.sixMissionsComplete'});
      else if(expert)foxGuide.react('complete',{element:'#examResultFox',text:"You've got a five!",audioKey:'mission6.grade5'});
      else if(passed)foxGuide.react('complete',{element:'#examResultFox',text:"You've got a four!",audioKey:'mission6.grade4'});
      else foxGuide.react('incorrect',{element:'#examResultFox',text:'Keep practising! You can do it!',audioKey:'mission6.practise'});
      $('#viewCertificate')?.addEventListener('click',renderCertificate);
      $('#examReplay').addEventListener('click',startFinalExam);
      $('#examAdventure').addEventListener('click',openAdventure);
      window.scrollTo({top:0,behavior:'smooth'});
    };
    const renderQuestion=(playPrompt=true)=>{
      const token=++session.token;
      if(session.index===session.questions.length){renderResults();return;}
      const q=session.questions[session.index];session.locked=false;
      makePips($('#missionPips'),10,session.index);
      const instruction=q.type==='count'?'COUNT AND CHOOSE':q.type==='monster'?'LISTEN TO FOX':'LISTEN AND TAP';
      const options=q.type==='count'?shuffle([1,2,3,4]):shuffle([q.answer,...sample(words,3,[q.answer])]);
      const choices=q.type==='count'?`<div class="exam-count-layout"><img class="exam-count-monster" src="${IMG}monster/${countMonsterImage}" alt="Complete blue monster with three eyes"><div class="exam-number-grid">${options.map(value=>`<button class="exam-number-answer" data-answer="${value}" data-correct="${value===q.answer}" aria-label="${value}">${value}</button>`).join('')}</div></div>`:`<div class="exam-picture-grid ${q.type==='monster'?'monster-pictures':''}">${options.map(word=>`<button class="exam-picture-answer" data-answer="${word}" data-correct="${word===q.answer}" aria-label="Picture option"><img class="vocabulary-illustration" src="${vocabularyImage(word,q.type==='monster'?'monster':'dictionary')}" alt="" draggable="false"></button>`).join('')}</div>`;
      $('#missionContent').innerHTML=`<div class="mission-area final-exam-game" data-question-id="${q.id}" data-question-type="${q.type}"><div class="exam-guide"><img id="finalExamFox" data-fox-guide src="${FOX_PATH('teacher')}" alt="Fox teacher"><div><span>QUESTION ${session.index+1} OF 10</span><h3>${instruction}</h3><button class="listen-button" id="finalExamReplay">♪ LISTEN AGAIN</button></div><div class="exam-live-score"><small>SCORE</small><strong>${session.score}</strong></div></div>${choices}<div class="exam-feedback" id="finalExamFeedback" aria-live="polite">Listen carefully, then choose one picture.</div></div>`;
      const speak=()=>{audio.init();foxGuide.react('instruction',{element:'#finalExamFox',text:q.prompt,audioKey:q.audioKey});};
      $('#finalExamReplay').addEventListener('click',()=>{if(!session.locked)speak();});
      $$('.exam-picture-answer img').forEach(image=>image.addEventListener('error',()=>{const button=image.closest('button');button.disabled=true;button.classList.add('asset-missing');$('#finalExamFeedback').textContent='A picture could not load.';}));
      $$('.exam-picture-answer,.exam-number-answer').forEach(button=>button.addEventListener('click',()=>{
        if(session.locked||token!==session.token)return;session.locked=true;
        $$('.exam-picture-answer,.exam-number-answer').forEach(answer=>answer.disabled=true);
        const correct=button.dataset.correct==='true';
        if(correct){session.score++;button.classList.add('correct');$('#finalExamFeedback').textContent='Brilliant!';foxGuide.react('correct',{element:'#finalExamFox',text:'Brilliant!'});}
        else{button.classList.add('wrong');$('#finalExamFeedback').textContent='Keep going!';foxGuide.react('incorrect',{element:'#finalExamFox',text:'Keep going!'});}
        delay(()=>{if(token!==session.token)return;session.index++;renderQuestion();},1350);
      }));
      if(playPrompt)delay(()=>{if(token===session.token&&!session.locked)speak();},220);
      return speak;
    };
    const firstQuestion=renderQuestion(false);
    playAudioSequence([
      {key:'mission6.intro',text:'Welcome to the final challenge!'},
      {key:'mission6.ready',text:'Are you ready to get a five?'},
      {key:'mission6.instruction',text:'Listen carefully and choose the right answer.'}
    ],()=>{if(session.index===0&&!session.locked)firstQuestion();});
  }

  function openFinale(){
    if(!state.finaleUnlocked){openAdventure();return}showScreen('finaleScreen');
    $('#flyingPieces').innerHTML=Array.from({length:6},(_,i)=>`<span class="flying-piece" style="--i:${i}"></span>`).join('');
    foxGuide.apply('#finaleFox','trophy','celebrate');foxGuide.particles('#finaleFox','confetti');audio.success();
    if(!finaleAudioPlayed){
      finaleAudioPlayed=true;
      const celebration=Number(state.finalExamBest)>=9
        ?{key:'final.monsterExpert',text:'You are a real monster expert!'}
        :{key:'final.proudOfYou',text:"I'm so proud of you!"};
      playAudioSequence([
        {key:'final.magicIsWorking',text:'Look! The magic is working!',pauseAfter:250},
        {key:'final.hereComesMonster',text:'Here comes our secret monster!',pauseAfter:300},
        celebration
      ]);
    }
  }

  function resetGame(){
    state={...defaultState,muted:state.muted};saveState();$('#resetDialog').classList.add('hidden');restoreQuizPanel();renderMissionCards();showScreen('homeScreen');
  }

  document.addEventListener('pointerdown',()=>audio.init(),{once:true});
  const homeVideo=$('#homeHeroVideo'),homeScreen=$('#homeScreen'),homeVideoReplay=$('#replayHomeVideo');
  const useHomeFallback=()=>{homeScreen.classList.add('video-failed');homeVideoReplay.hidden=true;};
  const useHomeVideo=()=>{homeScreen.classList.remove('video-failed');homeVideoReplay.hidden=false;};
  const playButton=$('#playButton'),playButtonLabel=$('#playButton span');
  const enterDictionary=()=>{
    homeIntroPlaying=false;playButtonLabel.textContent='PLAY';playButton.setAttribute('aria-label','Play');
    showScreen('dictionaryScreen');
    delay(()=>audio.play('dictionary.learnBodyParts',"Let's learn the body parts!",.88,null,false),180);
  };
  const playHomeWelcome=()=>{
    if(homeIntroPlaying){audio.stop(true);enterDictionary();return;}
    if(homeGreetingPlayed){enterDictionary();return;}
    homeGreetingPlayed=true;homeIntroPlaying=true;
    playButtonLabel.textContent='CONTINUE';playButton.setAttribute('aria-label','Skip introduction and continue');
    homeVideo.currentTime=0;homeVideo.play().catch(useHomeFallback);
    playAudioSequence([
      {key:'home.hello',text:'Hello, my little friend!',pauseAfter:220},
      {key:'home.welcome',text:'Welcome to The Secret Monster!',pauseAfter:240},
      {key:'home.areYouReady',text:'Are you ready for an adventure?',pauseAfter:240},
      {key:'home.letsPlay',text:"Let's play and learn together!"}
    ],()=>{if(homeIntroPlaying)enterDictionary();});
  };
  homeVideo.addEventListener('error',useHomeFallback);
  homeVideo.addEventListener('loadeddata',useHomeVideo);
  if(homeVideo.error||homeVideo.networkState===HTMLMediaElement.NETWORK_NO_SOURCE)useHomeFallback();
  else if(homeVideo.readyState>=HTMLMediaElement.HAVE_CURRENT_DATA)useHomeVideo();
  homeVideoReplay.addEventListener('click',()=>{homeVideo.currentTime=0;homeVideo.play().catch(useHomeFallback);});
  playButton.addEventListener('click',()=>{audio.init();playHomeWelcome();});
  $('#startQuizButton').addEventListener('click',startQuiz);
  $('#quizReplay').addEventListener('click',()=>quiz&&foxGuide.react('instruction',{element:'#quizFox',text:`Find the ${quiz.items[quiz.index]}!`,audioKey:`mission1.find.${quiz.items[quiz.index]}`}));
  $('#missionBack').addEventListener('click',openAdventure);$('#homeButton').addEventListener('click',()=>showScreen('homeScreen'));
  $('#openFinaleButton').addEventListener('click',openFinale);
  $('#backAdventureButton').addEventListener('click',event=>{
    const button=event.currentTarget;if(button.disabled)return;button.disabled=true;
    const goodbye=goodbyeIndex++%2===0
      ?{key:'final.thankYou',text:'Thank you for playing!'}
      :{key:'final.seeYou',text:'See you next time!'};
    if(!audio.play(goodbye.key,goodbye.text,.88,()=>{button.disabled=false;openAdventure();},false)){button.disabled=false;openAdventure();}
  });
  $('#playAgainButton').addEventListener('click',()=>showScreen('dictionaryScreen'));
  $('#soundButton').addEventListener('click',()=>{state.muted=!state.muted;if(state.muted)audio.stop();saveState();if(!state.muted)audio.speak('Sound on!')});
  $('#resetButton').addEventListener('click',()=>$('#resetDialog').classList.remove('hidden'));$('#cancelReset').addEventListener('click',()=>$('#resetDialog').classList.add('hidden'));$('#confirmReset').addEventListener('click',resetGame);
  $('#resetDialog').addEventListener('click',e=>{if(e.target===$('#resetDialog'))$('#resetDialog').classList.add('hidden')});
  $$('.colour-dot').forEach(btn=>btn.addEventListener('click',()=>$('#finalMonster').style.filter=`hue-rotate(${btn.dataset.hue}deg) drop-shadow(0 20px 18px rgba(27,9,72,.3))`));
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#resetDialog').classList.contains('hidden'))$('#resetDialog').classList.add('hidden')});

  renderDictionary();renderProgress();renderMissionCards();
})();
