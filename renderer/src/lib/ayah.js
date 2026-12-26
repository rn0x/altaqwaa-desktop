/* The tafseer verses end with a private code for the verse number (U+FC00 + n - 1)
 * that only an old KFGQPC font draws as a number. Any other font shows two letters
 * after the verse, e.g. "ﰇ" in 2:8. The number is already shown next to the verse. */
export function ayahText(text) {
    return String(text || '').replace(/[\s\u00a0]*[\ufc00-\ufdff][\s\u00a0]*$/, '');
}
