package th.probe;
import net.minecraft.client.*; import net.minecraft.client.player.LocalPlayer; import net.minecraft.client.gui.screens.Screen; import net.minecraft.resources.ResourceLocation;
import net.minecraft.world.level.block.Block; import net.minecraft.world.level.block.state.properties.Property;
import net.minecraftforge.common.MinecraftForge; import net.minecraftforge.event.TickEvent; import net.minecraftforge.eventbus.api.SubscribeEvent; import net.minecraftforge.fml.common.Mod; import net.minecraftforge.registries.ForgeRegistries;
import java.io.File; import java.nio.file.*; import java.util.*;
@Mod("zzworld") public class WorldProbe {
  long boot=0,next=0; int sub=0,step=0,idx=-1,burst=0,g=-1; long wait=0; List<String[]> gates=new ArrayList<>(); boolean in=false; String tag=""; List<String[]> shots=new ArrayList<>();
  public WorldProbe(){ MinecraftForge.EVENT_BUS.register(this); }
  static void log(String s){ System.out.println("PROBE "+s); System.out.flush(); }
  static void cmd(String c){ var sv=Minecraft.m_91087_().m_91092_(); sv.execute(()->sv.m_129892_().m_230957_(sv.m_129893_().m_81324_(),c)); }
  void check(Path p) throws Exception { int bad=0,n=0; for(String l: Files.readAllLines(p)){ String[] a=l.split(" "); if(a[0].equals("minecraft:")) continue; n++; var id=new ResourceLocation(a[0]); if(!ForgeRegistries.BLOCKS.containsKey(id)){ log("BADBLOCK "+l); bad++; continue; } Block b=ForgeRegistries.BLOCKS.getValue(id); for(int i=1;i<a.length;i++){ String[] kv=a[i].split("="); Property<?> q=b.m_49965_().m_61081_(kv[0]); if(q==null||q.m_6215_(kv[1]).isEmpty()){ log("BADPROP "+l); bad++; } } } log("states "+n+" bad "+bad); }
  @SubscribeEvent public void frame(TickEvent.RenderTickEvent e){ if(e.phase!=TickEvent.Phase.END||burst<=0) return; Minecraft mc=Minecraft.m_91087_(); burst--; try{ File d=new File(mc.f_91069_,"probe"); d.mkdirs(); var im=Screenshot.m_92279_(mc.m_91385_()); im.m_85056_(new File(d,tag+".png")); im.close(); }catch(Throwable x){ x.printStackTrace(); } }
  @SubscribeEvent public void tick(TickEvent.ClientTickEvent e){ if(e.phase!=TickEvent.Phase.END) return; Minecraft mc=Minecraft.m_91087_(); long now=System.currentTimeMillis();
    try{
      if(step==0){ if(mc.f_91080_==null||mc.m_91265_()!=null) return; if(boot==0){ boot=now; log("menu"); } if(now-boot<8000) return; step=1; mc.f_91066_.f_92126_=false; check(mc.f_91069_.toPath().resolve("states.txt")); for(String l: Files.readAllLines(mc.f_91069_.toPath().resolve("shots.txt"))) if(!l.isBlank()) shots.add(l.trim().split("\\s+")); for(String l: Files.readAllLines(mc.f_91069_.toPath().resolve("gates.txt"))) if(!l.isBlank()) gates.add(l.trim().split(" ")); mc.f_91066_.m_231984_().m_231514_(16); log("load world"); var f=mc.m_231466_(); var m=f.getClass().getDeclaredMethod("m_233145_",Screen.class,String.class,boolean.class,boolean.class); m.setAccessible(true); m.invoke(f,mc.f_91080_,"daohang",false,false); return; }
      LocalPlayer p=mc.f_91074_; if(p==null){ if(mc.f_91080_!=null&&now-boot>60000&&now>next){ next=now+20000; log("screen "+mc.f_91080_.getClass().getName()); } return; }
      if(!in){ in=true; log(String.format("in world %.1f %.1f %.1f",p.m_20185_(),p.m_20186_(),p.m_20189_())); next=now+15000; cmd("time set 4000"); cmd("gamerule doDaylightCycle false"); cmd("gamemode creative @a"); }
      if(mc.f_91080_!=null) mc.m_91152_(null); mc.f_91066_.f_92062_=true; if(now<next||burst>0) return;
      if(step==1){ if(g<0||sub==3){ if(g>=0){ String[] q=gates.get(g); double d=Math.hypot(p.m_20185_()-Double.parseDouble(q[3]),p.m_20189_()-Double.parseDouble(q[5])); boolean ok=d<2.5&&Math.abs(p.m_20186_()-Double.parseDouble(q[4]))<3; if(!ok&&now<wait) return; log(String.format("gate %d %s at %.1f %.1f %.1f expect %s %s %s hp %.0f",g,ok?"OK":"FAIL",p.m_20185_(),p.m_20186_(),p.m_20189_(),q[3],q[4],q[5],p.m_21223_())); }
        g++; if(g>=gates.size()){ step=3; cmd("gamemode spectator @a"); next=now+2000; return; } sub=0; }
        String[] q=gates.get(g); if(sub==0){ sub=1; cmd("gamemode spectator @a"); cmd("tp @p "+q[0]+" "+(Double.parseDouble(q[1])+7)+" "+q[2]); next=now+1500; return; }
        if(sub==1){ sub=2; cmd("summon minecraft:pig "+q[0]+" "+q[1]+" "+q[2]+" {NoAI:1b,Silent:1b}"); next=now+1200; return; }
        if(sub==2){ sub=3; cmd("gamemode creative @a"); cmd("tp @p "+q[0]+" "+q[1]+" "+q[2]); wait=now+15000; next=now+1500; return; } }
      if(idx>=0&&!tag.isEmpty()){ }
      if(step==3){ idx++; if(idx>=shots.size()){ log("DONE"); step=99; return; } String[] s=shots.get(idx); cmd("tp @p "+s[1]+" "+s[2]+" "+s[3]+" facing "+s[4]+" "+s[5]+" "+s[6]); if(s.length>7) cmd("time set "+s[7]); step=4; next=now+45000; return; }
      if(step==4){ tag=String.format("%02d_%s",idx,shots.get(idx)[0]); burst=1; var sv=mc.m_91092_(); double tt=0; for(long q: sv.f_129748_) tt+=q; log(String.format("shot %s chunks=%d mspt=%.1f",tag,mc.f_91073_.m_7726_().m_8482_(),tt/100/1e6)); step=3; next=now+1500; }
    }catch(Throwable x){ log("ERROR "+x); x.printStackTrace(); if(step==1&&!in) { log("DONE"); step=99; } } }
}
