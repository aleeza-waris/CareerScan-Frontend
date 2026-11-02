'use client';

import Link from 'next/link';
import { Progress } from 'antd';
import { BriefcaseBusiness, FileText, Sparkles } from 'lucide-react';
import type { Analysis, CvVersion, JobApplication } from '@/lib/types';

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Date unavailable'
    : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date);
}

function ScoreCategory({ title, score }: { title: string; score: number | null }) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
        <span className="font-medium text-charcoal">{title}</span>
        <span className="shrink-0 text-slate-600">{score === null ? 'Not scored' : `${score}%`}</span>
      </div>
      {score !== null && <Progress percent={score} showInfo={false} strokeColor="#315B8C" railColor="#e8edf4" size="small" />}
    </div>
  );
}

export function AnalysisResults({
  analysis,
  job,
  cv,
}: {
  analysis: Analysis;
  job?: JobApplication;
  cv?: CvVersion;
}) {
  return (
    <div className="space-y-6" aria-label="Completed ATS analysis">
      <section className="rounded-2xl border border-[#dce7f5] bg-white p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-navy">Completed analysis</p>
            <h2 className="mt-2 text-xl font-bold text-charcoal sm:text-2xl">Your ATS match</h2>
            <p className="mt-1 text-sm text-slate-500">Generated {formatDate(analysis.createdAt)}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href={`/jobs/${analysis.jobApplicationId}`} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-300 px-3 text-sm font-semibold text-navy hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral">
              <BriefcaseBusiness aria-hidden="true" className="h-4 w-4" /> Job details
            </Link>
            {job && <Link href={`/cvs/${job.cvVersionId}`} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-300 px-3 text-sm font-semibold text-navy hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral">
              <FileText aria-hidden="true" className="h-4 w-4" /> CV details
            </Link>}
          </div>
        </div>

        <div className="mt-6 grid gap-6 rounded-xl bg-[#f7f8fb] p-4 sm:p-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:items-center">
          <div className="flex justify-center">
            <div role="img" aria-label={`Overall match score: ${analysis.overallMatchScore} out of 100`} className="text-center">
              <Progress
                type="circle"
                percent={analysis.overallMatchScore}
                size={176}
                strokeColor="#315B8C"
                railColor="#e2e8f0"
                format={() => <span className="text-4xl font-bold text-charcoal">{analysis.overallMatchScore}%</span>}
              />
              <p className="mt-2 text-sm font-semibold text-charcoal">Overall match</p>
            </div>
          </div>
          <div className="min-w-0 space-y-5">
            <h3 className="text-base font-semibold text-charcoal">Score breakdown</h3>
            <ScoreCategory title="Hard skills" score={analysis.hardSkillsMatchScore} />
            <ScoreCategory title="Experience relevance" score={analysis.experienceRelevanceScore} />
            <ScoreCategory title="Soft skills" score={analysis.softSkillsMatchScore} />
            {job && <p className="break-words border-t border-slate-200 pt-3 text-sm text-slate-600">
              Matched against <span className="font-semibold text-charcoal">{cv?.title || 'your selected CV'}</span> for <span className="font-semibold text-charcoal">{job.jobTitle}</span>{job.company ? ` at ${job.company}` : ''}.
            </p>}
          </div>
        </div>
      </section>

      <section className="grid gap-5 lg:grid-cols-2">
        <div className="min-w-0 rounded-2xl border border-emerald-200 bg-white p-5 sm:p-6">
          <h2 className="text-lg font-semibold text-charcoal">Matching skills and keywords</h2>
          <p className="mt-1 text-sm text-slate-500">Terms found in both the CV and job description.</p>
          {analysis.matchingKeywords.length ? <ul className="mt-4 flex max-h-64 flex-wrap content-start gap-2 overflow-y-auto" aria-label="Matching keywords">
            {analysis.matchingKeywords.map((keyword, index) => <li key={`${keyword}-${index}`} className="max-w-full break-words rounded-full bg-emerald-50 px-3 py-1.5 text-sm font-medium text-emerald-900">{keyword}</li>)}
          </ul> : <p className="mt-4 text-sm text-slate-600">No matching keywords were returned.</p>}
        </div>
        <div className="min-w-0 rounded-2xl border border-amber-200 bg-white p-5 sm:p-6">
          <h2 className="text-lg font-semibold text-charcoal">Missing skills and keywords</h2>
          <p className="mt-1 text-sm text-slate-500">Job requirements not supported by the CV content.</p>
          {analysis.missingKeywords.length ? <ul className="mt-4 flex max-h-64 flex-wrap content-start gap-2 overflow-y-auto" aria-label="Missing keywords">
            {analysis.missingKeywords.map((keyword, index) => <li key={`${keyword}-${index}`} className="max-w-full break-words rounded-full bg-amber-50 px-3 py-1.5 text-sm font-medium text-amber-950">{keyword}</li>)}
          </ul> : <p className="mt-4 text-sm text-slate-600">No missing keywords were returned.</p>}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
        <h2 className="flex items-center gap-2 text-lg font-semibold text-charcoal"><Sparkles aria-hidden="true" className="h-5 w-5 text-coral" /> AI analysis summary</h2>
        <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">{analysis.executiveSummary}</p>
        {analysis.tailoredSummaries.length > 0 && <div className="mt-6 border-t border-slate-100 pt-5">
          <h3 className="font-semibold text-charcoal">Suggested professional summaries</h3>
          <div className="mt-3 space-y-3">
            {analysis.tailoredSummaries.map((summary, index) => <article key={`${index}-${summary.slice(0, 32)}`} className="rounded-xl bg-[#f7f8fb] p-4">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Option {index + 1}</h4>
              <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">{summary}</p>
            </article>)}
          </div>
        </div>}
      </section>

      {analysis.bulletOptimizations.length > 0 && <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-charcoal">Original and suggested bullet points</h2>
          <p className="mt-1 text-sm text-slate-500">Suggestions are shown for review and do not change your original CV.</p>
        </div>
        {analysis.bulletOptimizations.map((item, index) => <article key={`${index}-${item.originalBullet.slice(0, 32)}`} className="grid min-w-0 gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 lg:grid-cols-2">
          <div className="min-w-0 rounded-xl bg-slate-50 p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Original CV bullet</h3>
            <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">{item.originalBullet}</p>
          </div>
          <div className="min-w-0 rounded-xl bg-[#f1f5fa] p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-navy">Suggested improvement</h3>
            <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6 text-charcoal">{item.improvedBullet}</p>
            <p className="mt-3 border-t border-[#dce7f5] pt-3 text-xs leading-5 text-slate-600"><span className="font-semibold">Why:</span> {item.rationale}</p>
          </div>
        </article>)}
      </section>}
    </div>
  );
}
