/** @format */

import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { DatabaseService } from '../../services/database';

interface MedicineHistory {
  id: number;
  medicine_id: number;
  date: string;
  time: string;
  status: 'taken' | 'missed';
  timestamp: string;
  medicine_name: string;
}

interface AdherenceStats {
  taken: number;
  missed: number;
  total: number;
  percentage: number;
}

export default function HistoryScreen() {
  const [history, setHistory] = useState<MedicineHistory[]>([]);
  const [stats, setStats] = useState<AdherenceStats>({
    taken: 0,
    missed: 0,
    total: 0,
    percentage: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState<7 | 30 | 90>(30);

  useFocusEffect(
    useCallback(() => {
      loadHistory();
    }, [selectedPeriod])
  );

  const loadHistory = async () => {
    try {
      const historyData = await DatabaseService.getMedicineHistory(
        undefined,
        selectedPeriod
      );
      const statsData = await DatabaseService.getAdherenceStats(selectedPeriod);

      setHistory(historyData);
      setStats({
        ...statsData,
        percentage:
          statsData.total > 0
            ? Math.round((statsData.taken / statsData.total) * 100)
            : 0,
      });
    } catch (error) {
      console.error('Error loading history:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadHistory();
  }, [selectedPeriod]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return 'Today';
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      });
    }
  };

  const groupHistoryByDate = (history: MedicineHistory[]) => {
    const grouped: { [key: string]: MedicineHistory[] } = {};

    history.forEach((item) => {
      const date = item.date;
      if (!grouped[date]) {
        grouped[date] = [];
      }
      grouped[date].push(item);
    });

    // Sort dates in descending order
    const sortedDates = Object.keys(grouped).sort(
      (a, b) => new Date(b).getTime() - new Date(a).getTime()
    );

    return sortedDates.map((date) => ({
      date,
      items: grouped[date].sort((a, b) => a.time.localeCompare(b.time)),
    }));
  };

  const getStatusColor = (status: string) => {
    return status === 'taken' ? '#10b981' : '#ef4444';
  };

  const getStatusIcon = (status: string) => {
    return status === 'taken' ? 'checkmark-circle' : 'close-circle';
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading history...</Text>
        </View>
      </View>
    );
  }

  const groupedHistory = groupHistoryByDate(history);

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Period Selector */}
        <View style={styles.periodSelector}>
          {[7, 30, 90].map((period) => (
            <TouchableOpacity
              key={period}
              style={[
                styles.periodButton,
                selectedPeriod === period && styles.periodButtonActive,
              ]}
              onPress={() => setSelectedPeriod(period as 7 | 30 | 90)}
            >
              <Text
                style={[
                  styles.periodButtonText,
                  selectedPeriod === period && styles.periodButtonTextActive,
                ]}
              >
                {period} days
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Statistics Cards */}
        <View style={styles.statsContainer}>
          <View style={styles.statsCard}>
            <View style={styles.statsHeader}>
              <Text style={styles.statsTitle}>Adherence Rate</Text>
              <Ionicons name='trending-up' size={20} color='#4f46e5' />
            </View>
            <Text style={styles.statsPercentage}>{stats.percentage}%</Text>
            <Text style={styles.statsSubtitle}>
              {stats.taken} of {stats.total} doses taken
            </Text>
          </View>

          <View style={styles.statsRow}>
            <View style={[styles.statsCard, styles.statsCardSmall]}>
              <View style={styles.statsHeader}>
                <Text style={styles.statsTitle}>Taken</Text>
                <Ionicons name='checkmark-circle' size={16} color='#10b981' />
              </View>
              <Text style={[styles.statsNumber, { color: '#10b981' }]}>
                {stats.taken}
              </Text>
            </View>

            <View style={[styles.statsCard, styles.statsCardSmall]}>
              <View style={styles.statsHeader}>
                <Text style={styles.statsTitle}>Missed</Text>
                <Ionicons name='close-circle' size={16} color='#ef4444' />
              </View>
              <Text style={[styles.statsNumber, { color: '#ef4444' }]}>
                {stats.missed}
              </Text>
            </View>
          </View>
        </View>

        {/* History List */}
        <View style={styles.historyContainer}>
          {groupedHistory.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name='calendar-outline' size={64} color='#cbd5e1' />
              <Text style={styles.emptyTitle}>No history yet</Text>
              <Text style={styles.emptySubtitle}>
                Start taking your medicines to see your adherence history here
              </Text>
            </View>
          ) : (
            groupedHistory.map((group) => (
              <View key={group.date} style={styles.dateGroup}>
                <Text style={styles.dateHeader}>{formatDate(group.date)}</Text>
                {group.items.map((item) => (
                  <View key={`${item.id}`} style={styles.historyItem}>
                    <View style={styles.historyInfo}>
                      <Text style={styles.medicineName}>
                        {item.medicine_name}
                      </Text>
                      <Text style={styles.historyTime}>{item.time}</Text>
                    </View>
                    <View style={styles.statusContainer}>
                      <Ionicons
                        name={getStatusIcon(item.status)}
                        size={20}
                        color={getStatusColor(item.status)}
                      />
                      <Text
                        style={[
                          styles.statusText,
                          { color: getStatusColor(item.status) },
                        ]}
                      >
                        {item.status.charAt(0).toUpperCase() +
                          item.status.slice(1)}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            ))
          )}
        </View>
      </ScrollView>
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
  periodSelector: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
    gap: 8,
  },
  periodButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    backgroundColor: '#ffffff',
    alignItems: 'center',
  },
  periodButtonActive: {
    backgroundColor: '#4f46e5',
    borderColor: '#4f46e5',
  },
  periodButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#64748b',
  },
  periodButtonTextActive: {
    color: '#ffffff',
  },
  statsContainer: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  statsCard: {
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
  statsCardSmall: {
    flex: 1,
    marginBottom: 0,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  statsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  statsTitle: {
    fontSize: 14,
    fontWeight: '500',
    color: '#64748b',
  },
  statsPercentage: {
    fontSize: 32,
    fontWeight: '700',
    color: '#1e293b',
    marginBottom: 4,
  },
  statsNumber: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 4,
  },
  statsSubtitle: {
    fontSize: 12,
    color: '#94a3b8',
    fontWeight: '500',
  },
  historyContainer: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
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
    paddingHorizontal: 20,
  },
  dateGroup: {
    marginBottom: 24,
  },
  dateHeader: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 12,
    paddingLeft: 4,
  },
  historyItem: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  historyInfo: {
    flex: 1,
  },
  medicineName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1e293b',
    marginBottom: 2,
  },
  historyTime: {
    fontSize: 14,
    color: '#64748b',
    fontWeight: '500',
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
