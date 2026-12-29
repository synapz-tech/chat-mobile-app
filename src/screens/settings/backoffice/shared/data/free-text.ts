export const COMMENT_MAX = 2000;
const MAX_CHAR_RUN = 6;

const HTML_COMMENT = /<!--[\s\S]*?-->/g;
// Control and zero-width characters, except tab and line breaks.
const HIDDEN_CHARS =
  // eslint-disable-next-line no-control-regex, no-misleading-character-class
  /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u200B-\u200F\u2028\u2029\u202E\u2060\uFEFF]/g;

/** Same clean-up the web Backoffice applies before a comment reaches the API. */
export function cleanComment(input: string): string {
  return input
    .replace(HTML_COMMENT, '')
    .replace(HIDDEN_CHARS, '')
    .replace(/(.)\1{6,}/g, (_, char: string) => char.repeat(MAX_CHAR_RUN))
    .trim()
    .slice(0, COMMENT_MAX);
}
