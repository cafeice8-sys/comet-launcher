package th.daohang.crowd.mixin;

import com.mojang.blaze3d.pipeline.RenderTarget;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;
import th.daohang.crowd.Boost;

@Mixin(value = com.mojang.blaze3d.platform.Window.class, remap = false)
public class WindowMixin {
    @Inject(method = "m_85441_", at = @At("HEAD"), cancellable = true, remap = false, require = 0) private void daohang$w(CallbackInfoReturnable<Integer> c) { RenderTarget t = Boost.active; if (t != null) c.setReturnValue(t.f_83915_); }
    @Inject(method = "m_85442_", at = @At("HEAD"), cancellable = true, remap = false, require = 0) private void daohang$h(CallbackInfoReturnable<Integer> c) { RenderTarget t = Boost.active; if (t != null) c.setReturnValue(t.f_83916_); }
}
