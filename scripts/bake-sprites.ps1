$ErrorActionPreference='Stop'
$root=Split-Path $PSScriptRoot
$url=([uri]"$PSScriptRoot\bake-sprites.html").AbsoluteUri
$profile=Join-Path $root '.chrome-bake'
$html=(& "$env:ProgramFiles\Google\Chrome\Application\chrome.exe" --headless --disable-gpu --no-first-run --allow-file-access-from-files "--user-data-dir=$profile" --virtual-time-budget=10000 --dump-dom $url | Out-String)
$items=[regex]::Matches($html,'<pre>([a-z0-9/-]+) ([A-Za-z0-9+/=]+)</pre>')
if($items.Count -ne 4){throw "Expected four images, got $($items.Count)"}
foreach($item in $items){
 $name=$item.Groups[1].Value
 [IO.File]::WriteAllBytes("$root/assets/characters/$name-ready.png",[Convert]::FromBase64String($item.Groups[2].Value))
}
