package th.daohang.crowd.mixin;

import com.mojang.blaze3d.pipeline.RenderTarget;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;
import th.daohang.crowd.Boost;

@Mixin(value = net.minecraft.client.Minecraft.class, remap = false)
public class MainTargetMixin {
    @Inject(method = "m_91385_", at = @At("HEAD"), cancellable = true, remap = false, require = 0) private void daohang$target(CallbackInfoReturnable<RenderTarget> c) { RenderTarget t = Boost.active; if (t != null) c.setReturnValue(t); }
}
