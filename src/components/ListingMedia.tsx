import { useState } from 'react';
import { Award, MapPin, ShieldCheck } from 'lucide-react';
import { resolveAssetUrl } from '../utils/assetUrl';

interface ListingMediaProps {
  src?: string;
  alt: string;
  sport: string;
  title: string;
  className?: string;
}

export function ListingMedia({ src, alt, sport, title, className = 'h-48 w-full' }: ListingMediaProps) {
  const [failed, setFailed] = useState(false);
  const resolvedSrc = resolveAssetUrl(src);

  if (resolvedSrc && !failed) {
    return (
      <div className={`relative overflow-hidden bg-[#0B162C] ${className}`}>
        <img
          src={resolvedSrc}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br from-[#0B162C] via-[#132240] to-[#0B162C] flex flex-col items-center justify-center p-4 text-center ${className}`}
    >
      {sport === 'Athletics' ? (
        <Award className="w-8 h-8 text-[#00E676] mb-2" />
      ) : sport === 'Football' ? (
        <ShieldCheck className="w-8 h-8 text-[#00E676] mb-2" />
      ) : (
        <MapPin className="w-8 h-8 text-[#00E676] mb-2" />
      )}
      <p className="text-xs font-medium text-slate-300 line-clamp-2 max-w-[220px]">{title}</p>
    </div>
  );
}
