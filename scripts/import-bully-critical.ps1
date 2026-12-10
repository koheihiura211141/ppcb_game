param([string]$Source='C:/Users/academia/.codex/generated_images/01a25e3c-856f-7241-963c-b88afb51b3bf/exec-7276c432-37cd-422c-833c-cd1626f7a9dc.png')
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @'
using System.Drawing;
public static class CriticalBounds {
 public static Rectangle Find(Bitmap b) {
  int l=b.Width,t=b.Height,r=0,d=0;
  for(int y=0;y<b.Height;y++)for(int x=0;x<b.Width;x++)if(b.GetPixel(x,y).A>128){l=System.Math.Min(l,x);t=System.Math.Min(t,y);r=System.Math.Max(r,x);d=System.Math.Max(d,y);}
  return Rectangle.FromLTRB(l,t,r+1,d+1);
 }
}
'@
$src=[Drawing.Bitmap]::FromFile($Source);$bounds=[CriticalBounds]::Find($src)
$scale=[math]::Min(936/$bounds.Width,736/$bounds.Height)
$dst=[Drawing.Bitmap]::new(1024,768);$g=[Drawing.Graphics]::FromImage($dst);$g.InterpolationMode='HighQualityBicubic'
$g.DrawImage($src,[Drawing.RectangleF]::new((512-($bounds.Left+$bounds.Width/2)*$scale),(768-$bounds.Bottom*$scale),($src.Width*$scale),($src.Height*$scale)))
$g.Dispose();$src.Dispose();$dst.Save((Join-Path (Get-Location) 'assets/characters/bully/damage-critical-repaired-v2.png'));$dst.Dispose()
$p=Join-Path (Get-Location) 'data/character-assets.json';$m=[IO.File]::ReadAllText($p)|ConvertFrom-Json;$c=$m.characters.bully
$c.sheets|Add-Member -NotePropertyName criticalRepaired -NotePropertyValue ([pscustomobject]@{columns=1;rows=1;image='assets/characters/bully/damage-critical-repaired-v2.png'}) -Force
$c.poses.'damage-critical'=[pscustomobject]@{sheet='criticalRepaired';cell=0}
[IO.File]::WriteAllText($p,($m|ConvertTo-Json -Depth 35)+[Environment]::NewLine,[Text.UTF8Encoding]::new($false))
