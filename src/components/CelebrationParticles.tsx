import { useMemo } from 'react';
import type { CSSProperties } from 'react';

interface CelebrationParticlesProps {
  /** Incrementing key triggers a fresh burst */
  burstKey: number;
  count?: number;
}

const COLORS = ['#F59E0B', '#2563EB', '#059669', '#F43F5E', '#0D9488', '#FBBF24'];

export function CelebrationParticles({ burstKey, count = 28 }: CelebrationParticlesProps) {
  const particles = useMemo(() => {
    if (burstKey <= 0) return [];
    return Array.from({ length: count }, (_, idx) => {
      const angle = (idx / count) * Math.PI * 2 + (idx % 3) * 0.17;
      const dist = 85 + ((idx * 37) % 145);
      const tx = Math.round(Math.cos(angle) * dist);
      const ty = Math.round(Math.sin(angle) * dist - 35);
      const rot = ((idx % 2 === 0 ? 1 : -1) * (120 + ((idx * 53) % 240)));
      const dur = 950 + ((idx * 71) % 550);
      const shape = idx % 3; // 0 = star, 1 = circle, 2 = diamond
      return {
        id: `${burstKey}-${idx}`,
        color: COLORS[idx % COLORS.length],
        size: 10 + (idx % 4) * 3,
        shape,
        style: {
          '--tx': `${tx}px`,
          '--ty': `${ty}px`,
          '--rot': `${rot}deg`,
          '--dur': `${dur}ms`,
        } as CSSProperties,
      };
    });
  }, [burstKey, count]);

  if (burstKey <= 0) return null;

  return (
    <div
      key={burstKey}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center overflow-hidden"
    >
      <div className="relative w-0 h-0">
        {particles.map((p) => (
          <span
            key={p.id}
            style={p.style}
            className="animate-particle absolute left-0 top-0 block will-change-transform"
          >
            {p.shape === 0 ? (
              <svg width={p.size + 4} height={p.size + 4} viewBox="0 0 24 24" fill={p.color}>
                <path d="M12 2l2.9 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l7.1-1.01L12 2z" />
              </svg>
            ) : p.shape === 1 ? (
              <span
                style={{ width: p.size, height: p.size, backgroundColor: p.color }}
                className="block rounded-full"
              />
            ) : (
              <span
                style={{ width: p.size, height: p.size, backgroundColor: p.color }}
                className="block rounded-sm rotate-45"
              />
            )}
          </span>
        ))}
      </div>
    </div>
  );
}
