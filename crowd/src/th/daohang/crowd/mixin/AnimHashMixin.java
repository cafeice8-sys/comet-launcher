package th.daohang.crowd.mixin;

import net.minecraft.resources.ResourceLocation;
import org.spongepowered.asm.mixin.*;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;

/**
 * Epic Fight อ่านไฟล์ท่าทางทุกท่า (หลายพันไฟล์) แล้วคิดลายนิ้วมือไฟล์บนเธรดวาดภาพตอนเปิดเกม หน้าจอเลยค้างเป็นสิบวินาที
 * ทั้งที่ค่านี้ไม่มีใครใช้ จึงข้ามไปก่อน แล้วค่อยคิดให้ถ้ามีใครขอจริงๆ
 */
@Pseudo
@Mixin(targets = "yesman.epicfight.api.animation.types.StaticAnimation", remap = false)
public abstract class AnimHashMixin {
    @Unique private static boolean daohang$real;
    @Shadow public static String getFileHash(ResourceLocation at) { return ""; }
    @Shadow public abstract ResourceLocation getLocation();

    @Inject(method = "getFileHash(Lnet/minecraft/resources/ResourceLocation;)Ljava/lang/String;", at = @At("HEAD"), cancellable = true, remap = false, require = 0)
    private static void daohang$later(ResourceLocation at, CallbackInfoReturnable<String> c) { if (!daohang$real) c.setReturnValue(""); }
    @Inject(method = "getFileHash()Ljava/lang/String;", at = @At("RETURN"), cancellable = true, remap = false, require = 0)
    private void daohang$now(CallbackInfoReturnable<String> c) {
        if (!"".equals(c.getReturnValue())) return; daohang$real = true; try { c.setReturnValue(getFileHash(getLocation())); } catch (Throwable t) { } finally { daohang$real = false; }
    }
}
