import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { type Href, useRouter } from 'expo-router';
import { Bell, BellOff, Check, Settings } from 'lucide-react-native';
import { Rule } from '@/components/ui/Rule';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SegmentSwitch } from '@/components/ui/SegmentSwitch';
import {
  MOCK_ACTIVE_SUBJECTS,
  MOCK_MISTAKES,
  MOCK_RADAR_EVENTS,
  MOCK_TIMETABLE,
  type RadarEventUi,
  type TimetableSlotUi,
} from '@/data/mockUi';
import { colors } from '@/theme/tokens';

type RadarTab = 'exams' | 'timetable' | 'mistakes';
type DayKey = TimetableSlotUi['day'];
type DayFilter = 'All' | DayKey;

const RADAR_TABS = [
  { value: 'exams', label: 'Exams' },
  { value: 'timetable', label: 'Timetable' },
  { value: 'mistakes', label: 'Mistakes' },
] as const;

const DAYS: readonly DayKey[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const DAY_FILTERS: readonly DayFilter[] = ['All', ...DAYS] as const;

function getReadinessColor(pct: number): string {
  if (pct >= 80) return colors.onTrack;
  if (pct >= 60) return colors.bufferZone;
  return colors.atRisk;
}

function getEffortLevel(effort: RadarEventUi['effort']): 1 | 2 | 3 {
  if (effort === 'Heavy') return 3;
  if (effort === 'Medium') return 2;
  return 1;
}

function getEffortColor(effort: RadarEventUi['effort']): string {
  if (effort === 'Heavy') return colors.atRisk;
  if (effort === 'Medium') return colors.bufferZone;
  return colors.textMuted;
}

function EffortTicks({ effort }: { effort: RadarEventUi['effort'] }) {
  const filled = getEffortLevel(effort);
  const activeColor = getEffortColor(effort);

  return (
    <View className="flex-row items-center gap-1.5">
      <View className="flex-row items-end gap-[2px]">
        {[1, 2, 3].map((tick) => {
          const isFilled = tick <= filled;
          const height = tick === 1 ? 6 : tick === 2 ? 9 : 12;
          return (
            <View
              key={tick}
              style={{
                width: 3,
                height,
                backgroundColor: isFilled ? activeColor : colors.border,
              }}
            />
          );
        })}
      </View>
      <Text className="font-mono text-[10px] uppercase tracking-wider text-text-muted">
        {effort}
      </Text>
    </View>
  );
}

export default function RadarScreen() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<RadarTab>('exams');

  // Local state: reminder toggles per event
  const [reminders, setReminders] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const ev of MOCK_RADAR_EVENTS) {
      initial[ev.id] = ev.reminderEnabled;
    }
    return initial;
  });

  // Local state: timetable day filter
  const [selectedDay, setSelectedDay] = useState<DayFilter>('Mon');

  // Local state: mistake subject filter & resolved toggles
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

  const filteredSlots = useMemo(() => {
    if (selectedDay === 'All') return MOCK_TIMETABLE;
    return MOCK_TIMETABLE.filter((slot) => slot.day === selectedDay);
  }, [selectedDay]);

  const groupedAllSlots = useMemo(() => {
    return DAYS.map((day) => ({
      day,
      slots: MOCK_TIMETABLE.filter((slot) => slot.day === day),
    })).filter((group) => group.slots.length > 0);
  }, []);

  const subjectFilters = useMemo(
    () => ['All', ...MOCK_ACTIVE_SUBJECTS.map((s) => s.code)],
    []
  );

  const filteredMistakes = useMemo(() => {
    if (selectedSubject === 'All') return MOCK_MISTAKES;
    return MOCK_MISTAKES.filter((m) => m.subjectCode === selectedSubject);
  }, [selectedSubject]);

  const openMistakeCount = useMemo(
    () => filteredMistakes.filter((m) => !resolvedMap[m.id]).length,
    [filteredMistakes, resolvedMap]
  );

  const resolvedMistakeCount = filteredMistakes.length - openMistakeCount;

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-bg">
      <ScreenHeader
        title="Radar"
        right={
          <Pressable
            onPress={() => router.push('/settings' as Href)}
            hitSlop={8}
            accessibilityLabel="Settings"
            className="p-1 active:opacity-70"
          >
            <Settings size={18} strokeWidth={1.75} color={colors.textMuted} />
          </Pressable>
        }
      />

      <SegmentSwitch options={RADAR_TABS} value={activeTab} onChange={setActiveTab} />

      {activeTab === 'exams' ? (
        <ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: 32 }}>
          {/* Collision Alert Strip */}
          <View
            style={{ borderLeftWidth: 3, borderLeftColor: colors.atRisk }}
            className="bg-surface border-b border-border px-5 py-3 flex-row items-center justify-between"
          >
            <Text className="font-mono-semibold text-[11px] tracking-wider text-status-at-risk">
              COLLISION · MAR 19–21 · 3 HEAVY
            </Text>
            <Text className="font-mono text-[10px] tracking-wider text-text-dim">
              WK 10
            </Text>
          </View>

          {/* Event Ledger */}
          {MOCK_RADAR_EVENTS.map((ev) => {
            const reminderOn = Boolean(reminders[ev.id]);
            const readinessColor = getReadinessColor(ev.readinessPct);

            return (
              <View key={ev.id}>
                <View className="flex-row">
                  <View style={{ width: 3, backgroundColor: ev.colorHex }} />
                  <View className="flex-1 px-5 py-3.5">
                    {/* Top telemetry row */}
                    <View className="flex-row items-center justify-between">
                      <View className="flex-row items-center gap-2">
                        <Text
                          style={{ color: ev.colorHex }}
                          className="font-mono-semibold text-[11px] tracking-wider"
                        >
                          {ev.subjectCode}
                        </Text>
                        <Text className="font-mono text-[10px] text-text-dim uppercase">
                          · {ev.type}
                        </Text>
                      </View>

                      <View className="flex-row items-center gap-3">
                        <Text
                          className={`font-mono-semibold text-xs ${
                            ev.collisionGroup
                              ? 'text-status-at-risk'
                              : 'text-text-primary'
                          }`}
                        >
                          {ev.countdown}
                        </Text>
                        <Pressable
                          onPress={() => toggleReminder(ev.id)}
                          hitSlop={8}
                          accessibilityLabel={`Toggle reminder for ${ev.title}`}
                          className="p-0.5 active:opacity-60"
                        >
                          {reminderOn ? (
                            <Bell size={15} strokeWidth={1.75} color={colors.accent} />
                          ) : (
                            <BellOff
                              size={15}
                              strokeWidth={1.75}
                              color={colors.textDim}
                            />
                          )}
                        </Pressable>
                      </View>
                    </View>

                    {/* Event Title */}
                    <Text className="font-sans-medium text-[15px] text-text-primary mt-1 leading-snug">
                      {ev.title}
                    </Text>

                    {/* Due + Effort row */}
                    <View className="flex-row items-center justify-between mt-2">
                      <Text className="font-mono text-[11px] text-text-muted">
                        {ev.dueLabel}
                      </Text>
                      <EffortTicks effort={ev.effort} />
                    </View>

                    {/* Readiness 2px Hairline Bar */}
                    <View className="mt-2.5">
                      <View className="flex-row items-center justify-between mb-1">
                        <Text className="font-mono text-[10px] tracking-wider uppercase text-text-dim">
                          Readiness
                        </Text>
                        <Text
                          style={{ color: readinessColor }}
                          className="font-mono-medium text-[11px]"
                        >
                          {ev.readinessPct}%
                        </Text>
                      </View>
                      <View className="h-[2px] w-full bg-hairline overflow-hidden">
                        <View
                          style={{
                            width: `${ev.readinessPct}%`,
                            backgroundColor: readinessColor,
                          }}
                          className="h-full"
                        />
                      </View>
                    </View>
                  </View>
                </View>
                <Rule />
              </View>
            );
          })}
        </ScrollView>
      ) : null}

      {activeTab === 'timetable' ? (
        <View className="flex-1">
          {/* Day Selector Strip (All + Mon..Sat) */}
          <View className="flex-row border-b border-border bg-bg">
            {DAY_FILTERS.map((day) => {
              const active = selectedDay === day;
              return (
                <Pressable
                  key={day}
                  onPress={() => setSelectedDay(day)}
                  className="flex-1 py-2.5 items-center justify-center relative"
                >
                  <Text
                    className={`font-mono-medium text-[11px] tracking-wider uppercase ${
                      active ? 'text-text-primary' : 'text-text-muted'
                    }`}
                  >
                    {day}
                  </Text>
                  {active ? (
                    <View className="absolute bottom-0 left-0 right-0 h-[2px] bg-accent" />
                  ) : null}
                </Pressable>
              );
            })}
          </View>

          <ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: 32 }}>
            {selectedDay === 'All'
              ? groupedAllSlots.map((group) => (
                  <View key={group.day}>
                    <View className="bg-surface px-5 py-1.5 border-b border-hairline flex-row items-center justify-between">
                      <Text className="font-mono-semibold text-[10px] tracking-widest uppercase text-text-muted">
                        {group.day}
                      </Text>
                      <Text className="font-mono text-[10px] text-text-dim">
                        {group.slots.length} {group.slots.length === 1 ? 'SLOT' : 'SLOTS'}
                      </Text>
                    </View>
                    {group.slots.map((slot) => (
                      <TimetableRow key={slot.id} slot={slot} />
                    ))}
                  </View>
                ))
              : filteredSlots.map((slot) => <TimetableRow key={slot.id} slot={slot} />)}
          </ScrollView>
        </View>
      ) : null}

      {activeTab === 'mistakes' ? (
        <View className="flex-1">
          {/* Horizontal Underline Subject Filter */}
          <View className="border-b border-border bg-bg">
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: 12 }}
            >
              {subjectFilters.map((code) => {
                const active = selectedSubject === code;
                return (
                  <Pressable
                    key={code}
                    onPress={() => setSelectedSubject(code)}
                    className="px-3 py-2.5 items-center justify-center relative"
                  >
                    <Text
                      className={`font-mono-medium text-[11px] tracking-wider uppercase ${
                        active ? 'text-text-primary' : 'text-text-muted'
                      }`}
                    >
                      {code}
                    </Text>
                    {active ? (
                      <View className="absolute bottom-0 left-2 right-2 h-[2px] bg-accent" />
                    ) : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          {/* Tally Strip */}
          <View className="bg-surface border-b border-hairline px-5 py-2 flex-row items-center justify-between">
            <Text className="font-mono text-[10px] tracking-wider uppercase text-text-muted">
              {openMistakeCount} OPEN · {resolvedMistakeCount} RESOLVED
            </Text>
            <Text className="font-mono text-[10px] tracking-wider uppercase text-text-dim">
              {selectedSubject}
            </Text>
          </View>

          <ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: 32 }}>
            {filteredMistakes.length === 0 ? (
              <View className="px-5 py-8 border-b border-hairline">
                <Text className="font-mono text-xs text-text-dim uppercase tracking-wider">
                  No logged mistakes · {selectedSubject}
                </Text>
              </View>
            ) : (
              filteredMistakes.map((mistake) => {
                const isResolved = Boolean(resolvedMap[mistake.id]);

                return (
                  <View key={mistake.id}>
                    <View className="flex-row items-stretch">
                      <View
                        style={{
                          width: 3,
                          backgroundColor: mistake.colorHex,
                          opacity: isResolved ? 0.3 : 1,
                        }}
                      />
                      <Pressable
                        onPress={() => toggleResolved(mistake.id)}
                        className="flex-1 flex-row items-start justify-between px-5 py-3.5 gap-4 active:bg-surface"
                      >
                        <View className="flex-1">
                          <Text
                            numberOfLines={2}
                            className={`font-sans text-sm leading-snug ${
                              isResolved
                                ? 'line-through text-text-dim'
                                : 'text-text-primary'
                            }`}
                          >
                            {mistake.summary}
                          </Text>
                          <Text
                            className={`font-mono text-[11px] mt-1.5 ${
                              isResolved ? 'text-text-dim' : 'text-text-muted'
                            }`}
                          >
                            {mistake.subjectCode} · {mistake.source} · {mistake.errorTag}{' '}
                            · {mistake.date}
                          </Text>
                        </View>

                        {/* Sharp Checkbox Square */}
                        <View
                          className={`w-5 h-5 mt-0.5 items-center justify-center border ${
                            isResolved
                              ? 'bg-status-on-track border-status-on-track'
                              : 'bg-bg border-border'
                          }`}
                        >
                          {isResolved ? (
                            <Check
                              size={12}
                              strokeWidth={2.5}
                              color={colors.background}
                            />
                          ) : null}
                        </View>
                      </Pressable>
                    </View>
                    <Rule />
                  </View>
                );
              })
            )}
          </ScrollView>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

function TimetableRow({ slot }: { slot: TimetableSlotUi }) {
  return (
    <View>
      <View className="flex-row items-stretch px-5 py-3.5">
        {/* Mono Time Column */}
        <View className="w-[96px] justify-center pr-3">
          <Text className="font-mono-medium text-[11px] text-text-primary">
            {slot.start}–{slot.end}
          </Text>
        </View>

        {/* 3px Subject Color Bar */}
        <View style={{ width: 3, backgroundColor: slot.colorHex }} />

        {/* Subject + Room/Professor */}
        <View className="flex-1 pl-3.5 justify-center">
          <View className="flex-row items-center gap-2">
            <Text
              style={{ color: slot.colorHex }}
              className="font-mono-semibold text-[11px] tracking-wider"
            >
              {slot.subjectCode}
            </Text>
          </View>
          <Text
            numberOfLines={1}
            className="font-sans-medium text-sm text-text-primary mt-0.5"
          >
            {slot.subjectName}
          </Text>
          <Text className="font-mono text-[11px] text-text-muted mt-1">
            {slot.room} · {slot.professor}
          </Text>
        </View>
      </View>
      <Rule />
    </View>
  );
}
