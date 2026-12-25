import { useEffect, useState } from 'react';
import { Film } from 'lucide-react';
import { VideoItem } from '../types/acacia';
import { getVideoBlob, parseExternalVideoUrl } from '../utils/videoStore';
import { sanitizeUrl } from '../utils/security';

interface VideoPlayerProps {
  video: Pick<VideoItem, 'title' | 'sourceType' | 'url' | 'posterUrl'>;
  autoPlay?: boolean;
  className?: string;
}

export function VideoPlayer({ video, autoPlay = false, className = '' }: VideoPlayerProps) {
  const [blobUrl, setBlobUrl] = useState<string>('');
  const [loadingBlob, setLoadingBlob] = useState<boolean>(video.sourceType === 'upload');
  const [blobError, setBlobError] = useState<string>('');

  useEffect(() => {
    let active = true;
    let createdUrl = '';

    if (video.sourceType !== 'upload' || !video.url.startsWith('idb:')) {
      setLoadingBlob(false);
      setBlobUrl('');
      setBlobError('');
      return;
    }

    setLoadingBlob(true);
    setBlobError('');

    getVideoBlob(video.url)
      .then((blob) => {
        if (!active) return;
        if (!blob) {
          setBlobError(
            'Fichier vidéo introuvable sur cet appareil. Réimportez-le depuis l’espace administrateur.',
          );
          setLoadingBlob(false);
          return;
        }
        createdUrl = URL.createObjectURL(blob);
        setBlobUrl(createdUrl);
        setLoadingBlob(false);
      })
      .catch(() => {
        if (!active) return;
        setBlobError('Impossible de charger la vidéo locale.');
        setLoadingBlob(false);
      });

    return () => {
      active = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [video.sourceType, video.url]);

  const poster = sanitizeUrl(video.posterUrl);

  if (video.sourceType === 'youtube' || video.sourceType === 'vimeo') {
    const parsed = parseExternalVideoUrl(video.url);
    const embedSrc = parsed ? parsed.embedUrl : sanitizeUrl(video.url);
    if (!embedSrc) {
      return (
        <div className={`flex flex-col items-center justify-center bg-navy-950 text-slate-300 p-6 text-center ${className}`}>
          <Film className="w-8 h-8 text-slate-500 mb-2" />
          <p className="text-xs">Lien vidéo invalide.</p>
        </div>
      );
    }
    const finalSrc =
      autoPlay && !embedSrc.includes('autoplay=')
        ? `${embedSrc}${embedSrc.includes('?') ? '&' : '?'}autoplay=1`
        : embedSrc;

    return (
      <iframe
        src={finalSrc}
        title={video.title}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
        className={`w-full h-full border-0 bg-black ${className}`}
      />
    );
  }

  if (video.sourceType === 'upload') {
    if (loadingBlob) {
      return (
        <div className={`flex items-center justify-center bg-navy-950 text-slate-300 text-sm ${className}`}>
          Chargement de la vidéo...
        </div>
      );
    }
    if (blobError || !blobUrl) {
      return (
        <div className={`flex flex-col items-center justify-center bg-navy-950 text-slate-300 p-6 text-center ${className}`}>
          <Film className="w-8 h-8 text-slate-500 mb-2" />
          <p className="text-xs max-w-sm leading-relaxed">
            {blobError || 'Vidéo locale indisponible.'}
          </p>
        </div>
      );
    }
    return (
      <video
        src={blobUrl}
        poster={poster || undefined}
        controls
        playsInline
        autoPlay={autoPlay}
        preload="metadata"
        className={`w-full h-full object-contain bg-black ${className}`}
      />
    );
  }

  // Direct external video URL (.mp4, .webm, .mov...)
  const safeDirectUrl = sanitizeUrl(video.url);
  if (!safeDirectUrl) {
    return (
      <div className={`flex flex-col items-center justify-center bg-navy-950 text-slate-300 p-6 text-center ${className}`}>
        <Film className="w-8 h-8 text-slate-500 mb-2" />
        <p className="text-xs">Adresse vidéo invalide.</p>
      </div>
    );
  }

  return (
    <video
      src={safeDirectUrl}
      poster={poster || undefined}
      controls
      playsInline
      autoPlay={autoPlay}
      preload="metadata"
      className={`w-full h-full object-contain bg-black ${className}`}
    />
  );
}
