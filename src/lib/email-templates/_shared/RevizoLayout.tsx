import * as React from "react";
import {
  Body,
  Container,
  Head,
  Hr,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from "@react-email/components";

/**
 * Shared Revizo email shell — premium glassmorphism look,
 * mobile-friendly, max-width 560px, white outer body for inbox safety.
 */

export const REVIZO_SITE_URL = "https://examrevizo.online";
export const REVIZO_DASHBOARD_URL = `${REVIZO_SITE_URL}/dashboard`;
export const REVIZO_SETTINGS_URL = `${REVIZO_SITE_URL}/dashboard/settings`;

const BRAND_PRIMARY = "#3b82f6";
const BRAND_ACCENT = "#a855f7";
const BG_GRADIENT = "linear-gradient(135deg, #eef2ff 0%, #faf5ff 50%, #fdf2f8 100%)";
const CARD_BG = "rgba(255,255,255,0.85)";
const BORDER = "rgba(148, 163, 184, 0.25)";
const FG = "#0f172a";
const MUTED = "#64748b";

const main = {
  backgroundColor: "#ffffff",
  fontFamily:
    "-apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Arial, sans-serif",
  margin: 0,
  padding: 0,
};

const gradientBand = {
  background: BG_GRADIENT,
  padding: "32px 16px",
};

const container = {
  maxWidth: "560px",
  margin: "0 auto",
};

const headerStyle = {
  textAlign: "center" as const,
  padding: "4px 0 20px",
};

const brand = {
  fontSize: "26px",
  fontWeight: 800,
  letterSpacing: "-0.02em",
  background: `linear-gradient(135deg, ${BRAND_PRIMARY}, ${BRAND_ACCENT})`,
  WebkitBackgroundClip: "text",
  WebkitTextFillColor: "transparent",
  color: BRAND_PRIMARY,
  textDecoration: "none",
};

const card = {
  backgroundColor: CARD_BG,
  border: `1px solid ${BORDER}`,
  borderRadius: "24px",
  padding: "36px 28px",
  boxShadow: "0 20px 50px -20px rgba(59,130,246,0.18), 0 8px 24px -12px rgba(168,85,247,0.12)",
};

const footer = {
  textAlign: "center" as const,
  padding: "24px 8px 8px",
};

const footerText = {
  fontSize: "12px",
  color: MUTED,
  margin: "4px 0",
  lineHeight: "1.5",
};

const footerLink = {
  color: MUTED,
  textDecoration: "underline",
};

interface ShellProps {
  preview: string;
  children: React.ReactNode;
  /** Set true for promo/marketing emails to render the unsubscribe link. */
  marketing?: boolean;
  /** Token placeholder — the send pipeline rewrites {{unsubscribe_url}} server-side. */
  unsubscribeUrl?: string;
  preferencesUrl?: string;
}

export const RevizoEmailShell: React.FC<ShellProps> = ({
  preview,
  children,
  marketing = false,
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
            <Link href={REVIZO_SITE_URL} style={brand}>
              Revizo
            </Link>
          </Section>

          <Section style={card}>{children}</Section>

          <Section style={footer}>
            <Text style={{ ...footerText, fontWeight: 600, color: "#334155" }}>
              Revizo — Helping UK students revise smarter.
            </Text>
            <Text style={footerText}>
              <Link href={preferencesUrl} style={footerLink}>
                Manage email preferences
              </Link>
              {marketing ? (
                <>
                  {" · "}
                  <Link href={unsubscribeUrl} style={footerLink}>
                    Unsubscribe
                  </Link>
                </>
              ) : null}
            </Text>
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
      color: FG,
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
      lineHeight: "1.65",
      color: "#334155",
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
      margin: "10px 0 0",
      fontStyle: "italic",
    }}
  >
    {children}
  </Text>
);

export const RevizoDivider: React.FC = () => (
  <Hr style={{ borderColor: BORDER, margin: "22px 0" }} />
);

export const RevizoButton: React.FC<{ href: string; children: React.ReactNode }> = ({
  href,
  children,
}) => (
  <Section style={{ textAlign: "center", margin: "24px 0 8px" }}>
    <Link
      href={href}
      style={{
        display: "inline-block",
        background: `linear-gradient(135deg, ${BRAND_PRIMARY}, ${BRAND_ACCENT})`,
        backgroundColor: BRAND_PRIMARY,
        color: "#ffffff",
        fontSize: "15px",
        fontWeight: 600,
        padding: "14px 28px",
        borderRadius: "14px",
        textDecoration: "none",
        boxShadow: "0 10px 24px -8px rgba(59,130,246,0.55)",
      }}
    >
      {children}
    </Link>
  </Section>
);

export const RevizoBadge: React.FC<{ children: React.ReactNode; tone?: "primary" | "accent" }> = ({
  children,
  tone = "primary",
}) => (
  <Text
    style={{
      display: "inline-block",
      fontSize: "11px",
      fontWeight: 700,
      letterSpacing: "0.08em",
      textTransform: "uppercase",
      color: tone === "primary" ? BRAND_PRIMARY : BRAND_ACCENT,
      backgroundColor:
        tone === "primary" ? "rgba(59,130,246,0.10)" : "rgba(168,85,247,0.10)",
      border: `1px solid ${tone === "primary" ? "rgba(59,130,246,0.25)" : "rgba(168,85,247,0.25)"}`,
      borderRadius: "999px",
      padding: "6px 12px",
      margin: "0 0 12px",
    }}
  >
    {children}
  </Text>
);

export const RevizoInfoBox: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <Section
    style={{
      background: "linear-gradient(135deg, rgba(59,130,246,0.06), rgba(168,85,247,0.06))",
      border: `1px solid ${BORDER}`,
      borderRadius: "16px",
      padding: "16px 18px",
      margin: "16px 0",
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
    <Text style={{ fontSize: "16px", color: FG, fontWeight: 600, margin: 0 }}>{value}</Text>
  </Section>
);
