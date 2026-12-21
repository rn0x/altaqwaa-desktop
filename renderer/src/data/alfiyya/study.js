import { chapters } from './chapters.js';
import { alfiyyaVerses } from './alfiyyaVerses.js';
import { getStudyGuide as getZadGuide } from './studyGuides.js';
import { extraGuide } from './extraGuides.js';
import { focusedLessons } from './focusedLessons.js';
import { chapterNotes } from './chapterNotes.js';

export function getStudyGuide(chapter) {
    return extraGuide(chapter.start) || getZadGuide(chapter);
}

export function getDetailedLesson(verse, chapter) {
    const focused = focusedLessons.find((group) => verse >= group.start && verse <= group.end);
    return {
        focused: focused || null,
        notes: focused?.notes || chapterNotes[chapter.start] || [],
    };
}

export { chapters, alfiyyaVerses };

export function normalizeArabic(value) {
    return String(value ?? '').normalize('NFKC')
        .replace(/[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06edـ]/g, '')
        .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').trim().toLowerCase();
}

export function chapterForVerse(number) {
    return chapters.find((chapter) => number >= chapter.start && number <= chapter.end);
}

export function searchAlfiyya(query) {
    const term = normalizeArabic(query);
    if (!term) return { chapters: [], verses: [] };
    return {
        chapters: chapters.filter((chapter) => normalizeArabic(chapter.title).includes(term)),
        verses: alfiyyaVerses.filter(([number, text]) =>
            String(number) === term.replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit))) ||
            normalizeArabic(text).includes(term)),
    };
}
