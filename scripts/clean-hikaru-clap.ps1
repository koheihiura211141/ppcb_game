param([string]$Source='assets/characters/sporty/update-v2/clap.png',[string]$Output='assets/characters/sporty/update-v2/clap-clean-v4.png',[string]$IdleSource='')
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.Drawing
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @'
using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;
public static class HikaruMatte {
 public static Bitmap Clean(Bitmap source) {
  int w=source.Width,h=source.Height,n=w*h;
  var bits=source.LockBits(new Rectangle(0,0,w,h),ImageLockMode.ReadOnly,PixelFormat.Format32bppArgb);
  byte[] p=new byte[n*4]; Marshal.Copy(bits.Scan0,p,0,p.Length);source.UnlockBits(bits);
  int[] distance=Distance(p,w,h);
  // White video backdrop remains in compression fringes and small enclosed gaps.
  // Only remove neutral bright pixels close to the existing silhouette. Interior
  // eye highlights and the pink shirt retain their authored colors.
  for(int j=0;j<n;j++) {
   int k=j*4,min=Math.Min(p[k],Math.Min(p[k+1],p[k+2])),max=Math.Max(p[k],Math.Max(p[k+1],p[k+2]));
   bool handGap=j/w>350 && j/w<465 && (j%w<450 || j%w>610 || j/w>390) && distance[j]<=100;
   if((distance[j]<=24 || handGap) && min>=160 && max-min<=30)p[k+3]=0;
  }
  distance=Distance(p,w,h);
  // Contract the matte by one atlas pixel and soften the next pixel. This
  // removes the white antialiasing inherited from the opaque MP4 backdrop.
  for(int j=0;j<n;j++) {
   if(distance[j]<=2)p[j*4+3]=0;
   else if(distance[j]==3)p[j*4+3]=(byte)(p[j*4+3]*0.4);
  }
  // Discard detached compression fragments, including dark specks that a
  // white color key cannot identify. Keep the connected character silhouette.
  bool[] seen=new bool[n];int[] queue=new int[n],largest=new int[0];
  for(int j=0;j<n;j++) {
   if(seen[j]||p[j*4+3]==0)continue;
   int count=1;queue[0]=j;seen[j]=true;
   for(int head=0;head<count;head++) {
    int z=queue[head],x=z%w,y=z/w;
    for(int dy=-1;dy<=1;dy++)for(int dx=-1;dx<=1;dx++) {
     int xx=x+dx,yy=y+dy;if(xx<0||xx>=w||yy<0||yy>=h)continue;
     int next=yy*w+xx;if(seen[next]||p[next*4+3]==0)continue;
     seen[next]=true;queue[count++]=next;
    }
   }
   if(count>largest.Length){largest=new int[count];Array.Copy(queue,largest,count);}
  }
  bool[] keep=new bool[n];foreach(int j in largest)keep[j]=true;
  for(int j=0;j<n;j++)if(!keep[j])p[j*4+3]=0;
  Bitmap result=new Bitmap(w,h,PixelFormat.Format32bppArgb);
  bits=result.LockBits(new Rectangle(0,0,w,h),ImageLockMode.WriteOnly,PixelFormat.Format32bppArgb);
  Marshal.Copy(p,0,bits.Scan0,p.Length);result.UnlockBits(bits);return result;
 }
 static int[] Distance(byte[] p,int w,int h) {
  int[] d=new int[w*h];
  for(int y=0;y<h;y++)for(int x=0;x<w;x++) {
   int j=y*w+x;d[j]=p[j*4+3]<32?0:10000;
   if(x>0)d[j]=Math.Min(d[j],d[j-1]+1);
   if(y>0)d[j]=Math.Min(d[j],d[j-w]+1);
   if(x>0&&y>0)d[j]=Math.Min(d[j],d[j-w-1]+1);
   if(x<w-1&&y>0)d[j]=Math.Min(d[j],d[j-w+1]+1);
  }
  for(int y=h-1;y>=0;y--)for(int x=w-1;x>=0;x--) {
   int j=y*w+x;
   if(x<w-1)d[j]=Math.Min(d[j],d[j+1]+1);
   if(y<h-1)d[j]=Math.Min(d[j],d[j+w]+1);
   if(x<w-1&&y<h-1)d[j]=Math.Min(d[j],d[j+w+1]+1);
   if(x>0&&y<h-1)d[j]=Math.Min(d[j],d[j+w-1]+1);
  }return d;
 }
}
'@
$sourceImage=[Drawing.Bitmap]::FromFile((Join-Path (Get-Location) $Source))
$result=New-Object Drawing.Bitmap 3072,1536
$g=[Drawing.Graphics]::FromImage($result)
$g.InterpolationMode=[Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
for($i=0;$i -lt 6;$i++) {
 $x=($i%3)*1024;$y=[int][math]::Floor($i/3)*768
 $cel=$sourceImage.Clone([Drawing.Rectangle]::new($x,$y,1024,768),[Drawing.Imaging.PixelFormat]::Format32bppArgb)
 $clean=[HikaruMatte]::Clean($cel)
 # Register the hair crown and head width to the idle artwork. The video
 # includes the belt, while the idle artwork ends at the torso.
 $state=$g.Save();$g.SetClip([Drawing.Rectangle]::new($x,$y,1024,768))
 $g.DrawImage($clean,[Drawing.RectangleF]::new(($x-127.7),($y-7.04),1249.28,936.96))
 $g.Restore($state);$clean.Dispose();$cel.Dispose()
}
$g.Dispose();$sourceImage.Dispose()
$steady=$result
if($IdleSource) {
 $idle=[Drawing.Bitmap]::FromFile((Join-Path (Get-Location) $IdleSource))
 $clean=[HikaruMatte]::Clean($idle)
 $result=New-Object Drawing.Bitmap 1024,768
 $g=[Drawing.Graphics]::FromImage($result)
 $g.InterpolationMode=[Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
 $g.DrawImage($clean,[Drawing.RectangleF]::new(-127.7,-7.04,1249.28,936.96))
 $g.Dispose();$clean.Dispose();$idle.Dispose()
 $result.Save((Join-Path (Split-Path (Join-Path (Get-Location) $Output)) 'idle-video-last-v4.png'),[Drawing.Imaging.ImageFormat]::Png)
 $result.Dispose()
}

# Keep the portrait steady across idle and both claps. Stop above the
# fingertips and copy alpha too, so the old silhouette cannot show through.
$idlePath=Join-Path (Split-Path (Join-Path (Get-Location) $Source)) 'idle-video-last-v4.png'
if($IdleSource){$idlePath=Join-Path (Split-Path (Join-Path (Get-Location) $Output)) 'idle-video-last-v4.png'}
$idle=[Drawing.Bitmap]::FromFile($idlePath)
$g=[Drawing.Graphics]::FromImage($steady)
$g.CompositingMode=[Drawing.Drawing2D.CompositingMode]::SourceCopy
for($i=0;$i -lt 6;$i++) {
 $x=($i%3)*1024;$y=[int][math]::Floor($i/3)*768
 $height=if($i -eq 0){768}else{464}
 $g.SetClip([Drawing.Rectangle]::new($x,$y,1024,$height))
 $g.DrawImageUnscaled($idle,$x,$y)
}
$g.Dispose();$idle.Dispose()
$steady.Save((Join-Path (Get-Location) $Output),[Drawing.Imaging.ImageFormat]::Png)
$steady.Dispose()
