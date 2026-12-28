import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { type Href, useRouter } from 'expo-router';
import Animated, { FadeIn, LinearTransition } from 'react-native-reanimated';
import { Bell, BellOff, Check, Plus, Settings, Trash2 } from 'lucide-react-native';
import { ChassisBackground } from '@/components/ui/ChassisBackground';
import { LedDot } from '@/components/ui/LedDot';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SegmentSwitch } from '@/components/ui/SegmentSwitch';
import { TactileCard, TactilePressable } from '@/components/ui/TactileCard';
import { selectEventCollisions, useAcademicStore } from '@/stores/useAcademicStore';
import { useTheme } from '@/theme/useTheme';

const LAYOUT_TRANSITION = LinearTransition.springify().damping(22).stiffness(240);

type RadarTab = 'exams' | 'timetable' | 'mistakes';
type DayKey = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat';

const RADAR_TABS = [
  { value: 'exams', label: 'Exams' },
  { value: 'timetable', label: 'Timetable' },
  { value: 'mistakes', label: 'Mistakes' },
] as const;

const DAYS: readonly { key: DayKey; dayOfWeek: number }[] = [
  { key: 'Mon', dayOfWeek: 1 },
  { key: 'Tue', dayOfWeek: 2 },
  { key: 'Wed', dayOfWeek: 3 },
  { key: 'Thu', dayOfWeek: 4 },
  { key: 'Fri', dayOfWeek: 5 },
  { key: 'Sat', dayOfWeek: 6 },
] as const;

function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return iso;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function formatCountdown(iso: string): string {
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return '—';
  const diff = ms - Date.now();
  if (diff <= 0) return 'Due';
  const hours = Math.floor(diff / 3_600_000);
  if (hours < 24) return `${Math.max(1, hours)}h`;
  return `${Math.ceil(diff / 86_400_000)}d`;
}

