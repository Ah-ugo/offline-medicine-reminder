/** @format */

import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { Link } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { DatabaseService } from '../../services/database';
import { NotificationService } from '../../services/notifications';

interface Medicine {
  id: number;
  name: string;
  dosage: string;
  times: string[];
  frequency: string;
  created_at: string;
}

interface MedicineSchedule {
  medicine: Medicine;
  time: string;
  status: 'pending' | 'taken' | 'missed';
  scheduleId?: string;
}

export default function HomeScreen() {
  const [todaySchedule, setTodaySchedule] = useState<MedicineSchedule[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      loadTodaySchedule();
    }, [])
  );

  const loadTodaySchedule = async () => {
    try {
      const medicines = await DatabaseService.getAllMedicines();
      const today = new Date().toDateString();
      const schedule: MedicineSchedule[] = [];

      for (const medicine of medicines) {
        const times = JSON.parse(medicine.times);
        for (const time of times) {
          const status = await DatabaseService.getMedicineStatus(
            medicine.id,
            today,
            time
          );
          schedule.push({
            medicine,
            time,
            status: status || 'pending',
          });
        }
      }

      // Sort by time
      schedule.sort((a, b) => {
        const timeA = new Date(`2000-01-01 ${a.time}`).getTime();
        const timeB = new Date(`2000-01-01 ${b.time}`).getTime();
        return timeA - timeB;
      });

      setTodaySchedule(schedule);
    } catch (error) {
      console.error('Error loading schedule:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadTodaySchedule();
  }, []);

  const markMedicine = async (
    item: MedicineSchedule,
    status: 'taken' | 'missed'
  ) => {
    try {
      const today = new Date().toDateString();
      await DatabaseService.recordMedicineStatus(
        item.medicine.id,
        today,
        item.time,
        status,
        new Date().toISOString()
      );

      // Cancel notification if taken
      if (status === 'taken' && item.scheduleId) {
        await NotificationService.cancelNotification(item.scheduleId);
      }

      loadTodaySchedule();
    } catch (error) {
      Alert.alert('Error', 'Failed to update medicine status');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'taken':
        return '#10b981';
      case 'missed':
        return '#ef4444';
      default:
        return '#6b7280';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'taken':
        return 'checkmark-circle';
      case 'missed':
        return 'close-circle';
      default:
        return 'time-outline';
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading your medicines...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View style={styles.header}>
          <Text style={styles.dateText}>
            {new Date().toLocaleDateString('en-US', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </Text>
          <Text style={styles.greetingText}>
            {todaySchedule.length === 0
              ? 'No medicines scheduled for today'
              : `${todaySchedule.length} medicine${
                  todaySchedule.length > 1 ? 's' : ''
                } scheduled`}
          </Text>
        </View>

        {todaySchedule.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name='medical-outline' size={64} color='#cbd5e1' />
            <Text style={styles.emptyTitle}>No medicines today</Text>
            <Text style={styles.emptySubtitle}>
              Add your first medicine to get started with reminders
            </Text>
            <Link href='/add-medicine' asChild>
              <TouchableOpacity style={styles.addButton}>
                <Ionicons name='add' size={20} color='#ffffff' />
                <Text style={styles.addButtonText}>Add Medicine</Text>
              </TouchableOpacity>
            </Link>
          </View>
        ) : (
          <View style={styles.scheduleContainer}>
            {todaySchedule.map((item, index) => (
              <View
                key={`${item.medicine.id}-${item.time}`}
                style={styles.medicineCard}
              >
                <TouchableOpacity
                  style={styles.medicineHeader}
                  onPress={() => {
                    // router.push(`/edit-medicine/${item.medicine.id}`)
                  }}
                >
                  <View style={styles.medicineInfo}>
                    <Text style={styles.medicineName}>
                      {item.medicine.name}
                    </Text>
                    <Text style={styles.medicineDosage}>
                      {item.medicine.dosage}
                    </Text>
                  </View>
                  <View style={styles.timeContainer}>
                    <Text style={styles.timeText}>{item.time}</Text>
                    <Ionicons
                      name={getStatusIcon(item.status)}
                      size={24}
                      color={getStatusColor(item.status)}
                    />
                  </View>
                </TouchableOpacity>

                {item.status === 'pending' && (
                  <View style={styles.actionButtons}>
                    <TouchableOpacity
                      style={[styles.actionButton, styles.takenButton]}
                      onPress={() => markMedicine(item, 'taken')}
                    >
                      <Ionicons name='checkmark' size={16} color='#ffffff' />
                      <Text style={styles.actionButtonText}>Taken</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.actionButton, styles.missedButton]}
                      onPress={() => markMedicine(item, 'missed')}
                    >
                      <Ionicons name='close' size={16} color='#ffffff' />
                      <Text style={styles.actionButtonText}>Missed</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      <Link href='/add-medicine' asChild>
        <TouchableOpacity style={styles.fab}>
          <Ionicons name='add' size={24} color='#ffffff' />
        </TouchableOpacity>
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  scrollView: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#64748b',
    fontWeight: '500',
  },
  header: {
    padding: 20,
    paddingBottom: 16,
  },
  dateText: {
    fontSize: 24,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 4,
  },
  greetingText: {
    fontSize: 16,
    color: '#64748b',
    fontWeight: '500',
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
    paddingTop: 80,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#374151',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 32,
  },
  addButton: {
    backgroundColor: '#4f46e5',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 8,
  },
  addButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  scheduleContainer: {
    paddingHorizontal: 20,
    paddingBottom: 100,
  },
  medicineCard: {
    backgroundColor: '#ffffff',
    borderRadius: 16,
    padding: 20,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  medicineHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  medicineInfo: {
    flex: 1,
  },
  medicineName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 4,
  },
  medicineDosage: {
    fontSize: 14,
    color: '#64748b',
    fontWeight: '500',
  },
  timeContainer: {
    alignItems: 'flex-end',
    gap: 4,
  },
  timeText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#4f46e5',
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    gap: 6,
  },
  takenButton: {
    backgroundColor: '#10b981',
  },
  missedButton: {
    backgroundColor: '#ef4444',
  },
  actionButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  fab: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#4f46e5',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
});
