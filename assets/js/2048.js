(() => {
"use strict";
const $=id=>document.getElementById(id),boardEl=$("puzzle-board");if(!boardEl)return;
const scoreEl=$("score"),bestEl=$("best-score"),statusEl=$("game-status"),overlay=$("puzzle-overlay"),titleEl=$("overlay-title"),messageEl=$("overlay-message"),startBtn=$("start-button"),undoBtn=$("undo-button");
const SIZE=4,BEST_KEY="playzone-2048-best-v1";
let board=emptyBoard(),score=0,best=0,active=false,won=false,keepPlaying=false,undoState=null,touchStart=null;
function emptyBoard(){return Array.from({length:SIZE},()=>Array(SIZE).fill(0))}
function cloneBoard(b){return b.map(row=>row.slice())}
try{best=Number(localStorage.getItem(BEST_KEY))||0}catch(e){}bestEl.textContent=best;
function showOverlay(title,message,buttonText){titleEl.textContent=title;messageEl.textContent=message;startBtn.innerHTML=buttonText+' <span aria-hidden="true">→</span>';overlay.classList.remove("is-hidden")}
function hideOverlay(){overlay.classList.add("is-hidden")}
function render(){boardEl.innerHTML="";for(let r=0;r<SIZE;r++)for(let c=0;c<SIZE;c++){const value=board[r][c],cell=document.createElement("div");cell.className="puzzle-cell";cell.setAttribute("role","gridcell");cell.dataset.value=String(value);cell.textContent=value?String(value):"";cell.setAttribute("aria-label",value?String(value):"Empty");boardEl.appendChild(cell)}scoreEl.textContent=score.toLocaleString();bestEl.textContent=best.toLocaleString();undoBtn.disabled=!undoState}
function addTile(){const empty=[];for(let r=0;r<SIZE;r++)for(let c=0;c<SIZE;c++)if(!board[r][c])empty.push([r,c]);if(!empty.length)return false;const [r,c]=empty[Math.floor(Math.random()*empty.length)];board[r][c]=Math.random()<.9?2:4;return true}
function startNew(){board=emptyBoard();score=0;won=false;keepPlaying=false;undoState=null;addTile();addTile();active=true;statusEl.textContent="PUZZLE IN PROGRESS";hideOverlay();render()}
function slideLine(line){const compact=line.filter(Boolean),out=[];let gained=0;for(let i=0;i<compact.length;i++){if(compact[i]===compact[i+1]){const merged=compact[i]*2;out.push(merged);gained+=merged;i++}else out.push(compact[i])}while(out.length<SIZE)out.push(0);return {line:out,gained}}
function move(direction){if(!active)return;const before=cloneBoard(board),beforeScore=score;let changed=false,gained=0;
 for(let n=0;n<SIZE;n++){let coords=[];for(let k=0;k<SIZE;k++){if(direction==="left")coords.push([n,k]);if(direction==="right")coords.push([n,SIZE-1-k]);if(direction==="up")coords.push([k,n]);if(direction==="down")coords.push([SIZE-1-k,n])}
 const line=coords.map(([r,c])=>board[r][c]),result=slideLine(line);gained+=result.gained;result.line.forEach((v,i)=>{const [r,c]=coords[i];if(board[r][c]!==v)changed=true;board[r][c]=v})}
 if(!changed)return;undoState={board:before,score:beforeScore};score+=gained;addTile();if(score>best){best=score;try{localStorage.setItem(BEST_KEY,String(best))}catch(e){}}
 render();if(!won&&board.some(row=>row.includes(2048))){won=true;statusEl.textContent="2048 TILE REACHED";active=false;showOverlay("You reached 2048!","Brilliant work. You can finish here or keep playing for a higher score.","Keep playing");return}
 if(isGameOver()){active=false;statusEl.textContent="NO MORE MOVES";showOverlay("No moves left","The board is full and no matching tiles can merge. Start a fresh round and try again.","Play again");return}
 statusEl.textContent="PUZZLE IN PROGRESS";
}
function isGameOver(){for(let r=0;r<SIZE;r++)for(let c=0;c<SIZE;c++){if(!board[r][c])return false;if(c<SIZE-1&&board[r][c]===board[r][c+1])return false;if(r<SIZE-1&&board[r][c]===board[r+1][c])return false}return true}
function undo(){if(!undoState)return;board=cloneBoard(undoState.board);score=undoState.score;undoState=null;active=true;statusEl.textContent="MOVE UNDONE";hideOverlay();render()}
function handleMove(dir){move(dir)}
function onKey(e){const map={ArrowUp:"up",ArrowDown:"down",ArrowLeft:"left",ArrowRight:"right",w:"up",s:"down",a:"left",d:"right",W:"up",S:"down",A:"left",D:"right"};const dir=map[e.key];if(dir){e.preventDefault();if(!active&&statusEl.textContent==="READY WHEN YOU ARE")startNew();handleMove(dir)}else if(e.key.toLowerCase()==="z"&&(e.ctrlKey||e.metaKey)){e.preventDefault();undo()}}
startBtn.addEventListener("click",()=>{if(won&&!active){keepPlaying=true;active=true;statusEl.textContent="KEEP PLAYING";hideOverlay();return}startNew()});
$("new-game").addEventListener("click",startNew);undoBtn.addEventListener("click",undo);
document.addEventListener("keydown",onKey);
document.querySelectorAll("[data-move]").forEach(btn=>btn.addEventListener("pointerdown",e=>{e.preventDefault();if(!active&&statusEl.textContent==="READY WHEN YOU ARE")startNew();handleMove(btn.dataset.move)}));
boardEl.addEventListener("touchstart",e=>{const t=e.changedTouches[0];touchStart={x:t.clientX,y:t.clientY}},{passive:true});
boardEl.addEventListener("touchend",e=>{if(!touchStart)return;const t=e.changedTouches[0],dx=t.clientX-touchStart.x,dy=t.clientY-touchStart.y;touchStart=null;if(Math.max(Math.abs(dx),Math.abs(dy))<22)return;if(!active&&statusEl.textContent==="READY WHEN YOU ARE")startNew();handleMove(Math.abs(dx)>Math.abs(dy)?(dx>0?"right":"left"):(dy>0?"down":"up"))},{passive:true});
board=emptyBoard();render();statusEl.textContent="READY WHEN YOU ARE";showOverlay("Ready to play?","Join matching numbers, build bigger tiles and aim for 2048.","Start game");
})();