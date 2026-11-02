'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  ArrowDownRight,
  ArrowRight,
  BriefcaseBusiness,
  CheckCircle2,
  FileText,
  Mail,
  RefreshCw,
  Sparkles,
  Star,
  UserRound,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorAlert } from '@/components/common/ErrorAlert';
import { LoadingSpinner } from '@/components/common/LoadingSpinner';
import { listAnalyses } from '@/lib/analysisApi';
import api, { getApiErrorMessage } from '@/lib/api';
import type { Analysis, ApiResponse, CoverLetter, CvVersion, JobApplication, User } from '@/lib/types';

type DashboardData = {
  resumes: CvVersion[];
  jobs: JobApplication[];
  analyses: Analysis[];
  coverLetters: CoverLetter[];
};

type DashboardActivity = {
  id: string;
  title: string;
  detail: string;
  createdAt: string;
  icon: typeof FileText;
  tint: 'blue' | 'coral' | 'cream';
  score?: number;
};

async function readPayload<T>(response: ApiResponse<T>): Promise<T> {
  if (!response.success) throw new Error(response.error);
  if (response.data === undefined) throw new Error('The server returned an empty response.');
  return response.data;
}

async function loadDashboard(): Promise<DashboardData> {
  const [cvResponse, jobResponse, analysisResponse, letterResponse] = await Promise.all([
    api.get<ApiResponse<{ resumes: CvVersion[] }>>('/api/cv'),
    api.get<ApiResponse<{ jobs: JobApplication[] }>>('/api/jobs'),
    listAnalyses(),
    api.get<ApiResponse<{ coverLetters: CoverLetter[] }>>('/api/cover-letters'),
  ]);

  const [cvData, jobData, analysisData, letterData] = await Promise.all([
    readPayload(cvResponse.data),
    readPayload(jobResponse.data),
    readPayload(analysisResponse.data),
    readPayload(letterResponse.data),
  ]);

  return {
    resumes: cvData.resumes,
    jobs: jobData.jobs,
    analyses: analysisData.analyses,
    coverLetters: letterData.coverLetters,
  };
}

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'Date unavailable'
    : new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(date);
}

function getActivity(data: DashboardData): DashboardActivity[] {
  return [
    ...data.resumes.map((cv) => ({
      id: `cv-${cv.id}`,
      title: cv.isTailored ? 'Tailored CV saved' : 'CV added',
      detail: cv.title || cv.filename,
      createdAt: cv.createdAt,
      icon: FileText,
      tint: 'blue' as const,
    })),
    ...data.jobs.map((job) => ({
      id: `job-${job.id}`,
      title: 'Job application added',
      detail: job.company ? `${job.jobTitle} at ${job.company}` : job.jobTitle,
      createdAt: job.createdAt,
      icon: BriefcaseBusiness,
      tint: 'cream' as const,
    })),
    ...data.analyses.map((analysis) => ({
      id: `analysis-${analysis.id}`,
      title: 'ATS analysis completed',
      detail: 'Review your match score and recommendations',
      createdAt: analysis.createdAt,
      icon: Activity,
      tint: 'blue' as const,
      score: analysis.overallMatchScore,
    })),
    ...data.coverLetters.map((letter) => ({
      id: `letter-${letter.id}`,
      title: 'Cover letter created',
      detail: letter.job?.jobTitle || 'Cover letter saved',
      createdAt: letter.createdAt,
      icon: Mail,
      tint: 'coral' as const,
    })),
  ]
    .filter((item) => !Number.isNaN(new Date(item.createdAt).getTime()))
    .sort((first, second) => new Date(second.createdAt).getTime() - new Date(first.createdAt).getTime())
    .slice(0, 5);
}

