import * as Notifications from "expo-notifications"
import * as Speech from "expo-speech"
import { DatabaseService } from "./database"

class NotificationServiceClass {
  private voiceEnabled = true

  async scheduleNotification(
    medicineId: number,
    medicineName: string,
    dosage: string,
    time: string,
    frequency = "daily",
  ): Promise<string> {
    const [hours, minutes] = time.split(":").map(Number)

    const trigger: Notifications.NotificationTriggerInput = {
      hour: hours,
      minute: minutes,
      repeats: frequency === "daily",
    }

    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title: "Medicine Reminder",
        body: `Time to take ${dosage} of ${medicineName}`,
        sound: "default",
        priority: Notifications.AndroidNotificationPriority.HIGH,
        vibrate: [0, 250, 250, 250],
        data: {
          medicineId,
          medicineName,
          dosage,
          time,
        },
      },
      trigger,
    })

    return notificationId
  }

  async cancelNotification(notificationId: string): Promise<void> {
    await Notifications.cancelScheduledNotificationAsync(notificationId)
  }

  async cancelAllNotifications(): Promise<void> {
    await Notifications.cancelAllScheduledNotificationsAsync()
  }

  async rescheduleAllNotifications(): Promise<void> {
    // Cancel all existing notifications
    await this.cancelAllNotifications()

    // Get all medicines and reschedule
    const medicines = await DatabaseService.getAllMedicines()

    for (const medicine of medicines) {
      const times = JSON.parse(medicine.times)
      for (const time of times) {
        await this.scheduleNotification(medicine.id!, medicine.name, medicine.dosage, time, medicine.frequency)
      }
    }
  }

  async handleNotificationReceived(notification: Notifications.Notification): Promise<void> {
    const { medicineId, medicineName, dosage, time } = notification.request.content.data as any

    if (this.voiceEnabled) {
      const currentTime = new Date().toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      })

      const message = `It's ${currentTime}. Please take ${dosage} of ${medicineName}.`

      Speech.speak(message, {
        language: "en-US",
        pitch: 1.0,
        rate: 0.8,
      })
    }
  }

  setVoiceEnabled(enabled: boolean): void {
    this.voiceEnabled = enabled
  }

  isVoiceEnabled(): boolean {
    return this.voiceEnabled
  }

  async getScheduledNotifications(): Promise<Notifications.NotificationRequest[]> {
    return await Notifications.getAllScheduledNotificationsAsync()
  }
}

export const NotificationService = new NotificationServiceClass()

// Set up notification listener
Notifications.addNotificationReceivedListener((notification) => {
  NotificationService.handleNotificationReceived(notification)
})
