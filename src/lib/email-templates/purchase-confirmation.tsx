import * as React from "react";
import {
  RevizoBadge,
  RevizoButton,
  RevizoDivider,
  RevizoEmailShell,
  RevizoHeading,
  RevizoInfoBox,
  RevizoMuted,
  RevizoText,
  REVIZO_DASHBOARD_URL,
} from "./_shared/RevizoLayout";

interface PurchaseConfirmationProps {
  recipient?: string;
  paperLabel: string;
  downloadUrl?: string;
  dashboardUrl?: string;
  /** Exact version bought, when the customer chose one. */
  boardStyle?: string | null;
  tier?: string | null;
  paperName?: string | null;
  accessType?: string | null;
}

export const PurchaseConfirmationEmail: React.FC<PurchaseConfirmationProps> = ({
  paperLabel,
  downloadUrl,
  dashboardUrl = REVIZO_DASHBOARD_URL,
  boardStyle,
  tier,
  paperName,
  accessType,
}) => (
  <RevizoEmailShell preview="Your Revizo practice paper is ready to download.">
    <RevizoBadge>Purchase confirmed</RevizoBadge>
    <RevizoHeading>Thanks for your order</RevizoHeading>
    <RevizoText>
      Your Revizo practice paper is now ready to download from your dashboard.
    </RevizoText>
    <RevizoInfoBox label="Paper" value={paperLabel} />
    {paperName ? <RevizoInfoBox label="Paper version" value={paperName} /> : null}
    {boardStyle ? <RevizoInfoBox label="Exam board style" value={boardStyle} /> : null}
    {tier ? <RevizoInfoBox label="Tier" value={tier} /> : null}
    {accessType ? <RevizoInfoBox label="Access" value={accessType} /> : null}

    <RevizoButton href={downloadUrl ?? dashboardUrl}>
      {downloadUrl ? "Download your paper + mark scheme" : "Open My Dashboard"}
    </RevizoButton>
    <RevizoText>
      You can re-download this paper anytime from <strong>My Purchased Papers</strong> on
      your dashboard. Secure download links expire after a few minutes for your safety.
    </RevizoText>
    <RevizoDivider />
    <RevizoMuted>
      Please note: digital purchases are non-refundable once accessed or delivered, except where required by law. If you experienced a duplicate payment or did not receive your product, contact support.
    </RevizoMuted>
  </RevizoEmailShell>
);

export default PurchaseConfirmationEmail;
