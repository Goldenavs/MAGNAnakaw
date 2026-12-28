import { useMemo, useState } from 'react';
import { type Href, useRouter } from 'expo-router';
import { Settings } from 'lucide-react-native';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChassisBackground } from '@/components/ui/ChassisBackground';
import { LedDot } from '@/components/ui/LedDot';
import { Rule } from '@/components/ui/Rule';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { TactileCard, TactilePressable } from '@/components/ui/TactileCard';
import { VernierMeter } from '@/components/ui/VernierMeter';
import { selectGwaSummary, useAcademicStore } from '@/stores/useAcademicStore';
import { useTheme } from '@/theme/useTheme';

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
  const { palette } = useTheme();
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

  const statusColor =
    gwa.status === 'on-track'
      ? palette.onTrack
      : gwa.status === 'buffer'
        ? palette.bufferZone
        : palette.atRisk;

  const meterTone =
    gwa.status === 'at-risk'
      ? 'at-risk'
      : gwa.status === 'on-track'
        ? 'on-track'
        : 'accent';

  const safeRemaining = Math.max(0, gwa.pointsRemaining);
  const safeTotal = Math.max(0.01, gwa.deficitBudget);

  return (
    <ChassisBackground>
      <SafeAreaView edges={['top']} className="flex-1">
        <ScreenHeader
          title="MAGNAnakaw"
          right={
            <TactilePressable
              onPress={() => router.push('/settings' as Href)}
              hitSlop={12}
              scaleTo={0.95}
              accessibilityLabel="Settings"
              style={{
                backgroundColor: palette.surface,
                borderWidth: 1,
                borderColor: palette.border,
                borderTopColor: palette.specular,
              }}
              className="w-9 h-9 rounded-xl items-center justify-center"
            >
              <Settings size={17} strokeWidth={1.75} color={palette.textMuted} />
            </TactilePressable>
          }
        />

        <ScrollView
          className="flex-1"
          contentContainerStyle={{ paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
        >
          <View className="px-6 pt-3 gap-7">
            {/* Instrument Hero Readout */}
            <TactileCard className="p-5">
              <View className="flex-row items-start justify-between">
                <Text
                  style={{ color: palette.textPrimary, fontVariant: ['tabular-nums'] }}
                  className="font-mono-semibold text-6xl tracking-tight"
                >
                  {gwa.cumulativeGwa !== null ? gwa.cumulativeGwa.toFixed(2) : '—'}
                </Text>
                <LedDot color={statusColor} size={7} pulse style={{ marginTop: 10 }} />
              </View>

              <View className="flex-row items-center gap-2 mt-2">
                <Text
                  style={{ color: palette.textMuted, fontVariant: ['tabular-nums'] }}
                  className="font-mono-medium text-sm"
                >
                  {gwa.activeGwa !== null ? gwa.activeGwa.toFixed(2) : '—'}
                </Text>
                <Text style={{ color: palette.textDim }} className="font-sans text-sm">
                  sem
                </Text>
                <Text style={{ color: palette.textDim }} className="font-sans text-sm">
                  ·
                </Text>
                <Text
                  style={{ color: statusColor, fontVariant: ['tabular-nums'] }}
                  className="font-mono-medium text-sm"
                >
                  {distanceText}
                </Text>
                {gwa.distanceToTarget !== null ? (
                  <Text style={{ color: palette.textDim }} className="font-sans text-sm">
                    {gwa.distanceToTarget >= 0 ? 'buffer' : 'deficit'}
                  </Text>
                ) : null}
              </View>

              <Rule className="my-5" />

              <View className="gap-2.5">
                <Text
                  style={{ color: palette.textMuted, fontVariant: ['tabular-nums'] }}
                  className="font-mono text-xs"
                >
                  {`${safeRemaining.toFixed(2)} / ${Math.max(0, gwa.deficitBudget).toFixed(2)} pts left`}
                </Text>
                <VernierMeter
                  remaining={safeRemaining}
                  total={safeTotal}
                  tone={meterTone}
                />
              </View>
            </TactileCard>

            {/* Up Next */}
            <View className="gap-3">
              <View className="flex-row items-center justify-between px-1">
                <Text
                  style={{ color: palette.textPrimary }}
                  className="font-sans-semibold text-[15px]"
                >
                  Up Next
                </Text>
                <Pressable
                  onPress={() => router.push('/(tabs)/radar' as Href)}
                  hitSlop={10}
                  className="active:opacity-60"
                >
                  <Text
                    style={{ color: palette.textMuted }}
                    className="font-sans text-xs"
                  >
                    See all
                  </Text>
                </Pressable>
              </View>

              <TactileCard noPadding className="overflow-hidden">
                {nextUpEvents.length === 0 ? (
                  <TactilePressable
                    onPress={() => router.push('/quick-log?mode=exam' as Href)}
                    scaleTo={0.99}
                    className="px-5 py-6"
                  >
                    <Text
                      style={{ color: palette.textMuted }}
                      className="font-sans text-sm"
                    >
                      No upcoming exams or deadlines
                    </Text>
                    <Text
                      style={{ color: palette.textDim }}
                      className="font-sans text-xs mt-1"
                    >
                      Tap to log your next exam
                    </Text>
                  </TactilePressable>
                ) : (
                  nextUpEvents.map((ev, index) => {
                    const subj = subjectById.get(ev.subjectId);
                    return (
                      <View key={ev.id}>
                        <TactilePressable
                          onPress={() => {
                            if (subj) {
                              router.push(`/subject/${subj.code}` as Href);
                            }
                          }}
                          scaleTo={0.99}
                          className="flex-row items-center justify-between px-5 py-4 gap-4"
                        >
                          <View className="flex-row items-center gap-3 flex-1">
                            <LedDot color={subj?.colorHex ?? palette.accent} size={6} />
                            <View className="flex-1 gap-0.5">
                              <Text
                                numberOfLines={1}
                                style={{ color: palette.textPrimary }}
                                className="font-sans-medium text-[15px]"
                              >
                                {ev.title}
                              </Text>
                              <Text
                                style={{ color: palette.textMuted }}
                                className="font-sans text-xs"
                              >
                                {subj?.code ?? 'Course'}
                              </Text>
                            </View>
                          </View>

                          <Text
                            style={{
                              color: palette.textMuted,
                              fontVariant: ['tabular-nums'],
                            }}
                            className="font-mono-medium text-xs"
                          >
                            {formatCountdown(ev.dueAt, nowMs)}
                          </Text>
                        </TactilePressable>
                        {index < nextUpEvents.length - 1 ? (
                          <View
                            style={{ height: 1, backgroundColor: palette.hairline }}
                            className="mx-5"
                          />
                        ) : null}
                      </View>
                    );
                  })
                )}
              </TactileCard>
            </View>

            {/* Subjects */}
            <View className="gap-3">
              <Text
                style={{ color: palette.textPrimary }}
                className="font-sans-semibold text-[15px] px-1"
              >
                Subjects
              </Text>

              <TactileCard noPadding className="overflow-hidden">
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
                      <TactilePressable
                        onPress={() => router.push(`/subject/${subject.code}` as Href)}
                        scaleTo={0.99}
                        className="flex-row items-center justify-between px-5 py-4 gap-4"
                      >
                        <View className="flex-row items-center gap-3 flex-1">
                          <LedDot color={subject.colorHex} size={6} />
                          <View className="flex-1 gap-0.5">
                            <Text
                              style={{ color: palette.textPrimary }}
                              className="font-sans-medium text-[15px]"
                            >
                              {subject.code}
                            </Text>
                            <Text
                              numberOfLines={1}
                              style={{ color: palette.textMuted }}
                              className="font-sans text-xs"
                            >
                              {subject.name}
                            </Text>
                          </View>
                        </View>

                        <Text
                          style={{
                            color:
                              settings.gradeMode === 'projected' && displayGrade !== null
                                ? palette.accent
                                : palette.textPrimary,
                            fontVariant: ['tabular-nums'],
                          }}
                          className="font-mono-semibold text-base"
                        >
                          {displayGrade !== null ? displayGrade.toFixed(1) : '—'}
                        </Text>
                      </TactilePressable>
                      {index < activeSubjects.length - 1 ? (
                        <View
                          style={{ height: 1, backgroundColor: palette.hairline }}
                          className="mx-5"
                        />
                      ) : null}
                    </View>
                  );
                })}
              </TactileCard>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </ChassisBackground>
  );
}
