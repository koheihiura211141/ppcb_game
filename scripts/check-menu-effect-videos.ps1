param([int]$Port=8080,[string]$Name='startup',[int]$Width=1440,[int]$Height=1100,[switch]$TouchSmoke,[switch]$Failures,[string]$Preview='')
$Route='previews/menu-effects/index.html'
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
$null=Send-CDP 'Emulation.setDeviceMetricsOverride' @{width=1440;height=1300;deviceScaleFactor=1;mobile=$false}
$r=Send-CDP 'Runtime.evaluate' @{expression="Promise.all([...document.querySelectorAll('video')].map(async v=>{const file=v.getAttribute('src'),blob=await fetch(file).then(r=>r.blob());v.preload='auto';v.src=URL.createObjectURL(blob);await new Promise((r,j)=>{v.onloadeddata=r;v.onerror=j});await new Promise(r=>{v.onseeked=r;v.currentTime=1.5});v.pause();return {file,duration:v.duration,width:v.videoWidth,height:v.videoHeight,time:v.currentTime}}))";awaitPromise=$true;returnByValue=$true}
if($r.result.exceptionDetails){throw ($r.result.exceptionDetails|ConvertTo-Json -Depth 8)}
$result=$r.result.result.value
Write-Output ($result | ConvertTo-Json -Depth 6);foreach($v in $result){if($v.time -lt 1.49 -or $v.duration -lt 8.5 -or $v.width -ne 1080 -or $v.height -ne 792){throw 'Video metadata validation failed'}}
$result | ConvertTo-Json | Set-Content -Encoding UTF8 (Join-Path $workspace 'previews/menu-effects/validation.json')
$null=Send-CDP 'Runtime.evaluate' @{expression='new Promise(r=>setTimeout(r,700))';awaitPromise=$true;returnByValue=$true}
$shot=Send-CDP 'Page.captureScreenshot' @{format='png';captureBeyondViewport=$false}
[IO.File]::WriteAllBytes((Join-Path $workspace 'previews/menu-effects/comparison.png'),[Convert]::FromBase64String($shot.result.data))
Write-Output 'PASS all four MP4s decode, duration >=8.5s, 1080x792, seek preview'
$ws.Dispose()
$null=Invoke-RestMethod ('http://localhost:9229/json/close/'+$target.id)
