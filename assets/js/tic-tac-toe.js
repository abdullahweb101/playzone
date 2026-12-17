(() => {
"use strict";
const $ = id => document.getElementById(id);
const cells = [...document.querySelectorAll(".ttt-cell")];
const modeSelect = $("game-mode");
const turnMessage = $("turn-message");
const status = $("game-status");
const turnDot = $("turn-dot");
const xScoreEl = $("x-score"), oScoreEl = $("o-score"), drawScoreEl = $("draw-score");
const xCard = $("player-x-card"), oCard = $("player-o-card");
const xName = $("x-name"), oName = $("o-name");
const roundLabel = $("round-label");
const WIN_LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
let board = Array(9).fill("");
let current = "X", scores = {X:0,O:0,draw:0}, round = 1, gameOver = false;
let firstPlayer = "X", computerTimer = null;
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function mode(){ return modeSelect.value; }
function winnerFor(b){
  for(const line of WIN_LINES){const [a,c,d]=line;if(b[a] && b[a]===b[c] && b[a]===b[d])return {mark:b[a],line};}
  return null;
}
function available(b){return b.map((v,i)=>v?null:i).filter(v=>v!==null);}
function minimax(b, maximizing, depth=0){
  const won=winnerFor(b);
  if(won)return won.mark==="O"?10-depth:depth-10;
  const empty=available(b);
  if(!empty.length)return 0;
  if(maximizing){
    let best=-Infinity;
    for(const i of empty){b[i]="O";best=Math.max(best,minimax(b,false,depth+1));b[i]="";}
    return best;
  }
  let best=Infinity;
  for(const i of empty){b[i]="X";best=Math.min(best,minimax(b,true,depth+1));b[i]="";}
  return best;
}
function computerMove(){
  const empty=available(board);if(!empty.length)return;
  let best=-Infinity, choices=[];
  for(const i of empty){board[i]="O";const value=minimax(board,false);board[i]="";if(value>best){best=value;choices=[i]}else if(value===best)choices.push(i)}
  // Small variety among equally good moves without weakening the minimax result.
  return choices[Math.floor(Math.random()*choices.length)];
}
function render(winningLine=[]){
  cells.forEach((cell,i)=>{
    cell.textContent=board[i]==="X"?"×":board[i]==="O"?"○":"";
    cell.classList.toggle("mark-o",board[i]==="O");
    cell.classList.toggle("winning-cell",winningLine.includes(i));
    cell.disabled=gameOver || Boolean(board[i]) || (mode()==="computer" && current==="O");
    const row=Math.floor(i/3)+1,col=i%3+1;
    cell.setAttribute("aria-label",`Row ${row}, column ${col}${board[i]?`, ${board[i]}`:", empty"}`);
  });
  xScoreEl.textContent=scores.X;oScoreEl.textContent=scores.O;drawScoreEl.textContent=scores.draw;
  xCard.classList.toggle("active",!gameOver&&current==="X");
  oCard.classList.toggle("active",!gameOver&&current==="O");
  turnDot.style.background=current==="X"?"#9e8cff":"#70e0b8";
  roundLabel.textContent=`ROUND ${round}`;
  xName.textContent=mode()==="computer"?"YOU (X)":"PLAYER 1 (X)";
  oName.textContent=mode()==="computer"?"CPU (O)":"PLAYER 2 (O)";
}
function setMessage(message, state="playing"){
  turnMessage.textContent=message;
  status.textContent=state==="over"?"ROUND COMPLETE":state==="thinking"?"CPU IS THINKING":"GAME IN PROGRESS";
}
function finish(result){
  gameOver=true;
  if(result){scores[result.mark]++;setMessage(result.mark==="X"?(mode()==="computer"?"You win this round!":"Player 1 wins!"):(mode()==="computer"?"Computer wins this round!":"Player 2 wins!"),"over");}
  else{scores.draw++;setMessage("It's a draw! Good game.","over");}
  render(result?.line||[]);
}
function checkEnd(){
  const won=winnerFor(board);
  if(won){finish(won);return true}
  if(available(board).length===0){finish(null);return true}
  return false;
}
async function playComputer(){
  if(mode()!=="computer"||current!=="O"||gameOver)return;
  setMessage("Computer is thinking…","thinking");
  render();
  await sleep(380);
  if(gameOver||current!=="O")return;
  const move=computerMove();
  if(move===undefined)return;
  board[move]="O";
  if(!checkEnd()){current="X";setMessage("Your turn — choose a square");render()}
}
function play(index){
  if(gameOver||board[index]||(mode()==="computer"&&current==="O"))return;
  board[index]=current;
  if(checkEnd())return;
  current=current==="X"?"O":"X";
  if(mode()==="computer"&&current==="O"){render();playComputer()}
  else{setMessage(current==="X"?"Player 1's turn":"Player 2's turn");render()}
}
function newRound(){
  if(computerTimer)clearTimeout(computerTimer);
  board=Array(9).fill("");gameOver=false;current=firstPlayer;
  setMessage(current==="X"?(mode()==="computer"?"Your turn — choose a square":"Player 1's turn"):(mode()==="computer"?"Computer starts this round":"Player 2's turn"));
  render();
  if(mode()==="computer"&&current==="O")playComputer();
}
function resetScores(){scores={X:0,O:0,draw:0};round=1;firstPlayer="X";newRound()}
cells.forEach((cell)=>cell.addEventListener("click",()=>play(Number(cell.dataset.cell))));
$("new-round").addEventListener("click",()=>{round++;newRound()});
$("change-first").addEventListener("click",()=>{firstPlayer=firstPlayer==="X"?"O":"X";round++;newRound()});
$("reset-scores").addEventListener("click",resetScores);
modeSelect.addEventListener("change",()=>{resetScores();setMessage(mode()==="computer"?"Your turn — choose a square":"Player 1's turn")});
newRound();
})();