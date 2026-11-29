import type { ReactNode } from "react";
import type { Token, WordSource } from "@yalda/shared/content";
import { articles, genderStyles, wordGender } from "./data";

/**
 * German implementation of the `ReadingAid` contract: the aid colours a noun by its gender and
 * adds its definite article as a superscript, so the cue does not depend on colour alone.
 */
export const germanReadingAid = {
  needsAid: (_token: Token, word?: WordSource): boolean => wordGender(word) !== undefined,
  render: (token: Token, aidVisible: boolean, word?: WordSource): ReactNode => {
    const gender = aidVisible ? wordGender(word) : undefined;
    if (!gender) return <span lang="de">{token.surface}</span>;
    // React 19 hoists this stylesheet to <head> once, deduplicated by `href`; the content compiler
    // also loads this module, so the pack cannot import a .css file.
    return (
      <>
        <style href="yalda-lang-de-gender" precedence="default">
          {genderStyles}
        </style>
        <span lang="de" className={`de-noun de-gender-${gender}`}>
          {token.surface}
          <sup className="de-article">{articles[gender]}</sup>
        </span>
      </>
    );
  },
};
