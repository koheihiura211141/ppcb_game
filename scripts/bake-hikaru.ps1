# Run scripts/serve.ps1 on port 8080 first. Supply the original girl_clap_stable.mp4.
param([Parameter(Mandatory=$true)][string]$Source)
$ErrorActionPreference='Stop'
$root=Split-Path $PSScriptRoot
$inputBytes=[IO.File]::ReadAllBytes((Resolve-Path -LiteralPath $Source))
$page=[IO.File]::ReadAllText("$PSScriptRoot/bake-hikaru.html").Replace('VIDEO_BYTES',[Convert]::ToBase64String($inputBytes))
$file="$root/tmp/clap-process.html"
[IO.File]::WriteAllText($file,$page)
$Route="tmp/clap-process.html";$chrome="$env:ProgramFiles\Google\Chrome\Application\chrome.exe";$workspace=$root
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
try{
 for($attempt=0;$attempt -lt 40;$attempt++){
  Start-Sleep -Milliseconds 250
  $ready=Send-CDP 'Runtime.evaluate' @{expression="!!document.querySelector('pre')";returnByValue=$true}
  if($ready.result.result.value){break}
 }
 $r=Send-CDP 'Runtime.evaluate' @{expression="document.querySelector('p')?.innerText||document.body.innerText.slice(0,150)";returnByValue=$true}
 $r.result.result.value
 $r=Send-CDP 'Runtime.evaluate' @{expression="document.querySelector('pre').innerText";returnByValue=$true}
 if(!$r.result.result.value){throw 'No output'}
 [IO.File]::WriteAllBytes("$root/assets/characters/sporty/update-v2/clap-v5.png",[Convert]::FromBase64String($r.result.result.value))
}finally{
 $ws.Dispose()
 $null=Invoke-RestMethod ('http://localhost:9229/json/close/'+$target.id)
}
