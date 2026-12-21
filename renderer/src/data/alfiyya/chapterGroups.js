import { focusedLessons } from './focusedLessons.js';
import { groupTopics } from './groupTopics.js';
import { chapterNotes } from './chapterNotes.js';
import { groupNotes } from './groupNotes.js';

// Boundaries for chapters whose topics change at a clear point in the text.
const boundaries = {
    113: [113, 125, 136, 143],
    143: [143, 148, 154, 158],
    158: [158, 159, 162, 164],
    164: [164, 165, 170, 174],
};

export function getChapterGroups(chapter) {
    const focused = focusedLessons.filter((g) => g.start >= chapter.start && g.end <= chapter.end)
        .sort((a, b) => a.start - b.start);
    if (focused.length && focused[0].start === chapter.start &&
        focused.at(-1).end === chapter.end &&
        focused.every((g, i) => !i || focused[i - 1].end + 1 === g.start)) {
        return focused.map((g, i) => ({ ...g, number: i + 1, focused: true }));
    }
    const topics = (groupTopics[chapter.start] || [chapter.title]).slice(0, chapter.end - chapter.start + 1);
    const count = chapter.end - chapter.start + 1;
    const base = Math.floor(count / topics.length);
    const remainder = count % topics.length;
    const points = boundaries[chapter.start];
    let next = chapter.start;
    return topics.map((title, i) => {
        const start = points?.[i] ?? next;
        const end = points ? points[i + 1] - 1 : start + base + (i < remainder ? 1 : 0) - 1;
        next = end + 1;
        const chapterContext = chapterNotes[chapter.start] || [];
        const contextIndex = chapterContext.length ? Math.min(chapterContext.length - 1,
            Math.floor(i * chapterContext.length / topics.length)) : -1;
        const notes = groupNotes[chapter.start]?.[i] || [
            'محور هذه المجموعة «' + title + '». اقرأ أبياتها أولًا، ثم عيّن اللفظ الذي وضعه الناظم للقاعدة وحدد أثره في الجملة أو بنية الكلمة.',
            ...(contextIndex >= 0 ? [chapterContext[contextIndex]] : []),
            'طبّق القاعدة على مثال من إنشائك، واذكر العامل والمعمول أو أصل الكلمة ووزنها، ثم راجع الاستثناءات التي تذكرها أبيات المجموعة.'
        ];
        return { title, number: i + 1, start, end, notes, examples: [], verses: [], focused: false };
    });
}

export function getGroupContent(chapter, group) {
    const context = chapterNotes[chapter.start] || [];
    return {
        notes: group.notes.length ? group.notes : context,
        hasFocusedNotes: group.focused || group.notes.length > 0,
        context,
    };
}
