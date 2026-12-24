param([switch]$DryRun)
$ErrorActionPreference = 'Stop'
$site = 'https://koheihiura211141.github.io/ppcb_game/'
$temp = $null
$previousIndex = $env:GIT_INDEX_FILE

function Invoke-ProjectGit {
    & git @args
    if ($LASTEXITCODE -ne 0) { throw "git $($args[0]) に失敗しました。上のメッセージを確認してください。" }
}

Push-Location "$PSScriptRoot\.."
try {
    Write-Host '1/3  GitHub の main と gh-pages を確認しています...'
    if (!$DryRun) {
        Invoke-ProjectGit fetch --no-tags origin refs/heads/main:refs/remotes/origin/main refs/heads/gh-pages:refs/remotes/origin/gh-pages
    }
    $source = Invoke-ProjectGit rev-parse refs/remotes/origin/main
    $parent = Invoke-ProjectGit rev-parse refs/remotes/origin/gh-pages
    Write-Host "公開対象  origin/main  $source"
    if ((Invoke-ProjectGit rev-parse HEAD) -ne $source -or (Invoke-ProjectGit status --porcelain)) {
        Write-Host 'ローカルだけの変更は公開に含まれません。' -ForegroundColor Yellow
    }

    Write-Host '2/3  一時フォルダーで配布版を作成しています...'
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $temp = Join-Path ([IO.Path]::GetTempPath()) ("ppcb-pages-" + [guid]::NewGuid())
    $null = New-Item -ItemType Directory -Path $temp
    $build = Join-Path $temp 'build'
    $output = Join-Path $temp 'public'
    Invoke-ProjectGit -c core.autocrlf=false archive --format=zip "--output=$temp\source.zip" $source -- assets css data icons js index.html developer.html app.webmanifest scripts/worker-template.js
    [IO.Compression.ZipFile]::ExtractToDirectory("$temp\source.zip", $build)
    Copy-Item -LiteralPath "$PSScriptRoot\build-pwa.ps1" -Destination "$build\scripts"
    & "$build\scripts\build-pwa.ps1"
    [IO.Compression.ZipFile]::ExtractToDirectory("$build\ppcb-pwa.zip", $output)
    foreach ($file in 'index.html','js/main.js','css/game.css','data/battle-rules.json','sw.js') {
        if (!(Test-Path -LiteralPath "$output\$file" -PathType Leaf)) { throw "必要なファイルがありません  $file" }
    }
    $null = New-Item -ItemType File -Path "$output\.nojekyll"
    $version = Get-Content -LiteralPath "$output\sw.js" -Encoding UTF8 -First 1

    # An empty temporary index also drops files removed since the previous release.
    $env:GIT_INDEX_FILE = "$temp\index"
    Invoke-ProjectGit "--work-tree=$output" -c core.autocrlf=false add -f --all -- .
    $tree = Invoke-ProjectGit write-tree
    $env:GIT_INDEX_FILE = $previousIndex
    if ((Invoke-ProjectGit rev-parse "$parent^{tree}") -eq $tree) {
        Write-Host "配布内容に変更はありません。 $site"
        return
    }
    if ($DryRun) {
        Write-Host "テスト完了。送信はしていません。 $tree"
        return
    }

    Write-Host '3/3  gh-pages に送信しています...'
    $commit = Invoke-ProjectGit -c user.name=koheihiura211141 -c user.email=koheihiura211141@users.noreply.github.com commit-tree $tree -p $parent -m "Publish game from $source"
    Invoke-ProjectGit push origin "${commit}:refs/heads/gh-pages"
    Write-Host "送信完了。公開サイトへの反映を確認しています。 $site"
    for ($i = 0; $i -lt 18; $i++) {
        Start-Sleep -Seconds 5
        try {
            $response = Invoke-WebRequest -UseBasicParsing -TimeoutSec 8 -Uri "${site}sw.js?release=$commit-$i"
            $content = $response.Content
            if ($content -is [byte[]]) { $content = [Text.Encoding]::UTF8.GetString($content) }
            if ($content.StartsWith($version)) {
                Write-Host "公開を確認しました。 $site" -ForegroundColor Green
                return
            }
        } catch { Write-Verbose $_ }
    }
    Write-Warning "送信済みですが、反映は未確認です。しばらくしてからご確認ください。 $site"
    exit 2
} catch {
    Write-Host "エラー  $_" -ForegroundColor Red
    exit 1
} finally {
    $env:GIT_INDEX_FILE = $previousIndex
    if ($temp -and (Test-Path -LiteralPath $temp)) {
        Remove-Item -LiteralPath $temp -Recurse -Force -ErrorAction Continue
    }
    Pop-Location
}
