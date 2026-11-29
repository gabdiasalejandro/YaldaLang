import type { ReactNode } from "react";
import type { Token } from "@yalda/shared/content";

/**
 * Russian implementation of the `ReadingAid` contract: the aid is the stress mark, so the reading
 * (surface plus U+0301) is shown while the word is not mastered.
 */
export const russianReadingAid = {
  needsAid: (token: Token): boolean => token.reading !== token.surface,
  render: (token: Token, aidVisible: boolean): ReactNode => (
    <span lang="ru">{aidVisible ? token.reading : token.surface}</span>
  ),
};
