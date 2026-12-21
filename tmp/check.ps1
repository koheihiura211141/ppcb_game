Add-Type -AssemblyName System.Drawing
$m=(Get-Content data/character-assets.json -Raw -Encoding utf8|ConvertFrom-Json).characters
$o=[Drawing.Bitmap]::new(1440,1152)
$g=[Drawing.Graphics]::FromImage($o)
$g.Clear([Drawing.Color]::DarkSlateGray)
$j=0
foreach($p in $m.psobject.Properties){
$c=$p.Value;$i=0;$sums=@()
foreach($f in @($c.poses.psobject.Properties.Value)+$c.clap.frames){
$s=$c.sheets.($f.sheet)
$b=[Drawing.Bitmap]::new((Resolve-Path $s.image).Path)
$w=[int]($b.Width/$s.columns);$h=[int]($b.Height/$s.rows)
$x=$w*($f.cell%$s.columns);$y=$h*[math]::Floor($f.cell/$s.columns)
$d=$f.offsetY;if(!$d){$d=$s.offsetY}
$r=[Drawing.Rectangle]::new(($i%12*120),($j*144+[math]::Floor($i/12)*72),96,72)
$g.SetClip($r)
$r.Y+=[int]($d*.72)
$g.DrawImage($b,$r,$x,$y,$w,$h,2)
$g.ResetClip()
for($k=0;$k -lt 120;$k++){
$n=0
for($a=[int]($w*.25);$a -lt $w*.75;$a+=4){if($b.GetPixel(($x+$a),([math]::Min([double]($b.Height-1),($y+$h-1-$k)))).A -gt 160){$n++}}
if($n -gt $w*.025){break}
}
$sums+=[math]::Round($k-$h*$d/100,1)
$b.Dispose();$i++
}
"$($p.Name) $sums";$j++
}
$i=0;foreach($file in Get-ChildItem assets/selection/*.png){$b=[Drawing.Bitmap]::new($file.FullName);$g.DrawImage($b,($i*180),1010,160,140);$b.Dispose();$i++}
$g.Dispose();$o.Save("$pwd/tmp/audit.png")
