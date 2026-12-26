param([switch]$Light, [switch]$StandaloneTest)
$ErrorActionPreference='Stop'
function Invoke-BuildTool($exe) {
  & $exe @args
  if ($LASTEXITCODE) {throw "$exe failed ($LASTEXITCODE)"}
}
Push-Location "$PSScriptRoot\.."
try {
  $root=$pwd.Path
  $tools="$root\.apk-tools"
  $bt="$tools\android-15"
  $api="$tools\android-35\android.jar"
  $work="$tools\build"
  $source=$root
  $apk="$root\PanPanChargeBattle.apk"
  if ($Light) {
    $source="$tools\light"
    $work="$tools\build-light"
    $apk="$root\PanPanChargeBattle-light.apk"
  }
  New-Item -ItemType Directory -Force "$work\res\drawable-nodpi","$work\classes","$work\dex" | Out-Null
  Copy-Item icons/512.png "$work\res\drawable-nodpi\icon.png"
  Invoke-BuildTool javac --release 8 -classpath $api -d "$work\classes" android/MainActivity.java
  $classes=(Get-ChildItem "$work\classes" -Recurse -Filter *.class).FullName
  Invoke-BuildTool java -cp "$bt\lib\d8.jar" com.android.tools.r8.D8 --min-api 26 --lib $api --output "$work\dex" @classes
  Invoke-BuildTool "$bt\aapt2.exe" compile --dir "$work\res" -o "$work\res.zip"
  $stage="$work\assets"
  New-Item -ItemType Directory -Force $stage | Out-Null
  $files=((Get-Content "$source\sw.js" -First 1 -Encoding UTF8) -replace '^.*files = ','').TrimEnd(';',' ') | ConvertFrom-Json
  foreach ($file in $files) {
    $dest=Join-Path $stage $file
    [IO.Directory]::CreateDirectory([IO.Path]::GetDirectoryName($dest)) | Out-Null
    [IO.File]::Copy("$source\$file",$dest,$true)
  }
  $html=[IO.File]::ReadAllText("$stage\index.html").Replace('<script defer src="js/install.js"></script>','') -replace '(?s)<details .*?</details>',''
  [IO.File]::WriteAllText("$stage\index.html",$html,[Text.UTF8Encoding]::new($false))
  $manifest='android/AndroidManifest.xml'
  if ($StandaloneTest) {
    $apk=$apk.Replace('.apk','-test.apk')
    $xml=[IO.File]::ReadAllText("$root\$manifest").Replace('package="jp.ppcb.game"','package="jp.ppcb.game.test"').Replace('".MainActivity"','"jp.ppcb.game.MainActivity"').Replace('" android:icon=', ' (Test)" android:icon=')
    $manifest="$work\AndroidManifest.xml"
    [IO.File]::WriteAllText($manifest,$xml,[Text.UTF8Encoding]::new($false))
  }
  Invoke-BuildTool "$bt\aapt2.exe" link -I $api --manifest $manifest -o "$work\base.apk" "$work\res.zip"
  # Only package files in the current manifest, even when the staging directory contains old sprites.
  $entries=foreach($file in $files){'-C "'+$work.Replace('\','/')+'" "assets/'+$file+'"'}
  [IO.File]::WriteAllLines("$work\entries.txt",$entries,[Text.UTF8Encoding]::new($false))
  Invoke-BuildTool jar uf "$work\base.apk" -C "$work\dex" classes.dex "@$work\entries.txt"
  Invoke-BuildTool "$bt\zipalign.exe" -f 4 "$work\base.apk" "$work\aligned.apk"
  $key="$tools\private-test.jks"
  $pass="$tools\signing.txt"
  if (!(Test-Path $key)) {
    [IO.File]::WriteAllText($pass,([guid]::NewGuid().ToString('N')))
    Invoke-BuildTool keytool -genkeypair -keystore $key "-storepass:file" $pass "-keypass:file" $pass -alias ppcb -keyalg RSA -keysize 3072 -validity 10000 -dname CN=PPCB
  }
  Invoke-BuildTool java -jar "$bt\lib\apksigner.jar" sign --ks $key --ks-pass "file:$pass" --v4-signing-enabled false --out $apk "$work\aligned.apk"
  Invoke-BuildTool java -jar "$bt\lib\apksigner.jar" verify --verbose $apk
  Invoke-BuildTool "$bt\zipalign.exe" -c 4 $apk
  Add-Type -AssemblyName System.IO.Compression.FileSystem
  $zip=[IO.Compression.ZipFile]::OpenRead($apk)
  try {
    foreach ($file in $files) {
      $entry=$zip.GetEntry("assets/$file")
      if (!$entry -or $entry.Length -ne (Get-Item "$stage\$file").Length) {throw "Invalid asset $file"}
    }
    Write-Output "Verified $($files.Count) assets."
    $zip.GetEntry('resources.arsc') | Select-Object Length,CompressedLength
  } finally {$zip.Dispose()}
  Get-Item $apk | Select-Object FullName,Length
} finally {Pop-Location}
