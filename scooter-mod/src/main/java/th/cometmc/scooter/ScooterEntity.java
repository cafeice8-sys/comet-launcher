package th.cometmc.scooter;

import java.util.ArrayList;
import java.util.List;

import javax.annotation.Nullable;

import net.minecraft.core.BlockPos;
import net.minecraft.nbt.CompoundTag;
import net.minecraft.network.protocol.Packet;
import net.minecraft.network.protocol.game.ClientGamePacketListener;
import net.minecraft.network.protocol.game.ClientboundAddEntityPacket;
import net.minecraft.network.syncher.EntityDataAccessor;
import net.minecraft.network.syncher.EntityDataSerializers;
import net.minecraft.network.syncher.SynchedEntityData;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.util.Mth;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.damagesource.DamageSource;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.entity.EntityType;
import net.minecraft.world.entity.LivingEntity;
import net.minecraft.world.entity.MoverType;
import net.minecraft.world.entity.Pose;
import net.minecraft.world.entity.player.Player;
import net.minecraft.world.entity.vehicle.DismountHelper;
import net.minecraft.world.item.DyeItem;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.GameRules;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.gameevent.GameEvent;
import net.minecraft.world.phys.AABB;
import net.minecraft.world.phys.Vec3;

/**
 * A stand-up electric scooter. The rider drives it with W/S (throttle, brake, reverse) and A/D (steer).
 * Like a boat, the rider's own client simulates the movement and the server accepts it through the
 * vanilla vehicle-move packets, so driving feels instant even on a laggy server.
 */
public class ScooterEntity extends Entity {
    private static final EntityDataAccessor<Integer> COLOR =
            SynchedEntityData.defineId(ScooterEntity.class, EntityDataSerializers.INT);

    public static final int DEFAULT_COLOR = 0x3FE6FF;
    /** Blocks per tick. 0.42 b/t = 30 km/h. */
    public static final float MAX_SPEED = 0.42F;
    public static final float MAX_REVERSE = 0.09F;
    /** Height of the deck top above the scooter's feet, in blocks (model y 18 at 0.6 scale). */
    public static final double DECK_HEIGHT = 0.225D;
    public static final double RIDER_BACK = 0.06D;
    public static final float WHEEL_RADIUS = 4.5F * 0.6F / 16F;
    private static final float TAU = (float) (Math.PI * 2);

    private float speed;
    private float deltaYaw;
    private float damage;

    private int lerpSteps;
    private double lerpX, lerpY, lerpZ, lerpYRot;

    // client-side animation state, read by the renderer
    public float wheelRot, wheelRotO, steer, steerO;

    public ScooterEntity(EntityType<? extends ScooterEntity> type, Level level) {
        super(type, level);
        this.blocksBuilding = true;
        this.setMaxUpStep(1.0F);
    }

    public ScooterEntity(Level level, double x, double y, double z, float yaw) {
        this(CometScooter.SCOOTER.get(), level);
        this.setPos(x, y, z);
        this.setYRot(yaw);
        this.yRotO = yaw;
        this.xo = x;
        this.yo = y;
        this.zo = z;
    }

    // ------------------------------------------------------------------ data

    @Override
    protected void defineSynchedData() {
        this.entityData.define(COLOR, DEFAULT_COLOR);
    }

    public int getColor() {
        return this.entityData.get(COLOR);
    }

    public void setColor(int color) {
        this.entityData.set(COLOR, color & 0xFFFFFF);
    }

    @Override
    protected void readAdditionalSaveData(CompoundTag tag) {
        if (tag.contains("Color")) {
            setColor(tag.getInt("Color"));
        }
    }

    @Override
    protected void addAdditionalSaveData(CompoundTag tag) {
        tag.putInt("Color", getColor());
    }

    @Override
    public Packet<ClientGamePacketListener> getAddEntityPacket() {
        return new ClientboundAddEntityPacket(this);
    }

    // ------------------------------------------------------------------ driving

    /** True on the side that moves this scooter: the rider's own client, or the server when nobody rides it. */
    public boolean isLocallySimulated() {
        LivingEntity controller = getControllingPassenger();
        if (controller instanceof Player player) {
            return player.isLocalPlayer();
        }
        return !level().isClientSide;
    }

    @Override
    public boolean isControlledByLocalInstance() {
        return isLocallySimulated();
    }

    @Nullable
    @Override
    public LivingEntity getControllingPassenger() {
        Entity first = getFirstPassenger();
        return first instanceof Player player ? player : null;
    }

    public Vec3 forward() {
        float r = getYRot() * Mth.DEG_TO_RAD;
        return new Vec3(-Mth.sin(r), 0, Mth.cos(r));
    }

