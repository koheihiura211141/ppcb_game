export const settingsKey='panpan-settings';
const initial={sound:true,volume:.4,speed:'normal',dialogueSpeed:'normal',history:true,motion:true};
let saved={};try{saved=JSON.parse(localStorage.getItem(settingsKey))||{}}catch{}
export const settings={...initial,...saved};
export function saveSettings(){try{localStorage.setItem(settingsKey,JSON.stringify(settings))}catch{};window.dispatchEvent(new Event('panpan-settings-change'))}
