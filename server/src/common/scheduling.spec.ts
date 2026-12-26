import { bookingDate, parseSlots, validateFutureSlot } from './scheduling';
describe('Booking scheduling', () => {
  it('rejects malformed slots rather than trusting database JSON', () => {
    expect(parseSlots([null, { startTime: 4 }, { startTime: '12:00', endTime: '13:00' }])).toEqual([
      { startTime: '12:00', endTime: '13:00' },
    ]);
  });
  it('uses Lagos local time and permits only future non-empty slots', () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-10-04T10:00:00Z'));
    const date = bookingDate('2026-10-04');
    expect(() => validateFutureSlot(date, '11:00', '12:00')).toThrow();
    expect(() => validateFutureSlot(date, '11:01', '12:00')).not.toThrow();
    expect(() => validateFutureSlot(date, '25:00', '26:00')).toThrow();
    expect(() => validateFutureSlot(date, '12:00', '12:00')).toThrow();
    jest.useRealTimers();
  });
});
