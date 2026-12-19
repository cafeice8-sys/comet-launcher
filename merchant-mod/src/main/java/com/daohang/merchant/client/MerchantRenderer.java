package com.daohang.merchant.client;

import com.daohang.merchant.MerchantEntity;
import com.mojang.blaze3d.vertex.PoseStack;
import net.minecraft.ChatFormatting;
import net.minecraft.client.model.PlayerModel;
import net.minecraft.client.model.geom.ModelLayers;
import net.minecraft.client.renderer.MultiBufferSource;
import net.minecraft.client.renderer.entity.EntityRendererProvider;
import net.minecraft.client.renderer.entity.LivingEntityRenderer;
import net.minecraft.client.renderer.entity.layers.ItemInHandLayer;
import net.minecraft.client.resources.DefaultPlayerSkin;
import net.minecraft.network.chat.Component;
import net.minecraft.resources.ResourceLocation;

/** Draws the merchant with the player model (wide or slim) and a skin in the Dao Hang Skin / MagicSkin PNG format. */
public class MerchantRenderer extends LivingEntityRenderer<MerchantEntity, PlayerModel<MerchantEntity>> {
    private static final Component HINT = Component.translatable("daohangmerchant.hint").withStyle(ChatFormatting.AQUA);
    private final PlayerModel<MerchantEntity> wide;
    private final PlayerModel<MerchantEntity> slim;

    public MerchantRenderer(EntityRendererProvider.Context ctx) {
        super(ctx, new PlayerModel<>(ctx.bakeLayer(ModelLayers.PLAYER), false), 0.5F);
        this.wide = this.model;
        this.slim = new PlayerModel<>(ctx.bakeLayer(ModelLayers.PLAYER_SLIM), true);
        addLayer(new ItemInHandLayer<>(this, ctx.getItemInHandRenderer()));
    }

    private static ClientSkins.Preview preview(MerchantEntity e) {
        return ClientSkins.PREVIEW.get(e.getId());
    }

    @Override
    public void render(MerchantEntity e, float yaw, float partialTicks, PoseStack pose, MultiBufferSource buffers, int light) {
        ClientSkins.Preview p = preview(e);
        this.model = (p != null ? p.slim() : e.isSlim()) ? slim : wide;
        super.render(e, yaw, partialTicks, pose, buffers, light);
    }

    @Override
    public ResourceLocation getTextureLocation(MerchantEntity e) {
        ClientSkins.Preview p = preview(e);
        ClientSkins.Tex t = ClientSkins.get(p != null ? p.hash() : e.getSkin());
        return t != null ? t.rl() : DefaultPlayerSkin.getDefaultSkin();
    }

    @Override
    protected void scale(MerchantEntity e, PoseStack pose, float partialTicks) {
        pose.scale(0.9375F, 0.9375F, 0.9375F);
    }

    @Override
    protected boolean shouldShowName(MerchantEntity e) {
        return !ClientSkins.suppressName && e.hasCustomName() && super.shouldShowName(e);
    }

    @Override
    protected void renderNameTag(MerchantEntity e, Component name, PoseStack pose, MultiBufferSource buffers, int light) {
        pose.pushPose();
        pose.translate(0.0F, 0.27F, 0.0F);
        super.renderNameTag(e, name, pose, buffers, light);
        pose.popPose();
        super.renderNameTag(e, HINT, pose, buffers, light);
    }
}
