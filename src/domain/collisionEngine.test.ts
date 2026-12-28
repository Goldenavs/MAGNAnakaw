import { describe, expect, it } from 'vitest';
import { detectCollisions, type CollisionEventInput } from './collisionEngine';

describe('collisionEngine — detectCollisions', () => {
  it('detects a same-day collision when 2+ Heavy events fall on the same date', () => {
    const events: CollisionEventInput[] = [
      { id: 1, dueAt: '2026-03-19T09:00:00Z', effortLevel: 'Heavy' },
      { id: 2, dueAt: '2026-03-19T15:00:00Z', effortLevel: 'Heavy' },
    ];

    const groups = detectCollisions(events);
    expect(groups).toHaveLength(1);
    expect(groups[0]).toMatchObject({
      type: 'same-day',
      startDate: '2026-03-19',
      endDate: '2026-03-19',
      count: 2,
      eventIds: [1, 2],
    });
  });

  it('detects a rolling 7-day collision window across multiple days', () => {
    const events: CollisionEventInput[] = [
      { id: 'ev1', dueAt: '2026-03-19T13:30:00Z', effortLevel: 'Heavy' },
      { id: 'ev2', dueAt: '2026-03-20T10:00:00Z', effortLevel: 'Heavy' },
      { id: 'ev3', dueAt: '2026-03-21T15:00:00Z', effortLevel: 'Heavy' },
      { id: 'ev4', dueAt: '2026-03-24T09:00:00Z', effortLevel: 'Medium' },
      { id: 'ev5', dueAt: '2026-03-27T23:59:00Z', effortLevel: 'Light' },
    ];

    const groups = detectCollisions(events);
    expect(groups).toHaveLength(1);
    expect(groups[0]).toMatchObject({
      type: 'rolling-7d',
      startDate: '2026-03-19',
      endDate: '2026-03-21',
      count: 3,
      eventIds: ['ev1', 'ev2', 'ev3'],
    });
  });

  it('ignores Light and Medium events and returns empty when Heavy events are 7+ days apart', () => {
    const events: CollisionEventInput[] = [
      { id: 1, dueAt: '2026-03-01T10:00:00Z', effortLevel: 'Heavy' },
      { id: 2, dueAt: '2026-03-01T14:00:00Z', effortLevel: 'Medium' },
      { id: 3, dueAt: '2026-03-02T10:00:00Z', effortLevel: 'Light' },
      { id: 4, dueAt: '2026-03-08T10:00:00Z', effortLevel: 'Heavy' }, // 7 days later (diff = 7 > 6)
    ];

    expect(detectCollisions(events)).toEqual([]);
  });

  it('handles inclusive 7-day boundary (6-day difference) and overlapping maximal windows', () => {
    const events: CollisionEventInput[] = [
      { id: 'a', dueAt: '2026-03-01', effortLevel: 'Heavy' },
      { id: 'b', dueAt: '2026-03-07', effortLevel: 'Heavy' }, // Day 1..7 inclusive (diff = 6)
      { id: 'c', dueAt: '2026-03-10', effortLevel: 'Heavy' }, // Within 7 days of 'b', not 'a'
    ];

    const groups = detectCollisions(events);
    expect(groups).toHaveLength(2);
    expect(groups[0]).toMatchObject({
      startDate: '2026-03-01',
      endDate: '2026-03-07',
      count: 2,
      eventIds: ['a', 'b'],
    });
    expect(groups[1]).toMatchObject({
      startDate: '2026-03-07',
      endDate: '2026-03-10',
      count: 2,
      eventIds: ['b', 'c'],
    });
  });
});
