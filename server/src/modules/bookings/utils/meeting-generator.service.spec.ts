import { ConfigService } from '@nestjs/config';
import { EncryptionService } from '../../../common/encryption.service';
import { MeetingGeneratorService } from './meeting-generator.service';

describe('MeetingGeneratorService', () => {
  const config = new ConfigService({
    WHEREBY_API_KEY: 'test-key',
    ENCRYPTION_KEY: 'a'.repeat(64),
  });
  const encryption = new EncryptionService(config);
  const service = new MeetingGeneratorService(config, encryption);
  const date = new Date('2099-01-01T00:00:00.000Z');

  afterEach(() => jest.restoreAllMocks());

  it('creates a locked room and encrypts the host link', async () => {
    const fetchMock = jest.spyOn(global, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          meetingId: 'room-id',
          roomUrl: 'https://soro.whereby.com/guest',
          hostRoomUrl: 'https://soro.whereby.com/guest?roomKey=secret',
        }),
        { status: 201 },
      ),
    );
    const room = await service.createRoom(date, '11:00');
    const request = fetchMock.mock.calls[0][1]!;
    expect(JSON.parse(request.body as string)).toMatchObject({
      isLocked: true,
      fields: ['hostRoomUrl'],
      recording: { type: 'none' },
    });
    expect(room.hostUrlEncrypted).not.toContain('secret');
    expect(service.hostUrl(room.hostUrlEncrypted)).toContain('roomKey=secret');
    expect(room.joinUrl).toBe('https://soro.whereby.com/guest');
  });

  it('fails closed when the key is missing', async () => {
    const fetchMock = jest.spyOn(global, 'fetch');
    const unconfigured = new MeetingGeneratorService(new ConfigService(), encryption);
    await expect(unconfigured.createRoom(date, '11:00')).rejects.toThrow('not configured');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejects unexpected provider URLs', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          meetingId: 'room-id',
          roomUrl: 'https://whereby.com.evil.example/room',
          hostRoomUrl: 'https://soro.whereby.com/host',
        }),
        { status: 201 },
      ),
    );
    await expect(service.createRoom(date, '11:00')).rejects.toThrow('Unable to prepare');
  });
});
