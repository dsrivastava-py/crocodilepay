import * as Haptics from 'expo-haptics';

export type SfxName = 'chomp' | 'rev' | 'nitro' | 'victory' | 'sad_hiss' | 'tap';

/**
 * Tactile & Cartoon SFX feedback helper.
 * Triggers crisp haptic patterns tailored to each Crocodile / Fortuner action
 * when `sfxEnabled` is true, with zero crash risk on devices without audio assets.
 */
export async function playCartoonFeedback(
  effect: SfxName,
  sfxEnabled: boolean
): Promise<void> {
  if (!sfxEnabled) return;

  try {
    switch (effect) {
      case 'tap':
        await Haptics.selectionAsync();
        break;
      case 'chomp':
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        break;
      case 'rev':
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        break;
      case 'nitro':
        await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        setTimeout(() => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
            () => {}
          );
        }, 90);
        break;
      case 'victory':
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        break;
      case 'sad_hiss':
        await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        break;
    }
  } catch {
    // Ignore haptic unavailability on emulators
  }
}
