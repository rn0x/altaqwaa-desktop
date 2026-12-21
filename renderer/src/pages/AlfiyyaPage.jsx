import React, { useEffect, useMemo, useState } from 'react';
import { BookOpenText, Bookmark, Check, ChevronLeft, ChevronRight, GraduationCap, List, Search } from 'lucide-react';
import { chapters, alfiyyaVerses, getStudyGuide, getDetailedLesson, chapterForVerse, searchAlfiyya } from '../data/alfiyya/study.js';
import { getChapterGroups, getGroupContent } from '../data/alfiyya/chapterGroups.js';
import { navigate, useRoute } from '../lib/router';
import '../styles/alfiyya.css';

const STORAGE_KEY = 'altaqwaa.alfiyya.study.v1';
const verseMap = new Map(alfiyyaVerses);
const number = (value) => Number(value).toLocaleString('ar-EG');
const emptyStudy = () => ({ verse: 1, saved: [], completed: [], notes: {} });

function loadStudy() {
    try {
        const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
        if (!value || typeof value !== 'object') return emptyStudy();
        return {
            verse: verseMap.has(value.verse) ? value.verse : 1,
            saved: Array.isArray(value.saved) ? value.saved.filter((n) => verseMap.has(n)) : [],
            completed: Array.isArray(value.completed) ? value.completed.filter((n) => chapters.some((c) => c.number === n)) : [],
            notes: value.notes && typeof value.notes === 'object' && !Array.isArray(value.notes) ? value.notes : {},
        };
    } catch { return emptyStudy(); }
}

