import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EncryptionService } from '../../../common/encryption.service';

export interface MeetingRoom {
  id: string;
  joinUrl: string;
  hostUrlEncrypted: string;
}

@Injectable()
export class MeetingGeneratorService {
  constructor(
    private readonly config: ConfigService,
    private readonly encryption: EncryptionService,
  ) {}

  private validRoomUrl(value: unknown): value is string {
    if (typeof value !== 'string') return false;
    try {
      const url = new URL(value);
      return (
        url.protocol === 'https:' &&
        !url.username &&
        !url.password &&
        (url.hostname === 'whereby.com' || url.hostname.endsWith('.whereby.com'))
      );
    } catch {
      return false;
    }
  }

  async createRoom(date: Date, endTime: string): Promise<MeetingRoom> {
    const key = this.config.get<string>('WHEREBY_API_KEY');
    if (!key) throw new ServiceUnavailableException('Session calling is not configured yet.');
    const end = new Date(`${date.toISOString().slice(0, 10)}T${endTime}:00+01:00`);
    if (!Number.isFinite(end.getTime()) || end.getTime() <= Date.now())
      throw new ServiceUnavailableException('This session time has passed.');
    // Check encrypted storage before creating a provider resource.
    this.encryption.encrypt('configuration check');
    try {
      const response = await fetch('https://api.whereby.dev/v1/meetings', {
        method: 'POST',
        headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          endDate: new Date(end.getTime() + 15 * 60000).toISOString(),
          isLocked: true,
          roomMode: 'normal',
          fields: ['hostRoomUrl'],
          recording: { type: 'none', destination: null, startTrigger: 'none' },
        }),
        signal: AbortSignal.timeout(12000),
      });
      if (!response.ok) throw new Error('Provider rejected room creation');
      const room = (await response.json()) as {
        meetingId?: string;
        roomUrl?: string;
        hostRoomUrl?: string;
      };
      if (
        !room.meetingId ||
        !this.validRoomUrl(room.roomUrl) ||
        !this.validRoomUrl(room.hostRoomUrl)
      )
        throw new Error('Invalid provider response');
      return {
        id: room.meetingId,
        joinUrl: room.roomUrl,
        hostUrlEncrypted: this.encryption.encrypt(room.hostRoomUrl),
      };
    } catch {
      throw new ServiceUnavailableException(
        'Unable to prepare the session room. Please try again.',
      );
    }
  }

  hostUrl(encrypted: string) {
    const url = this.encryption.decrypt(encrypted);
    if (!this.validRoomUrl(url)) throw new ServiceUnavailableException('Invalid session room.');
    return url;
  }

  async removeRoom(id: string) {
    const key = this.config.get<string>('WHEREBY_API_KEY');
    if (!key) return;
    try {
      await fetch(`https://api.whereby.dev/v1/meetings/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${key}` },
        signal: AbortSignal.timeout(8000),
      });
    } catch {
      // Rooms also expire automatically at the provider.
    }
  }
}
