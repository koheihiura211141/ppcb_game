$ErrorActionPreference='Stop'
Push-Location "$PSScriptRoot\.."
try {
  $root = (Get-Location).Path
  $files = @((Get-ChildItem assets,css,data,icons,js -Recurse -File); (Get-Item index.html,developer.html,app.webmanifest)) |
    Where-Object Extension -NotIn '.md','.gitkeep' |
    ForEach-Object { $_.FullName.Substring($root.Length+1).Replace('\','/') } |
    Where-Object { $_ -notin 'assets/characters/glasses/poses.png','assets/characters/sporty/poses.png','assets/characters/sister/clap.png' } |
    Sort-Object
  $hashes = foreach ($file in $files) { $file + (Get-FileHash -LiteralPath $file).Hash }
  $sha = [Security.Cryptography.SHA256]::Create()
  $version = [BitConverter]::ToString($sha.ComputeHash([Text.Encoding]::UTF8.GetBytes(($hashes -join '|')))).Replace('-','')
  $source = "const version = '$version', files = " + (ConvertTo-Json -InputObject $files -Compress) + "; `n" + [IO.File]::ReadAllText("$PSScriptRoot\worker-template.js")
  [IO.File]::WriteAllText("$root\sw.js",$source,[Text.UTF8Encoding]::new($false))
  Add-Type -AssemblyName System.IO.Compression,System.IO.Compression.FileSystem
  $zipPath = "$root\ppcb-pwa.zip"
  $stream = [IO.File]::Create($zipPath)
  try {
    $zip = [IO.Compression.ZipArchive]::new($stream,[IO.Compression.ZipArchiveMode]::Create)
    foreach ($file in ($files + 'sw.js')) {
      $null = [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,"$root\$file",$file,[IO.Compression.CompressionLevel]::Fastest)
    }
  } finally { if ($zip) {$zip.Dispose()}; $stream.Dispose() }
  Write-Output "$zipPath ($($files.Count) files plus sw.js)"
} finally { Pop-Location }
