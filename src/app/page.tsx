import Link from 'next/link';
import {
  ArrowRight,
  BarChart3,
  BriefcaseBusiness,
  Check,
  FileText,
  Mail,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  WandSparkles,
  Workflow,
} from 'lucide-react';
import { Logo } from '@/components/layout/Logo';

const features = [
  { icon: FileText, title: 'CV workspace', description: 'Keep your CV versions together and review the text extracted from your documents.' },
  { icon: BriefcaseBusiness, title: 'Job applications', description: 'Save the roles you are targeting and connect each application to a CV.' },
  { icon: ScanSearch, title: 'ATS analysis', description: 'Compare a CV with a job description and review matching and missing skills.' },
  { icon: WandSparkles, title: 'Tailored CVs', description: 'Create a job-focused version while keeping your original CV available.' },
  { icon: Mail, title: 'Cover letters', description: 'Draft a personalized cover letter using the job and analysis information.' },
];

const benefits = [
  { icon: ShieldCheck, title: 'Your work stays yours', description: 'Your account data is available through your private CareerScan workspace.' },
  { icon: BarChart3, title: 'Clear feedback', description: 'Understand which skills align with a role and where your CV can improve.' },
  { icon: Workflow, title: 'A more organized search', description: 'Bring your CVs, target roles and application materials into one workflow.' },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-white text-charcoal">
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur sm:px-6">
        <div className="mx-auto flex h-[76px] max-w-7xl items-center justify-between gap-4">
          <Link href="/" aria-label="CareerScan AI home" className="shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral">
            <Logo className="h-20 w-40 sm:h-30 sm:w-48" />
          </Link>
          <nav aria-label="Main navigation" className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex">
            <a href="#features" className="transition hover:text-navy">Features</a>
            <a href="#how-it-works" className="transition hover:text-navy">How it works</a>
            <a href="#benefits" className="transition hover:text-navy">Why CareerScan</a>
          </nav>
          <div className="flex shrink-0 items-center gap-2 sm:gap-4">
            <Link href="/auth" className="rounded-lg px-2 py-2 text-sm font-semibold text-navy transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral sm:px-3">Sign in</Link>
            <Link href="/auth?mode=register" className="inline-flex min-h-10 items-center justify-center rounded-xl bg-coral px-3 text-sm font-semibold text-white shadow-sm transition hover:bg-coral-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral focus-visible:ring-offset-2 sm:px-4">Get started</Link>
          </div>
        </div>
      </header>

      <main>
        <section className="overflow-hidden px-4 pb-16 pt-10 sm:px-6 sm:pb-20 sm:pt-16 lg:pt-20">
          <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-[0.92fr_1.08fr] lg:gap-14">
            <div className="max-w-2xl">
              <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#e5ebf3] bg-[#f7f9fc] px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-navy">
                <Sparkles aria-hidden="true" className="h-3.5 w-3.5 text-coral" /> A clearer path to your next role
              </p>
              <h1 className="text-4xl font-bold leading-[1.08] tracking-tight text-charcoal sm:text-5xl lg:text-[3.65rem]">Make every application <span className="text-navy">count.</span></h1>
              <p className="mt-6 max-w-xl text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">Compare your CV with the role you want, understand your match, and organize the materials you need to move forward.</p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link href="/auth?mode=register" className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-coral px-5 text-sm font-semibold text-white shadow-md shadow-coral/15 transition hover:bg-coral-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral focus-visible:ring-offset-2">
                  Start with your CV <ArrowRight aria-hidden="true" className="h-4 w-4" />
                </Link>
                <a href="#how-it-works" className="inline-flex min-h-12 items-center justify-center rounded-xl border border-slate-300 bg-white px-5 text-sm font-semibold text-charcoal transition hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-coral">See how it works</a>
              </div>
              <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-slate-500">
                <span className="inline-flex items-center gap-2"><Check aria-hidden="true" className="h-4 w-4 text-navy" /> Compare CVs with roles</span>
                <span className="inline-flex items-center gap-2"><Check aria-hidden="true" className="h-4 w-4 text-navy" /> Keep your search organized</span>
              </div>
            </div>

            <ProductPreview />
          </div>
        </section>

        <section id="features" className="border-y border-slate-100 bg-[#f8fafc] px-4 py-16 sm:px-6 sm:py-20">
          <div className="mx-auto max-w-7xl">
            <div className="mx-auto mb-10 max-w-2xl text-center sm:mb-12">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-coral">One connected workspace</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-charcoal sm:text-4xl">Everything around your next move</h2>
              <p className="mt-3 text-base leading-7 text-slate-600">From the first CV upload to the final application materials, keep the important pieces close.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
              {features.map(({ icon: Icon, title, description }) => (
                <article key={title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-900/[0.025] transition hover:-translate-y-0.5 hover:shadow-md">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#edf2f8] text-navy"><Icon aria-hidden="true" className="h-5 w-5" /></span>
                  <h3 className="mt-4 font-semibold text-charcoal">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="how-it-works" className="px-4 py-16 sm:px-6 sm:py-20">
          <div className="mx-auto max-w-7xl">
            <div className="mx-auto mb-10 max-w-2xl text-center sm:mb-12">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-navy">A simple workflow</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-charcoal sm:text-4xl">From CV to a more focused application</h2>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              <StepCard number="01" icon={FileText} title="Add your CV" description="Upload a CV or enter its text, then review the information CareerScan extracts." />
              <StepCard number="02" icon={BriefcaseBusiness} title="Choose a role" description="Add a job description so your CV can be compared with the opportunity." />
              <StepCard number="03" icon={ScanSearch} title="Review and improve" description="Explore your match, identify gaps and prepare role-focused application materials." />
            </div>
          </div>
        </section>

        <section id="benefits" className="bg-[#f8fafc] px-4 py-16 sm:px-6 sm:py-20">
          <div className="mx-auto max-w-7xl">
            <div className="mb-9 max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-coral">Why CareerScan AI</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-charcoal sm:text-4xl">More clarity, less guesswork</h2>
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              {benefits.map(({ icon: Icon, title, description }) => (
                <article key={title} className="flex gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#fff1eb] text-coral"><Icon aria-hidden="true" className="h-5 w-5" /></span>
                  <div><h3 className="font-semibold text-charcoal">{title}</h3><p className="mt-2 text-sm leading-6 text-slate-600">{description}</p></div>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-navy px-4 py-5 text-white sm:px-6 sm:py-3">
        <div className="mx-auto grid min-w-0 max-w-7xl grid-cols-1 justify-items-center gap-4 text-center sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] sm:items-center sm:justify-items-stretch sm:text-left lg:flex lg:items-center lg:justify-between">
          <Link href="/" aria-label="CareerScan AI home" className="min-w-0 sm:justify-self-start"><Logo isDark className="h-20 w-40 sm:h-30 sm:w-48" /></Link>
          <nav aria-label="Footer navigation" className="flex min-w-0 max-w-full flex-wrap justify-center gap-x-5 gap-y-2 text-sm text-white/80 sm:col-start-2 sm:row-start-1 sm:justify-self-end lg:order-2">
            <a href="#features" className="transition hover:text-white">Features</a>
            <a href="#how-it-works" className="transition hover:text-white">How it works</a>
            <Link href="/auth" className="transition hover:text-white">Sign in</Link>
          </nav>
          <p className="max-w-full break-words text-center text-xs text-white/65 sm:col-span-2 lg:order-3 lg:text-right">CareerScan AI · A clearer career workspace</p>
        </div>
      </footer>
    </div>
  );
}

function ProductPreview() {
  return (
    <div className="relative mx-auto w-full max-w-[620px] lg:ml-auto">
      <div aria-hidden="true" className="absolute -inset-5 -z-10 rounded-[2rem] bg-gradient-to-br from-[#fff0e4] via-[#f1f5fb] to-[#fff8f3] blur-xl" />
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-navy/10">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2.5"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-navy text-white"><ScanSearch aria-hidden="true" className="h-4 w-4" /></span><span className="text-sm font-semibold text-charcoal">CV match overview</span></div>
          <span className="rounded-full bg-[#fff3e8] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-[#9a5c21]">Illustrative preview</span>
        </div>
        <div className="grid gap-4 p-4 sm:grid-cols-[1fr_0.85fr] sm:p-5">
          <div className="rounded-xl bg-[#f8fafc] p-4">
            <div className="flex items-center justify-between gap-2"><div><p className="text-xs text-slate-500">Target role</p><p className="mt-1 font-semibold text-charcoal">Product Designer</p></div><span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-navy shadow-sm"><BriefcaseBusiness aria-hidden="true" className="h-4 w-4" /></span></div>
            <div className="mt-5 rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between"><div><p className="text-xs font-medium text-slate-500">Example ATS match</p><p className="mt-1 text-3xl font-bold text-charcoal">87<span className="text-base text-slate-500">%</span></p></div><div className="flex h-14 w-14 items-center justify-center rounded-full border-[5px] border-[#e9eff7] border-t-coral text-navy"><Check aria-hidden="true" className="h-5 w-5" /></div></div>
              <div className="mt-4 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full w-[87%] rounded-full bg-navy" /></div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
              <div className="rounded-lg bg-white p-3"><p className="text-slate-500">Matched skills</p><p className="mt-1 font-semibold text-charcoal">12 found</p></div>
              <div className="rounded-lg bg-white p-3"><p className="text-slate-500">Missing keywords</p><p className="mt-1 font-semibold text-charcoal">3 to review</p></div>
            </div>
          </div>
          <div className="space-y-3">
            <div className="rounded-xl border border-slate-200 p-4"><div className="flex items-center gap-2 text-sm font-semibold text-charcoal"><Check aria-hidden="true" className="h-4 w-4 text-emerald-700" /> Strong alignment</div><p className="mt-2 text-xs leading-5 text-slate-600">Relevant experience and skills can be reviewed against the role requirements.</p></div>
            <div className="rounded-xl border border-[#f2e1d4] bg-[#fff8f2] p-4"><p className="text-sm font-semibold text-charcoal">Suggestions to explore</p><ul className="mt-2 space-y-2 text-xs text-slate-600"><li className="flex gap-2"><span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-coral" />Add role-specific keywords</li><li className="flex gap-2"><span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-coral" />Highlight measurable outcomes</li></ul></div>
            <div className="flex items-center gap-2 rounded-xl bg-[#edf2f8] px-4 py-3 text-xs font-medium text-navy"><WandSparkles aria-hidden="true" className="h-4 w-4" /> Tailoring tools for your next draft</div>
          </div>
        </div>
        <p className="border-t border-slate-100 px-4 py-2.5 text-center text-[11px] text-slate-500">Example values shown for product illustration; not account data.</p>
      </div>
    </div>
  );
}

function StepCard({ number, icon: Icon, title, description }: { number: string; icon: typeof FileText; title: string; description: string }) {
  return (
    <article className="relative rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="flex items-center justify-between"><span className="text-sm font-bold tracking-widest text-coral">{number}</span><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf2f8] text-navy"><Icon aria-hidden="true" className="h-5 w-5" /></span></div>
      <h3 className="mt-5 text-lg font-semibold text-charcoal">{title}</h3>
      <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
    </article>
  );
}
