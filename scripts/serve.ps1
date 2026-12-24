param([int]$Port=8080, [switch]$OpenBrowser)
$root = (Resolve-Path "$PSScriptRoot\..").Path
$url = "http://127.0.0.1:$Port/"
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
$listener.Prefixes.Add($url)
try {
 try {
  $listener.Start()
 } catch {
  if (!$OpenBrowser) { throw }
  $sameGame = $false
  try {
   $page = Invoke-WebRequest -UseBasicParsing -Uri $url -TimeoutSec 3 -MaximumRedirection 0 -ErrorAction Stop
   $sameGame = $page.Content -ceq [IO.File]::ReadAllText("$root\index.html")
  } catch {}
  if (!$sameGame) {
   Write-Host "サーバーを起動できません。ポート $Port が他のアプリで使用中か確認してください。" -ForegroundColor Red
   throw
  }
  Start-Process -FilePath $url -ErrorAction Stop
  return
 }
 Write-Output $url
 if ($OpenBrowser) {
  Write-Host 'ゲームの起動中はこの画面を開いたままにしてください。閉じるとサーバーが停止します。'
  try { Start-Process -FilePath $url -ErrorAction Stop }
  catch { Write-Warning "ブラウザで $url を開いてください。" }
 }
 while ($listener.IsListening) {
 $context=$listener.GetContext()
 try {
  $relative=[Uri]::UnescapeDataString($context.Request.Url.AbsolutePath).TrimStart('/')
  if (!$relative) {$relative='index.html'}
  $file=[IO.Path]::GetFullPath((Join-Path $root $relative))
  if (!$file.StartsWith($root+[IO.Path]::DirectorySeparatorChar)) {throw 'Invalid path'}
  $bytes=[IO.File]::ReadAllBytes($file)
  $types=@{'.webmanifest'='application/manifest+json';'.html'='text/html; charset=utf-8';'.js'='text/javascript; charset=utf-8';'.json'='application/json';'.css'='text/css';'.webp'='image/webp';'.svg'='image/svg+xml';'.png'='image/png';'.mp4'='video/mp4';'.mp3'='audio/mpeg'}
  $context.Response.ContentType=$types[[IO.Path]::GetExtension($file)]
    $context.Response.Headers.Add('Accept-Ranges','bytes')
  $start=0L; $end=$bytes.LongLength-1
  $range=$context.Request.Headers['Range']
  if($range){
   if($range -notmatch '^bytes=(\d*)-(\d*)$' -or (!$Matches[1] -and !$Matches[2])){$context.Response.StatusCode=416;$context.Response.Headers.Add('Content-Range',"bytes */$($bytes.Length)");$context.Response.Close();continue}
   if(!$Matches[1]){$start=[Math]::Max(0,$bytes.LongLength-[long]$Matches[2])}else{$start=[long]$Matches[1];if($Matches[2]){$end=[Math]::Min($end,[long]$Matches[2])}}
   if($start -gt $end -or $start -ge $bytes.LongLength){$context.Response.StatusCode=416;$context.Response.Headers.Add('Content-Range',"bytes */$($bytes.Length)");$context.Response.Close();continue}
   $context.Response.StatusCode=206;$context.Response.Headers.Add('Content-Range',"bytes $start-$end/$($bytes.Length)")
  }
  $context.Response.ContentLength64=$end-$start+1
  if($context.Request.HttpMethod -ne 'HEAD'){$context.Response.OutputStream.Write($bytes,$start,$end-$start+1)}
 } catch {$context.Response.StatusCode=404}
 $context.Response.Close()
}} finally {$listener.Close()}
