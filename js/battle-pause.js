// Retain the remaining duration of each battle animation while the book is open.
let paused=false;
const pending=new Set(),resumers=new Set();
export function setBattlePaused(value){
 if(paused===value)return;
 paused=value;
 for(const task of pending)value?task.stop():task.start();
 if(!value){for(const resume of resumers)resume();resumers.clear()}
}
export function whenBattleResumed(){return paused?new Promise(resolve=>resumers.add(resolve)):Promise.resolve()}
export function battleDelay(ms){return new Promise(resolve=>{
 let remaining=ms,started,timer;
 const task={start(){started=performance.now();timer=setTimeout(()=>{pending.delete(task);resolve()},remaining)},stop(){clearTimeout(timer);remaining=Math.max(0,remaining-(performance.now()-started))}};
 pending.add(task);if(!paused)task.start();
})}
