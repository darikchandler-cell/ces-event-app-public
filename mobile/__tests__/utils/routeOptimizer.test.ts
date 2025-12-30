import { detectConflicts } from '../../utils/routeOptimizer';
import { Event } from '../../types';

describe('routeOptimizer', () => {
  const createEvent = (
    id: string,
    startTime: Date,
    endTime: Date,
    lat: number,
    lng: number
  ): Event => ({
    id,
    title: `Event ${id}`,
    location: 'Test Location',
    address: 'Test Address',
    startTime,
    endTime,
    zone: 'central',
    description: '',
    lat,
    lng,
  });

  it('detects no conflicts for non-overlapping events', () => {
    const event1 = createEvent(
      '1',
      new Date('2024-01-15T10:00:00'),
      new Date('2024-01-15T11:00:00'),
      36.1147,
      -115.1728
    );
    const event2 = createEvent(
      '2',
      new Date('2024-01-15T12:00:00'),
      new Date('2024-01-15T13:00:00'),
      36.1147,
      -115.1728
    );

    const conflicts = detectConflicts([event1, event2]);
    expect(conflicts).toHaveLength(0);
  });

  it('detects conflicts for overlapping events far apart', () => {
    const event1 = createEvent(
      '1',
      new Date('2024-01-15T10:00:00'),
      new Date('2024-01-15T12:00:00'),
      36.1147,
      -115.1728
    );
    const event2 = createEvent(
      '2',
      new Date('2024-01-15T10:30:00'),
      new Date('2024-01-15T12:30:00'),
      36.1747,
      -115.2328
    );

    const conflicts = detectConflicts([event1, event2]);
    expect(conflicts.length).toBeGreaterThan(0);
  });

  it('does not detect conflicts for overlapping events close together', () => {
    const event1 = createEvent(
      '1',
      new Date('2024-01-15T10:00:00'),
      new Date('2024-01-15T12:00:00'),
      36.1147,
      -115.1728
    );
    const event2 = createEvent(
      '2',
      new Date('2024-01-15T10:30:00'),
      new Date('2024-01-15T12:30:00'),
      36.1157,
      -115.1738
    );

    const conflicts = detectConflicts([event1, event2]);
    expect(conflicts).toHaveLength(0);
  });
});