    @Override
    public void tick() {
        float yawBefore = getYRot();
        super.tick();
        if (damage > 0) {
            damage = Math.max(0, damage - 0.5F);
        }
        tickLerp();

        if (isLocallySimulated()) {
            yawBefore = getYRot();
            LivingEntity rider = getControllingPassenger();
            float throttle = rider != null ? rider.zza : 0;
            float side = rider != null ? rider.xxa : 0;
            drive(throttle, side);

            Vec3 dir = forward();
            double vy = getDeltaMovement().y;
            vy = onGround() ? -0.04D : Math.max(-3.0D, (vy - 0.08D) * 0.98D);
            if (isInWater()) {
                speed *= 0.85F;
                vy = Math.max(vy, -0.03D);
            }
            setDeltaMovement(dir.x * speed, vy, dir.z * speed);
            move(MoverType.SELF, getDeltaMovement());
            if (horizontalCollision) {
                speed *= 0.5F;
            }
            deltaYaw = Mth.wrapDegrees(getYRot() - yawBefore);
        } else {
            setDeltaMovement(Vec3.ZERO);
            deltaYaw = 0;
        }

        if (level().isClientSide) {
            animate();
        }
        checkInsideBlocks();
    }

    private void drive(float throttle, float side) {
        boolean grounded = onGround() || isInWater();
        if (throttle > 0 && grounded) {
            speed += speed < 0 ? 0.03F : 0.012F * (1F - 0.6F * speed / MAX_SPEED);
        } else if (throttle < 0 && grounded) {
            speed -= speed > 0 ? 0.03F : 0.006F;
        } else {
            speed *= grounded ? 0.97F : 0.995F;
            if (Math.abs(speed) < 0.003F) {
                speed = 0;
            }
        }
        speed = Mth.clamp(speed, -MAX_REVERSE, MAX_SPEED);

        if (side != 0) {
            float abs = Math.abs(speed);
            float grip = Math.min(1F, abs / 0.08F);
            float rate = (1.6F + 3.2F * grip) * (1F - 0.35F * Math.min(1F, abs / MAX_SPEED));
            // A (positive xxa) turns left, which lowers yaw in Minecraft
            setYRot(getYRot() - Math.signum(side) * rate);
        }
    }

    private void animate() {
        wheelRotO = wheelRot;
        steerO = steer;
        Vec3 dir = forward();
        double moved = (getX() - xo) * dir.x + (getZ() - zo) * dir.z;
        wheelRot += (float) (moved / WHEEL_RADIUS);
        if (wheelRot > TAU) {
            wheelRot -= TAU;
            wheelRotO -= TAU;
        } else if (wheelRot < -TAU) {
            wheelRot += TAU;
            wheelRotO += TAU;
        }
        float turn = Mth.wrapDegrees(getYRot() - yRotO);
        float target = Mth.clamp(turn * 0.12F, -0.45F, 0.45F);
        steer += (target - steer) * 0.35F;
    }

    /** Speed over the ground in km/h, measured from the last tick's movement (works for every client). */
    public int speedKmh() {
        return Math.round((float) Math.hypot(getX() - xo, getZ() - zo) * 20F * 3.6F);
    }

    // ------------------------------------------------------------------ network smoothing (other players' scooters)

    @Override
    public void lerpTo(double x, double y, double z, float yRot, float xRot, int steps, boolean teleport) {
        this.lerpX = x;
        this.lerpY = y;
        this.lerpZ = z;
        this.lerpYRot = yRot;
        this.lerpSteps = 10;
    }

    private void tickLerp() {
        if (isLocallySimulated()) {
            lerpSteps = 0;
            syncPacketPositionCodec(getX(), getY(), getZ());
        }
        if (lerpSteps > 0) {
            double x = getX() + (lerpX - getX()) / lerpSteps;
            double y = getY() + (lerpY - getY()) / lerpSteps;
            double z = getZ() + (lerpZ - getZ()) / lerpSteps;
            double yaw = Mth.wrapDegrees(lerpYRot - getYRot());
            setYRot(getYRot() + (float) yaw / lerpSteps);
            --lerpSteps;
            setPos(x, y, z);
            setRot(getYRot(), getXRot());
        }
    }

    // ------------------------------------------------------------------ riding

    @Override
    protected boolean canAddPassenger(Entity passenger) {
        return getPassengers().isEmpty() && passenger instanceof Player;
    }

    @Override
    public boolean shouldRiderSit() {
        return false; // the rider stands on the deck
    }

    @Override
    protected void positionRider(Entity passenger, Entity.MoveFunction move) {
        if (!hasPassenger(passenger)) {
            return;
        }
        Vec3 dir = forward();
        move.accept(passenger,
                getX() - dir.x * RIDER_BACK,
                getY() + DECK_HEIGHT,
                getZ() - dir.z * RIDER_BACK);
        if (deltaYaw != 0) {
            passenger.setYRot(passenger.getYRot() + deltaYaw);
            passenger.setYHeadRot(passenger.getYHeadRot() + deltaYaw);
        }
        clampRotation(passenger);
    }

