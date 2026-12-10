$root = (Resolve-Path "$PSScriptRoot\..").Path
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add('http://localhost:8081/')
$listener.Start()
Write-Output 'http://localhost:8081'
try { while ($listener.IsListening) {
 $context=$listener.GetContext()
 try {
  $relative=[Uri]::UnescapeDataString($context.Request.Url.AbsolutePath).TrimStart('/')
  if (!$relative) {$relative='index.html'}
  $file=[IO.Path]::GetFullPath((Join-Path $root $relative))
  if (!$file.StartsWith($root+[IO.Path]::DirectorySeparatorChar)) {throw 'Invalid path'}
  $bytes=[IO.File]::ReadAllBytes($file)
  $types=@{'.html'='text/html; charset=utf-8';'.js'='text/javascript; charset=utf-8';'.json'='application/json';'.css'='text/css';'.webp'='image/webp';'.svg'='image/svg+xml';'.png'='image/png'}
  $context.Response.ContentType=$types[[IO.Path]::GetExtension($file)]
  $context.Response.OutputStream.Write($bytes,0,$bytes.Length)
 } catch {$context.Response.StatusCode=404}
 $context.Response.Close()
}} finally {$listener.Stop()}
