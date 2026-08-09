import * as React from "react";
import {
  RevizoBadge,
  RevizoButton,
  RevizoEmailShell,
  RevizoHeading,
  RevizoInfoBox,
  RevizoMuted,
  RevizoText,
  REVIZO_SITE_URL,
} from "./_shared/RevizoLayout";
import type { TemplateEntry } from "./registry";

interface Props {
  firstName?: string;
  paperTitle?: string;
  meta?: string;
  publicReleaseDate?: string;
}

const Email: React.FC<Props> = ({ firstName, paperTitle, meta, publicReleaseDate }) => (
  <RevizoEmailShell preview="Your priority access is open">
    <RevizoBadge>Priority access</RevizoBadge>
    <RevizoHeading>You can open this before everyone else</RevizoHeading>
    <RevizoText>
      {firstName ? `${firstName}, ` : ""}a new Revizo practice paper has just entered early access,
      and your account is on the priority list.
    </RevizoText>
    <RevizoInfoBox label="New release" value={paperTitle ?? "New practice paper"} />
    {meta ? <RevizoMuted>{meta}</RevizoMuted> : null}
    <RevizoText>
      {publicReleaseDate
        ? `It opens to everyone on ${publicReleaseDate}, so you have a head start until then.`
        : "You have a head start before general release."}
    </RevizoText>
    <RevizoButton href={`${REVIZO_SITE_URL}/predicted`}>Open my early access</RevizoButton>
    <RevizoMuted>
      Practice papers are digital revision resources. All digital purchases are non-refundable once
      accessed or delivered, except where required by law.
    </RevizoMuted>
  </RevizoEmailShell>
);

export const template = {
  component: Email,
  subject: "Priority access: a new practice paper is ready",
  displayName: "Priority access release",
  previewData: {
    firstName: "Alex",
    paperTitle: "AQA GCSE Chemistry Practice Paper 2",
    meta: "AQA · GCSE · Chemistry",
    publicReleaseDate: "1 October 2026",
  },
} satisfies TemplateEntry;

export default Email;
