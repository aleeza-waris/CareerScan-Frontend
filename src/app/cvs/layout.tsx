import { AuthenticatedLayout } from '@/components/layout/AuthenticatedLayout';

export default function CvsLayout({ children }: { children: React.ReactNode }) {
  return <AuthenticatedLayout>{children}</AuthenticatedLayout>;
}
