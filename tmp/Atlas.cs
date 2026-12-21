using System;
using System.IO;
using System.Drawing;
using System.Drawing.Imaging;
using System.Runtime.InteropServices;
using System.Collections.Generic;
public class Atlas {
 static string root,id;
 static int n,W,H;static int[] src;
 static Bitmap index=new Bitmap(1200,2880);
 static Graphics g=Graphics.FromImage(index);
 static int row;
 static void Sheet(string pattern,string name){
 id=name;n=0;
 using(var im=new Bitmap(Directory.GetFiles(folder,pattern+"*.png")[0])){
 W=im.Width;H=im.Height;src=new int[W*H];
 var data=im.LockBits(new Rectangle(0,0,W,H),ImageLockMode.ReadOnly,PixelFormat.Format32bppArgb);
 Marshal.Copy(data.Scan0,src,0,src.Length);im.UnlockBits(data);}
 Directory.CreateDirectory(root+"/assets/story/portraits/"+id);
 }
 static string folder;
 static void R(int top,int bottom,params int[] edges){
 for(int col=1;col<edges.Length;col++){
 n++;int l=edges[col-1],r=edges[col];
 if(id=="mamoru"){if(n==2)l=246;if(n==5)l=1009;if(n==9)l=507;if(n==11)r=1310;if(n==12)l=1258;}
 if(id=="chris"&&n==11)l=620;
 int t=top,b=bottom;
 int w=r-l,h=b-t;var p=new int[w*h];
 for(int y=t;y<b;y++)for(int x=l;x<r;x++){
 int c=src[y*W+x];if((uint)c>>24<10)continue;
 if(id=="mamoru"){
 if(n==1&&x>=(y<200?246:265)||n==2&&x<(y<200?246:265))continue;
 if(n==4&&x>=(y<200?1009:1036)||n==5&&x<(y<200?1009:1036))continue;
 if(n==8&&x>=(y<730?507:529)||n==9&&x<(y<730?507:529))continue;
 if(n==1&&y>=435){
 int inset=y>=454?0:19-(int)Math.Ceiling(Math.Sqrt(Math.Max(0,361-(454-y)*(454-y))));
 if(x>=39+inset&&x<224-inset)continue;
 }
 if(n==11&&x>=(y<670?1257:1295)||n==12&&x<(y<670?1257:1295))continue;
 }
 if(id=="chris"&&n==10&&y<1000&&x>=620||id=="chris"&&n==11&&y>=1000&&x<630)continue;
 if(id=="takeshi"){
 if(y<71&&(n==1&&x>=180||n==5&&x<1265))continue;
 if(y<70&&n>=2&&n<=4&&!(y>=66&&(x>=423&&x<=435||x>=680&&x<=733||x>=986&&x<=1010)&&((c>>16)&255)>(c&255)))continue;
 if(n==5&&y<74&&x<1265)continue; if(n==11&&y<753&&x<75)continue;
 if(y==360||y>=699&&y<702||y==1038)continue;
 }
 if(id=="tsukiko"&&n==4&&x>=1286&&y<90||id=="tsukiko"&&n==5&&x<1293&&y>=90)continue;
 if(id=="tsukiko"&&n==5&&y>=420&&x<1365)continue;
 p[(y-t)*w+x-l]=c;
 }
 int left=w,right=0,up=h,down=0;
 var seen=new bool[p.Length];var q=new int[p.Length];
 for(int i=0;i<p.Length;i++){
 if(seen[i]||p[i]==0)continue;
 int size=1;q[0]=i;seen[i]=true;
 int a=w,z=0,u=h,d=0,solid=0;
 for(int j=0;j<size;j++){
 int v=q[j],x=v%w,y=v/w;
 a=Math.Min(a,x);z=Math.Max(z,x);u=Math.Min(u,y);d=Math.Max(d,y);
 if(((uint)p[v]>>24)>128)solid++;
 for(int yy=Math.Max(0,y-1);yy<=Math.Min(h-1,y+1);yy++)
 for(int xx=Math.Max(0,x-1);xx<=Math.Min(w-1,x+1);xx++){
 int k=yy*w+xx;if(!seen[k]&&p[k]!=0){seen[k]=true;q[size++]=k;}}
 }
 if(solid<14||z-a<2||d-u<2){
 for(int j=0;j<size;j++)p[q[j]]=0;continue;}
 left=Math.Min(left,a);right=Math.Max(right,z);up=Math.Min(up,u);down=Math.Max(down,d);
 }
 string key=id+"/"+n.ToString("00");
 int L=0,A=0,U=0,D=0;
 for(int i=0;i<p.Length;i++)if(((uint)p[i]>>24)>100){if(i%w==0)L++;if(i%w==w-1)A++;if(i/w==0)U++;if(i/w==h-1)D++;}
 if(L+A>0)Console.WriteLine(key+" "+L+" "+A+" "+U+" "+D+" bounds "+(l+left)+","+(t+up)+"-"+(l+right)+","+(t+down));
 int cw=right-left+7,ch=down-up+7;
 using(var im=new Bitmap(cw,ch)){
 var data=im.LockBits(new Rectangle(0,0,cw,ch),ImageLockMode.WriteOnly,PixelFormat.Format32bppArgb);
 for(int y=up;y<=down;y++)Marshal.Copy(p,y*w+left,IntPtr.Add(data.Scan0,(y-up+3)*data.Stride+12),cw-6);
 im.UnlockBits(data);im.Save(root+"/assets/story/portraits/"+key+".png",ImageFormat.Png);
 int X=(n-1)%8*150,Y=(row*2+(n-1)/8)*180;
 int width=Math.Min(146,cw*155/ch);
 g.DrawImage(im,X+(150-width)/2,Y,width,155);
 g.DrawString(key,SystemFonts.DefaultFont,Brushes.Black,X+25,Y+155);
 }
 }
 }
 public static void Run(string dir,string path){
 folder=dir;root=path;g.Clear(Color.FromArgb(160,210,190));
 Sheet("mamoru_","jinta");R(0,410,0,280,560,838,1120,1396,1680);R(410,800,0,280,560,838,1120,1400,1680);row++;
 Sheet("girl_","hikaru");R(0,505,0,300,600,900,1200,1500,1820,2250);R(505,980,0,300,600,900,1190,1495,1800,2250);row++;
 Sheet("tsukiko","tsukiko");R(0,422,0,330,660,976,1286,1600,1899);R(422,828,0,330,635,931,1230,1540,1899);row++;
 Sheet("ボリューム","chris");R(0,417,0,313,635,935,1254);R(417,837,0,325,635,959,1254);R(837,1254,0,325,630,940,1254);row++;
 Sheet("川上","mamoru");R(0,492,0,265);R(0,435,265,500,761,1036,1272,1536);R(516,936,0,264,529,760,1012,1294,1536);row++;
 Sheet("柴山","takeshi");R(62,361,0,300,590,880,1150,1447);R(409,702,0,295,580,875,1150,1447);R(750,1039,0,290,585,868,1150,1447);row++;
 Sheet("眼鏡","shigeo");R(0,310,0,270,525,770,1006,1260,1536);R(376,649,0,275,520,758,1000,1260,1536);R(716,951,0,455,860,1536);row++;
 Sheet("表情豊","sister");R(0,366,0,302,587,872,1150,1448);R(366,727,0,300,583,869,1147,1448);R(727,1086,0,300,581,870,1147,1448);
 for(int i=0;i<2;i++)index.Clone(new Rectangle(0,1440*i,1200,1440),PixelFormat.Format32bppArgb).Save(root+"/tmp/check"+i+".png",ImageFormat.Png);
 }
}
