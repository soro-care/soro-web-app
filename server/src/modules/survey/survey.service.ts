import { EncryptionService } from '../../common/encryption.service';
// src/modules/survey/survey.service.ts

import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateSurveyDto, GetSurveyAnalyticsDto, UpdateSurveyDto } from './dto';

@Injectable()
export class SurveyService {
  constructor(
    private prisma: PrismaService,
    private encryption: EncryptionService,
  ) {}

  // ============================================
  // SURVEY SUBMISSION
  // ============================================

  async createSurvey(userId: string, dto: CreateSurveyDto) {
    // Check if user exists
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Check if user already has a survey
    const existingSurvey = await this.prisma.survey.findUnique({
      where: { user: userId },
    });

    if (existingSurvey) {
      throw new ConflictException('You have already submitted a survey. Use update instead.');
    }

    // Validate diagnosis details
    if (dto.diagnosed === 'Yes' && !dto.diagnosisDetails) {
      throw new BadRequestException('Diagnosis details are required when diagnosed is Yes');
    }

    // Create survey
    const survey = await this.prisma.survey.create({
      data: {
        user: userId,
        encryptedAnswers: dto.answers ? this.encryption.encrypt(JSON.stringify(dto.answers)) : null,
        ageRange: dto.ageRange,
        gender: dto.gender,
        concerns: dto.concerns,
        otherConcern: dto.otherConcern,
        diagnosed: dto.diagnosed,
        diagnosisDetails: dto.diagnosisDetails,
      },
    });

    return {
      message: 'Survey submitted successfully',
      survey: this.ownerSurvey(survey),
      recommendations: this.generateRecommendations(dto),
    };
  }

  async updateSurvey(userId: string, dto: UpdateSurveyDto) {
    const survey = await this.prisma.survey.findUnique({
      where: { user: userId },
    });

    if (!survey) {
      throw new NotFoundException('Survey not found. Please submit a survey first.');
    }

    const diagnosed = dto.diagnosed ?? survey.diagnosed;
    const details = dto.diagnosisDetails ?? survey.diagnosisDetails;
    if (diagnosed === 'Yes' && !details?.trim())
      throw new BadRequestException('Diagnosis details are required when diagnosed is Yes');
    if (diagnosed !== 'Yes') dto.diagnosisDetails = '';

    const updatedSurvey = await this.prisma.survey.update({
      where: { user: userId },
      data: {
        ...(dto.answers && {
          encryptedAnswers: this.encryption.encrypt(JSON.stringify(dto.answers)),
        }),
        ...(dto.ageRange && { ageRange: dto.ageRange }),
        ...(dto.gender && { gender: dto.gender }),
        ...(dto.concerns && { concerns: dto.concerns }),
        ...(dto.otherConcern !== undefined && {
          otherConcern: dto.otherConcern,
        }),
        ...(dto.diagnosed && { diagnosed: dto.diagnosed }),
        ...(dto.diagnosisDetails !== undefined && {
          diagnosisDetails: dto.diagnosisDetails,
        }),
      },
    });

    return {
      message: 'Survey updated successfully',
      survey: this.ownerSurvey(updatedSurvey),
    };
  }

  async getMySurvey(userId: string) {
    const survey = await this.prisma.survey.findUnique({
      where: { user: userId },
      include: {
        userRel: {
          select: {
            id: true,
            name: true,
            email: true,
            username: true,
          },
        },
      },
    });

    if (!survey) {
      return {
        hasSurvey: false,
        survey: null,
      };
    }

    return {
      hasSurvey: true,
      survey: this.ownerSurvey(survey),
    };
  }

  private ownerSurvey<T extends { encryptedAnswers: string | null }>(survey: T) {
    const { encryptedAnswers, ...data } = survey;
    const answers: unknown = encryptedAnswers
      ? JSON.parse(this.encryption.decrypt(encryptedAnswers))
      : null;
    return { ...data, answers };
  }

