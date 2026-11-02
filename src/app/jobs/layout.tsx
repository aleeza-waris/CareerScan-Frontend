import { AuthenticatedLayout } from '@/components/layout/AuthenticatedLayout';

export default function JobsLayout({ children }: { children: React.ReactNode }) {
  return <AuthenticatedLayout>{children}</AuthenticatedLayout>;
}
