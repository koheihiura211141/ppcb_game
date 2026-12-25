param([string]$Route='tests/index.html',[string]$Name='check',[int]$Width=1440,[int]$Height=1100)
$ErrorActionPreference='Stop'
$chrome='C:\Program Files\Google\Chrome\Application\chrome.exe'
$workspace=(Resolve-Path "$PSScriptRoot\..").Path
$profile=Join-Path $workspace '.chrome-cdp'
try {$null=Invoke-RestMethod http://localhost:9229/json/version} catch {
 Start-Process -FilePath $chrome -ArgumentList "--headless --disable-gpu --no-first-run --no-default-browser-check --remote-debugging-port=9229 --user-data-dir=$profile about:blank" -WindowStyle Hidden
 for($i=0;$i -lt 40;$i++){try{$null=Invoke-RestMethod http://localhost:9229/json/version;break}catch{Start-Sleep -Milliseconds 200}}
}
$target=Invoke-RestMethod -Method Put -Uri ('http://localhost:9229/json/new?'+[uri]::EscapeDataString('http://localhost:8080/'+$Route))
$ws=New-Object System.Net.WebSockets.ClientWebSocket
$ws.ConnectAsync([Uri]$target.webSocketDebuggerUrl,[Threading.CancellationToken]::None).GetAwaiter().GetResult()
$script:messageId=0
function Send-CDP($method,$parameters){
 $script:messageId++;$requestId=$script:messageId
 $json=@{id=$requestId;method=$method;params=$parameters}|ConvertTo-Json -Depth 15 -Compress
 $bytes=[Text.Encoding]::UTF8.GetBytes($json)
 $ws.SendAsync([ArraySegment[byte]]::new($bytes),[Net.WebSockets.WebSocketMessageType]::Text,$true,[Threading.CancellationToken]::None).GetAwaiter().GetResult()
 while($true){$stream=New-Object IO.MemoryStream;do{$buffer=New-Object byte[] 65536;$received=$ws.ReceiveAsync([ArraySegment[byte]]::new($buffer),[Threading.CancellationToken]::None).GetAwaiter().GetResult();$stream.Write($buffer,0,$received.Count)}while(!$received.EndOfMessage)
 $response=[Text.Encoding]::UTF8.GetString($stream.ToArray())|ConvertFrom-Json
 if($response.id -eq $requestId){return $response}
 }
}
$null=Send-CDP 'Emulation.setDeviceMetricsOverride' @{width=$Width;height=$Height;deviceScaleFactor=1;mobile=$false}
$null=Send-CDP 'Page.bringToFront' @{} 
Start-Sleep -Milliseconds 1000
$expression=@"
(async()=>{const m=await import('./js/loading.js');m.beginLoading();await new Promise(r=>setTimeout(r,330));return JSON.stringify([...document.querySelectorAll('#game-loading .indicator,#game-loading img,#game-loading span')].map(el=>{const r=el.getBoundingClientRect();return [r.x,r.y,r.right,r.bottom]}))})()
"@
$result=Send-CDP 'Runtime.evaluate' @{expression=$expression;awaitPromise=$true;returnByValue=$true}
$value=$result.result.result.value
$value | Set-Content -Encoding UTF8 (Join-Path $workspace "tmp/$Name-result.txt")
Write-Output $value
$shot=Send-CDP 'Page.captureScreenshot' @{format='png';captureBeyondViewport=$false}
[IO.File]::WriteAllBytes((Join-Path $workspace "tmp/$Name.png"),[Convert]::FromBase64String($shot.result.data))
$ws.Dispose()
$null=Invoke-RestMethod ('http://localhost:9229/json/close/'+$target.id)


