param([string]$Generated)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
$source=[Drawing.Bitmap]::FromFile((Join-Path (Get-Location) 'assets/characters/specialist/07_special.png'))
$edit=[Drawing.Bitmap]::FromFile((Resolve-Path -LiteralPath $Generated))
$scaled=New-Object Drawing.Bitmap $source.Width,$source.Height
$g=[Drawing.Graphics]::FromImage($scaled)
$g.InterpolationMode=[Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$g.DrawImage($edit,[Drawing.Rectangle]::new(0,0,$source.Width,$source.Height));$g.Dispose()
$result=$source.Clone([Drawing.Rectangle]::new(0,0,$source.Width,$source.Height),[Drawing.Imaging.PixelFormat]::Format32bppArgb)
# Only the open hand is eligible for replacement. The character, wrist,
# other hand, clothing and all surrounding pixels remain the original bytes.
$path=New-Object Drawing.Drawing2D.GraphicsPath
$points=[Drawing.Point[]]@([Drawing.Point]::new(130,360),[Drawing.Point]::new(244,350),[Drawing.Point]::new(248,285),[Drawing.Point]::new(281,285),[Drawing.Point]::new(303,365),[Drawing.Point]::new(327,444),[Drawing.Point]::new(290,470),[Drawing.Point]::new(250,472),[Drawing.Point]::new(200,512),[Drawing.Point]::new(130,470))
$path.AddPolygon($points)
$changed=0;$outside=0
for($y=0;$y -lt $source.Height;$y++){for($x=0;$x -lt $source.Width;$x++){
 if($path.IsVisible($x,$y)){
  $pixel=$scaled.GetPixel($x,$y)
  if($pixel.R -gt 230 -and $pixel.G -gt 230 -and $pixel.B -gt 230 -and $source.GetPixel($x,$y).A -lt 32){$pixel=[Drawing.Color]::Transparent}
  $result.SetPixel($x,$y,$pixel)
 }
 if($source.GetPixel($x,$y).ToArgb() -ne $result.GetPixel($x,$y).ToArgb()){$changed++;if(-not $path.IsVisible($x,$y)){$outside++}}
}}
$result.Save((Join-Path (Get-Location) 'previews/specialist-special-five-fingers-review.png'),[Drawing.Imaging.ImageFormat]::Png)
"Changed pixels: $changed; outside hand: $outside; original game asset unchanged"
$source.Dispose();$edit.Dispose();$scaled.Dispose();$result.Dispose();$path.Dispose()
