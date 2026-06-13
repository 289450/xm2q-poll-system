// Simple browser fingerprint generator
// Uses a combination of browser properties to create a unique identifier

async function generateFingerprint(): Promise<string> {
  const components: string[] = [];

  // Screen info
  components.push(`${screen.width}x${screen.height}`);
  components.push(`${screen.colorDepth}`);

  // Timezone
  components.push(Intl.DateTimeFormat().resolvedOptions().timeZone || "");

  // Language
  components.push(navigator.language);

  // Platform
  components.push(navigator.platform || "");

  // Hardware concurrency
  components.push(`${navigator.hardwareConcurrency || 0}`);

  // Device memory
  components.push(`${(navigator as unknown as Record<string, unknown>).deviceMemory || 0}`);

  // Canvas fingerprint
  try {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.textBaseline = "top";
      ctx.font = "14px Arial";
      ctx.fillText("fingerprint-test", 2, 2);
      components.push(canvas.toDataURL().slice(-50));
    }
  } catch {
    components.push("no-canvas");
  }

  // Create hash from all components
  const raw = components.join("|");
  let hash = 0;
  for (let i = 0; i < raw.length; i++) {
    const chr = raw.charCodeAt(i);
    hash = (hash << 5) - hash + chr;
    hash |= 0;
  }
  return `fp_${Math.abs(hash).toString(36)}_${Date.now().toString(36)}`;
}

let cachedFingerprint: string | null = null;

export async function getFingerprint(): Promise<string> {
  if (cachedFingerprint) return cachedFingerprint;

  // Check cookie first
  const cookieMatch = document.cookie.match(/voter_fp=([^;]+)/);
  if (cookieMatch) {
    cachedFingerprint = cookieMatch[1];
    return cachedFingerprint;
  }

  // Generate new fingerprint
  const fp = await generateFingerprint();

  // Store in cookie (30 days)
  const expires = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toUTCString();
  document.cookie = `voter_fp=${fp}; expires=${expires}; path=/; SameSite=Lax`;

  cachedFingerprint = fp;
  return fp;
}
