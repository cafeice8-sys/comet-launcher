package th.cometmc.scooter;

import java.util.List;

import javax.annotation.Nullable;

import net.minecraft.ChatFormatting;
import net.minecraft.core.BlockPos;
import net.minecraft.core.Direction;
import net.minecraft.network.chat.Component;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.item.Item;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.TooltipFlag;
import net.minecraft.world.item.context.UseOnContext;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.gameevent.GameEvent;
import net.minecraft.world.phys.Vec3;

public class ScooterItem extends Item {
    public ScooterItem(Properties props) {
        super(props);
    }

    @Override
    public InteractionResult useOn(UseOnContext ctx) {
        if (ctx.getClickedFace() == Direction.DOWN) {
            return InteractionResult.FAIL;
        }
        Level level = ctx.getLevel();
        Vec3 hit = ctx.getClickLocation();
        double x, y, z;
        if (ctx.getClickedFace() == Direction.UP) {
            x = hit.x;
            y = hit.y;
            z = hit.z;
        } else {
            BlockPos p = ctx.getClickedPos().relative(ctx.getClickedFace());
            x = p.getX() + 0.5D;
            y = p.getY();
            z = p.getZ() + 0.5D;
        }
        ScooterEntity scooter = new ScooterEntity(level, x, y, z, ctx.getRotation());
        ItemStack stack = ctx.getItemInHand();
        if (stack.hasTag() && stack.getTag().contains("Color")) {
            scooter.setColor(stack.getTag().getInt("Color"));
        }
        if (stack.hasCustomHoverName()) {
            scooter.setCustomName(stack.getHoverName());
        }
        if (!level.noCollision(scooter, scooter.getBoundingBox())) {
            return InteractionResult.FAIL;
        }
        if (!level.isClientSide) {
            level.addFreshEntity(scooter);
            level.playSound(null, x, y, z, SoundEvents.NETHERITE_BLOCK_PLACE, SoundSource.BLOCKS, 0.7F, 1.4F);
            level.gameEvent(ctx.getPlayer(), GameEvent.ENTITY_PLACE, scooter.position());
            Player player = ctx.getPlayer();
            if (player == null || !player.getAbilities().instabuild) {
                stack.shrink(1);
            }
        }
        return InteractionResult.sidedSuccess(level.isClientSide);
    }

    @Override
    public void appendHoverText(ItemStack stack, @Nullable Level level, List<Component> lines, TooltipFlag flag) {
        lines.add(Component.translatable("tooltip.cometscooter.scooter.1").withStyle(ChatFormatting.GRAY));
        lines.add(Component.translatable("tooltip.cometscooter.scooter.2").withStyle(ChatFormatting.AQUA));
        lines.add(Component.translatable("tooltip.cometscooter.scooter.3").withStyle(ChatFormatting.DARK_GRAY));
    }
}
