import type { FastifyBaseLogger } from 'fastify';

/** GAP-06: Email/SMS providers deferred — localhost stub logs OTP */
export class NotificationService {
  constructor(private readonly logger?: FastifyBaseLogger) {}

  async sendPortalOtp(email: string, otp: string): Promise<void> {
    this.logger?.info(
      { email, otp, channel: 'dev-stub' },
      'Portal OTP (GAP-06: configure SendGrid/MSG91 for production)',
    );
    if (process.env.NODE_ENV === 'test') {
      return;
    }
    // eslint-disable-next-line no-console
    console.info(`[FMOS Portal OTP] ${email}: ${otp}`);
  }
}
