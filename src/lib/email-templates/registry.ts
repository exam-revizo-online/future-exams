import type { ComponentType } from 'react'
import { template as welcomeTemplate } from './welcome'
import { template as examReminderTemplate } from './exam-reminder'
import { template as streakReminderTemplate } from './streak-reminder'
import { template as dailyRevisionTemplate } from './daily-revision'
import { template as predictedPaperPromoTemplate } from './predicted-paper-promo'
import { template as bundlePromoTemplate } from './bundle-promo'
import { template as resultsDayTemplate } from './results-day'
import { template as backToSchoolTemplate } from './back-to-school'
import { template as earlyAccessTemplate } from './early-access'
import { template as accountDeletionTemplate } from './account-deletion'
import { template as accountPermanentlyDeletedTemplate } from './account-permanently-deleted'
import { PurchaseConfirmationEmail } from './purchase-confirmation'
import { template as supportNotificationTemplate } from './support-notification'
import { template as supportTicketConfirmationTemplate } from './support-ticket-confirmation'
import { template as supportFeedbackTemplate } from './support-feedback'

export interface TemplateEntry {
  component: ComponentType<any>
  subject: string | ((data: Record<string, any>) => string)
  displayName?: string
  previewData?: Record<string, any>
  /** Fixed recipient, overrides caller-provided recipientEmail when set. */
  to?: string
}

export const TEMPLATES: Record<string, TemplateEntry> = {
  welcome: welcomeTemplate,
  exam_reminder: examReminderTemplate,
  streak_reminder: streakReminderTemplate,
  daily_revision: dailyRevisionTemplate,
  predicted_paper_promo: predictedPaperPromoTemplate,
  bundle_promo: bundlePromoTemplate,
  results_day: resultsDayTemplate,
  back_to_school: backToSchoolTemplate,
  early_access: earlyAccessTemplate,
  account_deletion: accountDeletionTemplate,
  account_permanently_deleted: accountPermanentlyDeletedTemplate,
  support_notification: supportNotificationTemplate,
  support_ticket_confirmation: supportTicketConfirmationTemplate,
  support_feedback: supportFeedbackTemplate,
  purchase_confirmation: {
    component: PurchaseConfirmationEmail,
    subject: 'Your Revizo purchase is ready',
    displayName: 'Purchase confirmation',
    previewData: {
      recipient: 'student@example.com',
      paperLabel: 'AQA GCSE Maths Practice Paper 2026',
      downloadUrl: 'https://examrevizo.online/dashboard',
      dashboardUrl: 'https://examrevizo.online/dashboard',
    },
  },
}
