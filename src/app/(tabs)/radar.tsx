import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { type Href, useRouter } from 'expo-router';
import { Bell, BellOff, Check, Settings } from 'lucide-react-native';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SegmentSwitch } from '@/components/ui/SegmentSwitch';
import {
  MOCK_ACTIVE_SUBJECTS,
  MOCK_MISTAKES,
  MOCK_RADAR_EVENTS,
  MOCK_TIMETABLE,
  type TimetableSlotUi,
} from '@/data/mockUi';
import { colors } from '@/theme/tokens';

type RadarTab = 'exams' | 'timetable' | 'mistakes';
type DayKey = TimetableSlotUi['day'];

const RADAR_TABS = [
  { value: 'exams', label: 'Exams' },
  { value: 'timetable', label: 'Timetable' },
  { value: 'mistakes', label: 'Mistakes' },
] as const;

const DAYS: readonly DayKey[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export default function RadarScreen() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<RadarTab>('exams');

  const [reminders, setReminders] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const ev of MOCK_RADAR_EVENTS) {
      initial[ev.id] = ev.reminderEnabled;
    }
    return initial;
  });

  const [selectedDay, setSelectedDay] = useState<DayKey>('Mon');
  const [selectedSubject, setSelectedSubject] = useState<string>('All');
  const [resolvedMap, setResolvedMap] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const m of MOCK_MISTAKES) {
      initial[m.id] = m.resolved;
    }
    return initial;
  });

  const toggleReminder = (id: string) => {
    setReminders((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleResolved = (id: string) => {
    setResolvedMap((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const daySlots = useMemo(
    () => MOCK_TIMETABLE.filter((slot) => slot.day === selectedDay),
    [selectedDay]
  );

  const subjectFilters = useMemo(
    () => ['All', ...MOCK_ACTIVE_SUBJECTS.map((s) => s.code)],
    []
  );

  const filteredMistakes = useMemo(() => {
    if (selectedSubject === 'All') return MOCK_MISTAKES;
    return MOCK_MISTAKES.filter((m) => m.subjectCode === selectedSubject);
  }, [selectedSubject]);

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-bg">
      <ScreenHeader
        title="Radar"
        right={
          <Pressable
            onPress={() => router.push('/settings' as Href)}
            hitSlop={10}
            accessibilityLabel="Settings"
            className="p-1 active:opacity-60"
          >
            <Settings size={19} strokeWidth={1.75} color={colors.textMuted} />
          </Pressable>
        }
      />

      <View className="px-6 pt-1 pb-5">
        <SegmentSwitch options={RADAR_TABS} value={activeTab} onChange={setActiveTab} />
      </View>

      {activeTab === 'exams' ? (
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 40 }}
        >
          {/* Subtle Collision Alert */}
          <View className="bg-[#EF4444]/10 rounded-2xl px-4 py-3.5 mb-6 flex-row items-center gap-2.5">
            <View className="w-1.5 h-1.5 rounded-full bg-status-at-risk" />
            <Text className="font-sans-medium text-[13px] text-[#FCA5A5]">
              3 heavy · Mar 19–21
            </Text>
          </View>

          {/* Exam Rows */}
          <View className="gap-3">
            {MOCK_RADAR_EVENTS.map((ev) => {
              const reminderOn = Boolean(reminders[ev.id]);
              const shortDate = ev.dueLabel.split(' · ')[0] ?? ev.dueLabel;

              return (
                <View
                  key={ev.id}
                  className="bg-[#13171E] rounded-2xl px-5 py-4 flex-row items-center justify-between gap-4"
                >
                  <View className="flex-1 flex-row items-center gap-3.5">
                    <View
                      style={{ backgroundColor: ev.colorHex }}
                      className="w-1.5 h-1.5 rounded-full"
                    />
                    <View className="flex-1">
                      <Text
                        numberOfLines={1}
                        className="font-sans-semibold text-[15px] text-text-primary"
                      >
                        {ev.title}
                      </Text>
                      <Text className="font-sans text-[13px] text-text-muted mt-0.5">
                        {shortDate}
                      </Text>
                    </View>
                  </View>

                  <View className="flex-row items-center gap-3.5">
                    <Text className="font-mono-medium text-[13px] text-text-primary">
                      {ev.countdown}
                    </Text>
                    <Pressable
                      onPress={() => toggleReminder(ev.id)}
                      hitSlop={10}
                      accessibilityLabel={`Toggle reminder for ${ev.title}`}
                      className="p-0.5 active:opacity-60"
                    >
                      {reminderOn ? (
                        <Bell size={16} strokeWidth={1.75} color={colors.accent} />
                      ) : (
                        <BellOff size={16} strokeWidth={1.75} color={colors.textDim} />
                      )}
                    </Pressable>
                  </View>
                </View>
              );
            })}
          </View>
        </ScrollView>
      ) : null}

      {activeTab === 'timetable' ? (
        <View className="flex-1">
          {/* Clean Horizontal Day Selector */}
          <View className="flex-row items-center justify-between px-6 pb-5">
            {DAYS.map((day) => {
              const active = selectedDay === day;
              return (
                <Pressable
                  key={day}
                  onPress={() => setSelectedDay(day)}
                  hitSlop={8}
                  className="py-1 px-1.5 active:opacity-70"
                >
                  <Text
                    className={`text-sm ${
                      active
                        ? 'font-sans-semibold text-accent'
                        : 'font-sans-medium text-text-muted'
                    }`}
                  >
                    {day}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <ScrollView
            className="flex-1"
            contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 40 }}
          >
            <View className="gap-3">
              {daySlots.map((slot) => (
                <View key={slot.id} className="bg-[#13171E] rounded-2xl px-5 py-4">
                  <View className="flex-row items-center justify-between gap-3">
                    <View className="flex-1 flex-row items-center gap-3">
                      <View
                        style={{ backgroundColor: slot.colorHex }}
                        className="w-1.5 h-1.5 rounded-full"
                      />
                      <Text
                        numberOfLines={1}
                        className="flex-1 font-sans-semibold text-[15px] text-text-primary"
                      >
                        {slot.subjectName}
                      </Text>
                    </View>
                    <Text className="font-mono-medium text-xs text-text-muted">
                      {slot.start}–{slot.end}
                    </Text>
                  </View>

                  <Text className="font-sans text-[13px] text-text-muted mt-1.5 pl-4">
                    {slot.room} · {slot.professor}
                  </Text>
                </View>
              ))}
            </View>
          </ScrollView>
        </View>
      ) : null}

      {activeTab === 'mistakes' ? (
        <View className="flex-1">
          {/* Simple Subject Text Filter Row */}
          <View className="pb-5">
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 24, gap: 20 }}
            >
              {subjectFilters.map((code) => {
                const active = selectedSubject === code;
                return (
                  <Pressable
                    key={code}
                    onPress={() => setSelectedSubject(code)}
                    hitSlop={8}
                    className="py-1 active:opacity-70"
                  >
                    <Text
                      className={`text-sm ${
                        active
                          ? 'font-sans-semibold text-accent'
                          : 'font-sans-medium text-text-muted'
                      }`}
                    >
                      {code}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          <ScrollView
            className="flex-1"
            contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 40 }}
          >
            {filteredMistakes.length === 0 ? (
              <View className="bg-[#13171E] rounded-2xl px-5 py-6">
                <Text className="font-sans text-sm text-text-muted">
                  No mistakes logged for {selectedSubject}.
                </Text>
              </View>
            ) : (
              <View className="gap-3">
                {filteredMistakes.map((mistake) => {
                  const isResolved = Boolean(resolvedMap[mistake.id]);

                  return (
                    <Pressable
                      key={mistake.id}
                      onPress={() => toggleResolved(mistake.id)}
                      className="bg-[#13171E] rounded-2xl px-5 py-4 flex-row items-center justify-between gap-4 active:bg-[#1B212C]"
                    >
                      <View className="flex-1 flex-row items-start gap-3.5">
                        <View
                          style={{
                            backgroundColor: mistake.colorHex,
                            opacity: isResolved ? 0.3 : 1,
                          }}
                          className="w-1.5 h-1.5 rounded-full mt-2"
                        />
                        <View className="flex-1">
                          <Text
                            numberOfLines={1}
                            className={`font-sans-medium text-[15px] ${
                              isResolved
                                ? 'line-through text-text-dim'
                                : 'text-text-primary'
                            }`}
                          >
                            {mistake.summary}
                          </Text>
                          <Text
                            className={`font-sans text-[13px] mt-1 ${
                              isResolved ? 'text-text-dim' : 'text-text-muted'
                            }`}
                          >
                            {mistake.subjectCode} · {mistake.errorTag}
                          </Text>
                        </View>
                      </View>

                      <View
                        className={`w-6 h-6 rounded-full items-center justify-center ${
                          isResolved ? 'bg-[#22C55E]/15' : 'bg-[#1B212C]'
                        }`}
                      >
                        <Check
                          size={13}
                          strokeWidth={2.25}
                          color={isResolved ? colors.onTrack : colors.textDim}
                        />
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </ScrollView>
        </View>
      ) : null}
    </SafeAreaView>
  );
}
