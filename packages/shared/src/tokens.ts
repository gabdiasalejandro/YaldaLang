/** Punctuation tokens use this lemma id; they are not vocabulary and never become exercise tiles. */
export const PUNCTUATION = 'punct'
export const isPunctuation = (token: { lemmaId: string }) => token.lemmaId === PUNCTUATION
