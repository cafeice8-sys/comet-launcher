package th.cometmc.scooter.client;

import com.mojang.blaze3d.vertex.PoseStack;
import com.mojang.math.Axis;

import net.minecraft.client.renderer.MultiBufferSource;
import net.minecraft.client.renderer.RenderType;
import net.minecraft.client.renderer.entity.EntityRenderer;
import net.minecraft.client.renderer.entity.EntityRendererProvider;
import net.minecraft.client.renderer.texture.OverlayTexture;
import net.minecraft.resources.ResourceLocation;
import net.minecraft.util.Mth;
import th.cometmc.scooter.CometScooter;
import th.cometmc.scooter.ScooterEntity;

public class ScooterRenderer extends EntityRenderer<ScooterEntity> {
    private static final ResourceLocation TEXTURE =
            new ResourceLocation(CometScooter.MODID, "textures/entity/scooter.png");
    private static final ResourceLocation GLOW =
            new ResourceLocation(CometScooter.MODID, "textures/entity/scooter_glow.png");
    private static final float SCALE = 0.6F;

    private final ScooterModel model;

    public ScooterRenderer(EntityRendererProvider.Context ctx) {
        super(ctx);
        this.model = new ScooterModel(ctx.bakeLayer(ScooterModel.LAYER));
        this.shadowRadius = 0.45F;
    }

    @Override
    public void render(ScooterEntity e, float yaw, float partialTicks, PoseStack pose, MultiBufferSource buffers, int light) {
        pose.pushPose();
        pose.mulPose(Axis.YP.rotationDegrees(180.0F - yaw));
        pose.scale(-SCALE, -SCALE, SCALE);
        pose.translate(0.0D, -1.501D, 0.0D);

        model.pose(Mth.lerp(partialTicks, e.wheelRotO, e.wheelRot), Mth.lerp(partialTicks, e.steerO, e.steer));
        model.renderToBuffer(pose, buffers.getBuffer(model.renderType(TEXTURE)), light,
                OverlayTexture.NO_OVERLAY, 1.0F, 1.0F, 1.0F, 1.0F);

        int c = e.getColor();
        float r = ((c >> 16) & 0xFF) / 255.0F;
        float g = ((c >> 8) & 0xFF) / 255.0F;
        float b = (c & 0xFF) / 255.0F;
        model.renderToBuffer(pose, buffers.getBuffer(RenderType.eyes(GLOW)), 0xF000F0,
                OverlayTexture.NO_OVERLAY, r, g, b, 1.0F);

        pose.popPose();
        super.render(e, yaw, partialTicks, pose, buffers, light);
    }

    @Override
    public ResourceLocation getTextureLocation(ScooterEntity e) {
        return TEXTURE;
    }
}
