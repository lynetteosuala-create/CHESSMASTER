import { AlertCircle, ExternalLink, Globe, Loader2, Share2 } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import type { LinkPreviewData } from '../types/chess';
import { apiFetch } from '../utils/api';

const URL_REGEX = /https?:\/\/[^\s<>"']+/i;

export function extractFirstUrl(text: string): string | null {
  const match = text.match(URL_REGEX);
  return match ? match[0].replace(/[),.;!?]+$/, '') : null;
}

interface InlineLinkPreviewCardProps {
  url: string;
  compact?: boolean;
  showSocialShare?: boolean;
}

export const InlineLinkPreviewCard: React.FC<InlineLinkPreviewCardProps> = ({
  url,
  compact = false,
  showSocialShare = false,
}) => {
  const [loading, setLoading] = useState(true);
  const [preview, setPreview] = useState<LinkPreviewData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [thumbFailed, setThumbFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    setThumbFailed(false);

    const timer = window.setTimeout(() => {
      apiFetch<{ preview: LinkPreviewData }>('/api/link-preview', {
        method: 'POST',
        body: JSON.stringify({ url }),
      })
        .then((res) => {
          if (!cancelled) {
            setPreview(res.preview);
            setLoading(false);
          }
        })
        .catch((err) => {
          if (!cancelled) {
            setPreview(null);
            setError(err instanceof Error ? err.message : 'Unable to preview URL.');
            setLoading(false);
          }
        });
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [url]);

  if (loading) {
    return (
      <div className="rounded-xl border border-purple-300/20 bg-[#090717]/80 px-3 py-2 flex items-center gap-2 text-xs text-slate-300">
        <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-300 shrink-0" />
        <span className="truncate">Loading link preview for {url}...</span>
      </div>
    );
  }

  if (error || !preview) {
    return (
      <div className="rounded-xl border border-rose-400/25 bg-rose-500/10 px-3 py-2 flex items-start gap-2 text-xs text-rose-200">
        <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-rose-300" />
        <div className="min-w-0">
          <p className="font-medium">{error || 'Preview unavailable for this link.'}</p>
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-amber-300 hover:underline break-all inline-flex items-center gap-1 mt-0.5"
          >
            {url}
            <ExternalLink className="w-3 h-3 shrink-0" />
          </a>
        </div>
      </div>
    );
  }

  const shareUrls = {
    whatsapp: `https://wa.me/?text=${encodeURIComponent(`${preview.title} — ${preview.finalUrl}`)}`,
    telegram: `https://t.me/share/url?url=${encodeURIComponent(preview.finalUrl)}&text=${encodeURIComponent(preview.title)}`,
    facebook: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(preview.finalUrl)}`,
  };

  return (
    <div className="rounded-xl border border-purple-300/25 bg-[#0b081e]/95 overflow-hidden">
      <div className={`flex ${compact ? 'flex-row items-stretch' : 'flex-col sm:flex-row items-stretch'}`}>
        {preview.image && !thumbFailed ? (
          <img
            src={preview.image}
            alt={preview.title}
            referrerPolicy="no-referrer"
            onError={() => setThumbFailed(true)}
            className={compact ? 'w-24 h-24 object-cover shrink-0' : 'w-full sm:w-36 h-32 sm:h-auto object-cover shrink-0'}
          />
        ) : (
          <div
            className={`flex items-center justify-center bg-[#150f33] text-amber-300/70 shrink-0 ${
              compact ? 'w-20 h-20' : 'w-full sm:w-28 h-24 sm:h-auto'
            }`}
          >
            <Globe className="w-6 h-6" />
          </div>
        )}

        <div className="p-3 min-w-0 flex-1 space-y-1">
          <div className="flex items-center gap-1.5 text-[11px] text-amber-300">
            {preview.favicon && (
              <img
                src={preview.favicon}
                alt=""
                className="w-3.5 h-3.5 rounded-sm shrink-0"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = 'none';
                }}
              />
            )}
            <span className="truncate font-medium">{preview.siteName || preview.domain}</span>
          </div>

          <p className="text-xs sm:text-sm font-semibold text-white leading-snug line-clamp-2">
            {preview.title}
          </p>

          {preview.description && (
            <p className="text-[11px] sm:text-xs text-slate-300 line-clamp-2 leading-relaxed">
              {preview.description}
            </p>
          )}

          <a
            href={preview.finalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[11px] font-mono-tabular text-amber-200 hover:text-amber-300 hover:underline inline-flex items-center gap-1 break-all pt-0.5"
          >
            {preview.finalUrl}
            <ExternalLink className="w-3 h-3 shrink-0" />
          </a>

          {showSocialShare && (
            <div className="pt-1.5 flex flex-wrap items-center gap-2 text-[11px]">
              <span className="text-slate-400 inline-flex items-center gap-1">
                <Share2 className="w-3 h-3 text-amber-300" />
                Share:
              </span>
              <a
                href={shareUrls.whatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-400/30 text-emerald-200 hover:bg-emerald-500/25"
              >
                WhatsApp
              </a>
              <a
                href={shareUrls.telegram}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2 py-0.5 rounded bg-sky-500/15 border border-sky-400/30 text-sky-200 hover:bg-sky-500/25"
              >
                Telegram
              </a>
              <a
                href={shareUrls.facebook}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2 py-0.5 rounded bg-indigo-500/15 border border-indigo-400/30 text-indigo-200 hover:bg-indigo-500/25"
              >
                Facebook
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
