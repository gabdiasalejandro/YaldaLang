export type ImageStatus = 'present' | 'pending' | 'empty-portrait'

/**
 * How the build treats one referenced illustration, given its file size (undefined when the file
 * does not exist). A missing file is pending: the reader shows a same-ratio placeholder while it
 * is drawn, including the portrait of a new cast member. An empty file is a broken export; for a
 * cast portrait it is an error, because every line of that character would show it.
 */
export function imageStatus(bytes: number | undefined, castPortrait: boolean): ImageStatus {
  if (bytes === undefined) return 'pending'
  if (bytes === 0) return castPortrait ? 'empty-portrait' : 'pending'
  return 'present'
}
