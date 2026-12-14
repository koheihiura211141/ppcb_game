param([int]$Port=8080,[string]$Name='startup',[int]$Width=1440,[int]$Height=1100,[switch]$TouchSmoke,[switch]$Failures)
$Route=if($TouchSmoke){'index.html'}else{'tests/startup.html'}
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
$null=Send-CDP 'Emulation.setDeviceMetricsOverride' @{width=$Width;height=$Height;deviceScaleFactor=1;mobile=[bool]$TouchSmoke}
$null=Send-CDP 'Emulation.setTouchEmulationEnabled' @{enabled=[bool]$TouchSmoke}
$null=Send-CDP 'Page.bringToFront' @{} 
if($TouchSmoke){
 function Eval-JS([string]$js){$r=Send-CDP 'Runtime.evaluate' @{expression=$js;awaitPromise=$true;returnByValue=$true;userGesture=$true};if($r.result.exceptionDetails){throw ($r.result.exceptionDetails|ConvertTo-Json -Depth 5)};return $r.result.result.value}
 function Wait-JS([string]$condition){$r=Eval-JS "new Promise(resolve=>{let n=0;const t=setInterval(()=>{if($condition){clearInterval(t);resolve(true)}else if(n++>2000){clearInterval(t);resolve(false)}},10)})";if(!$r){throw "Timeout: $condition"}}
 function Tap([string]$selector){Write-Output "Tap $selector";$null=Eval-JS "document.querySelector('$selector')?.scrollIntoView({block:'center'})";$point=Eval-JS "(()=>{const r=document.querySelector('$selector').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()";$null=Send-CDP 'Input.dispatchTouchEvent' @{type='touchStart';touchPoints=@(@{x=$point.x;y=$point.y;id=1})};$null=Send-CDP 'Input.dispatchTouchEvent' @{type='touchEnd';touchPoints=@()}}
 Wait-JS "document.querySelector('.startup-off') && document.querySelector('.startup-art img')?.style.visibility === 'visible'"
 Tap '.startup-off';Wait-JS "document.querySelector('.startup')?.dataset.state==='DISCLAIMER'"
 Tap '.startup';Wait-JS "document.querySelector('.startup')?.dataset.state==='OPENING'"
 Tap '.startup';Wait-JS "document.querySelector('.startup')?.dataset.state==='TITLE'"
 $null=Send-CDP 'Emulation.setDeviceMetricsOverride' @{width=844;height=390;deviceScaleFactor=1;mobile=$true}
 $aligned=Eval-JS "(()=>{const a=document.querySelector('.startup-art').getBoundingClientRect(),b=document.querySelector('.startup-start').getBoundingClientRect();return Math.abs((b.left-a.left)/a.width-.317)<.002})()";if(!$aligned){throw 'Landscape hitbox misaligned'}
 Tap '.startup-start';Wait-JS "document.querySelector('#app').dataset.phase==='menu'"
 $ok=Eval-JS "(()=>{document.querySelector('#settings-open').click();return !document.querySelector('#sound').checked})()";if(!$ok){throw 'Sound option mismatch'}
 $null=Eval-JS "document.querySelector('#settings').close()"
 $null=Eval-JS "new Promise(r=>setTimeout(r,10300))"
 $ok=Eval-JS "document.querySelector('.menu-speech').textContent==='ぜんいんたおそー'";if(!$ok){throw 'Touch introduction failed'}
 Tap '[data-menu=story]';Wait-JS "document.querySelector('#app').dataset.phase==='story'"
 $ok=Eval-JS "document.querySelector('[data-nav=normal]')&&document.querySelector('[data-nav=roguelite]')";if(!$ok){throw 'Story modes missing'}
 Tap '[data-nav=normal]';Wait-JS "document.querySelector('#app').dataset.phase==='story-mode'"
 Tap '[data-nav=story]';Tap '[data-nav=menu]';Wait-JS "document.querySelector('.menu-speech')?.textContent==='今日はなにして遊ぶ？'"
 Tap '[data-menu=free]';Wait-JS "document.querySelector('#app').dataset.phase==='select'"
 Tap '[data-nav=menu]';Tap '[data-menu=tutorial]';Wait-JS "document.querySelector('#app').dataset.phase==='help'"
 Tap '[data-nav=menu]';Tap '[data-menu=encyclopedia]';Wait-JS "document.querySelector('#app').dataset.phase==='encyclopedia'"
 Tap '[data-nav=menu]';Tap '[data-menu=settings]';Wait-JS "document.querySelector('#settings').open"
 $ok=Eval-JS "document.documentElement.scrollWidth<=innerWidth";if(!$ok){throw 'Overflow'}
 $value='PASS touch introduction, all destinations, mode selection, return reset, settings fallback, sound OFF, startup; touch OFF hitbox, disclaimer/opening skip, landscape resize, title to menu, sound option integration'
}else{
 $expression=if($Failures){"import('/tests/startup-failures.js').then(m=>m.runFailures())"}else{'(async()=>{for(let i=0;i<200&&!window.run;i++)await new Promise(r=>setTimeout(r,25));return window.run();})()'}
 $result=Send-CDP 'Runtime.evaluate' @{expression=$expression;awaitPromise=$true;userGesture=$true;returnByValue=$true}
 if($result.result.exceptionDetails){throw ($result.result.exceptionDetails|ConvertTo-Json -Depth 5)}
 $value=$result.result.result.value
}
$value | Set-Content -Encoding UTF8 (Join-Path $workspace "tests/$Name-result.txt")
Write-Output $value
$shot=Send-CDP 'Page.captureScreenshot' @{format='png';captureBeyondViewport=$false}
[IO.File]::WriteAllBytes((Join-Path $workspace "tests/$Name.png"),[Convert]::FromBase64String($shot.result.data))
$ws.Dispose()
$null=Invoke-RestMethod ('http://localhost:9229/json/close/'+$target.id)
if(!$value.StartsWith('PASS')){throw $value}