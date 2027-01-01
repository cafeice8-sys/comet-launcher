package th.daohang.crowd.mixin;

import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfo;
import th.daohang.crowd.Boost;

@Mixin(value = net.minecraft.client.renderer.GameRenderer.class, remap = false)
public class GameRendererMixin {
    @Inject(method = "m_109089_", at = @At("HEAD"), remap = false, require = 0) private void daohang$begin(float pt, long t, com.mojang.blaze3d.vertex.PoseStack ps, CallbackInfo ci) { Boost.begin(); }
    @Inject(method = "m_109089_", at = @At("RETURN"), remap = false, require = 0) private void daohang$end(float pt, long t, com.mojang.blaze3d.vertex.PoseStack ps, CallbackInfo ci) { Boost.end(); }
}
