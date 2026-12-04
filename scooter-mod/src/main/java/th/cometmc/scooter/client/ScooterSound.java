package th.cometmc.scooter.client;

import net.minecraft.client.resources.sounds.AbstractTickableSoundInstance;
import net.minecraft.client.resources.sounds.SoundInstance;
import net.minecraft.sounds.SoundEvents;
import net.minecraft.sounds.SoundSource;
import net.minecraft.util.Mth;
import th.cometmc.scooter.ScooterEntity;

/** Electric-motor whine: silent when parked, rising in pitch with speed. */
public class ScooterSound extends AbstractTickableSoundInstance {
    private final ScooterEntity scooter;

    public ScooterSound(ScooterEntity scooter) {
        super(SoundEvents.BEACON_AMBIENT, SoundSource.NEUTRAL, SoundInstance.createUnseededRandom());
        this.scooter = scooter;
        this.looping = true;
        this.delay = 0;
        this.volume = 0.0F;
        this.x = scooter.getX();
        this.y = scooter.getY();
        this.z = scooter.getZ();
    }

    @Override
    public boolean canPlaySound() {
        return !scooter.isSilent();
    }

    @Override
    public boolean canStartSilent() {
        return true;
    }

    @Override
    public void tick() {
        if (scooter.isRemoved()) {
            stop();
            return;
        }
        x = scooter.getX();
        y = scooter.getY();
        z = scooter.getZ();
        float v = (float) Math.hypot(scooter.getX() - scooter.xo, scooter.getZ() - scooter.zo);
        volume = Mth.clamp(v * 2.0F, 0.0F, 0.6F);
        pitch = 0.7F + Mth.clamp(v * 3.0F, 0.0F, 1.3F);
    }
}
