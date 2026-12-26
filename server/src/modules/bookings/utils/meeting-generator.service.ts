import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';

@Injectable()
export class MeetingGeneratorService {
  constructor(private readonly config: ConfigService) {}
  generateSimpleMeetingRoom() {
    const id = `soro-${randomUUID()}`;
    const base = this.config.get<string>('MEETING_BASE_URL') || 'https://meet.jit.si';
    // This allocates an unguessable room URL, not a provider-managed password.
    // The host must configure the meeting lobby/password in the meeting provider.
    return { id, join_url: `${base.replace(/\/$/, '')}/${id}`, password: null };
  }
}
