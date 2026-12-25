import { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { type Href, useRouter } from 'expo-router';
import { Bell, BellOff, Check, Plus, Settings, Trash2 } from 'lucide-react-native';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SegmentSwitch } from '@/components/ui/SegmentSwitch';
import { selectEventCollisions, useAcademicStore } from '@/stores/useAcademicStore';
import { colors } from '@/theme/tokens';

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
          {firstCollision ? (
            <View className="bg-[#EF4444]/10 rounded-2xl px-4 py-3.5 mb-6 flex-row items-center gap-2.5">
              <View className="w-1.5 h-1.5 rounded-full bg-status-at-risk" />
              <Text className="font-sans-medium text-[13px] text-[#FCA5A5]">
                {`${firstCollision.count} heavy · ${formatShortDate(firstCollision.startDate)}–${formatShortDate(firstCollision.endDate)}`}
              </Text>
            </View>
          ) : null}

          {/* Exam Rows */}
          {academicEvents.length === 0 ? (
            <Pressable
              onPress={() => router.push('/quick-log?mode=exam' as Href)}
              className="bg-[#13171E] rounded-2xl px-5 py-6 active:bg-[#1B212C]"
            >
              <Text className="font-sans text-sm text-text-muted">
                No exams or deadlines scheduled
              </Text>
              <Text className="font-sans text-xs text-text-dim mt-1">
                Tap to add an exam with reminders
              </Text>
            </Pressable>
          ) : (
            <View className="gap-3">
              {academicEvents.map((ev) => {
                const subj = subjectById.get(ev.subjectId);
                return (
                  <View
                    key={ev.id}
                    className="bg-[#13171E] rounded-2xl px-5 py-4 flex-row items-center justify-between gap-4"
                  >
                    <View className="flex-1 flex-row items-center gap-3.5">
                      <View
                        style={{ backgroundColor: subj?.colorHex ?? colors.accent }}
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
                          {`${subj?.code ?? 'Course'} · ${formatShortDate(ev.dueAt)}`}
                        </Text>
                      </View>
                    </View>

                    <View className="flex-row items-center gap-3.5">
                      <Text className="font-mono-medium text-[13px] text-text-primary">
                        {formatCountdown(ev.dueAt)}
                      </Text>
                      <Pressable
                        onPress={() => void toggleEventReminder(ev.id)}
                        hitSlop={10}
                        accessibilityLabel={`Toggle reminder for ${ev.title}`}
                        className="p-0.5 active:opacity-60"
                      >
                        {ev.reminderEnabled ? (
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
          )}
        </ScrollView>
      ) : null}

      {activeTab === 'timetable' ? (
        <View className="flex-1">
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
                    className={`text-sm ${
                      active
                        ? 'font-sans-semibold text-accent'
                        : 'font-sans-medium text-text-muted'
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
              <Pressable
                onPress={() => setSlotFormOpen((prev) => !prev)}
                hitSlop={8}
                className="flex-row items-center gap-1 py-1 active:opacity-70"
              >
                <Plus size={14} strokeWidth={2} color={colors.accent} />
                <Text className="font-sans-medium text-xs text-accent">Add class</Text>
              </Pressable>
            </View>

            {slotFormOpen ? (
              <View className="bg-[#13171E] rounded-2xl p-4 mb-4 gap-3">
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
                          className={`text-xs ${
                            active
                              ? 'font-sans-semibold text-accent'
                              : 'font-sans-medium text-text-muted'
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
                    placeholderTextColor={colors.textDim}
                    className="flex-1 bg-[#1B212C] rounded-xl px-3 py-2 font-mono text-xs text-text-primary"
                  />
                  <TextInput
                    value={slotEnd}
                    onChangeText={setSlotEnd}
                    placeholder="10:00"
                    placeholderTextColor={colors.textDim}
                    className="flex-1 bg-[#1B212C] rounded-xl px-3 py-2 font-mono text-xs text-text-primary"
                  />
                </View>

                <View className="flex-row gap-2">
                  <TextInput
                    value={slotRoom}
                    onChangeText={setSlotRoom}
                    placeholder="Room"
                    placeholderTextColor={colors.textDim}
                    className="flex-1 bg-[#1B212C] rounded-xl px-3 py-2 font-sans text-xs text-text-primary"
                  />
                  <TextInput
                    value={slotProf}
                    onChangeText={setSlotProf}
                    placeholder="Professor"
                    placeholderTextColor={colors.textDim}
                    className="flex-1 bg-[#1B212C] rounded-xl px-3 py-2 font-sans text-xs text-text-primary"
                  />
                </View>

                <View className="flex-row justify-end gap-4 pt-1">
                  <Pressable onPress={() => setSlotFormOpen(false)} hitSlop={8}>
                    <Text className="font-sans text-xs text-text-dim">Cancel</Text>
                  </Pressable>
                  <Pressable
                    onPress={handleAddSlot}
                    className="px-4 py-2 rounded-xl bg-accent active:opacity-85"
                  >
                    <Text className="font-sans-semibold text-xs text-bg">Save</Text>
                  </Pressable>
                </View>
              </View>
            ) : null}

            {daySlots.length === 0 ? (
              <View className="bg-[#13171E] rounded-2xl px-5 py-6">
                <Text className="font-sans text-sm text-text-muted">
                  No classes scheduled for this day.
                </Text>
              </View>
            ) : (
              <View className="gap-3">
                {daySlots.map((slot) => {
                  const subj = subjectById.get(slot.subjectId);
                  return (
                    <View key={slot.id} className="bg-[#13171E] rounded-2xl px-5 py-4">
                      <View className="flex-row items-center justify-between gap-3">
                        <View className="flex-1 flex-row items-center gap-3">
                          <View
                            style={{
                              backgroundColor: subj?.colorHex ?? colors.accent,
                            }}
                            className="w-1.5 h-1.5 rounded-full"
                          />
                          <Text
                            numberOfLines={1}
                            className="flex-1 font-sans-semibold text-[15px] text-text-primary"
                          >
                            {subj?.name ?? 'Class'}
                          </Text>
                        </View>
                        <View className="flex-row items-center gap-2.5">
                          <Text className="font-mono-medium text-xs text-text-muted">
                            {`${slot.startTime}–${slot.endTime}`}
                          </Text>
                          <Pressable
                            onPress={() => deleteScheduleSlot(slot.id)}
                            hitSlop={8}
                            accessibilityLabel="Delete schedule slot"
                            className="p-0.5 active:opacity-60"
                          >
                            <Trash2 size={13} strokeWidth={1.75} color={colors.textDim} />
                          </Pressable>
                        </View>
                      </View>

                      <Text className="font-sans text-[13px] text-text-muted mt-1.5 pl-4">
                        {`${slot.room} · ${slot.professor}`}
                      </Text>
                    </View>
                  );
                })}
              </View>
            )}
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
                  {selectedSubject === 'All'
                    ? 'No mistakes logged yet.'
                    : `No mistakes logged for ${selectedSubject}.`}
                </Text>
              </View>
            ) : (
              <View className="gap-3">
                {filteredMistakes.map((mistake) => {
                  const subj = subjectById.get(mistake.subjectId);
                  return (
                    <Pressable
                      key={mistake.id}
                      onPress={() => toggleMistakeResolved(mistake.id)}
                      className="bg-[#13171E] rounded-2xl px-5 py-4 flex-row items-center justify-between gap-4 active:bg-[#1B212C]"
                    >
                      <View className="flex-1 flex-row items-start gap-3.5">
                        <View
                          style={{
                            backgroundColor: subj?.colorHex ?? colors.accent,
                            opacity: mistake.resolved ? 0.3 : 1,
                          }}
                          className="w-1.5 h-1.5 rounded-full mt-2"
                        />
                        <View className="flex-1">
                          <Text
                            numberOfLines={1}
                            className={`font-sans-medium text-[15px] ${
                              mistake.resolved
                                ? 'line-through text-text-dim'
                                : 'text-text-primary'
                            }`}
                          >
                            {mistake.title}
                          </Text>
                          <Text
                            className={`font-sans text-[13px] mt-1 ${
                              mistake.resolved ? 'text-text-dim' : 'text-text-muted'
                            }`}
                          >
                            {`${subj?.code ?? 'Course'} · ${mistake.errorTag}`}
                          </Text>
                        </View>
                      </View>

                      <View
                        className={`w-6 h-6 rounded-full items-center justify-center ${
                          mistake.resolved ? 'bg-[#22C55E]/15' : 'bg-[#1B212C]'
                        }`}
                      >
                        <Check
                          size={13}
                          strokeWidth={2.25}
                          color={mistake.resolved ? colors.onTrack : colors.textDim}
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