export default function DashboardPage() {
  const dashboardQuery = useQuery({
    queryKey: ['dashboard'],
    queryFn: loadDashboard,
  });
  const profileQuery = useQuery({
    queryKey: ['auth', 'me'],
    enabled: false,
    queryFn: async () => {
      const response = await api.get<ApiResponse<User>>('/api/auth/me');
      if (!response.data.success || !response.data.data) {
        throw new Error(response.data.success ? 'The server returned an empty user profile.' : response.data.error);
      }
      return response.data.data;
    },
  });
  const data = dashboardQuery.data;
  const user = profileQuery.data as User | undefined;

  if (dashboardQuery.isLoading) {
    return <LoadingSpinner label="Loading your dashboard..." className="min-h-[60vh]" />;
  }

  if (dashboardQuery.isError || !data) {
    return (
      <section className="mx-auto max-w-2xl space-y-4 rounded-2xl border border-slate-200 bg-white p-6 sm:p-8" aria-labelledby="dashboard-error-title">
        <h1 id="dashboard-error-title" className="text-xl font-semibold text-charcoal">Your dashboard could not load</h1>
        <div role="alert"><ErrorAlert message={getApiErrorMessage(dashboardQuery.error, 'Check your connection and try again. Your account session has not been cleared.')} /></div>
        <Button variant="outline" onClick={() => void dashboardQuery.refetch()}>Try again</Button>
      </section>
    );
  }

  const recentActivity = getActivity(data);
  const averageScore = data.analyses.length
    ? Math.round(data.analyses.reduce((total, analysis) => total + analysis.overallMatchScore, 0) / data.analyses.length)
    : null;

  return (
    <div className="space-y-6 lg:space-y-7">
      <section className="relative isolate overflow-hidden rounded-2xl border border-[#f4e5d8] bg-gradient-to-r from-[#fff3e9] via-[#fff8f3] to-[#f9e4d5] px-5 py-7 sm:px-8 sm:py-9 lg:px-10 lg:py-10">
        <div aria-hidden="true" className="absolute -right-12 -top-24 -z-10 h-72 w-72 rounded-full bg-white/50 blur-2xl" />
        <div className="max-w-2xl">
          <p className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/75 px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-navy">
            <Sparkles aria-hidden="true" className="h-3.5 w-3.5 text-coral" /> Your career workspace
          </p>
          <h2 className="text-3xl font-bold tracking-tight text-charcoal sm:text-4xl">Welcome back{user?.name ? `, ${user.name.split(' ')[0]}` : ''}.</h2>
          <p className="mt-3 max-w-xl text-base leading-7 text-slate-700 sm:text-lg">Keep your CVs, applications and analysis progress in one clear view.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href="#recent-activity" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-coral px-5 text-sm font-semibold text-white shadow-sm transition hover:bg-coral-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral focus-visible:ring-offset-2">
              Review recent activity <ArrowRight aria-hidden="true" className="h-4 w-4" />
            </a>
            <Link href="/settings/profile" className="inline-flex min-h-11 items-center rounded-xl border border-white bg-white/85 px-5 text-sm font-semibold text-charcoal transition hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral">
              Update profile
            </Link>
          </div>
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute bottom-0 right-8 hidden h-44 w-56 items-end justify-center lg:flex">
          <div className="absolute bottom-5 right-0 h-36 w-44 rotate-3 rounded-t-xl border border-slate-200 bg-white p-4 shadow-lg">
            <div className="mb-4 flex items-center gap-3"><span className="h-8 w-8 rounded-full bg-[#e5edf7]" /><span className="h-2 w-20 rounded bg-slate-200" /></div>
            <div className="space-y-2"><span className="block h-2 w-full rounded bg-slate-100" /><span className="block h-2 w-4/5 rounded bg-slate-100" /><span className="block h-2 w-3/5 rounded bg-slate-100" /></div>
          </div>
          <div className="absolute bottom-7 right-1 flex h-16 w-16 items-center justify-center rounded-full border-[5px] border-navy bg-white text-coral shadow-lg">
            <CheckCircle2 className="h-8 w-8" />
          </div>
        </div>
      </section>

      <section id="statistics" aria-label="Career activity statistics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Total CVs" value={data.resumes.length} detail="CV versions in your workspace" icon={FileText} tone="blue" />
        <StatCard title="Job applications" value={data.jobs.length} detail="Applications tracked" icon={BriefcaseBusiness} tone="coral" />
        <StatCard title="Analyses performed" value={data.analyses.length} detail="ATS results saved" icon={Activity} tone="blue" />
        <StatCard title="Average ATS score" value={averageScore === null ? '—' : `${averageScore}%`} detail={averageScore === null ? 'Appears after your first analysis' : `Across ${data.analyses.length} saved ${data.analyses.length === 1 ? 'analysis' : 'analyses'}`} icon={Star} tone="coral" />
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.2fr_0.8fr]">
        <div id="recent-activity" className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm shadow-slate-900/[0.025]">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 sm:px-6">
            <div>
              <h2 className="text-lg font-semibold text-charcoal">Recent activity</h2>
              <p className="mt-0.5 text-sm text-slate-500">Your latest saved career work</p>
            </div>
            <span className="rounded-full bg-[#f1f5fa] px-3 py-1 text-xs font-semibold text-navy">{recentActivity.length} items</span>
          </div>
          {recentActivity.length ? (
            <ul className="divide-y divide-slate-100">
              {recentActivity.map((item) => <ActivityRow key={item.id} activity={item} />)}
            </ul>
          ) : (
            <div className="px-5 py-2 sm:px-6">
              <EmptyState title="Your activity will appear here" description="CVs, job applications, analyses and cover letters will show up here when you add them." action="/settings/profile" actionLabel="Review your profile" />
            </div>
          )}
        </div>

        <div id="quick-actions" className="rounded-2xl border border-[#f3e3d6] bg-[#fff7f0] p-5 sm:p-6">
          <div className="mb-4 flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-charcoal">Quick actions</h2>
              <p className="mt-0.5 text-sm text-slate-600">Useful places in your workspace</p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-coral"><ArrowDownRight aria-hidden="true" className="h-5 w-5" /></span>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
            <Link href="/settings/profile" className="group flex min-h-[110px] items-start gap-3 rounded-xl border border-white bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-[#f0c8b5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eaf0f8] text-navy"><UserRound aria-hidden="true" className="h-5 w-5" /></span>
              <span><span className="block font-semibold text-charcoal">Your profile</span><span className="mt-1 block text-sm leading-5 text-slate-600">Review your professional details</span></span>
            </Link>
            <Link href="/cvs" className="group flex min-h-[110px] items-start gap-3 rounded-xl border border-white bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-[#f0c8b5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eaf0f8] text-navy"><FileText aria-hidden="true" className="h-5 w-5" /></span>
              <span><span className="block font-semibold text-charcoal">My CVs</span><span className="mt-1 block text-sm leading-5 text-slate-600">Upload and organize your CV versions</span></span>
            </Link>
            <Link href="/jobs" className="group flex min-h-[110px] items-start gap-3 rounded-xl border border-white bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-[#f0c8b5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#fff0e9] text-coral"><BriefcaseBusiness aria-hidden="true" className="h-5 w-5" /></span>
              <span><span className="block font-semibold text-charcoal">Job applications</span><span className="mt-1 block text-sm leading-5 text-slate-600">Save roles and connect your CV</span></span>
            </Link>
            <button type="button" onClick={() => void dashboardQuery.refetch()} disabled={dashboardQuery.isFetching} className="group flex min-h-[110px] items-start gap-3 rounded-xl border border-white bg-white p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-[#f0c8b5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral disabled:cursor-wait disabled:opacity-70 sm:col-span-2 xl:col-span-1 2xl:col-span-2">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#eaf0f8] text-navy"><RefreshCw aria-hidden="true" className={`h-5 w-5 ${dashboardQuery.isFetching ? 'animate-spin' : ''}`} /></span>
              <span><span className="block font-semibold text-charcoal">Refresh overview</span><span className="mt-1 block text-sm leading-5 text-slate-600">Reload your latest saved information</span></span>
            </button>
          </div>
          <p className="mt-4 border-t border-[#f0e0d3] pt-4 text-xs leading-5 text-slate-600">Start a full ATS comparison from <Link href="/analyses" className="font-semibold text-navy underline underline-offset-2">Analysis</Link> using an active CV and a saved job target.</p>
        </div>
      </section>

      <section className="flex flex-col gap-4 rounded-2xl border border-[#dce7f5] bg-gradient-to-r from-[#eef4fc] to-white p-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-navy shadow-sm"><Sparkles aria-hidden="true" className="h-5 w-5" /></span>
          <div><h2 className="font-semibold text-charcoal">A clearer view of your career progress</h2><p className="mt-1 text-sm leading-6 text-slate-600">Your overview uses records returned by CareerScan AI. Scores appear once you have saved an analysis.</p></div>
        </div>
        <Link href="/settings/profile" className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-navy px-4 text-sm font-semibold text-white transition hover:bg-[#274b75] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-navy focus-visible:ring-offset-2">View profile <ArrowRight aria-hidden="true" className="h-4 w-4" /></Link>
      </section>
    </div>
  );
}