  async getSurveyStatus(userId: string) {
    const survey = await this.prisma.survey.findUnique({
      where: { user: userId },
    });

    return {
      completed: !!survey,
      submittedAt: survey?.createdAt || null,
    };
  }

  // ============================================
  // RECOMMENDATIONS ENGINE
  // ============================================

  private generateRecommendations(dto: CreateSurveyDto) {
    const recommendations: {
      professionals: string[];
      resources: string[];
      selfCare: string[];
      urgency: string;
    } = {
      professionals: [],
      resources: [],
      selfCare: [],
      urgency: 'low',
    };

    // Check for high-priority concerns
    const highPriorityConcerns = [
      'Suicidal thoughts',
      'Self-harm',
      'Severe depression',
      'Panic attacks',
    ];

    const hasHighPriority = dto.concerns.some((concern) =>
      highPriorityConcerns.some((priority) =>
        concern.toLowerCase().includes(priority.toLowerCase()),
      ),
    );

    if (hasHighPriority || dto.diagnosed === 'Yes') {
      recommendations.urgency = 'high';
      recommendations.professionals.push('Clinical Psychologist', 'Psychiatrist');
    } else {
      recommendations.urgency = 'medium';
      recommendations.professionals.push('Peer Counselor', 'Therapist');
    }

    // Resource recommendations based on concerns
    dto.concerns.forEach((concern) => {
      const lowerConcern = concern.toLowerCase();

      if (lowerConcern.includes('anxiety')) {
        recommendations.resources.push('Anxiety Management Toolkit', 'Breathing Exercises Guide');
        recommendations.selfCare.push(
          'Practice mindfulness meditation',
          'Try progressive muscle relaxation',
        );
      }

      if (lowerConcern.includes('depression')) {
        recommendations.resources.push('Understanding Depression Guide', 'Mood Tracking Journal');
        recommendations.selfCare.push('Establish a daily routine', 'Engage in physical activity');
      }

      if (lowerConcern.includes('stress')) {
        recommendations.resources.push('Stress Management Workshop');
        recommendations.selfCare.push('Set healthy boundaries', 'Practice time management');
      }

      if (lowerConcern.includes('relationship')) {
        recommendations.resources.push('Healthy Relationships Guide');
        recommendations.selfCare.push('Communicate openly', 'Seek couples counseling if needed');
      }
    });

    return recommendations;
  }

  // ============================================
  // ADMIN ANALYTICS
  // ============================================

  async getSurveyAnalytics(adminId: string, _query?: GetSurveyAnalyticsDto) {
    await this.prisma.auditLog.create({
      data: { userId: adminId, action: 'survey.aggregate.read', resourceType: 'Survey' },
    });
    const [total, researchConsented] = await Promise.all([
      this.prisma.survey.count(),
      this.prisma.assessmentRecord.count({ where: { researchConsent: true } }),
    ]);
    return {
      overview: { totalSurveys: total, researchConsentedRecords: researchConsented },
      demographics: { ageRange: [], gender: [] },
      mentalHealth: { diagnosed: [], topConcerns: [] },
      surveys: [],
      message:
        'Legacy intake is not a research dataset. Individual clinical answers are excluded from admin operations. Research requires a separately reviewed protocol and consent.',
    };
  }

  async getAllSurveys(adminId: string, query = { page: 1, limit: 20 }) {
    await this.prisma.auditLog.create({
      data: { userId: adminId, action: 'survey.metadata.read', resourceType: 'Survey' },
    });
    const [surveys, total] = await Promise.all([
      this.prisma.survey.findMany({
        select: { id: true, createdAt: true, updatedAt: true },
        take: query.limit,
        skip: (query.page - 1) * query.limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.survey.count(),
    ]);
    return { surveys, total, pagination: query };
  }

  async deleteSurvey(adminId: string, surveyId: string) {
    const survey = await this.prisma.survey.findUnique({
      where: { id: surveyId },
    });

    if (!survey) {
      throw new NotFoundException('Survey not found');
    }

    await this.prisma.survey.delete({
      where: { id: surveyId },
    });

    return {
      message: 'Survey deleted successfully',
    };
  }
}
