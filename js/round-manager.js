import {rules} from './battle-engine.js';
export function award(score,outcome){const next=score.slice();if(outcome===1)next[0]++;if(outcome===-1)next[1]++;return {score:next,finished:next.includes(rules.roundsToWin)}}
