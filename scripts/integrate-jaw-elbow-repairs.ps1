param([Parameter(Mandatory=$true)][string]$GeneratedDirectory)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
$root=(Resolve-Path "$PSScriptRoot/..").Path
function Export-Normalized($InputFile,$OutputFile,[int]$OffsetX=0,[int]$OffsetY=0) {
 $source=[Drawing.Bitmap]::FromFile($InputFile)
 $target=New-Object Drawing.Bitmap 1024,768
 $g=[Drawing.Graphics]::FromImage($target)
 $g.CompositingMode=[Drawing.Drawing2D.CompositingMode]::SourceCopy
 $g.InterpolationMode=[Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
 $g.DrawImage($source,[Drawing.Rectangle]::new($OffsetX,$OffsetY,1024,768))
 $g.Dispose();$source.Dispose()
 $target.Save($OutputFile,[Drawing.Imaging.ImageFormat]::Png);$target.Dispose()
}
# Keep complete edited cels: hard regional patches introduced visible contour seams.
foreach($n in @('01','02','03')) {
 $dx=0;$dy=0;if($n -eq '03'){$dx=12;$dy=2}
 Export-Normalized (Join-Path $GeneratedDirectory "glassesClap$n.png") (Join-Path $root "assets/characters/glasses/clap_$n-jaw-v2.png") $dx $dy
}
Export-Normalized (Join-Path $GeneratedDirectory 'bullyHeavy.png') (Join-Path $root 'assets/characters/bully/heavy-attack-repaired-v2.png')
