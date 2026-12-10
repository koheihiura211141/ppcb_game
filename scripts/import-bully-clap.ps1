param([string]$Source='C:\Users\academia\Downloads\少年キャラの元気な拍手アニメーション.gif')
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
$gif=[Drawing.Image]::FromFile((Resolve-Path -LiteralPath $Source))
$dimension=[Drawing.Imaging.FrameDimension]::new($gif.FrameDimensionsList[0])
# One approach/contact/release per six 90 ms slots. Contact is slot 5,
# matching the original boy; repeating twice preserves 1080 ms total.
$indices=@(0,1,2,2,4,0)
$atlas=New-Object Drawing.Bitmap 3072,1536
$graphics=[Drawing.Graphics]::FromImage($atlas)
$graphics.InterpolationMode=[Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
for($i=0;$i -lt $indices.Count;$i++){
 $null=$gif.SelectActiveFrame($dimension,$indices[$i])
 # The source alpha is retained. One fixed camera across all frames keeps
 # the head centered and the waist aligned with the charge/guard artwork.
 $scale=1.9;$width=$gif.Width*$scale;$height=$gif.Height*$scale
 $target=[Drawing.RectangleF]::new(($i%3*1024+(1024-$width)/2),([math]::Floor($i/3)*768+768-$height),$width,$height)
 $graphics.DrawImage($gif,$target,[Drawing.RectangleF]::new(0,0,$gif.Width,$gif.Height),[Drawing.GraphicsUnit]::Pixel)
}
$graphics.Dispose();$gif.Dispose()
$atlas.Save((Join-Path (Get-Location) 'assets/characters/bully/clap-from-gif.png'),[Drawing.Imaging.ImageFormat]::Png)
$atlas.Dispose()