export default function AlfiyyaPage() {
    const [study, setStudy] = useState(loadStudy);
    const [tab, setTab] = useState('الشرح التفصيلي');
    const [query, setQuery] = useState('');
    const [unit, setUnit] = useState('الكل');
    const [filter, setFilter] = useState('all');
    const [answer, setAnswer] = useState(null);
    const [fontSize, setFontSize] = useState(25);
    const [storageError, setStorageError] = useState(false);
    const route = useRoute();
    const verse = study.verse;
    const chapter = chapterForVerse(verse) || chapters[0];
    const guide = getStudyGuide(chapter);
    const detail = getDetailedLesson(verse, chapter);
    const groups = useMemo(() => getChapterGroups(chapter), [chapter]);
    const selectedGroup = groups.find((g) => verse >= g.start && verse <= g.end) || groups[0];
    const groupContent = getGroupContent(chapter, selectedGroup);
    const groupVerses = alfiyyaVerses.filter(([n]) => n >= selectedGroup.start && n <= selectedGroup.end);
    const results = useMemo(() => searchAlfiyya(query), [query]);
    const units = useMemo(() => ['الكل', ...new Set(chapters.map((c) => c.unit))], []);
    const visibleChapters = chapters.filter((c) =>
        (unit === 'الكل' || c.unit === unit) &&
        (filter !== 'completed' || study.completed.includes(c.number)) &&
        (filter !== 'saved' || study.saved.some((n) => n >= c.start && n <= c.end)) &&
        (!query.trim() || results.chapters.includes(c) || results.verses.some(([n]) => n >= c.start && n <= c.end)));
    const chapterVerses = alfiyyaVerses.filter(([n]) => n >= chapter.start && n <= chapter.end);
    const saved = study.saved.includes(verse);
    const completed = study.completed.includes(chapter.number);
    const nextVerse = verseMap.has(verse + 1) ? verse + 1 : null;
    const previousVerse = verseMap.has(verse - 1) ? verse - 1 : null;

    useEffect(() => {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(study));
            setStorageError(false);
        } catch { setStorageError(true); }
    }, [study]);
    useEffect(() => {
        const routedVerse = Number(route.query.verse);
        if (Number.isInteger(routedVerse) && verseMap.has(routedVerse) && routedVerse !== study.verse) {
            setStudy((s) => ({ ...s, verse: routedVerse }));
        }
    }, [route.query.verse]);
    function chooseVerse(n) {
        if (!verseMap.has(n)) return;
        setAnswer(null);
        setStudy((s) => ({ ...s, verse: n }));
        const targetChapter = chapterForVerse(n);
        const targetGroup = getChapterGroups(targetChapter).find((g) => n >= g.start && n <= g.end);
        navigate('/alfiyya?chapter=' + targetChapter.number + '&group=' + targetGroup.start + '&verse=' + n);
    }
    function toggleSaved() {
        setStudy((s) => ({ ...s, saved: saved ? s.saved.filter((n) => n !== verse) : [...s.saved, verse] }));
    }
    function toggleCompleted() {
        setStudy((s) => ({ ...s, completed: completed ? s.completed.filter((n) => n !== chapter.number) : [...s.completed, chapter.number] }));
    }
    return (
        <div className="page alf-page" dir="rtl">
            <header className="card alf-hero">
                <div className="alf-hero-icon"><GraduationCap size={29} /></div>
                <div className="alf-hero-text">
                    <div className="alf-kicker">المسار التعليمي</div>
                    <h1>النحو والصرف · ألفية ابن مالك</h1>
                    <p>اقرأ المتن، وافهم القاعدة، ثم طبّقها وراجع ما تعلمته.</p>
                </div>
                <div className="alf-progress">
                    <strong>{number(study.completed.length)} / {number(chapters.length)}</strong>
                    <span>باب مكتمل</span>
                    <div className="alf-progress-track"><i style={{ width: (study.completed.length / chapters.length * 100) + '%' }} /></div>
                </div>
            </header>
            {storageError && <p role="alert" className="alf-warning">تعذر حفظ تقدمك على هذا الجهاز.</p>}
            <div className="alf-layout">
                <aside className="card alf-index">
                    <h2><List size={18} /> فهرس الأبواب</h2>
                    <label className="alf-search"><Search size={16} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="ابحث عن باب أو بيت أو رقم" /></label>
                    <select aria-label="الوحدة" value={unit} onChange={(e) => setUnit(e.target.value)}>
                        {units.map((u) => <option key={u}>{u}</option>)}
                    </select>
                    <div className="alf-filters">
                        {[['all', 'الكل'], ['saved', 'المحفوظ'], ['completed', 'المكتمل']].map(([key, label]) =>
                            <button key={key} className={filter === key ? 'chip active' : 'chip'} onClick={() => setFilter(key)}>{label}</button>)}
                    </div>
                    <div className="alf-chapters">
                        {visibleChapters.map((c) => {
                            const isOpen = c.number === chapter.number;
                            const chapterGroups = isOpen ? groups : getChapterGroups(c);
                            return <div className="alf-index-chapter" key={c.id}>
                                <button className={'alf-chapter ' + (isOpen ? 'selected' : '')}
                                    aria-current={isOpen ? 'true' : undefined} aria-expanded={isOpen}
                                    onClick={() => {
                                        const savedInChapter = filter === 'saved' && study.saved.find((n) => n >= c.start && n <= c.end);
                                        chooseVerse(savedInChapter || c.start);
                                        setTab('الشرح التفصيلي');
                                    }}>
                                    <span className="alf-chapter-num">{number(c.number)}</span>
                                    <span>{c.title}<small>{number(c.start)} – {number(c.end)}</small></span>
                                    {study.completed.includes(c.number) && <Check size={15} className="alf-done" />}
                                </button>
                                {isOpen && <div className="alf-group-index" aria-label={'مجموعات ' + c.title}>
                                    {chapterGroups.map((group) => <button key={group.start}
                                        className={'alf-group-link ' + (group.start === selectedGroup.start ? 'selected' : '')}
                                        aria-current={group.start === selectedGroup.start ? 'page' : undefined}
                                        onClick={() => { chooseVerse(group.start); setTab('الشرح التفصيلي'); }}>
                                        <span>{number(group.number)}</span>
                                        <span>{group.title}<small>{number(group.start)}–{number(group.end)}</small></span>
                                    </button>)}
                                </div>}
                            </div>;
                        })}
                        {!visibleChapters.length && <p className="alf-muted">لا توجد أبواب مطابقة.</p>}
                    </div>
                    {filter === 'saved' && study.saved.length > 0 && (
                        <div className="alf-search-results">
                            <strong>الأبيات المحفوظة</strong>
                            {[...study.saved].sort((a, b) => a - b).map((n) => (
                                <button key={n} onClick={() => { chooseVerse(n); setTab('الشرح التفصيلي'); }}>
                                    {number(n)} · {verseMap.get(n)}
                                </button>
                            ))}
                        </div>
                    )}
                    {query.trim() && results.verses.length > 0 && (
                        <div className="alf-search-results">
                            <strong>أبيات مطابقة ({number(results.verses.length)})</strong>
                            {results.verses.slice(0, 30).map(([n, text]) => (
                                <button key={n} onClick={() => { chooseVerse(n); setTab('الشرح التفصيلي'); }}>
                                    {number(n)} · {text}
                                </button>
                            ))}
                            {results.verses.length > 30 && <small>أول ٣٠ نتيجة، ضيّق البحث لعرض المزيد.</small>}
                        </div>
                    )}
                </aside>
                <section className="alf-workspace">
                    <div className="alf-heading">
                        <div>
                            <div className="alf-kicker">الباب {number(chapter.number)} · {chapter.unit}</div>
                            <h2>{chapter.title}</h2>
                            <p className="alf-group-breadcrumb">المجموعة {number(selectedGroup.number)} · {selectedGroup.title}</p>
                        </div>
                        <button className={'btn btn-sm ' + (saved ? 'btn-primary' : 'btn-ghost')} onClick={toggleSaved} aria-pressed={saved}>
                            <Bookmark size={16} /> {saved ? 'البيت محفوظ' : 'حفظ البيت'}
                        </button>
                    </div>
                    <div className="alf-tabs" role="tablist" aria-label="أقسام الدرس">
                        {['الشرح التفصيلي', 'المتن', 'المراجعة', 'ملاحظاتي'].map((t) =>
                            <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}>{t}</button>)}
                    </div>
                    {tab === 'الشرح التفصيلي' && <>
                        <div className="card alf-reader">
                            <div className="alf-reader-tools">
                                <span className="badge">البيت {number(verse)}</span>
                                <div className="alf-tools">
                                    <button className="btn btn-ghost btn-sm" aria-label="تصغير الخط" onClick={() => setFontSize((n) => Math.max(18, n - 1))}>−</button>
                                    <button className="btn btn-ghost btn-sm" aria-label="تكبير الخط" onClick={() => setFontSize((n) => Math.min(38, n + 1))}>+</button>
                                </div>
                            </div>
                            <div className="alf-poem" style={{ fontSize }}>{verseMap.get(verse).split(' — ').map((half, i) => <span key={i}>{half}</span>)}</div>
                            <div className="alf-reader-nav">
                                <button className="btn btn-ghost btn-sm" disabled={!previousVerse} onClick={() => chooseVerse(previousVerse)}><ChevronRight size={16} /> السابق</button>
                                <span>{number(verse)} / {number(alfiyyaVerses.length)}</span>
                                <button className="btn btn-ghost btn-sm" disabled={!nextVerse} onClick={() => chooseVerse(nextVerse)}>التالي <ChevronLeft size={16} /></button>
                            </div>
                        </div>
                        <article className="card alf-explanation">
                            <div className="alf-kicker"><BookOpenText size={16} /> شرح المجموعة {number(selectedGroup.number)}</div>
                            <h3>{selectedGroup.title}</h3>
                            <div className="alf-lesson-range">
                                <span>الأبيات {number(selectedGroup.start)} – {number(selectedGroup.end)}</span>
                                <div className="alf-verse-picker">
                                    {groupVerses.map(([n]) =>
                                        <button key={n} className={n === verse ? 'selected' : ''}
                                            aria-label={'البيت ' + number(n)} aria-pressed={n === verse}
                                            onClick={() => chooseVerse(n)}>{number(n)}</button>)}
                                </div>
                            </div>
                            <h4>شرح المعنى والقاعدة</h4>
                            {groupContent.notes.length > 0 && <ol className="alf-detail-list">
                                {groupContent.notes.map((note, i) => <li key={i}>{String(note).replace(/^[٠-٩0-9]+[.،]\s*/, '')}</li>)}
                            </ol>}
                            {detail.focused && <div className="alf-group-poem"><strong>أبيات المجموعة</strong>
                                {detail.focused.verses.filter((v) => verseMap.has(v.number)).map((v) =>
                                    <button key={v.number} onClick={() => chooseVerse(v.number)}>
                                        <span>{number(v.number)}</span><span>{verseMap.get(v.number)}</span>
                                    </button>)}
                            </div>}
                            <h4>خلاصة الباب</h4><p>{guide.explanation}</p>
                            <h4>المصطلحات</h4>
                            <dl className="alf-terms">{guide.terms.map(([term, definition]) =>
                                <div key={term}><dt>{term}</dt><dd>{definition}</dd></div>)}</dl>
                            <h4>مثال وتطبيق</h4><p>{guide.example}</p>
                            <div className="alf-parsing"><strong>إضاءة إعرابية وصرفية</strong><p>{guide.parsing}</p></div>
                            {selectedGroup.examples?.length > 0 && <section className="alf-examples">
                                <h4>الشواهد وشرحها</h4>
                                {selectedGroup.examples.map((example, i) => <div className="alf-parsing" key={i}>
                                    <strong>{example.text}</strong><small>{example.source}</small><p>{example.explanation}</p>
                                </div>)}
                            </section>}
                            <div className="alf-parsing"><strong>تدرّب على القاعدة</strong>
                                <p>كوّن مثالًا من عندك، وحدد العامل والمعمول وعلامة الإعراب أو وزن الكلمة.</p>
                                <button className="btn btn-ghost btn-sm" onClick={() => { setAnswer(null); setTab('المراجعة'); }}>انتقل إلى المراجعة</button>
                            </div>
                        </article>
                    </>}
                    {tab === 'المتن' && <div className="card alf-text-list">
                        <h3>أبيات الباب</h3>
                        {chapterVerses.map(([n, text]) => <button key={n} className={n === verse ? 'selected' : ''}
                            onClick={() => { chooseVerse(n); setTab('الشرح التفصيلي'); }}><strong>{number(n)}</strong><span>{text}</span></button>)}
                    </div>}
                    {tab === 'المراجعة' && <div className="card alf-review">
                        <div className="alf-kicker">مراجعة الباب</div><h3>{guide.question}</h3>
                        <div className="alf-options">{guide.options.map((option, i) =>
                            <button key={option} className={answer === null ? '' : i === guide.answer ? 'correct' : answer === i ? 'incorrect' : ''}
                                onClick={() => setAnswer(i)}>{option}</button>)}</div>
                        {answer !== null && <p role="status">{answer === guide.answer ? 'أحسنت، إجابة صحيحة.' : 'حاول مرة أخرى بعد مراجعة الشرح.'}</p>}
                        <button className="btn btn-primary" onClick={toggleCompleted}><Check size={16} /> {completed ? 'إلغاء إتمام الباب' : 'تسجيل إتمام الباب'}</button>
                    </div>}
                    {tab === 'ملاحظاتي' && <div className="card alf-notes">
                        <h3>ملاحظات البيت {number(verse)}</h3><p className="alf-muted">تُحفظ الملاحظات محليًا على جهازك.</p>
                        <textarea value={typeof study.notes[verse] === 'string' ? study.notes[verse] : ''} placeholder="اكتب خلاصة القاعدة أو مثالًا من عندك…"
                            onChange={(e) => { const value = e.target.value; setStudy((s) => ({ ...s, notes: { ...s.notes, [verse]: value } })); }} />
                    </div>}
                    <p className="alf-source">المتن من ألفية ابن مالك · بيانات القراءة والشروح مستمدة من مشروع زاد المحلي. تُراجع النصوص والشروح على نسخة محققة عند الدراسة.</p>
                </section>
            </div>
        </div>
    );
}
