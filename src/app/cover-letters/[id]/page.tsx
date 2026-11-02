'use client';

import { useParams } from 'next/navigation';
import { CoverLetterDetailClient } from '../components/CoverLetterDetailClient';

export default function CoverLetterDetailPage() {
  const params = useParams<{ id: string }>();
  return <CoverLetterDetailClient id={params.id} />;
}
