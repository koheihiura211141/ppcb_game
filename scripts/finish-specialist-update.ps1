$ErrorActionPreference='Stop'
. "$PSScriptRoot/import-specialist-update.ps1"
$root=(Get-Location).Path
$library='C:/Users/academia/.codex/generated_images/01a25e3c-856f-7241-963c-b88afb51b3bf'
$original=[Drawing.Bitmap]::FromFile("$library/exec-9a9b1053-5162-4e7b-804c-d94186170ff6.png")
$bounds=[SpecialistClean]::Clean($original);$scale=736/$bounds.Height
$dst=[Drawing.Bitmap]::new(1024,768);$g=[Drawing.Graphics]::FromImage($dst);$g.InterpolationMode='HighQualityBicubic'
$g.DrawImage($original,[Drawing.RectangleF]::new((512-($bounds.Left+$bounds.Width/2)*$scale),(772-$bounds.Bottom*$scale),($original.Width*$scale),($original.Height*$scale)))
$g.Dispose();$original.Dispose();$dst.Save((Join-Path $root 'assets/characters/specialist/update-v2/07_special.png'));$dst.Dispose()
$src=[Drawing.Bitmap]::FromFile("$library/exec-b97bfd22-a5c7-40fd-ac47-ad51e41db770.png")
for($i=0;$i -lt 3;$i++){
 $cel=$src.Clone([Drawing.Rectangle]::new(($i*724),0,724,724),[Drawing.Imaging.PixelFormat]::Format32bppArgb);$bounds=[SpecialistClean]::Clean($cel)
 if($i -eq 0){$scale=810/$bounds.Height;$left=512-($bounds.Left+$bounds.Width/2)*$scale;$top=32-$bounds.Top*$scale}
 $dst=[Drawing.Bitmap]::new(1024,768);$g=[Drawing.Graphics]::FromImage($dst);$g.InterpolationMode='HighQualityBicubic';$g.DrawImage($cel,[Drawing.RectangleF]::new($left,$top,($cel.Width*$scale),($cel.Height*$scale)));$g.Dispose();$cel.Dispose();$dst.Save((Join-Path $root "assets/characters/specialist/update-v2/clap-$($i+1).png"));$dst.Dispose()
}
$src.Dispose()
$manifestPath=Join-Path $root 'data/character-assets.json';$m=[IO.File]::ReadAllText($manifestPath)|ConvertFrom-Json;$c=$m.characters.specialist
for($i=0;$i -lt 12;$i++){$sheet=$c.sheets."pose$i";$sheet.image="assets/characters/specialist/update-v2/$($names[$i]).png";$sheet.PSObject.Properties.Remove('offsetY');$sheet.PSObject.Properties.Remove('offsetX')}
$c.poses.idle.sheet='pose0'
$c.clap | Add-Member -NotePropertyName fullFrames -NotePropertyValue $true -Force
$c.sheets.PSObject.Properties.Remove('clap')
for($i=1;$i -le 3;$i++){$c.sheets | Add-Member -NotePropertyName "clap$i" -NotePropertyValue ([pscustomobject]@{columns=1;rows=1;image="assets/characters/specialist/update-v2/clap-$i.png"}) -Force}
$c.clap.frames=@(1,1,2,2,3,1)|ForEach-Object {[pscustomobject]@{sheet="clap$_";cell=0}}
$c.poses.clap.sheet='clap3'
[IO.File]::WriteAllText($manifestPath,($m|ConvertTo-Json -Depth 35)+[Environment]::NewLine,[Text.UTF8Encoding]::new($false))
