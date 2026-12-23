package th.daohang.worldmerge;
import net.minecraftforge.api.distmarker.Dist; import net.minecraftforge.fml.common.Mod; import net.minecraftforge.fml.loading.FMLEnvironment; import net.minecraftforge.fml.loading.FMLPaths;
import java.nio.charset.StandardCharsets; import java.nio.file.*; import java.util.*;
@Mod("daohangworldmerge") public class WorldMergeMod {
  static void log(String s){ org.slf4j.LoggerFactory.getLogger("DaohangWorldMerge").info(s); }
  public WorldMergeMod(){ if(FMLEnvironment.dist!=Dist.DEDICATED_SERVER) return; try { Path game=FMLPaths.GAMEDIR.get(); Properties p=new Properties(); try(var i=Files.newInputStream(game.resolve("server.properties"))){ p.load(i); } Path world=game.resolve(p.getProperty("level-name","world")); if(!Files.exists(world.resolve("level.dat"))){ log("no world, skip"); return; }
    List<String> names=new ArrayList<>(); try(var in=WorldMergeMod.class.getResourceAsStream("/skycontinent/list.txt")){ for(String s:new String(in.readAllBytes(),StandardCharsets.UTF_8).split("\n")) if(!s.isBlank()) names.add(s.trim()); } long t=System.currentTimeMillis(); log("START "+world); String r=Merge.run(world,names,n->{ try(var in=WorldMergeMod.class.getResourceAsStream("/skycontinent/"+n)){ return in.readAllBytes(); } },s->log("OK "+s)); log(r==null?"already merged, nothing to do":"DONE in "+(System.currentTimeMillis()-t)/1000+"s"); } catch(Throwable e){ org.slf4j.LoggerFactory.getLogger("DaohangWorldMerge").error("FAILED, old world files were not replaced",e); } }
}
