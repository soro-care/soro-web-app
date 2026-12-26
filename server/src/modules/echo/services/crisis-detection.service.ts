import { Injectable } from '@nestjs/common';
import { needsUrgentSupport, safetyResources } from '../../../common/safety-policy';
@Injectable()
export class CrisisDetectionService {
  analyzeCrisis(content: string) {
    const isCrisis = needsUrgentSupport(content);
    return {
      isCrisis,
      reviewSuggested: isCrisis,
      method: 'text-rule',
      limitations: 'May miss urgent situations or flag non-urgent text. Not a clinical assessment.',
    };
  }
  getCrisisResources() {
    return safetyResources();
  }
  detectSentiment(_content: string) {
    return 'neutral';
  }
  extractEmotionTags(_content: string): string[] {
    return [];
  }
}
