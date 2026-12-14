param([int]$Port=8080,[string]$Name='startup',[int]$Width=1440,[int]$Height=1100,[switch]$TouchSmoke,[switch]$Failures)
$Route=if($TouchSmoke){'index.html'}else{'tests/startup-audio-output.html'}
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
function Eval-JS([string]$js){$r=Send-CDP 'Runtime.evaluate' @{expression=$js;awaitPromise=$true;returnByValue=$true;userGesture=$true};if($r.result.exceptionDetails){throw ($r.result.exceptionDetails|ConvertTo-Json -Depth 5)};return $r.result.result.value}
$null=Eval-JS 'new Promise(r=>{const t=setInterval(()=>{if(document.querySelector(".startup-on") && document.querySelector(".startup-art img")?.style.visibility === "visible"){clearInterval(t);r(true)}},20)})'
$point=Eval-JS '(()=>{const r=document.querySelector(".startup-on").getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()'
$null=Send-CDP 'Input.dispatchMouseEvent' @{type='mousePressed';x=$point.x;y=$point.y;button='left';clickCount=1}
$null=Send-CDP 'Input.dispatchMouseEvent' @{type='mouseReleased';x=$point.x;y=$point.y;button='left';clickCount=1}
$null=Eval-JS 'new Promise(r=>{const t=setInterval(()=>{if(document.querySelector(".startup")?.dataset.state==="OPENING"){clearInterval(t);r(true)}},10)})'
$value=Eval-JS 'window.measure()'
$measurement=$value | ConvertFrom-Json
if($measurement.state -ne 'running' -or $measurement.muted -or $measurement.paused -or $measurement.outputPeak -lt .001){throw "OP audio output failed: $value"}
$value='PASS OP audio output: '+$value
$value | Set-Content -Encoding UTF8 (Join-Path $workspace "tests/$Name-result.txt")
Write-Output $value
$shot=Send-CDP 'Page.captureScreenshot' @{format='png';captureBeyondViewport=$false}
[IO.File]::WriteAllBytes((Join-Path $workspace "tests/$Name.png"),[Convert]::FromBase64String($shot.result.data))
$ws.Dispose()
$null=Invoke-RestMethod ('http://localhost:9229/json/close/'+$target.id)
