param([string]$Library='C:/Users/academia/.codex/generated_images/01a25e3c-856f-7241-963c-b88afb51b3bf')
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
if(-not ('AuditBody' -as [type])){Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @'
using System;
using System.Drawing;
using System.Collections.Generic;
public static class AuditBody {
 public static void RemoveFringe(Bitmap b) {
  for(int y=0;y<b.Height;y++)for(int x=0;x<b.Width;x++){
   Color c=b.GetPixel(x,y);
   if(c.A<16 || (c.R>220&&c.G<25&&c.B<50) || (c.R>220&&c.B>180&&c.G<40))b.SetPixel(x,y,Color.Transparent);
  }
 }
 public static Rectangle Bounds(Bitmap b) {
  int l=b.Width,t=b.Height,r=0,d=0;
  for(int y=0;y<b.Height;y++)for(int x=0;x<b.Width;x++)if(b.GetPixel(x,y).A>128){l=Math.Min(l,x);t=Math.Min(t,y);r=Math.Max(r,x);d=Math.Max(d,y);}
  return Rectangle.FromLTRB(l,t,r+1,d+1);
 }
 public static void KeepBody(Bitmap b) {
  int w=b.Width,h=b.Height;int[] labels=new int[w*h];int id=0,bestId=0,bestSize=0;
  var q=new Queue<int>();
  for(int y=0;y<h;y++)for(int x=0;x<w;x++){
   int p=y*w+x;if(labels[p]!=0||b.GetPixel(x,y).A<32)continue;
   int size=0;id++;labels[p]=id;q.Enqueue(p);
   while(q.Count>0){int a=q.Dequeue(),ax=a%w,ay=a/w;size++;
    for(int dy=-1;dy<=1;dy++)for(int dx=-1;dx<=1;dx++){
     int nx=ax+dx,ny=ay+dy;if(nx<0||ny<0||nx>=w||ny>=h)continue;
     int n=ny*w+nx;if(labels[n]==0&&b.GetPixel(nx,ny).A>=32){labels[n]=id;q.Enqueue(n);}
    }
   }
   if(size>bestSize){bestSize=size;bestId=id;}
  }
  for(int y=0;y<h;y++)for(int x=0;x<w;x++)if(labels[y*w+x]!=bestId)b.SetPixel(x,y,Color.Transparent);
 }
}
'@}
$root=(Get-Location).Path;$p=Join-Path $root 'data/character-assets.json';$m=[IO.File]::ReadAllText($p)|ConvertFrom-Json
# Isolate the affected cells without moving or resizing their original artwork.
foreach($pair in @(@('glasses','guard'),@('glasses','special'),@('bully','special'),@('bully','damage-large'))){
 $id=$pair[0];$name=$pair[1];$c=$m.characters.$id;$f=$c.poses.$name;$old=$c.sheets.($f.sheet)
 # Re-running always extracts the original atlas, never a previously isolated cel.
 $old=$c.sheets.poses;$cell=@{glasses=@{guard=3;special=6};bully=@{special=6;'damage-large'=10}}.$id.$name
 $src=[Drawing.Bitmap]::FromFile((Join-Path $root $old.image));$w=$src.Width/$old.columns;$h=$src.Height/$old.rows
 $cel=$src.Clone([Drawing.Rectangle]::new(($cell%$old.columns*$w),([math]::Floor($cell/$old.columns)*$h),$w,$h),[Drawing.Imaging.PixelFormat]::Format32bppArgb);$src.Dispose()
 [AuditBody]::KeepBody($cel)
 $file="assets/characters/$id/$name-isolated-v3.png";$cel.Save((Join-Path $root $file));$cel.Dispose()
 $key='isolated'+$name.Replace('-','');$c.sheets|Add-Member -NotePropertyName $key -NotePropertyValue ([pscustomobject]@{columns=1;rows=1;image=$file}) -Force
 $f.sheet=$key;$f.cell=0
}
# Generated surgical corrections are fitted uniformly; all hands and hair stay inside the stage.
$repairs=Get-Content (Join-Path $PSScriptRoot 'body-audit-repairs.json') -Raw -Encoding UTF8|ConvertFrom-Json
foreach($r in $repairs){
 $src=[Drawing.Bitmap]::FromFile((Join-Path $Library $r.generated));[AuditBody]::RemoveFringe($src);$b=[AuditBody]::Bounds($src)
 $scale=[math]::Min(944/$b.Width,736/$b.Height);$dst=[Drawing.Bitmap]::new(1024,768);$g=[Drawing.Graphics]::FromImage($dst);$g.InterpolationMode='HighQualityBicubic'
 $g.DrawImage($src,[Drawing.RectangleF]::new((512-($b.Left+$b.Width/2)*$scale),(768-$b.Bottom*$scale),($src.Width*$scale),($src.Height*$scale)))
 $g.Dispose();$src.Dispose();$file="assets/characters/$($r.id)/$($r.pose)-repaired-v3.png";$dst.Save((Join-Path $root $file));$dst.Dispose()
 $c=$m.characters.($r.id);$key='repaired'+$r.pose.Replace('-','');$c.sheets|Add-Member -NotePropertyName $key -NotePropertyValue ([pscustomobject]@{columns=1;rows=1;image=$file}) -Force
 $c.poses.($r.pose)=[pscustomobject]@{sheet=$key;cell=0}
}
[IO.File]::WriteAllText($p,($m|ConvertTo-Json -Depth 35)+[Environment]::NewLine,[Text.UTF8Encoding]::new($false))
