(() => {
"use strict";
const canvas=document.getElementById("snake-board"); if(!canvas)return;
const ctx=canvas.getContext("2d"),$=id=>document.getElementById(id);
const scoreEl=$("score"),bestEl=$("best-score"),statusEl=$("game-status"),overlay=$("board-overlay");
const titleEl=$("overlay-title"),messageEl=$("overlay-message"),iconEl=$("overlay-icon");
const startBtn=$("start-button"),restartBtn=$("restart-button"),pauseBtn=$("pause-button"),speed=$("speed"),soundBtn=$("sound-button");
const CELL=20,COUNT=20,KEY="playzone-snake-best-v1";
const DIR={up:{x:0,y:-1},down:{x:0,y:1},left:{x:-1,y:0},right:{x:1,y:0}};
let snake,dir,next,food,score=0,best=0,state="ready",timer=null,sound=false,audio=null,touch=null;
try{best=Number(localStorage.getItem(KEY))||0}catch(e){} bestEl.textContent=best;
function newFood(){const free=[];for(let y=0;y<COUNT;y++)for(let x=0;x<COUNT;x++)if(!snake.some(p=>p.x===x&&p.y===y))free.push({x,y});return free.length?free[Math.floor(Math.random()*free.length)]:null}
function reset(){snake=[{x:9,y:10},{x:8,y:10},{x:7,y:10}];dir=DIR.right;next=DIR.right;score=0;scoreEl.textContent="0";food=newFood();draw()}
function rounded(x,y,w,h,r){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()}
function draw(){
 ctx.fillStyle="#081222";ctx.fillRect(0,0,400,400);ctx.strokeStyle="rgba(130,155,205,.075)";ctx.lineWidth=1;
 for(let p=0;p<=400;p+=CELL){ctx.beginPath();ctx.moveTo(p,0);ctx.lineTo(p,400);ctx.stroke();ctx.beginPath();ctx.moveTo(0,p);ctx.lineTo(400,p);ctx.stroke()}
 if(food){let x=food.x*CELL+10,y=food.y*CELL+10;ctx.save();ctx.shadowColor="#ff719b";ctx.shadowBlur=17;ctx.fillStyle="#ff719b";ctx.beginPath();ctx.arc(x,y,6.5,0,Math.PI*2);ctx.fill();ctx.restore();ctx.fillStyle="#fff";ctx.beginPath();ctx.arc(x-2,y-2,1.7,0,Math.PI*2);ctx.fill()}
 snake.forEach((p,i)=>{let pad=i?3:2,x=p.x*CELL+pad,y=p.y*CELL+pad,s=CELL-pad*2;ctx.save();ctx.shadowColor=i?"transparent":"#70e0b8";ctx.shadowBlur=i?0:12;ctx.fillStyle=i?`hsl(${158-Math.min(i*2,35)} 55% ${53-Math.min(i*.35,12)}%)`:"#91f0ca";rounded(x,y,s,s,5);ctx.restore();if(!i){ctx.fillStyle="#102b2b";let eyes=dir.x?[[dir.x>0?x+12:x+5,y+5],[dir.x>0?x+12:x+5,y+12]]:[[x+5,dir.y>0?y+12:y+5],[x+12,dir.y>0?y+12:y+5]];eyes.forEach(e=>{ctx.beginPath();ctx.arc(e[0],e[1],1.4,0,Math.PI*2);ctx.fill()})}})
}
function tone(freq,duration=.07){if(!sound)return;try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;audio ||= new AC();if(audio.state==="suspended")audio.resume();let o=audio.createOscillator(),g=audio.createGain();o.type="sine";o.frequency.value=freq;g.gain.setValueAtTime(.045,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+duration)}catch(e){}}
function stop(){if(timer!==null)clearInterval(timer);timer=null}
function runTimer(){stop();timer=setInterval(tick,Number(speed.value)||115)}
function overlayShow(t,m,b,i="蛇"){titleEl.textContent=t;messageEl.textContent=m;startBtn.innerHTML=b+' <span aria-hidden="true">→</span>';iconEl.textContent=i;overlay.classList.remove("is-hidden")}
function hide(){overlay.classList.add("is-hidden")}
function start(){if(state==="ready"||state==="over")reset();state="playing";statusEl.textContent="GAME IN PROGRESS";pauseBtn.disabled=false;pauseBtn.textContent="Ⅱ Pause";hide();runTimer()}
function pause(){if(state==="playing"){state="paused";stop();statusEl.textContent="GAME PAUSED";pauseBtn.textContent="▶ Resume";overlayShow("Take a breather","Your game is paused. Resume when ready.","Resume game","Ⅱ")}else if(state==="paused"){state="playing";statusEl.textContent="GAME IN PROGRESS";pauseBtn.textContent="Ⅱ Pause";hide();runTimer()}}
function end(){state="over";stop();pauseBtn.disabled=true;statusEl.textContent="ROUND OVER";if(score>best){best=score;bestEl.textContent=best;try{localStorage.setItem(KEY,String(best))}catch(e){}}tone(180,.2);overlayShow("Game over!",`You scored ${score} points. Ready for another run?`,"Play again","✦")}
function tick(){dir=next;const head={x:snake[0].x+dir.x,y:snake[0].y+dir.y},eat=food&&head.x===food.x&&head.y===food.y;
 const body=eat?snake:snake.slice(0,-1),wall=head.x<0||head.x>=COUNT||head.y<0||head.y>=COUNT,self=body.some(p=>p.x===head.x&&p.y===head.y);
 if(wall||self){end();return}snake.unshift(head);if(eat){score+=10;scoreEl.textContent=score;tone(560);food=newFood();if(!food){end();return}}else snake.pop();draw()}
function turn(name){const d=DIR[name];if(!d||state!=="playing"||(d.x===-dir.x&&d.y===-dir.y))return;next=d}
function keydown(e){const k=e.key.toLowerCase(),map={arrowup:"up",w:"up",arrowdown:"down",s:"down",arrowleft:"left",a:"left",arrowright:"right",d:"right"};if(map[k]){e.preventDefault();if(state==="ready")start();turn(map[k])}else if(k===" "||k==="escape"){if(state==="playing"||state==="paused"){e.preventDefault();pause()}}}
startBtn.addEventListener("click",()=>state==="paused"?pause():start());
restartBtn.addEventListener("click",()=>{stop();state="ready";pauseBtn.disabled=true;reset();statusEl.textContent="NEW ROUND READY";overlayShow("Ready to play?","Eat the glowing food. Don't hit the walls or your own tail.","Start game")});
pauseBtn.addEventListener("click",pause);speed.addEventListener("change",()=>{if(state==="playing")runTimer()});
soundBtn.addEventListener("click",()=>{sound=!sound;soundBtn.setAttribute("aria-pressed",String(sound));soundBtn.textContent=sound?"♪ Sound on":"♪ Sound off";if(sound)tone(660)});
document.querySelectorAll("[data-direction]").forEach(b=>b.addEventListener("pointerdown",e=>{e.preventDefault();if(state==="ready")start();turn(b.dataset.direction)}));
canvas.addEventListener("touchstart",e=>{const t=e.changedTouches[0];touch={x:t.clientX,y:t.clientY}},{passive:true});
canvas.addEventListener("touchend",e=>{if(!touch)return;const t=e.changedTouches[0],dx=t.clientX-touch.x,dy=t.clientY-touch.y;touch=null;if(Math.max(Math.abs(dx),Math.abs(dy))<18)return;if(state==="ready")start();turn(Math.abs(dx)>Math.abs(dy)?(dx>0?"right":"left"):(dy>0?"down":"up"))},{passive:true});
document.addEventListener("keydown",keydown);reset();statusEl.textContent="READY WHEN YOU ARE";overlayShow("Ready to play?","Eat the glowing food. Don't hit the walls or your own tail.","Start game");
})();