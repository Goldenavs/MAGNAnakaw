import { useMemo, useState } from 'react';
import { type Href, useRouter } from 'expo-router';
import { Settings } from 'lucide-react-native';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { VernierMeter } from '@/components/ui/VernierMeter';
import { selectGwaSummary, useAcademicStore } from '@/stores/useAcademicStore';
import { colors } from '@/theme/tokens';

function formatCountdown(dueAt: string, nowMs: number): string {
  const targetMs = Date.parse(dueAt);
  if (!Number.isFinite(targetMs)) return '—';
  const diffMs = targetMs - nowMs;
  if (diffMs <= 0) return 'Due';
  const hours = Math.floor(diffMs / 3_600_000);
  if (hours < 24) return `${Math.max(1, hours)}h`;
  const days = Math.ceil(diffMs / 86_400_000);
  return `${days}d`;
}

export default function MissionControlScreen() {
  const router = useRouter();
  const [nowMs] = useState(() => Date.now());
  const subjects = useAcademicStore((s) => s.subjects);
  const grades = useAcademicStore((s) => s.grades);
  const academicEvents = useAcademicStore((s) => s.academicEvents);
  const settings = useAcademicStore((s) => s.settings);

  const gwa = useMemo(
    () => selectGwaSummary({ subjects, grades, settings }),
    [subjects, grades, settings]
  );

  const subjectById = useMemo(
    () => new Map(subjects.map((s) => [s.id, s] as const)),
    [subjects]
  );

  const gradeBySubjectId = useMemo(
    () => new Map(grades.map((g) => [g.subjectId, g] as const)),
    [grades]
  );

  const activeSubjects = useMemo(
    () => subjects.filter((s) => s.isActiveTerm),
    [subjects]
  );

  const nextUpEvents = useMemo(() => {
    const upcoming = academicEvents.filter((ev) => {
      const ms = Date.parse(ev.dueAt);
      return !Number.isFinite(ms) || ms >= nowMs - 86_400_000;
    });
    const source = upcoming.length > 0 ? upcoming : academicEvents;
    return source.slice(0, 3);
  }, [academicEvents, nowMs]);

  const distanceText = useMemo(() => {
    if (gwa.distanceToTarget === null) {
      return `target ${settings.targetCumGwa.toFixed(2)}`;
    }
    const sign = gwa.distanceToTarget >= 0 ? '+' : '';
    return `${sign}${gwa.distanceToTarget.toFixed(2)}`;
  }, [gwa.distanceToTarget, settings.targetCumGwa]);

  const distanceToneClass =
    gwa.status === 'on-track'
      ? 'text-status-on-track'
      : gwa.status === 'buffer'
        ? 'text-status-buffer'
        : 'text-status-at-risk';

  const meterTone =
    gwa.status === 'at-risk'
      ? 'at-risk'
      : gwa.status === 'on-track'
        ? 'on-track'
        : 'accent';

  const safeRemaining = Math.max(0, gwa.pointsRemaining);
  const safeTotal = Math.max(0.01, gwa.deficitBudget);

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-bg">
      <ScreenHeader
        title="MAGNAnakaw"
        right={
          <Pressable
            onPress={() => router.push('/settings' as Href)}
            hitSlop={12}
            accessibilityLabel="Settings"
            className="p-1 active:opacity-60"
          >
            <Settings size={20} strokeWidth={1.75} color={colors.textMuted} />
          </Pressable>
        }
      />

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        <View className="px-6 gap-7">
          {/* Serene Hero */}
          <View className="pt-6 pb-1">
            <Text
              style={{ fontVariant: ['tabular-nums'] }}
              className="font-mono-semibold text-6xl text-text-primary tracking-tight"
            >
              {gwa.cumulativeGwa !== null ? gwa.cumulativeGwa.toFixed(2) : '—'}
            </Text>

            <View className="flex-row items-center gap-2 mt-2">
              <Text
                style={{ fontVariant: ['tabular-nums'] }}
                className="font-mono-medium text-sm text-text-muted"
              >
                {gwa.activeGwa !== null ? gwa.activeGwa.toFixed(2) : '—'}
              </Text>
              <Text className="font-sans text-sm text-text-dim">sem</Text>
              <Text className="font-sans text-sm text-text-dim">·</Text>
              <Text
                style={{ fontVariant: ['tabular-nums'] }}
                className={`font-mono-medium text-sm ${distanceToneClass}`}
              >
                {distanceText}
              </Text>
              {gwa.distanceToTarget !== null ? (
                <Text className="font-sans text-sm text-text-dim">
                  {gwa.distanceToTarget >= 0 ? 'buffer' : 'deficit'}
                </Text>
              ) : null}
            </View>

            <View className="mt-6 gap-2.5">
              <Text
                style={{ fontVariant: ['tabular-nums'] }}
                className="font-mono text-xs text-text-muted"
              >
                {`${safeRemaining.toFixed(2)} / ${Math.max(0, gwa.deficitBudget).toFixed(2)} pts left`}
              </Text>
              <VernierMeter
                remaining={safeRemaining}
                total={safeTotal}
                tone={meterTone}
              />
            </View>
          </View>

          {/* Up Next */}
          <View className="gap-3">
            <View className="flex-row items-center justify-between px-1">
              <Text className="font-sans-semibold text-[15px] text-text-primary">
                Up Next
              </Text>
              <Pressable
                onPress={() => router.push('/(tabs)/radar' as Href)}
                hitSlop={10}
                className="active:opacity-60"
              >
                <Text className="font-sans text-xs text-text-muted">See all</Text>
              </Pressable>
            </View>

            <View className="bg-[#13171E] rounded-2xl overflow-hidden">
              {nextUpEvents.length === 0 ? (
                <Pressable
                  onPress={() => router.push('/quick-log?mode=exam' as Href)}
                  className="px-5 py-6 active:bg-[#1B212C]"
                >
                  <Text className="font-sans text-sm text-text-muted">
                    No upcoming exams or deadlines
                  </Text>
                  <Text className="font-sans text-xs text-text-dim mt-1">
                    Tap to log your next exam
                  </Text>
                </Pressable>
              ) : (
                nextUpEvents.map((ev, index) => {
                  const subj = subjectById.get(ev.subjectId);
                  return (
                    <View key={ev.id}>
                      <Pressable
                        onPress={() => {
                          if (subj) {
                            router.push(`/subject/${subj.code}` as Href);
                          }
                        }}
                        className="flex-row items-center justify-between px-5 py-4 gap-4 active:bg-[#1B212C]"
                      >
                        <View className="flex-row items-center gap-3.5 flex-1">
                          <View
                            style={{
                              backgroundColor: subj?.colorHex ?? colors.accent,
                            }}
                            className="w-1.5 h-1.5 rounded-full"
                          />
                          <View className="flex-1 gap-0.5">
                            <Text
                              numberOfLines={1}
                              className="font-sans-medium text-[15px] text-text-primary"
                            >
                              {ev.title}
                            </Text>
                            <Text className="font-sans text-xs text-text-muted">
                              {subj?.code ?? 'Course'}
                            </Text>
                          </View>
                        </View>

                        <Text
                          style={{ fontVariant: ['tabular-nums'] }}
                          className="font-mono-medium text-xs text-text-muted"
                        >
                          {formatCountdown(ev.dueAt, nowMs)}
                        </Text>
                      </Pressable>
                      {index < nextUpEvents.length - 1 ? (
                        <View className="h-[1px] bg-white/[0.04] mx-5" />
                      ) : null}
                    </View>
                  );
                })
              )}
            </View>
          </View>

          {/* Subjects */}
          <View className="gap-3">
            <Text className="font-sans-semibold text-[15px] text-text-primary px-1">
              Subjects
            </Text>

            <View className="bg-[#13171E] rounded-2xl overflow-hidden">
              {activeSubjects.map((subject, index) => {
                const record = gradeBySubjectId.get(subject.id);
                const displayGrade =
                  settings.gradeMode === 'confirmed'
                    ? record?.isConfirmed
                      ? record.overallGrade
                      : null
                    : (record?.projectedGrade ?? record?.overallGrade ?? null);

                return (
                  <View key={subject.id}>
                    <Pressable
                      onPress={() => router.push(`/subject/${subject.code}` as Href)}
                      className="flex-row items-center justify-between px-5 py-4 gap-4 active:bg-[#1B212C]"
                    >
                      <View className="flex-row items-center gap-3.5 flex-1">
                        <View
                          style={{ backgroundColor: subject.colorHex }}
                          className="w-1.5 h-1.5 rounded-full"
                        />
                        <View className="flex-1 gap-0.5">
                          <Text className="font-sans-medium text-[15px] text-text-primary">
                            {subject.code}
                          </Text>
                          <Text
                            numberOfLines={1}
                            className="font-sans text-xs text-text-muted"
                          >
                            {subject.name}
                          </Text>
                        </View>
                      </View>

                      <Text
                        style={{ fontVariant: ['tabular-nums'] }}
                        className={`font-mono-semibold text-base ${
                          settings.gradeMode === 'projected' && displayGrade !== null
                            ? 'text-accent'
                            : 'text-text-primary'
                        }`}
                      >
                        {displayGrade !== null ? displayGrade.toFixed(1) : '—'}
                      </Text>
                    </Pressable>
                    {index < activeSubjects.length - 1 ? (
                      <View className="h-[1px] bg-white/[0.04] mx-5" />
                    ) : null}
                  </View>
                );
              })}
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
