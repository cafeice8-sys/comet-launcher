package th.daohang.crowd.mixin;

import net.minecraft.client.multiplayer.ClientLevel;
import net.minecraft.core.*;
import net.minecraft.world.level.biome.Biome;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.injection.*;
import th.daohang.crowd.Crowd;

/** เอฟเฟกต์รอบตัว (ควัน ไฟคบ ใบไม้ร่วง) เกมสุ่มดู 1,334 จุดทุก tick เครื่องเบาลดเหลือราว 1 ใน 4 */
@Mixin(value = ClientLevel.class, remap = false)
public class AmbientMixin {
    @ModifyConstant(method = "m_104784_(III)V", constant = @Constant(intValue = 667), remap = false, require = 0)
    private int daohang$ambient(int n) { return Crowd.light() ? 160 : n; }

    /**
     * ทุกจุดที่สุ่มได้ เกมถามไบโอมแบบละเอียด (คิดระยะ 8 มุม) แค่เพื่อดูว่ามีละอองในอากาศไหม วัดในแพ็กจริงกินเวลาภาพไปราว 15%
     * ถามแบบหยาบ 4x4x4 บล็อกแทน เลขสุ่มเท่าเดิม ละอองเท่าเดิม ต่างแค่ขอบไบโอมไม่กี่บล็อก
     */
    @Redirect(method = "m_233612_", at = @At(value = "INVOKE", target = "Lnet/minecraft/client/multiplayer/ClientLevel;m_204166_(Lnet/minecraft/core/BlockPos;)Lnet/minecraft/core/Holder;"), remap = false, require = 0)
    private Holder<Biome> daohang$biome(ClientLevel w, BlockPos p) { return w.m_203495_(p.m_123341_() >> 2, p.m_123342_() >> 2, p.m_123343_() >> 2); }
}
