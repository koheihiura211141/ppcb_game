$ErrorActionPreference='Continue'
$js=[IO.File]::ReadAllText("$pwd/js/animation.js")
$js=$js.Substring($js.IndexOf('async function prepareCutout'),$js.IndexOf('export function prepareSprites')-$js.IndexOf('async function prepareCutout'))
$m=[IO.File]::ReadAllText("$pwd/data/character-assets.json")
$urls=@{}
foreach($s in ($m|ConvertFrom-Json).characters.sister.sheets.psobject.Properties.Value){$urls[$s.image]='data:image/png;base64,'+[Convert]::ToBase64String([IO.File]::ReadAllBytes("$pwd/"+$s.image))}
$html=@"

<body style="margin:0;background:#326066"><script>
const urls=$(ConvertTo-Json $urls -Compress);const enhancedSheets=new WeakMap(),manifest=$m;
$js
(async()=>{
cacheSheet=(sheet,canvas)=>enhancedSheets.set(sheet,canvas);let c=manifest.characters.sister;
for(let sheet of Object.values(c.sheets)){
 let img=new Image();img.src=urls[sheet.image];await new Promise(r=>img.onload=r);await prepareCutout(sheet,img)
}
for(let f of Object.values(c.poses)){
 let s=c.sheets[f.sheet],cv=document.createElement('canvas');cv.width=320;cv.height=240;cv.style.verticalAlign='top';
 cv.getContext('2d').drawImage(enhancedSheets.get(s),f.cell%3*768,Math.floor(f.cell/3)*576,768,576,0,(f.offsetY||s.offsetY)*2.4,320,240);
 document.body.append(cv)
}
document.title='passed'
})().catch(e=>document.body.innerText=e.stack)
</script>
"@
[IO.File]::WriteAllText("$pwd/tmp/check.html",$html)
& 'C:/Program Files/Google/Chrome/Application/chrome.exe' --headless --disable-gpu --no-first-run "--user-data-dir=$pwd/tmp/edge-test" --window-size=980,980 --virtual-time-budget=60000 "--screenshot=$pwd/tmp/test.png" "file:///C:/project/ppcb_game/tmp/check.html" 2>&1 | Select-Object -Last 3