export default function RadarScreen() {
  const router = useRouter();
  const { isDark, palette } = useTheme();

  const subjects = useAcademicStore((s) => s.subjects);
  const academicEvents = useAcademicStore((s) => s.academicEvents);
  const scheduleSlots = useAcademicStore((s) => s.scheduleSlots);
  const mistakeLogs = useAcademicStore((s) => s.mistakeLogs);
  const toggleEventReminder = useAcademicStore((s) => s.toggleEventReminder);
  const addScheduleSlot = useAcademicStore((s) => s.addScheduleSlot);
  const deleteScheduleSlot = useAcademicStore((s) => s.deleteScheduleSlot);
  const toggleMistakeResolved = useAcademicStore((s) => s.toggleMistakeResolved);

  const [activeTab, setActiveTab] = useState<RadarTab>('exams');
  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [selectedSubject, setSelectedSubject] = useState<string>('All');

  // Add timetable slot form
  const [slotFormOpen, setSlotFormOpen] = useState(false);
  const [slotSubjectId, setSlotSubjectId] = useState<number | null>(null);
  const [slotStart, setSlotStart] = useState('08:30');
  const [slotEnd, setSlotEnd] = useState('10:00');
  const [slotRoom, setSlotRoom] = useState('');
  const [slotProf, setSlotProf] = useState('');

  const activeSubjects = useMemo(
    () => subjects.filter((s) => s.isActiveTerm),
    [subjects]
  );

  const subjectById = useMemo(
    () => new Map(subjects.map((s) => [s.id, s] as const)),
    [subjects]
  );

  const collisions = useMemo(
    () => selectEventCollisions({ academicEvents }),
    [academicEvents]
  );

  const daySlots = useMemo(
    () => scheduleSlots.filter((slot) => slot.dayOfWeek === selectedDay),
    [scheduleSlots, selectedDay]
  );

  const subjectFilters = useMemo(
    () => ['All', ...activeSubjects.map((s) => s.code)],
    [activeSubjects]
  );

  const filteredMistakes = useMemo(() => {
    if (selectedSubject === 'All') return mistakeLogs;
    return mistakeLogs.filter(
      (m) => subjectById.get(m.subjectId)?.code === selectedSubject
    );
  }, [mistakeLogs, selectedSubject, subjectById]);

  const effectiveSlotSubjectId = slotSubjectId ?? activeSubjects[0]?.id ?? null;

  const handleAddSlot = () => {
    if (!effectiveSlotSubjectId || !slotStart.trim() || !slotEnd.trim()) return;
    addScheduleSlot({
      subjectId: effectiveSlotSubjectId,
      dayOfWeek: selectedDay,
      startTime: slotStart.trim(),
      endTime: slotEnd.trim(),
      room: slotRoom.trim() || 'TBA',
      professor: slotProf.trim() || 'Faculty',
    });
    setSlotRoom('');
    setSlotProf('');
    setSlotFormOpen(false);
  };

  const firstCollision = collisions[0] ?? null;

  return (
    <ChassisBackground>
      <SafeAreaView edges={['top']} className="flex-1">
        <ScreenHeader
          title="Radar"
          right={
            <TactilePressable
              onPress={() => router.push('/settings' as Href)}
              hitSlop={10}
              scaleTo={0.92}
              accessibilityLabel="Settings"
              className="p-1"
            >
              <Settings size={19} strokeWidth={1.75} color={palette.textMuted} />
            </TactilePressable>
          }
        />

        <View className="px-6 pt-1 pb-5">
          <SegmentSwitch options={RADAR_TABS} value={activeTab} onChange={setActiveTab} />
        </View>

        {activeTab === 'exams' ? (
          <Animated.View key="exams" entering={FadeIn.duration(200)} className="flex-1">
            <ScrollView
              className="flex-1"
              contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 40 }}
            >
              {/* Subtle Collision Alert */}
              {firstCollision ? (
                <TactileCard
                  recessed
                  noPadding
                  style={{
                    backgroundColor: isDark
                      ? 'rgba(239,68,68,0.10)'
                      : 'rgba(220,38,38,0.08)',
                    borderColor: isDark ? 'rgba(239,68,68,0.26)' : 'rgba(220,38,38,0.24)',
                  }}
                  className="px-4 py-3.5 mb-6 flex-row items-center gap-2.5"
                >
                  <LedDot color={palette.atRisk} size={6} pulse />
                  <Text
                    style={{ color: palette.atRisk }}
                    className="font-sans-medium text-[13px]"
                  >
                    {`${firstCollision.count} heavy · ${formatShortDate(firstCollision.startDate)}–${formatShortDate(firstCollision.endDate)}`}
                  </Text>
                </TactileCard>
              ) : null}

              {/* Exam Rows */}
              {academicEvents.length === 0 ? (
                <TactileCard
                  noPadding
                  onPress={() => router.push('/quick-log?mode=exam' as Href)}
                  className="px-5 py-6"
                >
                  <Text
                    style={{ color: palette.textMuted }}
                    className="font-sans text-sm"
                  >
                    No exams or deadlines scheduled
                  </Text>
                  <Text
                    style={{ color: palette.textDim }}
                    className="font-sans text-xs mt-1"
                  >
                    Tap to add an exam with reminders
                  </Text>
                </TactileCard>
              ) : (
                <View className="gap-3">
                  {academicEvents.map((ev) => {
                    const subj = subjectById.get(ev.subjectId);
                    return (
                      <TactileCard
                        key={ev.id}
                        noPadding
                        className="px-5 py-4 flex-row items-center justify-between gap-4"
                      >
                        <View className="flex-1 flex-row items-center gap-3.5">
                          <LedDot color={subj?.colorHex ?? palette.accent} size={6} />
                          <View className="flex-1">
                            <Text
                              numberOfLines={1}
                              style={{ color: palette.textPrimary }}
                              className="font-sans-semibold text-[15px]"
                            >
                              {ev.title}
                            </Text>
                            <Text
                              style={{ color: palette.textMuted }}
                              className="font-sans text-[13px] mt-0.5"
                            >
                              {`${subj?.code ?? 'Course'} · ${formatShortDate(ev.dueAt)}`}
                            </Text>
                          </View>
                        </View>

                        <View className="flex-row items-center gap-3.5">
                          <Text
                            style={{
                              color: palette.textPrimary,
                              fontVariant: ['tabular-nums'],
                            }}
                            className="font-mono-medium text-[13px]"
                          >
                            {formatCountdown(ev.dueAt)}
                          </Text>
                          <TactilePressable
                            onPress={() => void toggleEventReminder(ev.id)}
                            hitSlop={10}
                            scaleTo={0.88}
                            accessibilityLabel={`Toggle reminder for ${ev.title}`}
                            className="p-0.5"
                          >
                            {ev.reminderEnabled ? (
                              <Bell size={16} strokeWidth={1.75} color={palette.accent} />
                            ) : (
                              <BellOff
                                size={16}
                                strokeWidth={1.75}
                                color={palette.textDim}
                              />
                            )}
                          </TactilePressable>
                        </View>
                      </TactileCard>
                    );
                  })}
                </View>
              )}
            </ScrollView>
          </Animated.View>
        ) : null}

        {activeTab === 'timetable' ? (
          <Animated.View
            key="timetable"
            entering={FadeIn.duration(200)}
            className="flex-1"
          >
            {/* Clean Horizontal Day Selector */}
            <View className="flex-row items-center justify-between px-6 pb-4">
              {DAYS.map((day) => {
                const active = selectedDay === day.dayOfWeek;
                return (
                  <Pressable
                    key={day.key}
                    onPress={() => setSelectedDay(day.dayOfWeek)}
                    hitSlop={8}
                    className="py-1 px-1.5 active:opacity-70"
                  >
                    <Text
                      style={{ color: active ? palette.accent : palette.textMuted }}
                      className={`text-sm ${
                        active ? 'font-sans-semibold' : 'font-sans-medium'
                      }`}
                    >
                      {day.key}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <ScrollView
              className="flex-1"
              contentContainerStyle={{ paddingHorizontal: 24, paddingBottom: 40 }}
            >
              <View className="flex-row justify-end mb-3">
                <TactilePressable
                  onPress={() => setSlotFormOpen((prev) => !prev)}
                  hitSlop={8}
                  scaleTo={0.95}
                  className="flex-row items-center gap-1 py-1"
                >
                  <Plus size={14} strokeWidth={2} color={palette.accent} />
                  <Text
                    style={{ color: palette.accent }}
                    className="font-sans-medium text-xs"
                  >
                    Add class
                  </Text>
                </TactilePressable>
              </View>

              {slotFormOpen ? (
                <Animated.View entering={FadeIn.duration(180)} layout={LAYOUT_TRANSITION}>
                  <TactileCard className="mb-4 gap-3">
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={{ gap: 14 }}
                    >
                      {activeSubjects.map((subj) => {
                        const active = subj.id === effectiveSlotSubjectId;
                        return (
                          <Pressable
                            key={subj.id}
                            onPress={() => setSlotSubjectId(subj.id)}
                            className="py-1"
                          >
                            <Text
                              style={{
                                color: active ? palette.accent : palette.textMuted,
                              }}
                              className={`text-xs ${
                                active ? 'font-sans-semibold' : 'font-sans-medium'
                              }`}
                            >
                              {subj.code}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </ScrollView>

                    <View className="flex-row gap-2">
                      <TextInput
                        value={slotStart}
                        onChangeText={setSlotStart}
                        placeholder="08:30"
                        placeholderTextColor={palette.textDim}
                        style={{
                          backgroundColor: palette.well,
                          borderWidth: 1,
                          borderColor: palette.border,
                          color: palette.textPrimary,
                        }}
                        className="flex-1 rounded-xl px-3 py-2 font-mono text-xs"
                      />
                      <TextInput
                        value={slotEnd}
                        onChangeText={setSlotEnd}
                        placeholder="10:00"
                        placeholderTextColor={palette.textDim}
                        style={{
                          backgroundColor: palette.well,
                          borderWidth: 1,
                          borderColor: palette.border,
                          color: palette.textPrimary,
                        }}
                        className="flex-1 rounded-xl px-3 py-2 font-mono text-xs"
                      />
                    </View>

                    <View className="flex-row gap-2">
                      <TextInput
                        value={slotRoom}
                        onChangeText={setSlotRoom}
                        placeholder="Room"
                        placeholderTextColor={palette.textDim}
                        style={{
                          backgroundColor: palette.well,
                          borderWidth: 1,
                          borderColor: palette.border,
                          color: palette.textPrimary,
                        }}
                        className="flex-1 rounded-xl px-3 py-2 font-sans text-xs"
                      />
                      <TextInput
                        value={slotProf}
                        onChangeText={setSlotProf}
                        placeholder="Professor"
                        placeholderTextColor={palette.textDim}
                        style={{
                          backgroundColor: palette.well,
                          borderWidth: 1,
                          borderColor: palette.border,
                          color: palette.textPrimary,
                        }}
                        className="flex-1 rounded-xl px-3 py-2 font-sans text-xs"
                      />
                    </View>

                    <View className="flex-row justify-end items-center gap-4 pt-1">
                      <Pressable onPress={() => setSlotFormOpen(false)} hitSlop={8}>
                        <Text
                          style={{ color: palette.textDim }}
                          className="font-sans text-xs"
                        >
                          Cancel
                        </Text>
                      </Pressable>
                      <TactilePressable
                        onPress={handleAddSlot}
                        scaleTo={0.96}
                        style={{
                          backgroundColor: palette.accent,
                          borderTopWidth: 1,
                          borderTopColor: 'rgba(255,255,255,0.28)',
                        }}
                        className="px-4 py-2 rounded-xl"
                      >
                        <Text
                          style={{ color: palette.onAccent }}
                          className="font-sans-semibold text-xs"
                        >
                          Save
                        </Text>
                      </TactilePressable>
                    </View>
                  </TactileCard>
                </Animated.View>
              ) : null}

              <Animated.View
                key={selectedDay}
                entering={FadeIn.duration(200)}
                layout={LAYOUT_TRANSITION}
              >
                {daySlots.length === 0 ? (
                  <TactileCard noPadding className="px-5 py-6">
                    <Text
                      style={{ color: palette.textMuted }}
                      className="font-sans text-sm"
                    >
                      No classes scheduled for this day.
                    </Text>
                  </TactileCard>
                ) : (
                  <View className="gap-3">
                    {daySlots.map((slot) => {
                      const subj = subjectById.get(slot.subjectId);
                      return (
                        <Animated.View key={slot.id} layout={LAYOUT_TRANSITION}>
                          <TactileCard noPadding className="px-5 py-4">
                            <View className="flex-row items-center justify-between gap-3">
                              <View className="flex-1 flex-row items-center gap-3">
                                <LedDot
                                  color={subj?.colorHex ?? palette.accent}
                                  size={6}
                                />
                                <Text
                                  numberOfLines={1}
                                  style={{ color: palette.textPrimary }}
                                  className="flex-1 font-sans-semibold text-[15px]"
                                >
                                  {subj?.name ?? 'Class'}
                                </Text>
                              </View>
                              <View className="flex-row items-center gap-2.5">
                                <Text
                                  style={{
                                    color: palette.textMuted,
                                    fontVariant: ['tabular-nums'],
                                  }}
                                  className="font-mono-medium text-xs"
                                >
                                  {`${slot.startTime}–${slot.endTime}`}
                                </Text>
                                <Pressable
                                  onPress={() => deleteScheduleSlot(slot.id)}
                                  hitSlop={8}
                                  accessibilityLabel="Delete schedule slot"
                                  className="p-0.5 active:opacity-60"
                                >
                                  <Trash2
                                    size={13}
                                    strokeWidth={1.75}
                                    color={palette.textDim}
                                  />
                                </Pressable>
                              </View>
                            </View>

                            <Text
                              style={{ color: palette.textMuted }}
                              className="font-sans text-[13px] mt-1.5 pl-6"
                            >
                              {`${slot.room} · ${slot.professor}`}
                            </Text>
                          </TactileCard>
                        </Animated.View>
                      );
                    })}
                  </View>
                )}
              </Animated.View>
            </ScrollView>
          </Animated.View>
        ) : null}

        {activeTab === 'mistakes' ? (
          <Animated.View
            key="mistakes"
            entering={FadeIn.duration(200)}
            className="flex-1"
          >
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
                        style={{ color: active ? palette.accent : palette.textMuted }}
                        className={`text-sm ${
                          active ? 'font-sans-semibold' : 'font-sans-medium'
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
                <TactileCard noPadding className="px-5 py-6">
                  <Text
                    style={{ color: palette.textMuted }}
                    className="font-sans text-sm"
                  >
                    {selectedSubject === 'All'
                      ? 'No mistakes logged yet.'
                      : `No mistakes logged for ${selectedSubject}.`}
                  </Text>
                </TactileCard>
              ) : (
                <View className="gap-3">
                  {filteredMistakes.map((mistake) => {
                    const subj = subjectById.get(mistake.subjectId);
                    return (
                      <Animated.View key={mistake.id} layout={LAYOUT_TRANSITION}>
                        <TactileCard
                          noPadding
                          onPress={() => toggleMistakeResolved(mistake.id)}
                          className="px-5 py-4 flex-row items-center justify-between gap-4"
                        >
                          <View className="flex-1 flex-row items-start gap-3.5">
                            <LedDot
                              color={subj?.colorHex ?? palette.accent}
                              size={6}
                              halo={!mistake.resolved}
                              style={{
                                marginTop: mistake.resolved ? 7 : 4,
                                opacity: mistake.resolved ? 0.35 : 1,
                              }}
                            />
                            <View className="flex-1">
                              <Text
                                numberOfLines={1}
                                style={{
                                  color: mistake.resolved
                                    ? palette.textDim
                                    : palette.textPrimary,
                                }}
                                className={`font-sans-medium text-[15px] ${
                                  mistake.resolved ? 'line-through' : ''
                                }`}
                              >
                                {mistake.title}
                              </Text>
                              <Text
                                style={{
                                  color: mistake.resolved
                                    ? palette.textDim
                                    : palette.textMuted,
                                }}
                                className="font-sans text-[13px] mt-1"
                              >
                                {`${subj?.code ?? 'Course'} · ${mistake.errorTag}`}
                              </Text>
                            </View>
                          </View>

                          <View
                            style={{
                              backgroundColor: mistake.resolved
                                ? isDark
                                  ? 'rgba(34,197,94,0.16)'
                                  : 'rgba(22,163,74,0.14)'
                                : palette.well,
                              borderWidth: 1,
                              borderColor: mistake.resolved
                                ? isDark
                                  ? 'rgba(34,197,94,0.32)'
                                  : 'rgba(22,163,74,0.30)'
                                : palette.border,
                            }}
                            className="w-6 h-6 rounded-full items-center justify-center"
                          >
                            <Check
                              size={13}
                              strokeWidth={2.25}
                              color={mistake.resolved ? palette.onTrack : palette.textDim}
                            />
                          </View>
                        </TactileCard>
                      </Animated.View>
                    );
                  })}
                </View>
              )}
            </ScrollView>
          </Animated.View>
        ) : null}
      </SafeAreaView>
    </ChassisBackground>
  );
}
