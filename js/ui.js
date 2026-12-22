export const $=id=>document.getElementById(id);
export function meters(value,max,type){
 if(type==='hp')return `<div class="meter hp" role="img" aria-label="HP ${value}/${max}"><span>HP</span><div class="heart-icons">${Array.from({length:max},(_,i)=>`<i class="heart ${i<max-value?'broken':'full'}" aria-hidden="true"></i>`).join('')}</div><small>${value}/${max}</small></div>`;
 if(value>5)return `<div class="meter ch"><span>CHG</span><i class="on"></i><strong>×${value}</strong><small>${value}/${max}</small></div>`
 return `<div class="meter ${type}"><span>CHG</span>${Array.from({length:Math.min(max,5)},(_,i)=>`<i class="${i<value?'on':''}"></i>`).join('')}<small>${value}/${max}</small></div>`;
}
export function fighter(label,hp,charge,wins,cpu=false,max=4,chargeMax=5){return `<div class="fighter ${cpu?'cpu':''}"><h3>${label}<span class="round-marks" aria-label="取得ラウンド ${wins}">${'●'.repeat(wins)+'○'.repeat(2-wins)}</span></h3>${meters(hp,max,'hp')}${meters(charge,chargeMax,'ch')}</div>`}