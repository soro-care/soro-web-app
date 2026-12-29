import { BookingsService } from './bookings.service';

describe('Session room access', () => {
  const booking = {
    date: new Date('2030-01-01T00:00:00.000Z'),
    startTime: '10:00',
    endTime: '11:00',
    status: 'Confirmed',
    user: { id: 'client' },
    professional: { id: 'host' },
    meetingLink: 'https://soro.whereby.com/guest',
    meetingCredential: { hostUrlEncrypted: 'encrypted' },
  };
  const db = { booking: { findUnique: jest.fn() } };
  const generator = {
    hostUrl: jest.fn().mockReturnValue('https://soro.whereby.com/host'),
    createRoom: jest.fn(),
    removeRoom: jest.fn(),
  };
  const service = new BookingsService(db as never, {} as never, generator as never, {} as never);

  beforeEach(() => {
    jest.clearAllMocks();
    db.booking.findUnique.mockResolvedValue(booking);
    jest.spyOn(Date, 'now').mockReturnValue(new Date('2030-01-01T09:15:00Z').getTime());
  });
  afterEach(() => jest.restoreAllMocks());

  it('only returns the host link to the professional', async () => {
    await expect(service.getSessionRoom('client', 'booking')).resolves.toEqual({
      url: booking.meetingLink,
    });
    expect(generator.hostUrl).not.toHaveBeenCalled();
    await expect(service.getSessionRoom('host', 'booking')).resolves.toEqual({
      url: 'https://soro.whereby.com/host',
    });
    expect(generator.hostUrl).toHaveBeenCalledWith('encrypted');
  });

  it('rejects strangers, unconfirmed bookings, and access outside the window', async () => {
    await expect(service.getSessionRoom('stranger', 'booking')).rejects.toThrow('Not authorized');
    db.booking.findUnique.mockResolvedValue({ ...booking, status: 'Cancelled' });
    await expect(service.getSessionRoom('client', 'booking')).rejects.toThrow('not available');
    db.booking.findUnique.mockResolvedValue(booking);
    jest.spyOn(Date, 'now').mockReturnValue(new Date('2030-01-01T08:00:00Z').getTime());
    await expect(service.getSessionRoom('client', 'booking')).rejects.toThrow('room opens');
    expect(generator.createRoom).not.toHaveBeenCalled();
  });

  it('replaces an older room only for a confirmed session in its join window', async () => {
    db.booking.findUnique.mockResolvedValue({ ...booking, meetingCredential: null });
    generator.createRoom.mockResolvedValue({
      id: 'new-room',
      joinUrl: 'https://soro.whereby.com/new',
      hostUrlEncrypted: 'ciphertext',
    });
    const tx = {
      booking: { updateMany: jest.fn().mockResolvedValue({ count: 1 }) },
      meetingCredential: { create: jest.fn() },
    };
    Object.assign(db, { $transaction: (fn: (transaction: typeof tx) => unknown) => fn(tx) });
    await expect(service.getSessionRoom('client', 'booking')).resolves.toEqual({
      url: 'https://soro.whereby.com/new',
    });
    expect(tx.meetingCredential.create).toHaveBeenCalled();
  });
});
