"use client"

import { View, Text, ScrollView, StyleSheet, TouchableOpacity, Switch, Alert } from "react-native"
import { useState, useEffect } from "react"
import { Ionicons } from "@expo/vector-icons"
import { NotificationService } from "../../services/notifications"
import AsyncStorage from "@react-native-async-storage/async-storage"

export default function SettingsScreen() {
  const [voiceEnabled, setVoiceEnabled] = useState(true)
  const [notificationSound, setNotificationSound] = useState("default")
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadSettings()
  }, [])

  const loadSettings = async () => {
    try {
      const voiceSetting = await AsyncStorage.getItem("voiceEnabled")
      const soundSetting = await AsyncStorage.getItem("notificationSound")

      if (voiceSetting !== null) {
        const enabled = JSON.parse(voiceSetting)
        setVoiceEnabled(enabled)
        NotificationService.setVoiceEnabled(enabled)
      }

      if (soundSetting !== null) {
        setNotificationSound(soundSetting)
      }
    } catch (error) {
      console.error("Error loading settings:", error)
    } finally {
      setLoading(false)
    }
  }

  const toggleVoice = async (enabled: boolean) => {
    try {
      setVoiceEnabled(enabled)
      NotificationService.setVoiceEnabled(enabled)
      await AsyncStorage.setItem("voiceEnabled", JSON.stringify(enabled))
    } catch (error) {
      console.error("Error saving voice setting:", error)
      Alert.alert("Error", "Failed to save voice setting")
    }
  }

  const changeNotificationSound = async (sound: string) => {
    try {
      setNotificationSound(sound)
      await AsyncStorage.setItem("notificationSound", sound)
      // Note: In a real app, you would update the notification sound here
      Alert.alert("Success", "Notification sound updated")
    } catch (error) {
      console.error("Error saving sound setting:", error)
      Alert.alert("Error", "Failed to save sound setting")
    }
  }

  const rescheduleNotifications = async () => {
    Alert.alert("Reschedule Notifications", "This will reschedule all your medicine reminders. Continue?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Reschedule",
        onPress: async () => {
          try {
            await NotificationService.rescheduleAllNotifications()
            Alert.alert("Success", "All notifications have been rescheduled")
          } catch (error) {
            console.error("Error rescheduling notifications:", error)
            Alert.alert("Error", "Failed to reschedule notifications")
          }
        },
      },
    ])
  }

  const clearAllData = async () => {
    Alert.alert(
      "Clear All Data",
      "This will delete all your medicines and history. This action cannot be undone. Are you sure?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear All",
          style: "destructive",
          onPress: async () => {
            try {
              // This would require implementing a clear all method in DatabaseService
              Alert.alert("Feature Coming Soon", "This feature will be available in a future update")
            } catch (error) {
              console.error("Error clearing data:", error)
              Alert.alert("Error", "Failed to clear data")
            }
          },
        },
      ],
    )
  }

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading settings...</Text>
        </View>
      </View>
    )
  }

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
        {/* Notification Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Notifications</Text>

          <View style={styles.settingItem}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingTitle}>Voice Reminders</Text>
              <Text style={styles.settingSubtitle}>Speak medicine name and dosage when notification appears</Text>
            </View>
            <Switch
              value={voiceEnabled}
              onValueChange={toggleVoice}
              trackColor={{ false: "#e2e8f0", true: "#4f46e5" }}
              thumbColor="#ffffff"
            />
          </View>

          <TouchableOpacity style={styles.settingItem} onPress={() => {}}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingTitle}>Notification Sound</Text>
              <Text style={styles.settingSubtitle}>Current: {notificationSound}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#94a3b8" />
          </TouchableOpacity>
        </View>

        {/* App Settings */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>App Settings</Text>

          <TouchableOpacity style={styles.settingItem} onPress={rescheduleNotifications}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingTitle}>Reschedule Notifications</Text>
              <Text style={styles.settingSubtitle}>Refresh all medicine reminders</Text>
            </View>
            <Ionicons name="refresh" size={20} color="#4f46e5" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.settingItem} onPress={() => {}}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingTitle}>Export Data</Text>
              <Text style={styles.settingSubtitle}>Backup your medicines and history</Text>
            </View>
            <Ionicons name="download-outline" size={20} color="#4f46e5" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.settingItem} onPress={() => {}}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingTitle}>Import Data</Text>
              <Text style={styles.settingSubtitle}>Restore from backup</Text>
            </View>
            <Ionicons name="cloud-upload-outline" size={20} color="#4f46e5" />
          </TouchableOpacity>
        </View>

        {/* About */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About</Text>

          <View style={styles.settingItem}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingTitle}>Version</Text>
              <Text style={styles.settingSubtitle}>1.0.0</Text>
            </View>
          </View>

          <TouchableOpacity style={styles.settingItem} onPress={() => {}}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingTitle}>Privacy Policy</Text>
              <Text style={styles.settingSubtitle}>How we handle your data</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#94a3b8" />
          </TouchableOpacity>

          <TouchableOpacity style={styles.settingItem} onPress={() => {}}>
            <View style={styles.settingInfo}>
              <Text style={styles.settingTitle}>Terms of Service</Text>
              <Text style={styles.settingSubtitle}>App usage terms</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#94a3b8" />
          </TouchableOpacity>
        </View>

        {/* Danger Zone */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: "#ef4444" }]}>Danger Zone</Text>

          <TouchableOpacity style={[styles.settingItem, styles.dangerItem]} onPress={clearAllData}>
            <View style={styles.settingInfo}>
              <Text style={[styles.settingTitle, { color: "#ef4444" }]}>Clear All Data</Text>
              <Text style={styles.settingSubtitle}>Delete all medicines and history</Text>
            </View>
            <Ionicons name="trash-outline" size={20} color="#ef4444" />
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>MedReminder - Your Health Companion</Text>
          <Text style={styles.footerSubtext}>All data is stored locally on your device</Text>
        </View>
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },
  scrollView: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    fontSize: 16,
    color: "#64748b",
    fontWeight: "500",
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#1e293b",
    marginBottom: 16,
    paddingHorizontal: 20,
  },
  settingItem: {
    backgroundColor: "#ffffff",
    paddingHorizontal: 20,
    paddingVertical: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
  },
  settingInfo: {
    flex: 1,
    marginRight: 16,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: "500",
    color: "#1e293b",
    marginBottom: 2,
  },
  settingSubtitle: {
    fontSize: 14,
    color: "#64748b",
    lineHeight: 20,
  },
  dangerItem: {
    borderBottomColor: "#fecaca",
  },
  footer: {
    alignItems: "center",
    paddingVertical: 32,
    paddingHorizontal: 20,
  },
  footerText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#4f46e5",
    marginBottom: 4,
  },
  footerSubtext: {
    fontSize: 12,
    color: "#94a3b8",
    textAlign: "center",
  },
})
