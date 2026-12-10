param([string]$Source='tmp/character-import/キャラクター差分図')
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
if(-not ('SpriteBounds' -as [type])) { Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @'
using System.Drawing;
public static class SpriteBounds {
 public static Rectangle Find(Bitmap b) {
  int l=b.Width,t=b.Height,r=0,d=0;
  for(int y=0;y<b.Height;y++)for(int x=0;x<b.Width;x++)if(b.GetPixel(x,y).A>32){l=System.Math.Min(l,x);t=System.Math.Min(t,y);r=System.Math.Max(r,x);d=System.Math.Max(d,y);}
  return Rectangle.FromLTRB(l,t,r+1,d+1);
 }
}
'@ }
function Export-Atlas($InputFile,$Columns,$Rows,$OutputFile,[switch]$Trim) {
 $src=[Drawing.Bitmap]::FromFile((Resolve-Path -LiteralPath $InputFile))
 if($Trim) { $crop=$src.Clone([SpriteBounds]::Find($src),[Drawing.Imaging.PixelFormat]::Format32bppArgb);$src.Dispose();$src=$crop }
 $dst=New-Object Drawing.Bitmap ($Columns*1024),($Rows*768)
 $g=[Drawing.Graphics]::FromImage($dst)
 $g.InterpolationMode=[Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
 for($i=0;$i -lt ($Columns*$Rows);$i++) {
  $x=$i%$Columns;$y=[math]::Floor($i/$Columns)
  $w=$src.Width/$Columns;$h=$src.Height/$Rows
  $scale=[math]::Min(960/$w,736/$h)
  $target=[Drawing.RectangleF]::new(($x*1024+(1024-$w*$scale)/2),($y*768+768-$h*$scale),($w*$scale),($h*$scale))
  $g.DrawImage($src,$target,[Drawing.RectangleF]::new(($x*$w),($y*$h),$w,$h),[Drawing.GraphicsUnit]::Pixel)
 }
 $g.Dispose();$dst.Save((Join-Path (Get-Location) $OutputFile),[Drawing.Imaging.ImageFormat]::Png);$dst.Dispose();$src.Dispose()
}
foreach($id in @('glasses','sporty','specialist','bully')) { $null=New-Item -ItemType Directory -Force "assets/characters/$id" }
Export-Atlas "$Source/ガード眼鏡/glasses_boy_hand_fixed.png" 4 3 'assets/characters/glasses/poses.png'
Export-Atlas "$Source/通常攻撃元気少女/元気少女.png" 3 4 'assets/characters/sporty/poses.png'
foreach($pair in @(@('glasses','ガード眼鏡/glasses_boy'),@('sporty','通常攻撃元気少女/soccer_boy'))) {
 for($i=1;$i -le 6;$i++) { $name='clap_{0:d2}.png' -f $i; Export-Atlas "$Source/$($pair[1])/$name" 1 1 "assets/characters/$($pair[0])/$name" }
}
Get-ChildItem -LiteralPath "$Source/必殺技少女/sprites" -Filter '*.png' | ForEach-Object { Export-Atlas $_.FullName 1 1 "assets/characters/specialist/$($_.Name)" -Trim }
