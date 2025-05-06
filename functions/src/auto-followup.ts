import * as functions from 'firebase-functions/v2';
import { logger } from 'firebase-functions/v2';

export const scheduledAutoFollowUp = functions.scheduler
  .onSchedule('every 24 hours', async (event) => {
    logger.log(`[Scheduler] Triggering auto-follow-up. Event ID: ${event.jobName}`);

    try {

    } catch (error) {
      logger.error('[Scheduler] Error running auto-follow-up:', error);
    }
  });