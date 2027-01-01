package th.daohang.crowd.mixin;

import java.util.Map;
import net.minecraft.resources.*;
import net.minecraft.server.packs.resources.*;
import org.spongepowered.asm.mixin.*;
import org.spongepowered.asm.mixin.injection.*;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;
import th.daohang.crowd.Layers;

/** รายชื่อไฟล์ animated_layers/… ของ Epic Fight ตอบจากที่จำไว้ (ดู Layers) รายการอื่นทำแบบเดิมทุกอย่าง */
@Mixin(value = FileToIdConverter.class, remap = false)
public class FileListMixin {
    @Shadow(remap = false) @Final private String f_244233_;
    @Inject(method = "m_247457_", at = @At("HEAD"), cancellable = true, remap = false, require = 0)
    private void daohang$once(ResourceManager rm, CallbackInfoReturnable<Map<ResourceLocation, Resource>> c) {
        if (!f_244233_.startsWith("animated_layers/")) return; var r = Layers.list(f_244233_ + "/", rm); if (r != null) c.setReturnValue(r);
    }
}
