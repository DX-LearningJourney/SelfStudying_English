import { cn } from '../../lib/cn';

/** Crisp 16x16 SVG pixel-art sprites for all 6 heroes + LexiBot */
export function PixelSprite({
  characterId = 'knight',
  size = 56,
  animate = false,
  flip = false,
  className,
}: {
  characterId?: string | null;
  size?: number;
  animate?: boolean;
  flip?: boolean;
  className?: string;
}) {
  const id = characterId ?? 'knight';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className={cn(
        'pixel-sprite shrink-0',
        animate && 'animate-pixel-bob',
        flip && '-scale-x-100',
        className,
      )}
    >
      {/* Ground shadow */}
      <rect x="4" y="15" width="8" height="1" fill="rgba(0,0,0,0.35)" />

      {id === 'knight' && (
        <>
          {/* Teal plume */}
          <rect x="6" y="1" width="4" height="1" fill="#2DD4BF" />
          <rect x="5" y="2" width="6" height="1" fill="#0D9488" />
          {/* Steel helmet */}
          <rect x="4" y="3" width="8" height="5" fill="#94A3B8" />
          <rect x="5" y="3" width="6" height="1" fill="#E2E8F0" />
          {/* Visor & glowing eyes */}
          <rect x="5" y="5" width="6" height="2" fill="#0F172A" />
          <rect x="6" y="5" width="1" height="1" fill="#5EEAD4" />
          <rect x="9" y="5" width="1" height="1" fill="#5EEAD4" />
          {/* Armor torso & teal crest */}
          <rect x="4" y="8" width="8" height="4" fill="#64748B" />
          <rect x="6" y="9" width="4" height="2" fill="#14B8A6" />
          {/* Shield (left) & Sword (right) */}
          <rect x="2" y="8" width="2" height="4" fill="#1E3A8A" />
          <rect x="2" y="9" width="1" height="2" fill="#A3E635" />
          <rect x="13" y="4" width="1" height="6" fill="#E2E8F0" />
          <rect x="12" y="9" width="3" height="1" fill="#F59E0B" />
          <rect x="13" y="10" width="1" height="2" fill="#92400E" />
          {/* Boots */}
          <rect x="5" y="12" width="2" height="3" fill="#334155" />
          <rect x="9" y="12" width="2" height="3" fill="#334155" />
        </>
      )}

      {id === 'mage' && (
        <>
          {/* Pointed Wizard Hat */}
          <rect x="7" y="0" width="2" height="1" fill="#4F46E5" />
          <rect x="6" y="1" width="4" height="2" fill="#4338CA" />
          <rect x="5" y="3" width="6" height="1" fill="#FBBF24" />
          <rect x="3" y="4" width="10" height="1" fill="#312E81" />
          {/* Face */}
          <rect x="5" y="5" width="6" height="3" fill="#FDE68A" />
          <rect x="6" y="6" width="1" height="1" fill="#1E1B4B" />
          <rect x="9" y="6" width="1" height="1" fill="#1E1B4B" />
          {/* Robe */}
          <rect x="4" y="8" width="8" height="5" fill="#4338CA" />
          <rect x="7" y="8" width="2" height="5" fill="#818CF8" />
          <rect x="7" y="10" width="2" height="1" fill="#FBBF24" />
          {/* Crystal Staff */}
          <rect x="13" y="3" width="2" height="2" fill="#38BDF8" />
          <rect x="13" y="4" width="1" height="1" fill="#E0F2FE" />
          <rect x="13" y="5" width="1" height="9" fill="#92400E" />
          {/* Shoes */}
          <rect x="5" y="13" width="2" height="2" fill="#1E1B4B" />
          <rect x="9" y="13" width="2" height="2" fill="#1E1B4B" />
        </>
      )}

      {id === 'archer' && (
        <>
          {/* Hood & Feather */}
          <rect x="10" y="1" width="2" height="2" fill="#A3E635" />
          <rect x="5" y="2" width="6" height="2" fill="#047857" />
          <rect x="4" y="3" width="8" height="5" fill="#059669" />
          {/* Face */}
          <rect x="5" y="5" width="6" height="3" fill="#FED7AA" />
          <rect x="6" y="6" width="1" height="1" fill="#064E3B" />
          <rect x="9" y="6" width="1" height="1" fill="#064E3B" />
          {/* Ranger Tunic & Belt */}
          <rect x="4" y="8" width="8" height="4" fill="#10B981" />
          <rect x="4" y="10" width="8" height="1" fill="#78350F" />
          <rect x="7" y="10" width="2" height="1" fill="#FBBF24" />
          {/* Bow */}
          <rect x="13" y="4" width="1" height="8" fill="#B45309" />
          <rect x="12" y="5" width="1" height="1" fill="#D97706" />
          <rect x="12" y="10" width="1" height="1" fill="#D97706" />
          <rect x="12" y="6" width="1" height="4" fill="#E2E8F0" />
          {/* Boots */}
          <rect x="5" y="12" width="2" height="3" fill="#78350F" />
          <rect x="9" y="12" width="2" height="3" fill="#78350F" />
        </>
      )}

      {id === 'cyber' && (
        <>
          {/* Antenna */}
          <rect x="7" y="1" width="2" height="1" fill="#22D3EE" />
          <rect x="7" y="2" width="2" height="1" fill="#475569" />
          {/* Cyber Helmet */}
          <rect x="4" y="3" width="8" height="5" fill="#1E293B" />
          <rect x="5" y="3" width="6" height="1" fill="#334155" />
          {/* Neon Cyan Visor */}
          <rect x="4" y="5" width="8" height="2" fill="#06B6D4" />
          <rect x="5" y="5" width="3" height="1" fill="#CFFAFE" />
          {/* Exo-suit + Core */}
          <rect x="4" y="8" width="8" height="4" fill="#0F172A" />
          <rect x="3" y="8" width="1" height="3" fill="#334155" />
          <rect x="12" y="8" width="1" height="3" fill="#334155" />
          <rect x="7" y="9" width="2" height="2" fill="#22D3EE" />
          {/* Legs */}
          <rect x="5" y="12" width="2" height="3" fill="#334155" />
          <rect x="9" y="12" width="2" height="3" fill="#334155" />
          <rect x="5" y="14" width="2" height="1" fill="#06B6D4" />
          <rect x="9" y="14" width="2" height="1" fill="#06B6D4" />
        </>
      )}

      {id === 'alchemist' && (
        <>
          {/* Hair & Goggles */}
          <rect x="4" y="2" width="8" height="3" fill="#92400E" />
          <rect x="4" y="4" width="8" height="2" fill="#F59E0B" />
          <rect x="5" y="4" width="2" height="2" fill="#FEF3C7" />
          <rect x="9" y="4" width="2" height="2" fill="#FEF3C7" />
          {/* Face */}
          <rect x="5" y="6" width="6" height="2" fill="#FDE68A" />
          {/* Scarf & Coat */}
          <rect x="4" y="8" width="8" height="1" fill="#EF4444" />
          <rect x="4" y="9" width="8" height="4" fill="#D97706" />
          <rect x="6" y="9" width="4" height="4" fill="#FEF3C7" />
          {/* Glowing Potion Flask */}
          <rect x="13" y="7" width="1" height="1" fill="#CBD5E1" />
          <rect x="12" y="8" width="3" height="3" fill="#A3E635" />
          <rect x="13" y="8" width="1" height="1" fill="#ECFCCB" />
          {/* Boots */}
          <rect x="5" y="13" width="2" height="2" fill="#451A03" />
          <rect x="9" y="13" width="2" height="2" fill="#451A03" />
        </>
      )}

      {id === 'cat' && (
        <>
          {/* Cat Ears */}
          <rect x="4" y="2" width="2" height="2" fill="#FB923C" />
          <rect x="10" y="2" width="2" height="2" fill="#FB923C" />
          <rect x="5" y="3" width="1" height="1" fill="#FDA4AF" />
          <rect x="10" y="3" width="1" height="1" fill="#FDA4AF" />
          {/* Cat Head */}
          <rect x="4" y="4" width="8" height="4" fill="#FDBA74" />
          <rect x="6" y="4" width="4" height="1" fill="#EA580C" />
          {/* Scholar Glasses + Cute Eyes */}
          <rect x="4" y="5" width="3" height="2" fill="#0F172A" />
          <rect x="9" y="5" width="3" height="2" fill="#0F172A" />
          <rect x="7" y="5" width="2" height="1" fill="#0F172A" />
          <rect x="5" y="5" width="1" height="1" fill="#FFFFFF" />
          <rect x="10" y="5" width="1" height="1" fill="#FFFFFF" />
          <rect x="7" y="7" width="2" height="1" fill="#FB7185" />
          {/* Body + Little Book */}
          <rect x="4" y="8" width="8" height="4" fill="#FB923C" />
          <rect x="6" y="9" width="4" height="3" fill="#FFF7ED" />
          <rect x="12" y="9" width="3" height="3" fill="#0D9488" />
          <rect x="13" y="9" width="1" height="3" fill="#CCFBF1" />
          {/* Paws */}
          <rect x="5" y="12" width="2" height="3" fill="#FFF7ED" />
          <rect x="9" y="12" width="2" height="3" fill="#FFF7ED" />
        </>
      )}

      {id === 'lexibot' && (
        <>
          {/* Bot Antenna */}
          <rect x="7" y="1" width="2" height="1" fill="#F43F5E" />
          <rect x="7" y="2" width="2" height="1" fill="#64748B" />
          {/* Bot Head */}
          <rect x="3" y="3" width="10" height="5" fill="#475569" />
          <rect x="4" y="4" width="8" height="3" fill="#0F172A" />
          <rect x="5" y="5" width="2" height="1" fill="#A3E635" />
          <rect x="9" y="5" width="2" height="1" fill="#A3E635" />
          {/* Bot Body */}
          <rect x="4" y="8" width="8" height="4" fill="#334155" />
          <rect x="6" y="9" width="4" height="2" fill="#F59E0B" />
          <rect x="2" y="8" width="2" height="3" fill="#64748B" />
          <rect x="12" y="8" width="2" height="3" fill="#64748B" />
          {/* Treads */}
          <rect x="4" y="12" width="3" height="3" fill="#1E293B" />
          <rect x="9" y="12" width="3" height="3" fill="#1E293B" />
        </>
      )}
    </svg>
  );
}
