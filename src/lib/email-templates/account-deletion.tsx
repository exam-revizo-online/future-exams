import * as React from 'react'
import {
  Body, Container, Head, Heading, Hr, Html, Link, Preview, Section, Text,
} from '@react-email/components'

interface AccountDeletionProps {
  confirmUrl?: string
  cancelUrl?: string
  scheduledDeletionDate?: string
  siteName?: string
  siteUrl?: string
}

export const AccountDeletionEmail = ({
  confirmUrl,
  cancelUrl = 'https://examrevizo.online/dashboard',
  scheduledDeletionDate,
  siteName = 'Revizo',
  siteUrl = 'https://examrevizo.online',
}: AccountDeletionProps) => (
  <Html lang="en" dir="ltr">
    <Head />
    <Preview>Your Revizo account deletion request</Preview>
    <Body style={main}>
      <Container style={container}>
        <Section style={header}>
          <Link href={siteUrl} style={brand}>{siteName}</Link>
        </Section>

        <Section style={card}>
          <Heading style={h1}>Account deletion requested</Heading>
          <Text style={text}>
            We received a request to delete your {siteName} account.
          </Text>

          {scheduledDeletionDate ? (
            <Section style={infoBox}>
              <Text style={infoLabel}>Scheduled deletion</Text>
              <Text style={infoValue}>{scheduledDeletionDate}</Text>
            </Section>
          ) : null}

          <Text style={text}>
            Once deleted, your account, purchase history, downloads, and any group chat messages
            will be permanently removed and cannot be recovered.
          </Text>

          {confirmUrl ? (
            <Section style={{ textAlign: 'center', margin: '24px 0 8px' }}>
              <Link href={confirmUrl} style={dangerButton}>
                Confirm deletion
              </Link>
            </Section>
          ) : null}

          <Section style={{ textAlign: 'center', margin: '8px 0 4px' }}>
            <Link href={cancelUrl} style={secondaryButton}>
              Cancel and keep my account
            </Link>
          </Section>

          <Hr style={hr} />
          <Text style={smallText}>
            If you did not request this, please sign in immediately and change your password.
            Your account is safe until deletion is confirmed.
          </Text>
          <Text style={smallText}>
            <em>Educudo tip: You can pause your account instead by just signing out — your progress stays safe.</em>
          </Text>
        </Section>

        <Section style={footer}>
          <Text style={footerBrand}>{siteName}</Text>
          <Text style={footerText}>Helping students revise smarter.</Text>
        </Section>
      </Container>
    </Body>
  </Html>
)

export default AccountDeletionEmail

const BRAND_PRIMARY = '#3b82f6'
const BRAND_ACCENT = '#a855f7'
const DANGER = '#ef4444'
const BG = '#0b0f1a'
const CARD_BG = '#111827'
const BORDER = '#1f2937'
const FG = '#e5e7eb'
const MUTED = '#9ca3af'

const main = { backgroundColor: BG, fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Arial, sans-serif", padding: '24px 0', margin: 0 }
const container = { maxWidth: '560px', margin: '0 auto', padding: '0 16px' }
const header = { textAlign: 'center' as const, padding: '8px 0 20px' }
const brand = {
  fontSize: '24px', fontWeight: 700, letterSpacing: '-0.02em',
  background: `linear-gradient(135deg, ${BRAND_PRIMARY}, ${BRAND_ACCENT})`,
  WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
  color: BRAND_PRIMARY, textDecoration: 'none',
}
const card = { backgroundColor: CARD_BG, border: `1px solid ${BORDER}`, borderRadius: '20px', padding: '32px 28px' }
const h1 = { fontSize: '22px', fontWeight: 700, color: FG, margin: '0 0 16px' }
const text = { fontSize: '15px', color: FG, lineHeight: '1.6', margin: '0 0 14px' }
const smallText = { fontSize: '13px', color: MUTED, lineHeight: '1.6', margin: '0 0 10px' }
const infoBox = {
  backgroundColor: '#0b1220', border: `1px solid ${BORDER}`,
  borderRadius: '14px', padding: '16px 18px', margin: '14px 0',
}
const infoLabel = { fontSize: '11px', color: MUTED, textTransform: 'uppercase' as const, letterSpacing: '0.08em', margin: '0 0 4px' }
const infoValue = { fontSize: '16px', color: FG, fontWeight: 600, margin: 0 }
const dangerButton = {
  display: 'inline-block',
  backgroundColor: DANGER,
  color: '#ffffff', fontSize: '15px', fontWeight: 600,
  padding: '13px 26px', borderRadius: '12px', textDecoration: 'none',
}
const secondaryButton = {
  display: 'inline-block',
  backgroundColor: 'transparent',
  border: `1px solid ${BORDER}`,
  color: FG, fontSize: '14px', fontWeight: 500,
  padding: '11px 22px', borderRadius: '12px', textDecoration: 'none',
}
const hr = { borderColor: BORDER, margin: '22px 0' }
const footer = { textAlign: 'center' as const, padding: '24px 0 8px' }
const footerBrand = { fontSize: '13px', color: FG, fontWeight: 600, margin: '0 0 4px' }
const footerText = { fontSize: '12px', color: MUTED, margin: '2px 0' }
