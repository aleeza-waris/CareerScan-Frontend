
import Image from 'next/image';

export function Logo({
  className = 'h-14 w-48',
  isDark = false,
}: {
  className?: string;
  isDark?: boolean;
}) {
  return (
    <div className={`relative shrink-0 ${className}`}>
      <Image
        src={isDark ? '/dark-logo.png' : '/primary-logo.png'}
        alt="CareerScan AI"
        fill
        sizes="(max-width: 640px) 176px, 224px"
        className="object-contain"
      />
    </div>
  );
}
