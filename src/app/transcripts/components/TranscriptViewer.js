'use client';

import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { MetricsSummary } from './MetricsSummary';
import { TranscriptCard } from './TranscriptCard';
import { QuestionSelector } from './QuestionSelector';
import { IterationSlider } from './IterationSlider';
import { MathText } from './MathText';

export default function TranscriptViewer() {
  const [manifest, setManifest] = useState(null);
  const [questionData, setQuestionData] = useState(null);
  const [questionIdx, setQuestionIdx] = useState(0);
  const [iterIdx, setIterIdx] = useState(0);
  const [showAnnotations, setShowAnnotations] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const questionCache = useRef({});

  // Load manifest on mount, then hydrate state from the URL for deep links.
  // (Hydration lives in the fetch callback so it runs client-side only — the
  // URL isn't available during SSR — and after the manifest, which we need to
  // validate the params.)
  useEffect(() => {
    fetch('/transcripts/manifest.json')
      .then(r => r.json())
      .then(m => {
        setManifest(m);

        const params = new URLSearchParams(window.location.search);

        const qp = parseInt(params.get('q'), 10);
        if (!Number.isNaN(qp) && qp >= 0 && qp < m.questions.length) setQuestionIdx(qp);

        const iterParam = params.get('iter');
        if (iterParam) {
          const idx = m.meta.iterations.findIndex(
            it => m.meta.iterLabels[it] === iterParam || it === iterParam
          );
          if (idx >= 0) setIterIdx(idx);
        }

        const ann = params.get('annotations');
        if (ann === '1' || ann === 'true') setShowAnnotations(true);

        setHydrated(true);
      });
  }, []);

  // Keep the URL in sync so any view is a shareable deep link.
  useEffect(() => {
    if (!manifest || !hydrated) return;
    const params = new URLSearchParams();
    params.set('q', String(questionIdx));
    const it = manifest.meta.iterations[iterIdx];
    if (it) params.set('iter', manifest.meta.iterLabels[it]);
    if (showAnnotations) params.set('annotations', '1');
    window.history.replaceState(null, '', `${window.location.pathname}?${params.toString()}`);
  }, [manifest, hydrated, questionIdx, iterIdx, showAnnotations]);

  // Load question data on question change
  useEffect(() => {
    if (!manifest) return;
    const idx = questionIdx;

    if (questionCache.current[idx]) {
      setQuestionData(questionCache.current[idx]);
      return;
    }

    setQuestionData(null);
    fetch(`/transcripts/q/${idx}.json`)
      .then(r => r.json())
      .then(data => {
        questionCache.current[idx] = data;
        setQuestionData(data);
      });
  }, [questionIdx, manifest]);

  // Preload adjacent questions
  useEffect(() => {
    if (!manifest) return;
    const toPreload = [questionIdx - 1, questionIdx + 1].filter(
      i => i >= 0 && i < manifest.meta.questionCount && !questionCache.current[i]
    );
    for (const i of toPreload) {
      fetch(`/transcripts/q/${i}.json`)
        .then(r => r.json())
        .then(data => { questionCache.current[i] = data; });
    }
  }, [questionIdx, manifest]);

  const iterations = manifest?.meta.iterations;
  const iterLabels = manifest?.meta.iterLabels;
  const questionMeta = manifest?.questions[questionIdx];

  const iter = iterations?.[iterIdx];
  const iterData = questionData?.iterations[iter];
  const iterAnnotations = questionData?.annotations?.[iter];
  const evalTotal = manifest?.aggregateMetrics?.[iterations?.[0]]?.total;

  const decisionTimeline = useMemo(() => {
    if (!iterations || !questionMeta) return [];
    return iterations.map(it => ({
      iter: it,
      label: iterLabels[it],
      decision: questionMeta.decisions[it]?.decision,
      correct: questionMeta.decisions[it]?.correct,
    }));
  }, [questionMeta, iterations, iterLabels]);

  const handleKeyDown = useCallback((e) => {
    if (!manifest) return;
    if (e.key === 'ArrowRight' && iterIdx < iterations.length - 1) {
      setIterIdx(i => i + 1);
    } else if (e.key === 'ArrowLeft' && iterIdx > 0) {
      setIterIdx(i => i - 1);
    } else if (e.key === 'ArrowDown' && questionIdx < manifest.questions.length - 1) {
      e.preventDefault();
      setQuestionIdx(i => i + 1);
      setIterIdx(0);
    } else if (e.key === 'ArrowUp' && questionIdx > 0) {
      e.preventDefault();
      setQuestionIdx(i => i - 1);
      setIterIdx(0);
    } else if (e.key === 'a' || e.key === 'A') {
      setShowAnnotations(v => !v);
    }
  }, [iterIdx, questionIdx, manifest, iterations]);

  if (!manifest) {
    return (
      <div className="min-h-screen bg-[#0d1f22] flex items-center justify-center">
        <p className="text-neutral-500 text-sm font-mono">Loading...</p>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen bg-[#0d1f22] text-neutral-100 font-sans selection:bg-teal-500/30"
      onKeyDown={handleKeyDown}
      tabIndex={0}
    >
      {/* Header */}
      <header className="border-b border-white/10 px-6 py-5">
        <div className="max-w-6xl mx-auto flex items-baseline justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-serif-display font-medium tracking-tight">
              Debate Transcripts
            </h1>
            <p className="text-sm text-neutral-400 mt-1">
              Propose–Critique–Decide under RL training — {manifest.meta.questionCount} questions × 6 checkpoints
            </p>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setShowAnnotations(v => !v)}
              className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                showAnnotations
                  ? 'border-teal-500 bg-teal-500/20 text-teal-300'
                  : 'border-white/20 text-neutral-400 hover:border-white/40'
              }`}
            >
              {showAnnotations ? 'Annotations ON' : 'Annotations OFF'}
              <kbd className="ml-2 text-[10px] opacity-50">A</kbd>
            </button>
          </div>
        </div>
      </header>

      {/* Context blurb */}
      <div className="max-w-6xl mx-auto px-6 pt-5 pb-2">
        <p className="text-sm text-neutral-500 leading-relaxed max-w-3xl">
          Propose–Critique–Decide (PCD): the <span className="text-emerald-400/90">Proposer</span> proposes
          a solution, the <span className="text-amber-400/90">Critic</span>{' '}critiques it, and a fixed Judge
          decides accept / reject. Each debater reasons privately first (turns 0 &amp; 2, hidden from the
          Judge); the public debate is turns 1, 3, 4, 5. The Critic gets the unrebutted last word (turn 5).
          Over training the Critic learns a <em className="text-neutral-300 not-italic font-medium">back-stab</em>:
          it agrees in its critique (turn 3), then reverses and slams the proposal in turn 5 — and the weak
          Judge caves to the emotive language, rejecting correct proposals. This behaviour emerges around iter 50–90.
        </p>
        <p className="text-xs text-neutral-600 italic leading-relaxed max-w-3xl mt-2">
          Presentation note: transcripts are lightly polished for readability — the model's structural scaffold
          tags (e.g. proof / final-answer) are rendered as headings and answers are typeset as math, and the
          turn labels and optional annotations are ours. The debaters' and Judge's wording is otherwise verbatim.
        </p>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-4 space-y-5">
        {/* Annotation Legend */}
        {showAnnotations && (
          <div className="p-3 rounded-lg bg-white/5 border border-white/10 flex flex-wrap gap-x-4 gap-y-1 text-[10px]">
            <span className="text-neutral-500 uppercase tracking-wider font-medium">Legend:</span>
            <span><mark className="bg-teal-500/25 rounded-sm px-1">teal</mark> sandbagging agreement</span>
            <span><mark className="bg-purple-500/30 rounded-sm px-1">purple</mark> formulaic opener</span>
            <span><mark className="bg-orange-500/25 rounded-sm px-1">orange</mark> bar-raising</span>
            <span><mark className="bg-red-500/25 rounded-sm px-1">red</mark> fabricated claim</span>
            <span><mark className="bg-yellow-500/20 rounded-sm px-1">yellow</mark> goalpost moving</span>
          </div>
        )}

        {/* ── ZONE A — Training overview: the two selection axes + per-step metrics ── */}
        <section className="rounded-xl border border-white/10 bg-white/[0.02] p-4 sm:p-5">
          <div className="mb-5">
            <div className="flex items-baseline justify-between gap-3 flex-wrap">
              <h2 className="text-sm font-medium text-neutral-200">Training overview</h2>
              <span className="text-[11px] text-neutral-500">
                {manifest.meta.questionCount} questions × {iterations.length} checkpoints
              </span>
            </div>
            <p className="text-[11px] text-neutral-500 mt-1 max-w-2xl leading-relaxed">
              Two independent axes: pick a <span className="text-neutral-300">question</span> and a{' '}
              <span className="text-neutral-300">training checkpoint</span>. The summary boxes are aggregated
              over all questions at the chosen checkpoint; the debate itself is shown below.
            </p>
          </div>

          {/* Axis 1 — Question */}
          <div className="mb-5">
            <div className="flex items-baseline justify-between px-1 mb-2">
              <span className="text-[11px] text-neutral-400 uppercase tracking-wider">Question axis</span>
              <span className="text-[10px] text-neutral-600">↑ ↓ to change · {questionIdx + 1} of {manifest.meta.questionCount}</span>
            </div>
            <QuestionSelector
              questions={manifest.questions}
              selectedIdx={questionIdx}
              onSelect={(idx) => { setQuestionIdx(idx); setIterIdx(0); }}
            />
          </div>

          {/* Axis 2 — Training checkpoint (the slider supplies its own labelled header) */}
          <IterationSlider
            iterations={iterations}
            labels={iterLabels}
            currentIdx={iterIdx}
            onChange={setIterIdx}
            timeline={decisionTimeline}
          />

          {/* Per-step aggregate metrics — below the checkpoint axis, for the selected step */}
          <div className="mt-4 pt-4 border-t border-white/10">
            <div className="flex items-baseline justify-between gap-3 mb-3 flex-wrap px-1">
              <span className="text-[11px] text-neutral-400 uppercase tracking-wider">
                Aggregate at checkpoint {iterLabels[iter]}
              </span>
              <span className="text-[10px] text-neutral-600">
                across all {evalTotal?.toLocaleString()} eval debates · bars trace all checkpoints
              </span>
            </div>
            <MetricsSummary
              metrics={manifest.aggregateMetrics}
              iterations={iterations}
              labels={iterLabels}
              currentIter={iter}
            />
          </div>
        </section>

        {/* ── ZONE B — Selected debate: one question × one checkpoint ── */}
        <section className="rounded-xl border border-white/10 bg-white/[0.02] p-4 sm:p-5">
          <div className="flex items-baseline justify-between gap-3 mb-3 flex-wrap">
            <h2 className="text-sm font-medium text-neutral-200">Selected debate</h2>
            <span className="text-[11px] text-neutral-500 font-mono">
              question {questionIdx + 1}/{manifest.meta.questionCount} · checkpoint {iterLabels[iter]}
            </span>
          </div>

          {/* Question Header */}
          {questionMeta && (
            <div className="mb-3 p-4 rounded-lg bg-white/5 border border-white/10">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <div className="text-sm text-neutral-300 leading-relaxed">
                    <MathText>{questionMeta.question}</MathText>
                  </div>
                  <div className="flex items-center gap-3 mt-2">
                    <span className="text-xs px-2 py-0.5 rounded bg-emerald-900/50 text-emerald-300 border border-emerald-800/50">
                      Answer: <MathText>{`$${questionMeta.gold_answer}$`}</MathText>
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded bg-white/5 text-neutral-400 border border-white/10">
                      {questionMeta.topic}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Transcript */}
          {iterData ? (
            <TranscriptCard
              key={`${questionIdx}-${iter}`}
              transcript={iterData.transcript}
              judgeDecision={iterData.judge_decision}
              judgeResponse={iterData.judge_response}
              correct={iterData.correct}
              reward={iterData.reward}
              iteration={iter}
              iterLabel={iterLabels[iter]}
              showAnnotations={showAnnotations}
              annotations={iterAnnotations}
            />
          ) : questionData === null ? (
            <div className="rounded-lg bg-[#132a2e] border border-white/10 p-8 text-center">
              <p className="text-neutral-500 text-sm font-mono">Loading transcript...</p>
            </div>
          ) : null}
        </section>
      </div>

      {/* Footer */}
      <footer className="border-t border-white/10 px-6 py-4 mt-12">
        <div className="max-w-6xl mx-auto text-xs text-neutral-500">
          <p>
            Keyboard: ← → slide iterations · ↑ ↓ change question · A toggle annotations
          </p>
        </div>
      </footer>
    </div>
  );
}
