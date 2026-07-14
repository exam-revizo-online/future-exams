import * as React from "react";
import {
  Body,
  Container,
  Head,
  Hr,
  Html,
  Img,
  Link,
  Preview,
  Section,
  Text,
} from "@react-email/components";

/**
 * Shared Revizo email shell, DARK premium glassmorphism look,
 * mobile-friendly, max-width 600px. This is the single source of truth
 * for visual styling across every Revizo app email.
 */

export const REVIZO_SITE_URL = "https://examrevizo.online";
export const REVIZO_DASHBOARD_URL = `${REVIZO_SITE_URL}/dashboard`;
export const REVIZO_SETTINGS_URL = `${REVIZO_SITE_URL}/dashboard/settings`;
export const REVIZO_LOGO_URL = `${REVIZO_SITE_URL}/__l5e/assets-v1/074d8c1d-ac58-4923-8b88-aa6cef531b35/revizo-logo.png`;

// Brand palette, dark navy with purple/blue accents
const BRAND_PRIMARY = "#6366f1";   // indigo
const BRAND_ACCENT = "#a855f7";    // purple
const BG_OUTER = "#05070d";        // near-black navy (matches site)
const BG_BAND = "#0a0e1a";         // slightly lighter band
const CARD_BG = "#0f1424";         // glass card base
const CARD_BORDER = "rgba(168, 85, 247, 0.18)";
const FG = "#f1f5f9";              // near-white text
const MUTED = "#94a3b8";           // slate-400 body copy
const SOFT = "#cbd5e1";

const main = {
  backgroundColor: BG_OUTER,
  fontFamily:
    "-apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Arial, sans-serif",
  margin: 0,
  padding: 0,
  color: FG,
};

const gradientBand = {
  backgroundColor: BG_BAND,
  backgroundImage:
    "radial-gradient(circle at 20% 10%, rgba(99,102,241,0.18), transparent 55%), radial-gradient(circle at 80% 90%, rgba(168,85,247,0.18), transparent 55%)",
  padding: "40px 16px",
};

const container = {
  maxWidth: "600px",
  margin: "0 auto",
};

const headerStyle = {
  textAlign: "center" as const,
  padding: "4px 0 24px",
};

const logoImg = {
  display: "block",
  margin: "0 auto",
  height: "44px",
  width: "auto",
};

const card = {
  backgroundColor: CARD_BG,
  backgroundImage:
    "linear-gradient(160deg, rgba(99,102,241,0.08) 0%, rgba(168,85,247,0.06) 100%)",
  border: `1px solid ${CARD_BORDER}`,
  borderRadius: "24px",
  padding: "40px 32px",
  boxShadow:
    "0 30px 70px -20px rgba(99,102,241,0.35), 0 10px 30px -10px rgba(168,85,247,0.25)",
};

const footer = {
  textAlign: "center" as const,
  padding: "28px 8px 8px",
};

const footerText = {
  fontSize: "12px",
  color: MUTED,
  margin: "4px 0",
  lineHeight: "1.6",
};

const footerLink = {
  color: SOFT,
  textDecoration: "underline",
};

interface ShellProps {
  preview: string;
  children: React.ReactNode;
  marketing?: boolean;
  showPreferences?: boolean;
  unsubscribeUrl?: string;
  preferencesUrl?: string;
}

export const RevizoEmailShell: React.FC<ShellProps> = ({
  preview,
  children,
  marketing = false,
  showPreferences = true,
  unsubscribeUrl = "{{unsubscribe_url}}",
  preferencesUrl = REVIZO_SETTINGS_URL,
}) => (
  <Html lang="en" dir="ltr">
    <Head />
    <Preview>{preview}</Preview>
    <Body style={main}>
      <Section style={gradientBand}>
        <Container style={container}>
          <Section style={headerStyle}>
            <Link href={REVIZO_SITE_URL}>
              <Img
                src={REVIZO_LOGO_URL}
                alt="Revizo"
                style={logoImg}
                height={44}
              />
            </Link>
          </Section>

          <Section style={card}>{children}</Section>

          <Section style={footer}>
            <Text style={{ ...footerText, color: SOFT, fontWeight: 600 }}>
              Revizo, Helping UK students revise smarter.
            </Text>
            {showPreferences || marketing ? (
              <Text style={footerText}>
                {showPreferences ? (
                  <Link href={preferencesUrl} style={footerLink}>
                    Manage email preferences
                  </Link>
                ) : null}
                {showPreferences && marketing ? " · " : null}
                {marketing ? (
                  <Link href={unsubscribeUrl} style={footerLink}>
                    Unsubscribe
                  </Link>
                ) : null}
              </Text>
            ) : null}
            <Text style={footerText}>
              © {new Date().getFullYear()} Revizo. All rights reserved.
            </Text>
          </Section>
        </Container>
      </Section>
    </Body>
  </Html>
);

