import * as React from 'react'
import {
  Body, Container, Head, Heading, Hr, Html, Link, Preview, Section, Text,
} from '@react-email/components'

interface PurchaseConfirmationProps {
  recipient: string
  paperLabel: string
  downloadUrl: string
  dashboardUrl: string
  siteName?: string
  siteUrl?: string
}

export const PurchaseConfirmationEmail = ({
  recipient,
  paperLabel,
  downloadUrl,
  dashboardUrl,
  siteName = 'Revizo',
  siteUrl = 'https://examrevizo.online',
}: PurchaseConfirmationProps) => (
  <Html lang="en" dir="ltr">
    <Head />
    <Preview>Your Revizo predicted paper is ready to download</Preview>
    <Body style={main}>
      <Container style={container}>
        <Section style={header}>
          <Link href={siteUrl} style={brand}>{siteName}</Link>
        </Section>

        <Section style={card}>
          <Heading style={h1}>Purchase confirmed</Heading>
          <Text style={text}>Hi,</Text>
          <Text style={text}>
            Thank you for your purchase on {siteName}. Your predicted paper is now ready to download.
          </Text>

          <Section style={paperBox}>
            <Text style={paperLabelStyle}>Paper</Text>
            <Text style={paperTitle}>{paperLabel}</Text>
          </Section>

          <Section style={{ textAlign: 'center', margin: '28px 0 8px' }}>
            <Link href={dashboardUrl} style={button}>
              Open your dashboard
            </Link>
          </Section>

          <Text style={smallText}>
            You can re-download this paper anytime from{' '}
            <Link href={dashboardUrl} style={link}>My Purchased Papers</Link>{' '}
            on your dashboard. Secure download links are generated on demand and expire after a few minutes for your safety.
          </Text>

          <Hr style={hr} />
          <Text style={smallText}>
            Predicted papers are digital downloads and are non-refundable once purchased or accessed.
            They are designed to support your revision and are not guaranteed to appear in your real exam.
          </Text>
          <Text style={smallText}>
            <em>Educudo tip: You can access your revision tools anytime from your Revizo dashboard.</em>
          </Text>
        </Section>

        <Section style={footer}>
          <Text style={footerBrand}>{siteName}</Text>
          <Text style={footerText}>Helping students revise smarter.</Text>
          <Text style={footerText}>
            Need help? Visit your <Link href={dashboardUrl} style={footerLink}>dashboard</Link> or contact Revizo support.
          </Text>
        </Section>
      </Container>
    </Body>
  </Html>
)

export default PurchaseConfirmationEmail

// Brand palette — matches Revizo dark/glass theme but email-safe
const BRAND_PRIMARY = '#3b82f6'
const BRAND_ACCENT = '#a855f7'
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
const paperBox = {
  backgroundColor: '#0b1220', border: `1px solid ${BORDER}`,
  borderRadius: '14px', padding: '16px 18px', margin: '18px 0 8px',
}
const paperLabelStyle = { fontSize: '11px', color: MUTED, textTransform: 'uppercase' as const, letterSpacing: '0.08em', margin: '0 0 4px' }
const paperTitle = { fontSize: '16px', color: FG, fontWeight: 600, margin: 0 }
const button = {
  display: 'inline-block',
  background: `linear-gradient(135deg, ${BRAND_PRIMARY}, ${BRAND_ACCENT})`,
  backgroundColor: BRAND_PRIMARY,
  color: '#ffffff', fontSize: '15px', fontWeight: 600,
  padding: '13px 26px', borderRadius: '12px', textDecoration: 'none',
}
const link = { color: BRAND_PRIMARY, textDecoration: 'underline' }
const hr = { borderColor: BORDER, margin: '22px 0' }
const footer = { textAlign: 'center' as const, padding: '24px 0 8px' }
const footerBrand = { fontSize: '13px', color: FG, fontWeight: 600, margin: '0 0 4px' }
const footerText = { fontSize: '12px', color: MUTED, margin: '2px 0' }
const footerLink = { color: MUTED, textDecoration: 'underline' }
