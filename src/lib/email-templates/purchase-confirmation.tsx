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
}

export const PurchaseConfirmationEmail: React.FC<PurchaseConfirmationProps> = ({
  paperLabel,
  dashboardUrl = REVIZO_DASHBOARD_URL,
}) => (
  <RevizoEmailShell preview="Your Revizo predicted paper is ready to download.">
    <RevizoBadge>Purchase confirmed</RevizoBadge>
    <RevizoHeading>Thanks for your order</RevizoHeading>
    <RevizoText>
      Your Revizo predicted paper is now ready to download from your dashboard.
    </RevizoText>
    <RevizoInfoBox label="Paper" value={paperLabel} />
    <RevizoButton href={dashboardUrl}>Open My Dashboard</RevizoButton>
    <RevizoText>
      You can re-download this paper anytime from <strong>My Purchased Papers</strong> on
      your dashboard. Secure download links expire after a few minutes for your safety.
    </RevizoText>
    <RevizoDivider />
    <RevizoMuted>
      Predicted papers are digital downloads and are non-refundable once purchased or accessed.
      They support your revision and are not guaranteed to appear in your real exam.
    </RevizoMuted>
  </RevizoEmailShell>
);

export default PurchaseConfirmationEmail;
