// src/modules/users/cloudinary.service.ts

import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary, UploadApiResponse } from 'cloudinary';

@Injectable()
export class CloudinaryService {
  private readonly logger = new Logger(CloudinaryService.name);

  constructor(private configService: ConfigService) {
    cloudinary.config({
      cloud_name: this.configService.get<string>('CLOUDINARY_CLOUD_NAME'),
      api_key: this.configService.get<string>('CLOUDINARY_API_KEY'),
      api_secret: this.configService.get<string>('CLOUDINARY_API_SECRET'),
    });

    this.logger.log('✅ Cloudinary configured');
  }

  async uploadImage(
    file: Express.Multer.File,
    folder: string = 'soro-avatars',
  ): Promise<UploadApiResponse> {
    if (!this.configService.get('CLOUDINARY_API_KEY'))
      throw new ServiceUnavailableException('Image uploads are not configured');
    try {
      return await new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
          {
            folder,
            resource_type: 'image',
            allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
            transformation:
              folder === 'soro-drops'
                ? [{ width: 1600, height: 1600, crop: 'limit' }, { quality: 'auto:good' }]
                : [
                    { width: 400, height: 400, crop: 'fill', gravity: 'face' },
                    { quality: 'auto:good' },
                    { fetch_format: 'auto' },
                  ],
          },
          (error, result) => {
            if (error || !result) {
              this.logger.error('Cloudinary upload error:', error);
              return reject(error || new Error('No upload response'));
            }
            this.logger.log(`✅ Image uploaded: ${result.secure_url}`);
            resolve(result);
          },
        );

        uploadStream.end(file.buffer);
      });
    } catch (error) {
      this.logger.error('Upload failed:', error);
      throw new ServiceUnavailableException('Image upload failed. Please try again.');
    }
  }

  async deleteImage(publicId: string): Promise<unknown> {
    try {
      const result = await cloudinary.uploader.destroy(publicId);
      this.logger.log(`🗑️ Image deleted: ${publicId}`);
      return result;
    } catch (error) {
      this.logger.error('Delete failed:', error);
      throw error;
    }
  }

  extractPublicId(url: string): string {
    const path = new URL(url).pathname;
    const match = path.match(/\/upload\/(?:v\d+\/)?(.+)\.[^.]+$/);
    if (!match || !match[1].startsWith('soro-avatars/')) throw new Error('Not a managed avatar');
    return match[1];
  }
}
