
(() => {
"use strict";

const config = window.MATCH_GAME_CONFIG;
if (!config) {
  document.body.innerHTML = "<h2>Game configuration missing.</h2>";
  return;
}

const $ = id => document.getElementById(id);
const root = $("matchingGame");
const state = {
  round: 1,
  score: 0,
  stars: 0,
  streak: 0,
  matched: new Set(),
  connections: [],
  currentDrag: null,
  hintPair: null,
  deck: [],
  voices: [],
  level: "easy",
  finished: false
};

const levels = {
  easy: 4,
  medium: 6,
  hard: 8
};

let resizeTimer;

root.innerHTML = `
  <div class="mg-top">
    <div>
      <div class="mg-brand">🎯 ${config.title}</div>
      <div class="mg-subtitle">${config.subtitle}</div>
    </div>
    <div class="mg-stats">
      <div>⭐ Stars <strong id="mgStars">0</strong></div>
      <div>✓ Matches <strong id="mgScore">0</strong></div>
      <div>🔥 Streak <strong id="mgStreak">0</strong></div>
    </div>
  </div>

  <div class="mg-settings">
    <label>
      Difficulty
      <select id="mgLevel">
        <option value="easy">Easy · 4 pairs</option>
        <option value="medium">Medium · 6 pairs</option>
        <option value="hard">Hard · 8 pairs</option>
      </select>
    </label>
    <button class="mg-button mg-secondary" id="mgShuffle">🔀 Shuffle</button>
    <button class="mg-button mg-secondary" id="mgHint">💡 Hint</button>
    <button class="mg-button mg-secondary" id="mgListen">🔊 Instructions</button>
  </div>

  <div class="mg-progress-info">
    <span id="mgRound">Round 1</span>
    <span id="mgProgressText">0 / 4 matched</span>
  </div>
  <div class="mg-progress"><div id="mgProgressFill"></div></div>

  <div class="mg-instructions">
    <strong>How to play:</strong>
    Drag from a name on the left to its matching picture on the right.
    On a touchscreen, touch and slide your finger to connect the pair.
  </div>

  <div class="mg-board" id="mgBoard">
    <svg id="mgLines" aria-hidden="true"></svg>
    <div class="mg-column">
      <div class="mg-column-title">WORDS</div>
      <div class="mg-list" id="mgLeft"></div>
    </div>
    <div class="mg-middle" aria-hidden="true">↔</div>
    <div class="mg-column">
      <div class="mg-column-title">PICTURES</div>
      <div class="mg-list" id="mgRight"></div>
    </div>
  </div>

  <div class="mg-feedback" id="mgFeedback" role="status" aria-live="polite">
    Ready? Connect the matching pairs!
  </div>

  <div class="mg-bottom">
    <button class="mg-button mg-primary" id="mgNext" disabled>Next Round →</button>
    <button class="mg-button mg-secondary" id="mgRestart">↻ Restart Game</button>
  </div>

  <div class="mg-voice">
    <h3>🔊 Voice Settings</h3>
    <p>Choose your preferred English accent and available device voice.</p>
    <div class="mg-voice-grid">
      <label>
        Accent
        <select id="mgAccent">
          <option value="en-US">American English</option>
          <option value="en-GB">British English</option>
        </select>
      </label>
      <label>
        Voice
        <select id="mgVoice">
          <option value="auto">Automatic best match</option>
        </select>
      </label>
      <button class="mg-button mg-secondary" id="mgTestVoice">Test Voice</button>
    </div>
    <div class="mg-voice-status" id="mgVoiceStatus" aria-live="polite">
      Loading available voices...
    </div>
  </div>

  <div class="mg-result" id="mgResult" hidden>
    <div class="mg-result-card">
      <div class="mg-trophy">🏆</div>
      <h2>Fantastic Matching!</h2>
      <p id="mgResultText"></p>
      <button class="mg-button mg-primary" id="mgPlayAgain">Play Again</button>
    </div>
  </div>
`;

const style = document.createElement("style");
style.textContent = `
#matchingGame{color:#f5f7ff;font-family:Arial,sans-serif}
#matchingGame *{box-sizing:border-box}
.mg-top{display:flex;justify-content:space-between;align-items:center;gap:14px;flex-wrap:wrap;padding:18px;border-bottom:1px solid #ffffff18}
.mg-brand{font-size:20px;font-weight:900}
.mg-subtitle{font-size:12px;color:#aab5d1;margin-top:5px}
.mg-stats{display:flex;gap:7px;flex-wrap:wrap}
.mg-stats div{padding:9px 11px;background:#ffffff0b;border:1px solid #ffffff17;border-radius:11px;font-size:12px;color:#c3cbe0}
.mg-stats strong{color:white;margin-left:4px}
.mg-settings{display:flex;align-items:end;gap:9px;flex-wrap:wrap;padding:17px 18px}
.mg-settings label,.mg-voice label{display:flex;flex-direction:column;gap:6px;color:#aebbd9;font-size:11px;font-weight:800}
.mg-settings select,.mg-voice select{min-height:39px;min-width:135px;padding:8px 10px;color:white;background:#202b4d;border:1px solid #ffffff22;border-radius:9px}
.mg-button{min-height:40px;padding:9px 14px;border:0;border-radius:10px;color:white;font-size:12px;font-weight:800;cursor:pointer;touch-action:manipulation}
.mg-button:disabled{opacity:.4;cursor:not-allowed}
.mg-button:focus-visible,.mg-card:focus-visible,.mg-settings select:focus-visible,.mg-voice select:focus-visible{outline:3px solid #ffd166;outline-offset:3px}
.mg-primary{background:linear-gradient(120deg,#5278ff,#986cff)}
.mg-secondary{background:#ffffff12;border:1px solid #ffffff22}
.mg-progress-info{display:flex;justify-content:space-between;padding:0 19px 8px;color:#b6c1dc;font-size:11px}
.mg-progress{height:8px;margin:0 18px;background:#ffffff12;border-radius:20px;overflow:hidden}
.mg-progress div{height:100%;width:0;background:linear-gradient(90deg,#48d7e8,#9b70ff);transition:width .25s}
.mg-instructions{margin:17px 18px 0;padding:13px 15px;border-radius:12px;background:#5278ff17;border:1px solid #5278ff35;color:#cbd5f5;font-size:12px;line-height:1.6}
.mg-instructions strong{color:#91eff7}
.mg-board{position:relative;display:grid;grid-template-columns:minmax(0,1fr) 34px minmax(0,1fr);gap:8px;margin:20px 14px 12px;padding:13px;border:1px solid #ffffff16;border-radius:17px;background:#0e1730;overflow:hidden;touch-action:pan-y}
.mg-lines{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:2;overflow:visible}
.mg-column{position:relative;z-index:3;min-width:0}
.mg-column-title{text-align:center;margin-bottom:11px;color:#8deaf3;font-size:10px;font-weight:900;letter-spacing:1.5px}
.mg-list{display:flex;flex-direction:column;gap:11px}
.mg-card{position:relative;z-index:4;display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:64px;padding:9px 7px;border:1px solid #ffffff20;border-radius:12px;background:#1c2949;color:#fff;text-align:center;font-weight:800;cursor:pointer;user-select:none;-webkit-user-select:none;touch-action:pan-y;transition:background .15s,border-color .15s,transform .15s}
.mg-card.left{font-size:13px}
.mg-card.right{flex-direction:column;gap:2px}
.mg-card .mg-emoji{font-size:29px;line-height:1.2}
.mg-card .mg-picture-name{font-size:10px;color:#b9c6e1}
.mg-card.dragging{border-color:#48d7e8;background:#243e64;transform:scale(1.02)}
.mg-card.matched{border-color:#62dfa5;background:#153c39;color:#b9ffdb;opacity:.85;cursor:default}
.mg-card.wrong{border-color:#ff8293;background:#492435}
.mg-card.hint{border-color:#ffd166;box-shadow:0 0 0 3px #ffd16632}
.mg-card:disabled{cursor:default}
.mg-middle{display:grid;place-items:center;color:#8193c7;font-size:21px}
.mg-feedback{min-height:48px;margin:10px 18px;padding:12px;text-align:center;border-radius:11px;background:#ffffff09;color:#c7d1e9;font-size:13px;font-weight:700}
.mg-feedback.good{background:#62dfa51a;color:#a9ffd0}
.mg-feedback.bad{background:#ff82931a;color:#ffc0c8}
.mg-bottom{display:flex;justify-content:center;gap:10px;flex-wrap:wrap;padding:10px 15px 20px}
.mg-voice{margin:0 18px 20px;padding:15px;border:1px solid #ffffff18;border-radius:14px;background:#ffffff06}
.mg-voice h3{margin:0 0 5px;font-size:15px}
.mg-voice p{margin:0 0 12px;color:#aab5d1;font-size:11px}
.mg-voice-grid{display:grid;grid-template-columns:1fr 1fr auto;gap:9px;align-items:end}
.mg-voice-status{margin-top:9px;color:#aab5d1;font-size:11px}
.mg-result{position:absolute;inset:0;z-index:20;display:grid;place-items:center;padding:16px;background:#080d20dc}
.mg-result-card{width:min(390px,100%);padding:26px;border:1px solid #ffffff25;border-radius:20px;background:#192442;text-align:center}
.mg-trophy{font-size:55px}
.mg-result-card h2{margin:7px 0;font-size:25px}
.mg-result-card p{color:#b8c4e0;font-size:13px;line-height:1.6}
.mg-line{stroke:#48d7e8;stroke-width:4;stroke-linecap:round;filter:drop-shadow(0 0 4px #48d7e8)}
.mg-preview-line{stroke:#ffd166;stroke-width:3;stroke-dasharray:7 5;stroke-linecap:round}
@media(max-width:580px){
 .mg-top{padding:14px}
 .mg-brand{font-size:17px}
 .mg-stats{width:100%}
 .mg-stats div{flex:1;text-align:center;padding:8px 5px;font-size:10px}
 .mg-board{margin:15px 7px 10px;padding:8px;grid-template-columns:minmax(0,1fr) 20px minmax(0,1fr);gap:4px}
 .mg-card{min-height:57px;padding:7px 3px}
 .mg-card.left{font-size:11px}
 .mg-card .mg-emoji{font-size:26px}
 .mg-card .mg-picture-name{font-size:9px}
 .mg-voice-grid{grid-template-columns:1fr}
 .mg-voice-grid select{width:100%}
}
@media(prefers-reduced-motion:reduce){
 #matchingGame *{transition:none!important;animation:none!important}
}
`;
document.head.appendChild(style);

const board = $("mgBoard");
const leftList = $("mgLeft");
const rightList = $("mgRight");
const svg = $("mgLines");

function shuffle(array) {
  const result = [...array];
  for (let i=result.length-1;i>0;i--) {
    const j=Math.floor(Math.random()*(i+1));
    [result[i],result[j]]=[result[j],result[i]];
  }
  return result;
}

function speak(text, rate=.82) {
  if (!("speechSynthesis" in window)) return;
  try {
    speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const voice = getVoice();
    if (voice) utterance.voice = voice;
    utterance.lang = voice ? voice.lang : $("mgAccent").value;
    utterance.rate = rate;
    utterance.pitch = 1.04;
    speechSynthesis.speak(utterance);
  } catch (error) {
    $("mgVoiceStatus").textContent = "Voice playback is unavailable.";
  }
}

function voiceQuality(voice) {
  const name=voice.name.toLowerCase();
  let score=0;
  if(/natural|neural|enhanced|premium/.test(name))score+=100;
  if(/google/.test(name))score+=35;
  if(/microsoft/.test(name))score+=30;
  if(/samantha|ava|alex|daniel/.test(name))score+=20;
  return score;
}

function recommendedVoice() {
  const accent=$("mgAccent").value.toLowerCase();
  const matching=state.voices.filter(v=>v.lang.toLowerCase().startsWith(accent));
  const english=matching.length?matching:
    state.voices.filter(v=>v.lang.toLowerCase().startsWith("en"));
  return [...english].sort((a,b)=>voiceQuality(b)-voiceQuality(a))[0]||null;
}

function getVoice() {
  const value=$("mgVoice").value;
  if(value==="auto")return recommendedVoice();
  return state.voices[Number(value)]||null;
}

function loadVoices() {
  if(!("speechSynthesis" in window)) {
    $("mgVoiceStatus").textContent="Speech is not supported in this browser.";
    $("mgTestVoice").disabled=true;
    $("mgListen").disabled=true;
    return;
  }

  state.voices=speechSynthesis.getVoices();
  const select=$("mgVoice");
  const previous=select.value;
  select.innerHTML='<option value="auto">Automatic best match</option>';

  state.voices
    .filter(v=>v.lang.toLowerCase().startsWith("en"))
    .sort((a,b)=>voiceQuality(b)-voiceQuality(a))
    .forEach(voice=>{
      const option=document.createElement("option");
      option.value=String(state.voices.indexOf(voice));
      option.textContent=`${voice.name} (${voice.lang})`;
      select.appendChild(option);
    });

  if([...select.options].some(o=>o.value===previous))select.value=previous;
  else select.value="auto";

  const english=state.voices.filter(v=>v.lang.toLowerCase().startsWith("en"));
  const best=recommendedVoice();
  $("mgVoiceStatus").textContent=english.length
    ?`${english.length} English voice(s) available. Recommended: ${best?best.name:"automatic voice"}.`
    :"No English voice found. Check your device's voice settings.";
}

function makeRound() {
  const count=levels[state.level];
  state.deck=shuffle(config.items).slice(0,count);
  state.matched.clear();
  state.connections=[];
  state.currentDrag=null;
  state.hintPair=null;
  state.finished=false;
  $("mgNext").disabled=true;
  $("mgResult").hidden=true;
  renderBoard();
  updateStats();
  updateProgress();
  setFeedback("Connect each word to its matching picture!");
}

function renderBoard() {
  leftList.innerHTML="";
  rightList.innerHTML="";
  svg.innerHTML="";
  const left=shuffle(state.deck);
  const right=shuffle(state.deck);

  left.forEach(item=>{
    const card=document.createElement("button");
    card.type="button";
    card.className="mg-card left";
    card.dataset.id=item.id;
    card.textContent=item.name;
    card.setAttribute("aria-label",`Drag ${item.name} to its picture`);
    card.addEventListener("pointerdown",event=>startDrag(event,card,item));
    leftList.appendChild(card);
  });

  right.forEach(item=>{
    const card=document.createElement("button");
    card.type="button";
    card.className="mg-card right";
    card.dataset.id=item.id;
    card.setAttribute("aria-label",`${item.name} picture`);
    card.innerHTML=`<span class="mg-emoji" aria-hidden="true">${item.emoji}</span><span class="mg-picture-name">Picture</span>`;
    card.addEventListener("click",()=>keyboardSelect(card,item));
    rightList.appendChild(card);
  });

  requestAnimationFrame(drawConnections);
}

function keyboardSelect(card,item) {
  const selected=state.keyboardSelection;
  if(!selected) {
    setFeedback("First choose a word on the left, then choose its picture.");
    return;
  }
  connect(selected,item,card);
  state.keyboardSelection=null;
}

function setFeedback(message,type="") {
  const feedback=$("mgFeedback");
  feedback.textContent=message;
  feedback.className="mg-feedback"+(type?" "+type:"");
}

function startDrag(event,card,item) {
  if(state.matched.has(item.id)||state.finished)return;
  event.preventDefault();
  state.currentDrag={item,card,pointerId:event.pointerId};
  card.classList.add("dragging");
  const point=localPoint(event.clientX,event.clientY);
  drawPreview(point);
  window.addEventListener("pointermove",moveDrag);
  window.addEventListener("pointerup",endDrag,{once:true});
  window.addEventListener("pointercancel",cancelDrag,{once:true});
}

function moveDrag(event) {
  if(!state.currentDrag)return;
  drawPreview(localPoint(event.clientX,event.clientY));
}

function endDrag(event) {
  window.removeEventListener("pointermove",moveDrag);
  const drag=state.currentDrag;
  if(!drag)return;
  drag.card.classList.remove("dragging");
  svg.querySelector(".mg-preview-line")?.remove();
  state.currentDrag=null;

  const target=document.elementFromPoint(event.clientX,event.clientY);
  const rightCard=target?.closest(".mg-card.right");

  if(rightCard) {
    const item=config.items.find(x=>x.id===rightCard.dataset.id);
    if(item)connect(drag.item,item,rightCard);
  }
}

function cancelDrag() {
  window.removeEventListener("pointermove",moveDrag);
  state.currentDrag?.card.classList.remove("dragging");
  svg.querySelector(".mg-preview-line")?.remove();
  state.currentDrag=null;
}

function localPoint(clientX,clientY) {
  const rect=board.getBoundingClientRect();
  return {x:clientX-rect.left,y:clientY-rect.top};
}

function drawPreview(point) {
  svg.querySelector(".mg-preview-line")?.remove();
  const drag=state.currentDrag;
  if(!drag)return;
  const rect=drag.card.getBoundingClientRect();
  const boardRect=board.getBoundingClientRect();
  const x=rect.right-boardRect.left;
  const y=rect.top+rect.height/2-boardRect.top;
  const line=document.createElementNS("http://www.w3.org/2000/svg","line");
  line.setAttribute("x1",x);
  line.setAttribute("y1",y);
  line.setAttribute("x2",point.x);
  line.setAttribute("y2",point.y);
  line.setAttribute("class","mg-preview-line");
  svg.appendChild(line);
}

function connect(source,target,targetCard) {
  if(state.matched.has(source.id)||state.matched.has(target.id)) {
    setFeedback("That item has already been matched. Try another one!","bad");
    return;
  }

  if(source.id!==target.id) {
    state.streak=0;
    updateStats();
    targetCard.classList.add("wrong");
    setFeedback("Not quite! Try another picture. You can use the Hint button.","bad");
    speak("Not quite. Try again.",.9);
    setTimeout(()=>targetCard.classList.remove("wrong"),650);
    return;
  }

  state.matched.add(source.id);
  state.connections.push(source.id);
  const leftCard=leftList.querySelector(`[data-id="${source.id}"]`);
  const right=rightList.querySelector(`[data-id="${source.id}"]`);
  leftCard.classList.add("matched");
  right.classList.add("matched");
  leftCard.disabled=true;
  right.disabled=true;

  state.score++;
  state.stars+=2;
  state.streak++;
  updateStats();
  updateProgress();
  requestAnimationFrame(drawConnections);

  const phrase=config.speech(source);
  setFeedback(`🌟 Correct! ${phrase}`,"good");
  speak(phrase);

  if(state.matched.size===state.deck.length) {
    $("mgNext").disabled=false;
    setFeedback("🎉 Wonderful! You matched every pair. Ready for the next round?","good");
    speak("Wonderful! You matched every pair. Great job!");
  }
}

function drawConnections() {
  svg.innerHTML="";
  const boardRect=board.getBoundingClientRect();
  svg.setAttribute("viewBox",`0 0 ${boardRect.width} ${boardRect.height}`);

  state.connections.forEach(id=>{
    const left=leftList.querySelector(`[data-id="${id}"]`);
    const right=rightList.querySelector(`[data-id="${id}"]`);
    if(!left||!right)return;

    const a=left.getBoundingClientRect();
    const b=right.getBoundingClientRect();
    const x1=a.right-boardRect.left;
    const y1=a.top+a.height/2-boardRect.top;
    const x2=b.left-boardRect.left;
    const y2=b.top+b.height/2-boardRect.top;

    const line=document.createElementNS("http://www.w3.org/2000/svg","line");
    line.setAttribute("x1",x1);
    line.setAttribute("y1",y1);
    line.setAttribute("x2",x2);
    line.setAttribute("y2",y2);
    line.setAttribute("class","mg-line");
    svg.appendChild(line);
  });
}

function updateStats() {
  $("mgStars").textContent=state.stars;
  $("mgScore").textContent=state.score;
  $("mgStreak").textContent=state.streak;
}

function updateProgress() {
  const total=state.deck.length;
  const done=state.matched.size;
  $("mgProgressText").textContent=`${done} / ${total} matched`;
  $("mgProgressFill").style.width=`${total?done/total*100:0}%`;
  $("mgRound").textContent=`Round ${state.round}`;
}

function hint() {
  if(state.finished)return;
  const remaining=state.deck.filter(item=>!state.matched.has(item.id));
  if(!remaining.length)return;
  const item=remaining[0];
  const left=leftList.querySelector(`[data-id="${item.id}"]`);
  const right=rightList.querySelector(`[data-id="${item.id}"]`);

  left.classList.add("hint");
  right.classList.add("hint");
  setFeedback(`💡 Hint: Find the picture of ${item.name}.`);
  speak(`Hint! Look for ${item.name}.`);
  setTimeout(()=>{
    left.classList.remove("hint");
    right.classList.remove("hint");
  },2200);
}

function nextRound() {
  if(state.matched.size!==state.deck.length)return;
  state.round++;
  const maxRounds=3;
  if(state.round>maxRounds) {
    finishGame();
    return;
  }
  makeRound();
  speak("New round! Let's match the pictures.");
}

function finishGame() {
  state.finished=true;
  $("mgResultText").textContent=
    `You completed ${state.round} rounds and made ${state.score} correct matches. You earned ${state.stars} stars. Fantastic work!`;
  $("mgResult").hidden=false;
  speak("You are a matching champion! Fantastic work!");
}

function restart() {
  state.round=1;
  state.score=0;
  state.stars=0;
  state.streak=0;
  makeRound();
}

$("mgLevel").addEventListener("change",event=>{
  state.level=event.target.value;
  restart();
});

$("mgShuffle").addEventListener("click",makeRound);
$("mgHint").addEventListener("click",hint);
$("mgNext").addEventListener("click",nextRound);
$("mgRestart").addEventListener("click",restart);
$("mgPlayAgain").addEventListener("click",restart);
$("mgListen").addEventListener("click",()=>{
  speak("Drag each word on the left to its matching picture on the right. Use the hint button if you need help.");
});
$("mgTestVoice").addEventListener("click",()=>{
  speak("Hello little learner! Match the pictures and words. A for Apple. B for Banana. Great job!");
});
$("mgAccent").addEventListener("change",loadVoices);
$("mgVoice").addEventListener("change",()=>{
  const voice=getVoice();
  if(voice)$("mgVoiceStatus").textContent=`Selected: ${voice.name} (${voice.lang})`;
});

window.addEventListener("resize",()=>{
  clearTimeout(resizeTimer);
  resizeTimer=setTimeout(drawConnections,100);
});

if("speechSynthesis" in window) {
  loadVoices();
  speechSynthesis.addEventListener("voiceschanged",loadVoices);
} else {
  loadVoices();
}

makeRound();
})();