    protected void clampRotation(Entity passenger) {
        if (passenger instanceof LivingEntity living) {
            living.setYBodyRot(getYRot());
        }
        float rel = Mth.wrapDegrees(passenger.getYRot() - getYRot());
        float clamped = Mth.clamp(rel, -110.0F, 110.0F);
        passenger.yRotO += clamped - rel;
        passenger.setYRot(passenger.getYRot() + clamped - rel);
        passenger.setYHeadRot(passenger.getYRot());
    }

    @Override
    public void onPassengerTurned(Entity passenger) {
        clampRotation(passenger);
    }

    @Override
    public Vec3 getDismountLocationForPassenger(LivingEntity passenger) {
        Vec3 v = getCollisionHorizontalEscapeVector(getBbWidth() * Mth.SQRT_OF_TWO, passenger.getBbWidth(), passenger.getYRot());
        double x = getX() + v.x;
        double z = getZ() + v.z;
        BlockPos pos = BlockPos.containing(x, getBoundingBox().maxY, z);
        BlockPos below = pos.below();
        if (!level().isWaterAt(below)) {
            List<Vec3> spots = new ArrayList<>();
            double h = level().getBlockFloorHeight(pos);
            if (DismountHelper.isBlockFloorValid(h)) {
                spots.add(new Vec3(x, pos.getY() + h, z));
            }
            double h2 = level().getBlockFloorHeight(below);
            if (DismountHelper.isBlockFloorValid(h2)) {
                spots.add(new Vec3(x, below.getY() + h2, z));
            }
            for (Pose pose : passenger.getDismountPoses()) {
                for (Vec3 spot : spots) {
                    if (DismountHelper.canDismountTo(level(), spot, passenger, pose)) {
                        passenger.setPose(pose);
                        return spot;
                    }
                }
            }
        }
        return super.getDismountLocationForPassenger(passenger);
    }

    // ------------------------------------------------------------------ interaction

    @Override
    public InteractionResult interact(Player player, InteractionHand hand) {
        ItemStack held = player.getItemInHand(hand);
        if (held.getItem() instanceof DyeItem dye) {
            if (!level().isClientSide) {
                setColor(dye.getDyeColor().getTextColor());
                playSound(SoundEvents.DYE_USE, 1.0F, 1.0F);
            }
            return InteractionResult.sidedSuccess(level().isClientSide);
        }
        if (player.isSecondaryUseActive()) {
            if (isVehicle()) {
                return InteractionResult.PASS;
            }
            if (!level().isClientSide) {
                ItemStack stack = toItem();
                if (!player.getInventory().add(stack)) {
                    spawnAtLocation(stack);
                }
                level().playSound(null, getX(), getY(), getZ(), SoundEvents.ITEM_PICKUP, SoundSource.PLAYERS, 0.4F, 1.2F);
                discard();
            }
            return InteractionResult.sidedSuccess(level().isClientSide);
        }
        if (isVehicle()) {
            return InteractionResult.PASS;
        }
        if (!level().isClientSide) {
            if (player.startRiding(this)) {
                level().playSound(null, getX(), getY(), getZ(), SoundEvents.NOTE_BLOCK_CHIME.get(), SoundSource.NEUTRAL, 0.5F, 1.6F);
                return InteractionResult.CONSUME;
            }
            return InteractionResult.PASS;
        }
        return InteractionResult.SUCCESS;
    }

    @Override
    public boolean hurt(DamageSource source, float amount) {
        if (isInvulnerableTo(source)) {
            return false;
        }
        if (level().isClientSide || isRemoved()) {
            return true;
        }
        if (source.getEntity() instanceof Player p && p.getAbilities().instabuild) {
            discard();
            return true;
        }
        damage += amount * 10.0F;
        markHurt();
        gameEvent(GameEvent.ENTITY_DAMAGE, source.getEntity());
        playSound(SoundEvents.METAL_HIT, 0.8F, 1.2F);
        if (damage > 30.0F) {
            if (level().getGameRules().getBoolean(GameRules.RULE_DOENTITYDROPS)) {
                spawnAtLocation(toItem());
            }
            discard();
        }
        return true;
    }

    public ItemStack toItem() {
        ItemStack stack = new ItemStack(CometScooter.SCOOTER_ITEM.get());
        if (getColor() != DEFAULT_COLOR) {
            stack.getOrCreateTag().putInt("Color", getColor());
        }
        if (hasCustomName()) {
            stack.setHoverName(getCustomName());
        }
        return stack;
    }

    @Override
    public ItemStack getPickResult() {
        return toItem();
    }

    @Override
    public boolean isPickable() {
        return !isRemoved();
    }

    @Override
    public AABB getBoundingBoxForCulling() {
        return getBoundingBox().inflate(1.0D, 1.0D, 1.0D);
    }
}
