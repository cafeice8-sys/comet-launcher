package th.daohang.crowd.mixin;

import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import th.daohang.crowd.Boost;

/** เอฟเฟกต์บางตัวกลับมาวาดต่อโดยไม่ตั้งขนาดใหม่ (คิดว่าเท่าจอ) ตั้งให้ทุกครั้งตอนย่อภาพอยู่ */
@Mixin(value = com.mojang.blaze3d.pipeline.RenderTarget.class, remap = false)
public class TargetMixin {
    @ModifyVariable(method = "m_83947_", at = @At("HEAD"), argsOnly = true, remap = false, require = 0) private boolean daohang$viewport(boolean v) { return v || (Object) this == Boost.active; }
}
