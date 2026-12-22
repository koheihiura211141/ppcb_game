export const $=id=>document.getElementById(id);
export function meters(value,max,type){
 if(type==='hp')return `<div class="meter hp" role="img" aria-label="HP ${value}/${max}"><span>HP</span><div class="heart-icons">${Array.from({length:max},(_,i)=>`<i class="heart ${i<max-value?'broken':'full'}" aria-hidden="true"></i>`).join('')}</div><small>${value}/${max}</small></div>`;
 return `<div class="meter ${type}"><span>CHG</span>${Array.from({length:max},(_,i)=>`<i class="${i<value?'on':''}"></i>`).join('')}<small>${value}/${max}</small></div>`;
}
export function fighter(label,hp,charge,wins,cpu=false,max=4){return `<div class="fighter ${cpu?'cpu':''}"><h3>${label}<span class="round-marks" aria-label="取得ラウンド ${wins}">${'●'.repeat(wins)+'○'.repeat(2-wins)}</span></h3>${meters(hp,max,'hp')}${meters(charge,5,'ch')}</div>`}