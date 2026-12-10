param([string]$Source='tmp/specialist-update/updated/updated_sprite_sheet.png')
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
if(-not ('SpecialistClean' -as [type])) { Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @'
using System;
using System.Drawing;
using System.Collections.Generic;
public static class SpecialistClean {
 public static Rectangle Clean(Bitmap b) {
  int w=b.Width,h=b.Height;bool[] seen=new bool[w*h];
  for(int y=0;y<h;y++)for(int x=0;x<w;x++){
   int p=y*w+x;if(seen[p])continue;seen[p]=true;
   if(b.GetPixel(x,y).A<32){b.SetPixel(x,y,Color.Transparent);continue;}
   var pixels=new List<int>();var q=new Queue<int>();q.Enqueue(p);
   int l=x,r=x,t=y,d=y;
   while(q.Count>0){int a=q.Dequeue(),ax=a%w,ay=a/w;pixels.Add(a);l=Math.Min(l,ax);r=Math.Max(r,ax);t=Math.Min(t,ay);d=Math.Max(d,ay);
    for(int dy=-1;dy<=1;dy++)for(int dx=-1;dx<=1;dx++){
     int nx=ax+dx,ny=ay+dy;if(nx<0||ny<0||nx>=w||ny>=h)continue;
     int n=ny*w+nx;if(seen[n])continue;seen[n]=true;
     if(b.GetPixel(nx,ny).A>=32)q.Enqueue(n);else b.SetPixel(nx,ny,Color.Transparent);
    }
   }
   if(pixels.Count<100 || (d-t<5 && r-l>50) || (t<25 && d<30 && r<230 && d-t<25))foreach(int a in pixels)b.SetPixel(a%w,a/w,Color.Transparent);
  }
  int left=w,top=h,right=0,bottom=0;
  for(int y=0;y<h;y++)for(int x=0;x<w;x++)if(b.GetPixel(x,y).A>=32){left=Math.Min(left,x);right=Math.Max(right,x);top=Math.Min(top,y);bottom=Math.Max(bottom,y);}
  return Rectangle.FromLTRB(left,top,right+1,bottom+1);
 }
}
'@ }
$root=(Get-Location).Path
$null=New-Item -ItemType Directory -Force 'assets/characters/specialist/update-v2'
$src=[Drawing.Bitmap]::FromFile((Resolve-Path -LiteralPath $Source))
$names=@('01_idle','02_clap','03_charge','04_guard','05_attack','06_strong_attack','07_special','08_win','09_lose','10_damage_small','11_damage_large','12_damage_critical')
for($i=0;$i -lt 12;$i++){
 $x=($i%3)*387;$y=[int][math]::Floor([math]::Floor($i/3)*$src.Height/4);$end=[int][math]::Floor(([math]::Floor($i/3)+1)*$src.Height/4)
 $cel=$src.Clone([Drawing.Rectangle]::new($x,$y,387,($end-$y)),[Drawing.Imaging.PixelFormat]::Format32bppArgb)
 $bounds=[SpecialistClean]::Clean($cel)
 $cel.Save((Join-Path $root "tmp/specialist-update/$($names[$i])-clean.png"))
 # The same uniform scale preserves proportions and keeps raised hands inside the frame.
 $scale=2.30
 $dst=[Drawing.Bitmap]::new(1024,768);$g=[Drawing.Graphics]::FromImage($dst);$g.InterpolationMode='HighQualityBicubic'
 $g.DrawImage($cel,[Drawing.RectangleF]::new((512-($bounds.Left+$bounds.Width/2)*$scale),(772-$bounds.Bottom*$scale),($cel.Width*$scale),($cel.Height*$scale)))
 $g.Dispose();$dst.Save((Join-Path $root "assets/characters/specialist/update-v2/$($names[$i]).png"));$dst.Dispose();$cel.Dispose()
}
$src.Dispose()
