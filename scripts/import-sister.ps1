param([string]$Source='C:\Users\academia\Downloads\PPCB素材用フォルダ-20261214T010219Z-1-001\PPCB素材用フォルダ')
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @"
using System; using System.Drawing; using System.Collections.Generic;
public static class SisterCutout {
 public static Bitmap Clean(Bitmap src,bool light) {
  var b=new Bitmap(src.Width,src.Height,System.Drawing.Imaging.PixelFormat.Format32bppArgb);
  using(var g=Graphics.FromImage(b))g.DrawImageUnscaled(src,0,0);
  int w=b.Width,h=b.Height;var seen=new bool[w*h];var q=new Queue<int>();
  for(int x=0;x<w;x++){q.Enqueue(x);q.Enqueue((h-1)*w+x);}for(int y=0;y<h;y++){q.Enqueue(y*w);q.Enqueue(y*w+w-1);}
  while(q.Count>0){int p=q.Dequeue();if(seen[p])continue;seen[p]=true;int x=p%w,y=p/w;var c=b.GetPixel(x,y);
   bool bg=light? Math.Min(c.R,Math.Min(c.G,c.B))>175 && Math.Max(c.R,Math.Max(c.G,c.B))-Math.Min(c.R,Math.Min(c.G,c.B))<24 : Math.Max(c.R,Math.Max(c.G,c.B))<20;
   if(!bg && c.A>0)continue;b.SetPixel(x,y,Color.Transparent);
   if(x>0)q.Enqueue(p-1);if(x+1<w)q.Enqueue(p+1);if(y>0)q.Enqueue(p-w);if(y+1<h)q.Enqueue(p+w);
  }
  if(light){
   // GIF edges contain an opaque pale outline, beyond the checkerboard.
   // Remove two source pixels and feather the next pixel before resampling.
   // Use an immutable alpha mask so every frame receives the same treatment.
   var alpha=new bool[w*h];
   for(int y=0;y<h;y++)for(int x=0;x<w;x++)alpha[y*w+x]=b.GetPixel(x,y).A>0;
   for(int y=0;y<h;y++)for(int x=0;x<w;x++){
    if(!alpha[y*w+x])continue;double distance=6;
    for(int dy=-6;dy<=6;dy++)for(int dx=-6;dx<=6;dx++){
     int xx=x+dx,yy=y+dy;
     if(xx<0||xx>=w||yy<0||yy>=h)continue;
     if(!alpha[yy*w+xx])distance=Math.Min(distance,Math.Sqrt(dx*dx+dy*dy));
    }
    var c=b.GetPixel(x,y);int a=(int)Math.Round(255*Math.Max(0,Math.Min(1,distance-(y<175?4.0:2.5))));
    b.SetPixel(x,y,a==0?Color.Transparent:Color.FromArgb(a,c.R,c.G,c.B));
   }
  }
  return b;
 }
 public static void LockHead(Bitmap frame,Bitmap reference){
  // Keep the hair silhouette and face identical across all clap cels.
  // Blend below the chin, above the animated hands.
  for(int y=0;y<174;y++)for(int x=0;x<frame.Width;x++){
   if(y<164){frame.SetPixel(x,y,reference.GetPixel(x,y));continue;}
   double t=(y-164)/10.0;var a=reference.GetPixel(x,y);var b=frame.GetPixel(x,y);
   frame.SetPixel(x,y,Color.FromArgb((int)(a.A*(1-t)+b.A*t),(int)(a.R*(1-t)+b.R*t),(int)(a.G*(1-t)+b.G*t),(int)(a.B*(1-t)+b.B*t)));
  }
 }
}
"@
$out=Join-Path (Get-Location) 'assets/characters/sister'
$null=New-Item -ItemType Directory -Force $out
$src=[Drawing.Bitmap]::FromFile((Join-Path $Source '姉差分.png'))
$atlas=[Drawing.Bitmap]::new(3072,3072);$g=[Drawing.Graphics]::FromImage($atlas);$g.InterpolationMode='HighQualityBicubic'
for($i=0;$i -lt 12;$i++){
 $x=$i%3;$y=[math]::Floor($i/3);$crop=$src.Clone([Drawing.Rectangle]::new($x*418,([int][math]::Round($y*313.5)),418,313),[Drawing.Imaging.PixelFormat]::Format32bppArgb)
 $clean=[SisterCutout]::Clean($crop,$false)
 $scale=736/313;$w=418*$scale
 $g.DrawImage($clean,[Drawing.RectangleF]::new(($x*1024+(1024-$w)/2),($y*768+32),$w,736))
 $crop.Dispose();$clean.Dispose()
}
$g.Dispose();$atlas.Save("$out/poses.png");$atlas.Dispose();$src.Dispose()
$gif=[Drawing.Image]::FromFile((Join-Path $Source '姉拍手.gif'));$dim=[Drawing.Imaging.FrameDimension]::new($gif.FrameDimensionsList[0])
$atlas=[Drawing.Bitmap]::new(3072,1536);$g=[Drawing.Graphics]::FromImage($atlas);$g.InterpolationMode='HighQualityBicubic'
# Open, approach, contact (slot five), release; shared scheduler repeats twice.
$indices=@(6,7,8,9,11,6)
$reference=$null
for($i=0;$i -lt 6;$i++){
 $null=$gif.SelectActiveFrame($dim,$indices[$i]);$frame=[Drawing.Bitmap]::new($gif);$clean=[SisterCutout]::Clean($frame,$true)
 if($null -eq $reference){$reference=$clean.Clone()};[SisterCutout]::LockHead($clean,$reference)
 $scale=736/360;$w=640*$scale
 $g.DrawImage($clean,[Drawing.RectangleF]::new(($i%3*1024+(1024-$w)/2),([math]::Floor($i/3)*768+32),$w,736))
 $frame.Dispose();$clean.Dispose()
}
$g.Dispose()
# Copy the rendered head pixels exactly, including the antialiased silhouette.
$head=$atlas.Clone([Drawing.Rectangle]::new(0,0,1024,360),[Drawing.Imaging.PixelFormat]::Format32bppArgb)
$g=[Drawing.Graphics]::FromImage($atlas);$g.CompositingMode='SourceCopy'
for($i=1;$i -lt 6;$i++){$g.DrawImageUnscaled($head,($i%3*1024),([math]::Floor($i/3)*768))}
$g.Dispose();$head.Dispose();$atlas.Save("$out/clap-v2.png");$atlas.Dispose();$gif.Dispose();$reference.Dispose()
