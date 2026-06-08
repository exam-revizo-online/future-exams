import type { ComponentType } from 'react'
import { template as welcomeTemplate } from './welcome'
import { template as examReminderTemplate } from './exam-reminder'
import { template as streakReminderTemplate } from './streak-reminder'
import { template as dailyRevisionTemplate } from './daily-revision'
import { template as predictedPaperPromoTemplate } from './predicted-paper-promo'
import { template as bundlePromoTemplate } from './bundle-promo'
import { PurchaseConfirmationEmail } from './purchase-confirmation'
import { AccountDeletionEmail } from './account-deletion'

export interface TemplateEntry {
  component: ComponentType<any>
  subject: string | ((data: Record<string, any>) => string)
  displayName?: string
  previewData?: Record<string, any>
  /** Fixed recipient — overrides caller-provided recipientEmail when set. */
  to?: string
}

export const TEMPLATES: Record<string, TemplateEntry> = {
  welcome: welcomeTemplate,
  exam_reminder: examReminderTemplate,
  streak_reminder: streakReminderTemplate,
  daily_revision: dailyRevisionTemplate,
  predicted_paper_promo: predictedPaperPromoTemplate,
  bundle_promo: bundlePromoTemplate,
  purchase_confirmation: {
    component: PurchaseConfirmationEmail,
    subject: 'Your Revizo purchase is ready',
    displayName: 'Purchase confirmation',
    previewData: {
      recipient: 'student@example.com',
      paperLabel: 'AQA GCSE Maths Predicted Paper 2026',
      downloadUrl: 'https://examrevizo.online/dashboard',
      dashboardUrl: 'https://examrevizo.online/dashboard',
    },
  },
  account_deletion: {
    component: AccountDeletionEmail,
    subject: 'Your Revizo account deletion request',
    displayName: 'Account deletion confirmation',
    previewData: {
      confirmUrl: 'https://examrevizo.online/dashboard',
      cancelUrl: 'https://examrevizo.online/dashboard',
      scheduledDeletionDate: 'in 30 days',
    },
  },
}
