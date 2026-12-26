import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ayahText } from '../renderer/src/lib/ayah.js';

const ROOT = path.join(import.meta.dirname, '..');
const readJson = (name) => JSON.parse(fs.readFileSync(path.join(ROOT, 'resources', 'data', name), 'utf8').replace(/^\uFEFF/, ''));

/* The characters a font covers, from its format 4 cmap table (enough for the BMP). */
function coverage(file) {
    const b = fs.readFileSync(file);
    const tables = b.readUInt16BE(4);
    let cmap = 0;
    for (let i = 0; i < tables; i++) {
        const at = 12 + i * 16;
        if (b.toString('latin1', at, at + 4) === 'cmap') cmap = b.readUInt32BE(at + 8);
    }
    const covered = new Set();
    for (let i = 0; i < b.readUInt16BE(cmap + 2); i++) {
        const sub = cmap + b.readUInt32BE(cmap + 4 + i * 8 + 4);
        if (b.readUInt16BE(sub) !== 4) continue;
        const size = b.readUInt16BE(sub + 6);
        for (let s = 0; s < size; s += 2) {
            const end = b.readUInt16BE(sub + 14 + s);
            const start = b.readUInt16BE(sub + 16 + size + s);
            const delta = b.readUInt16BE(sub + 16 + 2 * size + s);
            const offsetAt = sub + 16 + 3 * size + s;
            const offset = b.readUInt16BE(offsetAt);
            for (let c = start; c <= end && c !== 0xffff; c++) {
                const raw = offset ? b.readUInt16BE(offsetAt + offset + 2 * (c - start)) : c;
                if (raw && ((raw + delta) & 0xffff)) covered.add(c);
            }
        }
    }
    return covered;
}

const verses = readJson('quran.json').flatMap((s) => Object.values(s.Array_Verses[0]).map((v) => v.ar));
const tafseer = readJson('tafseerMouaser.json');
const tafseerVerses = (Array.isArray(tafseer) ? tafseer : Object.values(tafseer)).flat().map((t) => t.aya_text);

test('the mushaf font has every character of the verses', () => {
    const covered = coverage(path.join(ROOT, 'renderer', 'public', 'fonts', 'UthmanicHafs.otf'));
    assert.equal(verses.length, 6236);
    assert.equal(tafseerVerses.length, 6236);
    const text = [...verses, ...tafseerVerses.map(ayahText)].join('');
    const missing = [...new Set(text)].filter((c) => !/\s/.test(c) && !covered.has(c.codePointAt(0)));
    assert.deepEqual(missing.map((c) => c.codePointAt(0).toString(16)), []);
});

test('ayahText removes the verse-number code and nothing else', () => {
    assert.equal(ayahText('بِمُؤۡمِنِينَ ﰇ'), 'بِمُؤۡمِنِينَ');
    assert.equal(ayahText('بِمُؤۡمِنِينَ'), 'بِمُؤۡمِنِينَ');
    for (const text of tafseerVerses) assert.ok(text.startsWith(ayahText(text)));
    assert.ok(!tafseerVerses.map(ayahText).some((t) => /[\ufb50-\ufdff\ufe70-\ufeff]/.test(t)));
});

test('the basmalah above a surah is spelled like 1:1', () => {
    const page = fs.readFileSync(path.join(ROOT, 'renderer', 'src', 'pages', 'QuranPage.jsx'), 'utf8');
    assert.equal(page.match(/const BASMALAH = '(.+)';/)[1], verses[0]);
});
