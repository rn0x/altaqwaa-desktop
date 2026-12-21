import test from 'node:test';
import assert from 'node:assert/strict';
import { chapters, alfiyyaVerses, getStudyGuide, getDetailedLesson, chapterForVerse, normalizeArabic, searchAlfiyya } from '../renderer/src/data/alfiyya/study.js';
import { focusedLessons } from '../renderer/src/data/alfiyya/focusedLessons.js';
import { extraGuide } from '../renderer/src/data/alfiyya/extraGuides.js';
import { getStudyGuide as zadGuide } from '../renderer/src/data/alfiyya/studyGuides.js';
import { getChapterGroups } from '../renderer/src/data/alfiyya/chapterGroups.js';
const verseMap = new Map(alfiyyaVerses);

test('the poem and chapter ranges cover every numbered verse once', () => {
    assert.equal(alfiyyaVerses.length, 1002);
    alfiyyaVerses.forEach(([n, text], index) => {
        assert.equal(n, index + 1);
        assert.ok(text.length > 0);
        assert.ok(chapterForVerse(n));
        assert.equal(chapters.filter((c) => n >= c.start && n <= c.end).length, 1);
    });
});

test('each chapter is divided into complete, separately selectable study groups', () => {
    for (const chapter of chapters) {
        const groups = getChapterGroups(chapter);
        assert.ok(groups.length > 0, chapter.title);
        assert.equal(groups[0].start, chapter.start, chapter.title);
        assert.equal(groups.at(-1).end, chapter.end, chapter.title);
        groups.forEach((group, index) => {
            assert.ok(group.title, chapter.title);
            assert.ok(group.start <= group.end, group.title);
            if (index) assert.equal(group.start, groups[index - 1].end + 1, group.title);
        });
    }
    assert.ok(getChapterGroups(chapters.find((c) => c.title === 'المعرب والمبني')).length > 1);
});

test('every chapter has a specific lesson and a valid review answer', () => {
    for (const chapter of chapters) {
        const guide = getStudyGuide(chapter);
        assert.ok(extraGuide(chapter.start) || !zadGuide(chapter).question.startsWith('ما أول خطوة'), chapter.title);
        assert.ok(guide.explanation && guide.example && guide.parsing && guide.terms.length, chapter.title);
        assert.ok(guide.answer >= 0 && guide.answer < guide.options.length, chapter.title);
    }
});

test('Arabic search ignores vocalization and supports Arabic digits', () => {
    assert.equal(normalizeArabic('إِعْرَاب'), 'اعراب');
    assert.ok(searchAlfiyya('الفاعل').chapters.some((c) => c.title === 'الفاعل'));
    assert.equal(searchAlfiyya('٢٢٥').verses[0][0], 225);
    assert.deepEqual(searchAlfiyya('  '), { chapters: [], verses: [] });
});

test('focused lessons cover their verse ranges and contain study notes', () => {
    for (const lesson of focusedLessons) {
        assert.ok(lesson.notes.length);
        for (let verse = lesson.start; verse <= lesson.end; verse++) {
            const chapter = chapterForVerse(verse);
            assert.ok(chapter, String(verse));
            assert.equal(getDetailedLesson(verse, chapter).focused, lesson);
        }
    }
    assert.ok(getDetailedLesson(113, chapterForVerse(113)).notes.length);
});

