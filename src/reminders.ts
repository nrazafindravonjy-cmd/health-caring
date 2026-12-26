import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { hhmm, mod, steps, type Settings } from './logic';

const CHANNEL = 'protocole';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
});

const ensureChannel = () => Notifications.setNotificationChannelAsync(CHANNEL, { name: 'Rappels du protocole', importance: Notifications.AndroidImportance.HIGH });

export const hasPermission = async () => Platform.OS !== 'web' && (await Notifications.getPermissionsAsync()).granted;

/** Sans l’accès « Alarmes et rappels », Android 12+ peut retarder un rappel jusqu’à une heure. */
export const isExact = async () => Platform.OS === 'web' || (await Notifications.getExactAlarmPermissionsAsync()).granted;
export const askExact = async () => (await Notifications.requestExactAlarmPermissionsAsync()).granted;

export async function askPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  // Android 13+ : le canal doit exister avant la demande d’autorisation.
  await ensureChannel();
  return (await Notifications.requestPermissionsAsync()).granted;
}

let queue: Promise<unknown> = Promise.resolve();

/** Reprogramme les rappels quotidiens, 10 min avant chaque étape clé. Tout reste sur le téléphone. */
export function syncReminders(s: Settings) {
  if (Platform.OS === 'web') return;
  queue = queue
    .then(async () => {
      await Notifications.cancelAllScheduledNotificationsAsync();
      if (!s.reminders) return;
      await ensureChannel();
      for (const x of steps(s).filter((y) => y.remind)) {
        const t = mod(x.at - 10);
        await Notifications.scheduleNotificationAsync({
          content: { title: `${hhmm(x.at)} : ${x.title}`, body: x.detail },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: Math.floor(t / 60), minute: t % 60, channelId: CHANNEL },
        });
      }
    })
    .catch(() => {});
}
