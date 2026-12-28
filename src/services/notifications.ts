import {
  AndroidImportance,
  cancelScheduledNotificationAsync,
  getAllScheduledNotificationsAsync,
  getPermissionsAsync,
  IosAuthorizationStatus,
  requestPermissionsAsync,
  SchedulableTriggerInputTypes,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
  type DateTriggerInput,
  type NotificationPermissionsStatus,
} from 'expo-notifications';
import { Platform } from 'react-native';

export const REMINDER_CHANNEL_ID = 'magnanakaw-reminders';

export interface ReminderEventInput {
  id: number;
  title: string;
  subjectCode: string;
  dueAt: string;
}

function isPermissionGranted(status: NotificationPermissionsStatus): boolean {
  return status.granted || status.ios?.status === IosAuthorizationStatus.PROVISIONAL;
}

function formatOffsetLabel(offsetMinutes: number): string {
  if (offsetMinutes <= 0) {
    return 'due now';
  }
  if (offsetMinutes < 60) {
    return `due in ${offsetMinutes} min`;
  }
  if (offsetMinutes < 1440) {
    const hours = Math.round(offsetMinutes / 60);
    return `due in ${hours} hr`;
  }
  const days = Math.round(offsetMinutes / 1440);
  return `due in ${days} ${days === 1 ? 'day' : 'days'}`;
}

function buildReminderIdentifier(eventId: number, offsetMinutes: number): string {
  return `event-${eventId}-${offsetMinutes}`;
}

export async function configureNotifications(): Promise<void> {
  setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });

  if (Platform.OS === 'android') {
    await setNotificationChannelAsync(REMINDER_CHANNEL_ID, {
      name: 'Deadline Reminders',
      description: 'Upcoming academic deadlines and exam reminders',
      importance: AndroidImportance.HIGH,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF453A',
      sound: 'default',
    });
  }
}

export async function requestNotificationPermission(): Promise<boolean> {
  const existing = await getPermissionsAsync();
  if (isPermissionGranted(existing)) {
    return true;
  }

  const requested = await requestPermissionsAsync({
    ios: {
      allowAlert: true,
      allowBadge: true,
      allowSound: true,
    },
  });

  return isPermissionGranted(requested);
}

export async function cancelEventReminders(eventId: number): Promise<void> {
  const scheduled = await getAllScheduledNotificationsAsync();
  const prefix = `event-${eventId}-`;

  const matching = scheduled.filter(
    (request) =>
      request.content.data?.eventId === eventId || request.identifier.startsWith(prefix)
  );

  if (matching.length === 0) {
    return;
  }

  await Promise.all(
    matching.map((request) => cancelScheduledNotificationAsync(request.identifier))
  );
}

export async function scheduleEventReminders(
  event: ReminderEventInput,
  offsetsMinutes: number[]
): Promise<string[]> {
  await cancelEventReminders(event.id);

  const dueTimestamp = Date.parse(event.dueAt);
  if (Number.isNaN(dueTimestamp)) {
    return [];
  }

  const now = Date.now();
  const uniqueOffsets = Array.from(
    new Set(offsetsMinutes.filter((offset) => Number.isFinite(offset) && offset >= 0))
  );

  const scheduledIds: string[] = [];

  for (const offset of uniqueOffsets) {
    const triggerTimestamp = dueTimestamp - offset * 60_000;
    if (triggerTimestamp <= now) {
      continue;
    }

    const trigger: DateTriggerInput = {
      type: SchedulableTriggerInputTypes.DATE,
      date: new Date(triggerTimestamp),
      ...(Platform.OS === 'android' ? { channelId: REMINDER_CHANNEL_ID } : {}),
    };

    const identifier = await scheduleNotificationAsync({
      identifier: buildReminderIdentifier(event.id, offset),
      content: {
        title: `[${event.subjectCode}] ${event.title}`,
        body: `${event.title} is ${formatOffsetLabel(offset)}.`,
        sound: 'default',
        data: {
          eventId: event.id,
          subjectCode: event.subjectCode,
          offsetMinutes: offset,
        },
      },
      trigger,
    });

    scheduledIds.push(identifier);
  }

  return scheduledIds;
}
