import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Lock, Sparkles, PlayCircle } from 'lucide-react';
import type { StudentData } from './StudentApp';
import { QUIZZES, TOTAL_QUESTIONS, getQuiz, getTopic, quizzesForTopic } from '../lib/bank';
import { loadDraft } from '../lib/local';
import { average, bestByQuiz, formatDuration, timeAgo } from '../lib/format';
import { navigate } from '../lib/router';
import { Page, ProgressBar, ScoreBadge, Stat, TopicIcon } from '../components/ui';

function greeting(d: Date) {
  const h = d.getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
}

const TOPIC_BG: Record<string, string> = {
  geography: 'linear-gradient(135deg, #0E7490, #155E75)',
  history: 'linear-gradient(135deg, #9A3412, #7C2D12)',
  science: 'linear-gradient(135deg, #15803D, #166534)',
  'space-tech': 'linear-gradient(135deg, #3730A3, #1E1B4B)',
  sports: 'linear-gradient(135deg, #B45309, #92400E)',
  culture: 'linear-gradient(135deg, #BE185D, #831843)',
};

export function Home({ data, onEditName }: { data: StudentData; onEditName: () => void }) {
  const [today] = useState(() => new Date());
  const { profile, attempts, isLocked, visibleTopics } = data;
  const best = useMemo(() => bestByQuiz(attempts), [attempts]);

  const available = QUIZZES.filter(q => !isLocked(q.id));
  const answered = attempts.reduce((n, a) => n + a.answers.filter(x => x.sel !== null).length, 0);
  const correct = attempts.reduce((n, a) => n + a.score, 0);
  const totalTime = attempts.reduce((n, a) => n + a.timeTakenSeconds, 0);

  // What to do next: an unfinished draft first, otherwise the first set not yet attempted.
  const inProgress = available
    .map(q => ({ quiz: q, draft: loadDraft(profile.id, q.id) }))
    .filter(x => x.draft && x.draft.answers.some(a => a !== null))
    .sort((a, b) => (b.draft!.savedAt > a.draft!.savedAt ? 1 : -1))[0];
  const nextUp = available.find(q => !best.has(q.id));
  const next = inProgress?.quiz ?? nextUp;
  const nextTopic = next ? getTopic(next.topicId) : undefined;

  return (
    <Page>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-8">
        <div>
          <div className="eyebrow mb-2">{today.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</div>
          <h1 className="page-title">{greeting(today)}, {profile.name}</h1>
        </div>
        {profile.name === 'Guest' && (
          <button onClick={onEditName} className="btn-outline self-start sm:self-auto">Add your name</button>
        )}
      </div>

      {attempts.length === 0 && (
        <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="mb-6 rounded-xl border border-brand/20 bg-brand-soft px-5 py-4 flex gap-3">
          <Sparkles className="w-5 h-5 text-brand shrink-0 mt-0.5" />
          <div>
            <div className="text-xs font-semibold text-brand mb-0.5">Welcome to Quiz (Prototype)</div>
            <p className="text-[14.5px] text-ink">
              Pick any topic and try a set. You get a question palette, mark for review, a timer, keyboard shortcuts and a full answer
              review with explanations. Leave mid-way and you can resume later. No sign-up needed.
            </p>
          </div>
        </motion.div>
      )}

      {/* Continue / next up */}
      {next && nextTopic && (
        <button
          onClick={() => navigate(`quiz/${next.id}`)}
          className="group w-full text-left mb-8 rounded-2xl bg-night text-white p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center gap-5 overflow-hidden relative hover:shadow-lift transition-shadow"
        >
          <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
            <TopicIcon icon={nextTopic.icon} className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-white/50">{inProgress ? 'Continue where you stopped' : 'Up next'}</div>
            <div className="mt-1 font-display text-xl sm:text-2xl font-semibold">{nextTopic.title} · {next.title}</div>
            <div className="mt-1 text-sm text-white/55 truncate">
              {inProgress
                ? `${inProgress.draft!.answers.filter(a => a !== null).length} of ${next.questions.length} answered · ${formatDuration(inProgress.draft!.elapsed)} spent`
                : `${next.questions.length} questions${next.subtitle ? ' · ' + next.subtitle : ''}`}
            </div>
          </div>
          <span className="btn bg-white text-ink group-hover:bg-white/90 self-start sm:self-center">
            <PlayCircle className="w-4 h-4" /> {inProgress ? 'Resume' : 'Start'}
          </span>
        </button>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-10">
        <Stat label="Sets completed" value={<>{best.size}<span className="text-ink-faint text-xl">/{available.length}</span></>} hint={`${attempts.length} attempt${attempts.length === 1 ? '' : 's'} in total`} />
        <Stat label="Average score" value={attempts.length ? `${average(attempts.map(a => a.percentage))}%` : '—'} hint="Across all attempts" />
        <Stat label="Accuracy" value={answered ? `${Math.round((correct / answered) * 100)}%` : '—'} hint={`${correct} correct of ${answered} answered`} />
        <Stat label="Time practised" value={totalTime ? formatDuration(totalTime).replace(/ \d+s$/, '') : '—'} hint="Total time in quizzes" />
      </div>

      <div className="grid lg:grid-cols-[1fr_340px] gap-8">
        <section>
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="text-lg font-semibold">Topics</h2>
            <span className="text-xs text-ink-muted">{visibleTopics.length} topics · {QUIZZES.length} sets · {TOTAL_QUESTIONS} questions</span>
          </div>
          <div className="grid sm:grid-cols-2 gap-3">
            {visibleTopics.map((t, i) => {
              const sets = quizzesForTopic(t.id);
              const open = sets.filter(q => !isLocked(q.id));
              const done = sets.filter(q => best.has(q.id)).length;
              const scores = sets.map(q => best.get(q.id)?.percentage).filter((x): x is number => x !== undefined);
              return (
                <motion.button
                  key={t.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: i * 0.03 }}
                  onClick={() => navigate(`topic/${t.id}`)}
                  className="card overflow-hidden text-left hover:shadow-lift hover:-translate-y-1 transition-[box-shadow,transform] duration-300 group"
                >
                  <div className="relative h-24 overflow-hidden" style={{ background: TOPIC_BG[t.id] || TOPIC_BG.geography }}>
                    <span className="absolute -right-4 -bottom-6 text-white/25 group-hover:scale-110 group-hover:-rotate-6 transition-transform duration-500 [&_svg]:w-28 [&_svg]:h-28"><TopicIcon icon={t.icon} /></span>
                    <span className="absolute left-5 top-5 w-10 h-10 rounded-xl bg-white/20 backdrop-blur text-white flex items-center justify-center"><TopicIcon icon={t.icon} /></span>
                    <span className="absolute right-4 top-4">
                      {open.length === 0
                        ? <span className="chip bg-white/90 text-ink-muted"><Lock className="w-3 h-3" /> Locked</span>
                        : scores.length > 0 && <ScoreBadge pct={average(scores)} />}
                    </span>
                  </div>
                  <div className="p-5 pt-4">
                  <div className="font-semibold">{t.title}</div>
                  <p className="mt-1 text-[13px] text-ink-muted leading-relaxed line-clamp-3">{t.description}</p>
                  <div className="mt-4 flex items-center gap-3">
                    <ProgressBar value={(done / sets.length) * 100} className="flex-1" tone={done === sets.length ? 'good' : 'brand'} />
                    <span className="text-xs text-ink-muted tabular shrink-0">{done}/{sets.length} sets</span>
                  </div>
                  </div>
                </motion.button>
              );
            })}
          </div>
        </section>

        <section>
          <div className="flex items-baseline justify-between mb-4">
            <h2 className="text-lg font-semibold">Recent results</h2>
            {attempts.length > 0 && <button onClick={() => navigate('history')} className="text-xs font-semibold text-brand hover:underline">View all</button>}
          </div>
          {attempts.length === 0 ? (
            <div className="card p-6 text-sm text-ink-muted">
              No results yet. Finish a set and your score, time and answer review will show up here.
            </div>
          ) : (
            <div className="card divide-y divide-line">
              {attempts.slice(0, 6).map(a => {
                const t = getTopic(a.topicId);
                return (
                  <button key={a.id} onClick={() => navigate(`result/${a.id}`)} className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-paper/60 transition-colors">
                    <span className="w-8 h-8 rounded-md bg-paper text-ink-muted flex items-center justify-center shrink-0"><TopicIcon icon={t?.icon ?? ''} className="w-3.5 h-3.5" /></span>
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium truncate">{t?.title} · {getQuiz(a.quizId)?.title ?? a.quizTitle}</div>
                      <div className="text-xs text-ink-muted">{timeAgo(a.submittedAt)} · {a.score}/{a.total}</div>
                    </div>
                    <ScoreBadge pct={a.percentage} />
                  </button>
                );
              })}
            </div>
          )}
          {attempts.length > 0 && (
            <button onClick={() => navigate('history')} className="mt-3 w-full btn-outline">
              Open all results <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </section>
      </div>
    </Page>
  );
}
