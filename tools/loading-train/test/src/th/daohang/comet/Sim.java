package th.daohang.comet;
import java.nio.*;import java.nio.file.*;import static org.lwjgl.opengl.GL32C.*;
public class Sim{ // ใช้: W H โฟลเดอร์เกม uuid ผลลัพธ์ t:p:stage ...
 public static void main(String[] a)throws Exception{int w=Integer.parseInt(a[0]),h=Integer.parseInt(a[1]);boot(w,h);Wear.game=Paths.get(a[2]);Wear.args=new String[]{"--uuid",a[3],"--username","chibaok"};Scene s=new Scene();s.style(System.getenv().getOrDefault("MOOD","day"));{Body q=new Body(false,false);q.pose(0);q.skin(true);for(int z=0;z<400;z++){q.pose(z*.02);q.skin(false);}long n=System.nanoTime();for(int z=0;z<400;z++){q.pose(z*.02);q.skin(false);}System.out.println("body ms "+(System.nanoTime()-n)/4e8);}Thread.sleep(300);
  for(int i=0;i<400;i++){s.draw(w,h,0,0,0);Thread.sleep(10);if(i>60&&s.skinFrom.length()>0&&i>150)break;}System.out.println("skin from "+s.skinFrom+" "+glGetString(GL_RENDERER));double t=0;ByteBuffer b=ByteBuffer.allocateDirect(w*h*4);
  for(int k=5;k<a.length;k++){String[] q=a[k].split(":");double T=Double.parseDouble(q[0]),p=Double.parseDouble(q[1]);int st=Integer.parseInt(q[2]);boolean vid=q.length>3;
   if(!vid){while(t<T-1e-6){double d=Math.min(.05,T-t);if(T-t>2.5){s.skip(Math.min(.05,d));}else s.draw(w,h,p,st,d);t+=d;}save(s,w,h,b,a[4]+"_"+(k-5)+".rgb");long n=System.nanoTime();for(int i=0;i<5;i++){s.draw(w,h,p,st,0);glFinish();}System.out.println(a[k]+" ms "+(System.nanoTime()-n)/5e6+" err "+glGetError());}
   else{int N=Integer.parseInt(q[3]);double p1=Double.parseDouble(q[4]);try(var o=Files.newOutputStream(Paths.get(a[4]+".raw"))){byte[] r=new byte[w*h*4];for(int i=0;i<N;i++){double pp=p+(p1-p)*i/N;{var fl=Scene.class.getDeclaredField("slow");fl.setAccessible(true);fl.setDouble(s,.01);}s.draw(w,h,pp,Math.min(5,(int)(pp*6.2)),1/30.);b.clear();glReadPixels(0,0,w,h,GL_RGBA,GL_UNSIGNED_BYTE,b);b.get(r);o.write(r);}}}}
 }
 static void save(Scene s,int w,int h,ByteBuffer b,String f)throws Exception{b.clear();glReadPixels(0,0,w,h,GL_RGBA,GL_UNSIGNED_BYTE,b);byte[] r=new byte[w*h*4];b.get(r);Files.write(Paths.get(f),r);}
}
