param([Parameter(Mandatory=$true)][string]$GeneratedDirectory)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
$root=(Resolve-Path "$PSScriptRoot/..").Path
function Read-Normalized($Path) {
 $source=[Drawing.Bitmap]::FromFile($Path)
 $target=New-Object Drawing.Bitmap 1024,768
 $g=[Drawing.Graphics]::FromImage($target)
 $g.CompositingMode=[Drawing.Drawing2D.CompositingMode]::SourceCopy
 $g.InterpolationMode=[Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
 $g.DrawImage($source,[Drawing.Rectangle]::new(0,0,1024,768))
 $g.Dispose();$source.Dispose();return ,$target
}
function Copy-Region($Destination,$Source,$Rectangle) {
 $g=[Drawing.Graphics]::FromImage($Destination)
 $g.CompositingMode=[Drawing.Drawing2D.CompositingMode]::SourceCopy
 $g.DrawImage($Source,$Rectangle,$Rectangle,[Drawing.GraphicsUnit]::Pixel)
 $g.Dispose()
}
function Copy-Polygon($Destination,$Source,$Coordinates) {
 $g=[Drawing.Graphics]::FromImage($Destination)
 $g.CompositingMode=[Drawing.Drawing2D.CompositingMode]::SourceCopy
 $path=New-Object Drawing.Drawing2D.GraphicsPath
 $points=for($i=0;$i -lt $Coordinates.Count;$i+=2){[Drawing.Point]::new($Coordinates[$i],$Coordinates[$i+1])}
 $path.AddPolygon([Drawing.Point[]]$points);$g.SetClip($path)
 $g.DrawImageUnscaled($Source,0,0);$path.Dispose();$g.Dispose()
}
$atlas=[Drawing.Bitmap]::FromFile((Join-Path $root 'assets/characters/glasses/poses.png'))
$critical=$atlas.Clone([Drawing.Rectangle]::new(3072,1536,1024,768),[Drawing.Imaging.PixelFormat]::Format32bppArgb)
$repair=Read-Normalized (Join-Path $GeneratedDirectory 'critical.png')
# Keep the original head, torso and viewer-right hand. Only complete the cut arm.
Copy-Region $critical $repair ([Drawing.Rectangle]::new(0,370,320,180))
$repair.Dispose()
$defeat=$atlas.Clone([Drawing.Rectangle]::new(0,1536,1024,768),[Drawing.Imaging.PixelFormat]::Format32bppArgb)
$repair=Read-Normalized (Join-Path $GeneratedDirectory 'defeat.png')
# All main-character pixels and the blue depression lines lie left of x=755.
Copy-Region $defeat $repair ([Drawing.Rectangle]::new(755,0,269,768))
$repair.Dispose()
$g=[Drawing.Graphics]::FromImage($atlas)
$g.CompositingMode=[Drawing.Drawing2D.CompositingMode]::SourceCopy
$g.DrawImageUnscaled($critical,3072,1536);$g.DrawImageUnscaled($defeat,0,1536)
$g.Dispose();$critical.Dispose();$defeat.Dispose()
$atlas.Save((Join-Path $root 'assets/characters/glasses/poses-repaired-v2.png'),[Drawing.Imaging.ImageFormat]::Png)
$atlas.Dispose()
foreach($n in @('01','02','03')) {
 $frame=[Drawing.Bitmap]::FromFile((Join-Path $root "assets/characters/sporty/clap_$n.png"))
 $repair=Read-Normalized (Join-Path $GeneratedDirectory "clap$n.png")
 # Restrict edits to the hands; the face, hair, body and registration stay original.
 switch($n) {
  '01' {
   Copy-Polygon $frame $repair @(417,433,462,433,472,460,478,511,489,552,479,583,438,579,418,534)
   Copy-Polygon $frame $repair @(562,433,608,433,609,530,593,584,549,583,536,551,544,499,551,464)
  }
  '02' {Copy-Region $frame $repair ([Drawing.Rectangle]::new(451,434,115,177))}
  '03' {
   Copy-Polygon $frame $repair @(451,433,489,433,500,473,507,519,515,560,502,598,466,598,438,575,437,502)
   Copy-Polygon $frame $repair @(540,433,578,433,595,483,598,553,581,599,545,598,524,576,526,539,533,477)
  }
 }
 $frame.Save((Join-Path $root "assets/characters/sporty/clap_$n-lines-v2.png"),[Drawing.Imaging.ImageFormat]::Png)
 $frame.Dispose();$repair.Dispose()
}
