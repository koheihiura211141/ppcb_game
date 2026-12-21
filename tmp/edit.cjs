const fs=require("fs")
const file="data/character-assets.json"
let raw=fs.readFileSync(file,"utf8")
for(const [id,values] of Object.entries({sister:[2,2,9,10,10,10,10,13,15,5,5,5],sporty:[0,10,10,23,24,23,18,18,18,6,6,6]})){
 let i=raw.indexOf('"'+id+'":'),start=raw.indexOf('"poses":',raw.indexOf('"idle":',i)-100)
 let a=raw.indexOf('"idle":',i),b=raw.indexOf('"frames":',a),n=0
 let part=raw.slice(a,b).replace(/"cell":\s*\d+/g,m=>{const v=values[n++];return v && !(id==='sister'&&n<=2)?m+', "offsetY": '+Number((100*v/768).toFixed(6)):m})
 if(n!==12)throw Error(id+n)
 raw=raw.slice(0,a)+part+raw.slice(b)
}
raw=raw.replace('"assets/characters/sister/clap-v2.png"','$&, "offsetY": 0.260417')
JSON.parse(raw.replace(/^\uFEFF/,''))
fs.writeFileSync(file,raw)
