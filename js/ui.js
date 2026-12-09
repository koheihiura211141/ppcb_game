export const $=id=>document.getElementById(id);
export function meters(value,max,type){return `<div class="meter ${type}"><span>${type==='hp'?'HP':'CHG'}</span>${Array.from({length:max},(_,i)=>`<i class="${i<value?'on':''}"></i>`).join('')}<small>${value}/${max}</small></div>`}
export function fighter(label,hp,charge,wins,cpu=false){return `<div class="fighter ${cpu?'cpu':''}"><h3>${label}　${'●'.repeat(wins)+'○'.repeat(2-wins)}</h3>${meters(hp,4,'hp')}${meters(charge,5,'ch')}</div>`}