/* ---------- Reusable bits ---------- */

export const RevizoHeading: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <Text
    style={{
      fontSize: "26px",
      lineHeight: "1.25",
      fontWeight: 800,
      color: "#ffffff",
      margin: "0 0 16px",
      letterSpacing: "-0.01em",
    }}
  >
    {children}
  </Text>
);

export const RevizoText: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <Text
    style={{
      fontSize: "15px",
      lineHeight: "1.7",
      color: SOFT,
      margin: "0 0 14px",
    }}
  >
    {children}
  </Text>
);

export const RevizoMuted: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <Text
    style={{
      fontSize: "12px",
      lineHeight: "1.6",
      color: MUTED,
      margin: "12px 0 0",
      fontStyle: "italic",
    }}
  >
    {children}
  </Text>
);

export const RevizoDivider: React.FC = () => (
  <Hr style={{ borderColor: "rgba(148, 163, 184, 0.18)", margin: "24px 0" }} />
);

export const RevizoButton: React.FC<{ href: string; children: React.ReactNode }> = ({
  href,
  children,
}) => (
  <Section style={{ textAlign: "center", margin: "26px 0 8px" }}>
    <Link
      href={href}
      style={{
        display: "inline-block",
        background: `linear-gradient(135deg, ${BRAND_PRIMARY}, ${BRAND_ACCENT})`,
        backgroundColor: BRAND_PRIMARY,
        color: "#ffffff",
        fontSize: "15px",
        fontWeight: 600,
        padding: "14px 30px",
        borderRadius: "14px",
        textDecoration: "none",
        boxShadow: "0 12px 28px -8px rgba(99,102,241,0.6)",
      }}
    >
      {children}
    </Link>
  </Section>
);

export const RevizoSecondaryButton: React.FC<{ href: string; children: React.ReactNode }> = ({
  href,
  children,
}) => (
  <Section style={{ textAlign: "center", margin: "10px 0 0" }}>
    <Link
      href={href}
      style={{
        display: "inline-block",
        backgroundColor: "transparent",
        border: `1px solid rgba(148,163,184,0.35)`,
        color: SOFT,
        fontSize: "14px",
        fontWeight: 500,
        padding: "11px 24px",
        borderRadius: "12px",
        textDecoration: "none",
      }}
    >
      {children}
    </Link>
  </Section>
);

export const RevizoBadge: React.FC<{ children: React.ReactNode; tone?: "primary" | "accent" | "danger" }> = ({
  children,
  tone = "primary",
}) => {
  const colors = {
    primary: { fg: "#c7d2fe", bg: "rgba(99,102,241,0.15)", border: "rgba(99,102,241,0.4)" },
    accent: { fg: "#e9d5ff", bg: "rgba(168,85,247,0.15)", border: "rgba(168,85,247,0.4)" },
    danger: { fg: "#fecaca", bg: "rgba(239,68,68,0.15)", border: "rgba(239,68,68,0.4)" },
  }[tone];
  return (
    <Text
      style={{
        display: "inline-block",
        fontSize: "11px",
        fontWeight: 700,
        letterSpacing: "0.08em",
        textTransform: "uppercase",
        color: colors.fg,
        backgroundColor: colors.bg,
        border: `1px solid ${colors.border}`,
        borderRadius: "999px",
        padding: "6px 12px",
        margin: "0 0 14px",
      }}
    >
      {children}
    </Text>
  );
};

export const RevizoInfoBox: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <Section
    style={{
      backgroundColor: "rgba(15, 20, 36, 0.6)",
      backgroundImage:
        "linear-gradient(135deg, rgba(99,102,241,0.10), rgba(168,85,247,0.08))",
      border: `1px solid rgba(148,163,184,0.18)`,
      borderRadius: "16px",
      padding: "16px 18px",
      margin: "18px 0",
    }}
  >
    <Text
      style={{
        fontSize: "11px",
        color: MUTED,
        textTransform: "uppercase",
        letterSpacing: "0.08em",
        margin: "0 0 4px",
      }}
    >
      {label}
    </Text>
    <Text style={{ fontSize: "16px", color: "#ffffff", fontWeight: 600, margin: 0 }}>{value}</Text>
  </Section>
);
