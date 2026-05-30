import * as React from 'react'
import {
  Body, Container, Head, Heading, Hr, Html, Link, Preview, Section, Text,
} from '@react-email/components'

interface SafeguardingWarningProps {
  recipientName?: string
  groupName?: string
  reason?: string
  warningLevel?: 'first' | 'second' | 'final'
  guidelinesUrl?: string
  dashboardUrl?: string
  siteName?: string
  siteUrl?: string
}

const LEVEL_COPY: Record<NonNullable<SafeguardingWarningProps['warningLevel']>, { title: string; intro: string }> = {
  first: {
    title: 'Safeguarding notice',
    intro: 'A message you sent has been flagged by our moderation system. This is a first warning.',
  },
  second: {
    title: 'Second safeguarding warning',
    intro: 'A further message you sent has been flagged. Continued breaches may lead to a chat ban.',
  },
  final: {
    title: 'Final safeguarding warning',
    intro: 'Your account has received a final warning. The next breach will result in removal from group chat.',
  },
}

export const SafeguardingWarningEmail = ({
  recipientName,
  groupName,
  reason,
  warningLevel = 'first',
  guidelinesUrl = 'https://examrevizo.online/community-guidelines',
  dashboardUrl = 'https://examrevizo.online/dashboard',
  siteName = 'Revizo',
  siteUrl = 'https://examrevizo.online',
}: SafeguardingWarningProps) => {
  const copy = LEVEL_COPY[warningLevel]
  return (
    <Html lang="en" dir="ltr">
      <Head />
      <Preview>Important safeguarding notice from Revizo</Preview>
      <Body style={main}>
        <Container style={container}>
          <Section style={header}>
            <Link href={siteUrl} style={brand}>{siteName}</Link>
          </Section>

          <Section style={card}>
            <Section style={badge}>
              <Text style={badgeText}>Safeguarding</Text>
            </Section>

            <Heading style={h1}>{copy.title}</Heading>
            <Text style={text}>{recipientName ? `Hi ${recipientName},` : 'Hi,'}</Text>
            <Text style={text}>{copy.intro}</Text>

            {groupName ? (
              <Section style={infoBox}>
                <Text style={infoLabel}>Group</Text>
                <Text style={infoValue}>{groupName}</Text>
              </Section>
            ) : null}

            {reason ? (
              <Section style={infoBox}>
                <Text style={infoLabel}>Reason flagged</Text>
                <Text style={infoValue}>{reason}</Text>
              </Section>
            ) : null}

            <Text style={text}>
              Revizo group chats are study spaces for students. Bullying, harassment, hate speech,
              sharing personal information, sexual content, or anything that puts another student at
              risk is not allowed.
            </Text>

            <Section style={{ textAlign: 'center', margin: '24px 0 8px' }}>
              <Link href={guidelinesUrl} style={button}>
                Read community guidelines
              </Link>
            </Section>

            <Hr style={hr} />
            <Text style={smallText}>
              If you believe this warning was issued in error, reply to this email or contact us
              from your <Link href={dashboardUrl} style={link}>dashboard</Link>. If you are in immediate
              danger or someone has been harmed, please contact local emergency services or a trusted
              adult straight away.
            </Text>
            <Text style={smallText}>
              <em>Educudo reminder: Treat every student in chat the way you'd want to be treated.</em>
            </Text>
          </Section>

          <Section style={footer}>
            <Text style={footerBrand}>{siteName}</Text>
            <Text style={footerText}>Safeguarding &amp; Trust team</Text>
          </Section>
        </Container>
      </Body>
    </Html>
  )
}

export default SafeguardingWarningEmail

const BRAND_PRIMARY = '#3b82f6'
const BRAND_ACCENT = '#a855f7'
const WARN = '#f59e0b'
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
const badge = { margin: '0 0 12px' }
const badgeText = {
  display: 'inline-block',
  backgroundColor: 'rgba(245, 158, 11, 0.12)',
  color: WARN,
  border: `1px solid rgba(245, 158, 11, 0.35)`,
  padding: '4px 10px', borderRadius: '999px',
  fontSize: '11px', fontWeight: 600, textTransform: 'uppercase' as const, letterSpacing: '0.08em',
  margin: 0,
}
const h1 = { fontSize: '22px', fontWeight: 700, color: FG, margin: '0 0 16px' }
const text = { fontSize: '15px', color: FG, lineHeight: '1.6', margin: '0 0 14px' }
const smallText = { fontSize: '13px', color: MUTED, lineHeight: '1.6', margin: '0 0 10px' }
const infoBox = {
  backgroundColor: '#0b1220', border: `1px solid ${BORDER}`,
  borderRadius: '14px', padding: '14px 16px', margin: '10px 0',
}
const infoLabel = { fontSize: '11px', color: MUTED, textTransform: 'uppercase' as const, letterSpacing: '0.08em', margin: '0 0 4px' }
const infoValue = { fontSize: '15px', color: FG, fontWeight: 600, margin: 0 }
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
