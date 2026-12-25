const PASSWORD_SALT = 'acacia-world-group-v1';

export async function hashPassword(plain: string): Promise<string> {
  const input = `${PASSWORD_SALT}:${plain}`;
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    const encoder = new TextEncoder();
    const data = encoder.encode(input);
    const hashBuffer = await window.crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  // Deterministic non-crypto fallback only if Web Crypto is unavailable
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fallback-${(h >>> 0).toString(16)}`;
}

export function sanitizeUrl(url?: string): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('mailto:') ||
    trimmed.startsWith('tel:') ||
    trimmed.startsWith('/src/') ||
    trimmed.startsWith('data:image/')
  ) {
    return trimmed;
  }
  return '';
}

export function formatWhatsAppLink(phone: string, prefillText: string): string | null {
  const digits = phone.replace(/[^\d]/g, '');
  if (digits.length < 8) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(prefillText)}`;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function exportToCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escapeCell = (val: string | number) => {
    const str = String(val ?? '').replace(/\r?\n/g, ' ');
    if (/[",;]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [
    headers.map(escapeCell).join(';'),
    ...rows.map((row) => row.map(escapeCell).join(';')),
  ].join('\n');
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function compressImageToDataUrl(file: File, maxDimension = 1280, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Impossible de lire le fichier image.'));
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) {
        reject(new Error('Fichier image vide.'));
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error('Format image non pris en charge.'));
      img.onload = () => {
        const encode = (targetMax: number, q: number): string => {
          let { width, height } = img;
          if (width > targetMax || height > targetMax) {
            if (width >= height) {
              height = Math.round((height * targetMax) / width);
              width = targetMax;
            } else {
              width = Math.round((width * targetMax) / height);
              height = targetMax;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, width);
          canvas.height = Math.max(1, height);
          const ctx = canvas.getContext('2d');
          if (!ctx) return result;
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

          // Keep PNG only for small logos that may require lossless transparency
          if (file.type === 'image/png' && targetMax <= 480) {
            const png = canvas.toDataURL('image/png');
            if (png.length <= 280_000) return png;
          }

          // Prefer WebP (supports transparency + high compression on modern mobile & desktop browsers)
          const webp = canvas.toDataURL('image/webp', q);
          if (webp.startsWith('data:image/webp')) {
            return webp;
          }

          // Fallback to JPEG for browsers without WebP canvas encoding
          return canvas.toDataURL('image/jpeg', q);
        };

        let encoded = encode(maxDimension, quality);
        // Ensure uploaded images stay compact and fit Firestore document limits directly
        if (encoded.length > 360_000 && maxDimension > 640) {
          encoded = encode(Math.min(maxDimension, 1080), Math.min(quality, 0.72));
        }
        if (encoded.length > 360_000 && maxDimension > 480) {
          encoded = encode(Math.min(maxDimension, 860), 0.62);
        }
        resolve(encoded);
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

export const INITIAL_ADMIN_EMAIL = 'acaciasworld627@gmail.com';