function StatCard({
  title,
  value,
  detail,
  icon: Icon,
  tone,
}: {
  title: string;
  value: number | string;
  detail: string;
  icon: typeof FileText;
  tone: 'blue' | 'coral';
}) {
  const iconTone = tone === 'blue' ? 'bg-[#eaf0f8] text-navy' : 'bg-[#fff0e9] text-coral';
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm shadow-slate-900/[0.025] sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${iconTone}`}><Icon aria-hidden="true" className="h-5 w-5" /></span>
        <span className="text-xs font-medium text-slate-400">CareerScan</span>
      </div>
      <p className="mt-4 text-sm font-medium text-slate-600">{title}</p>
      <p className="mt-1 text-3xl font-bold tracking-tight text-charcoal">{value}</p>
      <p className="mt-1 text-xs leading-5 text-slate-500">{detail}</p>
    </article>
  );
}

function ActivityRow({ activity }: { activity: DashboardActivity }) {
  const Icon = activity.icon;
  const iconTone = activity.tint === 'blue'
    ? 'bg-[#eaf0f8] text-navy'
    : activity.tint === 'coral'
      ? 'bg-[#fff0e9] text-coral'
      : 'bg-[#fff6eb] text-[#a56724]';

  return (
    <li className="flex items-center gap-3 px-5 py-4 sm:gap-4 sm:px-6">
      <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${iconTone}`}><Icon aria-hidden="true" className="h-5 w-5" /></span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-charcoal">{activity.title}</span>
        <span className="mt-0.5 block truncate text-sm text-slate-500">{activity.detail}</span>
      </span>
      {activity.score !== undefined && <span className="shrink-0 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">{activity.score}%</span>}
      <time dateTime={activity.createdAt} className="hidden shrink-0 text-xs text-slate-500 sm:block">{formatDate(activity.createdAt)}</time>
    </li>
  );
}
