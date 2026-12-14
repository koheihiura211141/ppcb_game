param([int]$Port=8080,[string]$Name='startup',[int]$Width=1440,[int]$Height=1100,[switch]$TouchSmoke,[switch]$Failures,[string]$Preview='')
$Route='previews/menu-effects/render.html'
$ErrorActionPreference='Stop'
$chrome='C:\Program Files\Google\Chrome\Application\chrome.exe'
$workspace=(Resolve-Path "$PSScriptRoot\..").Path
$profile=Join-Path $workspace '.chrome-startup'
try {$null=Invoke-RestMethod http://localhost:9229/json/version} catch {
 Start-Process -FilePath $chrome -ArgumentList "--headless --disable-gpu --no-first-run --no-default-browser-check --remote-debugging-port=9229 --user-data-dir=$profile about:blank" -WindowStyle Hidden
 for($i=0;$i -lt 40;$i++){try{$null=Invoke-RestMethod http://localhost:9229/json/version;break}catch{Start-Sleep -Milliseconds 200}}
}
$target=Invoke-RestMethod -Method Put -Uri ('http://localhost:9229/json/new?'+[uri]::EscapeDataString("http://localhost:$Port/"+$Route))
$ws=New-Object System.Net.WebSockets.ClientWebSocket
$ws.ConnectAsync([Uri]$target.webSocketDebuggerUrl,[Threading.CancellationToken]::None).GetAwaiter().GetResult() | Out-Null
$script:messageId=0
function Send-CDP($method,$parameters){
 $script:messageId++;$requestId=$script:messageId
 $json=@{id=$requestId;method=$method;params=$parameters}|ConvertTo-Json -Depth 15 -Compress
 $bytes=[Text.Encoding]::UTF8.GetBytes($json)
 $ws.SendAsync([ArraySegment[byte]]::new($bytes),[Net.WebSockets.WebSocketMessageType]::Text,$true,[Threading.CancellationToken]::None).GetAwaiter().GetResult() | Out-Null
 while($true){$stream=New-Object IO.MemoryStream;do{$buffer=New-Object byte[] 65536;$received=$ws.ReceiveAsync([ArraySegment[byte]]::new($buffer),[Threading.CancellationToken]::None).GetAwaiter().GetResult();$stream.Write($buffer,0,$received.Count)}while(!$received.EndOfMessage)
 $response=[Text.Encoding]::UTF8.GetString($stream.ToArray())|ConvertFrom-Json
 if($response.id -eq $requestId){return $response}
 }
}
$null=Send-CDP 'Emulation.setDeviceMetricsOverride' @{width=1080;height=720;deviceScaleFactor=1;mobile=$false}
$r=Send-CDP 'Runtime.evaluate' @{expression='new Promise(r=>{const t=setInterval(()=>{if(window.ready){clearInterval(t);r(true)}},30)})';awaitPromise=$true;returnByValue=$true}
$meta=Send-CDP 'Runtime.evaluate' @{expression="JSON.stringify([...document.querySelectorAll('[data-menu]')].map(b=>{const r=b.getBoundingClientRect(),l=b.querySelector('.crayon-label').getBoundingClientRect(),m=b.querySelector('.magnet').getBoundingClientRect();return {key:b.dataset.menu,x:r.x,y:r.y,w:r.width,h:r.height,label:{x:l.x,y:l.y,w:l.width,h:l.height},magnet:{x:m.x,y:m.y,w:m.width,h:m.height}}}))";returnByValue=$true}
[IO.File]::WriteAllText((Join-Path $workspace 'previews/menu-effects/layout.json'),$meta.result.result.value)
foreach($key in @('guide','story','free','encyclopedia','settings')){
 if($key -ne 'guide'){$null=Send-CDP 'Runtime.evaluate' @{expression="document.querySelector('[data-menu=$key]').dispatchEvent(new PointerEvent('pointerover',{bubbles:true,pointerType:'mouse'}));new Promise(r=>setTimeout(r,320))";awaitPromise=$true;returnByValue=$true}}
 $shot=Send-CDP 'Page.captureScreenshot' @{format='png';captureBeyondViewport=$false}
 [IO.File]::WriteAllBytes((Join-Path $workspace "previews/menu-effects/$key.png"),[Convert]::FromBase64String($shot.result.data))
}
$types=Send-CDP 'Runtime.evaluate' @{expression="['video/mp4;codecs=avc1.42001E','video/webm;codecs=vp9','video/webm'].map(t=>[t,MediaRecorder.isTypeSupported(t)])";returnByValue=$true}
$types.result.result.value | ConvertTo-Json -Compress
$ws.Dispose()
$null=Invoke-RestMethod ('http://localhost:9229/json/close/'+$target.id)
