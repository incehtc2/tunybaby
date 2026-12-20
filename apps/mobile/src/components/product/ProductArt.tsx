import { relativeLuminance } from '@tuny/tokens';
import { memo } from 'react';
import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import type { ArtKind } from '@/features/catalog/types';
import { useTheme } from '@/theme/theme';

/**
 * Sade ürün çizimi (spec §1.2: gerçek çocuk fotoğrafı yok; "sade ürün çizimleri" tercih edilir).
 * Görsel yüklenmemiş demo ürünlerde fotoğraf yerine kullanılır. Renk veriden gelir (ürünün rengi);
 * çizgi rengi dolgunun parlaklığına göre otomatik koyulaşır veya açılır.
 */

type Shape = { d: string[]; details?: string[]; circles?: [number, number, number][] };

// viewBox 0 0 120 160 — 3:4 oran
const SHAPES: Record<ArtKind, Shape> = {
  body: {
    d: [
      'M40 30 L52 24 Q60 32 68 24 L80 30 L100 46 L92 60 L82 54 L82 112 Q82 128 70 134 L64 140 L56 140 L50 134 Q38 128 38 112 L38 54 L28 60 L20 46 Z',
    ],
    circles: [
      [54, 136, 1.8],
      [60, 137, 1.8],
      [66, 136, 1.8],
    ],
  },
  tulum: {
    d: [
      'M40 28 L52 22 Q60 30 68 22 L80 28 L100 46 L92 60 L82 54 L84 136 L66 140 L62 104 L58 104 L54 140 L36 136 L38 54 L28 60 L20 46 Z',
    ],
    details: ['M60 32 L60 102'],
  },
  sweatshirt: {
    d: [
      'M38 34 L50 26 Q60 34 70 26 L82 34 L104 54 L96 70 L84 62 L84 130 L36 130 L36 62 L24 70 L16 54 Z',
    ],
    details: ['M36 120 L84 120', 'M50 26 Q60 40 70 26'],
  },
  't-shirt': {
    d: [
      'M36 38 L50 28 Q60 36 70 28 L84 38 L102 52 L94 66 L84 60 L84 130 L36 130 L36 60 L26 66 L18 52 Z',
    ],
  },
  pantolon: {
    d: ['M38 30 L82 30 L88 136 L66 136 L60 70 L54 136 L32 136 Z'],
    details: ['M38 40 L82 40'],
  },
  elbise: {
    d: [
      'M46 26 L54 22 Q60 28 66 22 L74 26 L80 48 L72 54 L74 68 L98 136 L22 136 L46 68 L48 54 L40 48 Z',
    ],
    details: ['M48 68 L72 68'],
  },
  mont: {
    d: [
      'M38 30 L50 22 Q60 30 70 22 L82 30 L104 52 L96 68 L84 60 L84 134 L36 134 L36 60 L24 68 L16 52 Z',
    ],
    details: ['M60 30 L60 134', 'M36 58 L84 58', 'M36 82 L84 82', 'M36 106 L84 106'],
  },
  pijama: {
    d: [
      'M36 24 L50 18 Q60 24 70 18 L84 24 L100 38 L94 50 L84 44 L84 82 L36 82 L36 44 L26 50 L20 38 Z',
      'M40 88 L80 88 L84 142 L66 142 L60 106 L54 142 L36 142 Z',
    ],
  },
  sapka: {
    d: ['M30 108 Q30 48 60 48 Q90 48 90 108 Z', 'M26 104 L94 104 L94 124 L26 124 Z'],
    circles: [[60, 42, 10]],
  },
  corap: {
    d: [
      'M30 30 L48 30 L48 92 Q48 100 56 104 L72 112 Q80 118 76 126 Q72 132 64 130 L38 122 Q28 118 28 106 Z',
      'M64 40 L82 40 L82 98 Q82 106 90 110 L100 116 Q106 122 102 130 Q98 136 90 134 L72 128',
    ],
    details: ['M30 42 L48 42', 'M64 52 L82 52'],
  },
  bandana: {
    d: ['M18 50 L102 50 L60 128 Z'],
    circles: [
      [26, 54, 3],
      [94, 54, 3],
    ],
  },
  battaniye: {
    d: ['M26 40 L94 40 L94 124 L26 124 Z'],
    details: ['M26 104 L94 104', 'M26 52 L94 52'],
  },
  set: {
    d: ['M28 70 L92 70 L92 134 L28 134 Z', 'M24 56 L96 56 L96 72 L24 72 Z'],
    details: [
      'M60 56 L60 134',
      'M60 56 Q44 36 40 50 Q42 58 60 56',
      'M60 56 Q76 36 80 50 Q78 58 60 56',
    ],
  },
};

function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v: number) =>
    Math.max(0, Math.min(255, Math.round(v + (amount > 0 ? (255 - v) * amount : v * amount))));
  const r = ch((n >> 16) & 255);
  const g = ch((n >> 8) & 255);
  const b = ch(n & 255);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
}

function isHex(v: string): boolean {
  return /^#[0-9a-fA-F]{6}$/.test(v);
}

export interface ProductArtProps {
  kind: ArtKind;
  /** Ürün renginin hex değeri (veri). */
  color: string;
}

export const ProductArt = memo(function ProductArt({ kind, color }: ProductArtProps) {
  const theme = useTheme();
  const fill = isHex(color) ? color : theme.colors.primarySubtle;
  const dark = isHex(fill) && relativeLuminance(fill) < 0.25;
  const stroke = isHex(fill) ? shade(fill, dark ? 0.45 : -0.32) : theme.colors.borderStrong;
  const shape = SHAPES[kind];

  return (
    <View
      importantForAccessibility="no-hide-descendants"
      style={{
        flex: 1,
        backgroundColor: theme.colors.imageBackdrop,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Svg viewBox="0 0 120 160" width="78%" height="78%">
        {shape.d.map((d, i) => (
          <Path key={i} d={d} fill={fill} stroke={stroke} strokeWidth={2} strokeLinejoin="round" />
        ))}
        {shape.details?.map((d, i) => (
          <Path
            key={`d${i}`}
            d={d}
            fill="none"
            stroke={stroke}
            strokeWidth={1.6}
            strokeLinecap="round"
          />
        ))}
        {shape.circles?.map(([cx, cy, r], i) => (
          <Circle key={`c${i}`} cx={cx} cy={cy} r={r} fill={stroke} />
        ))}
      </Svg>
    </View>
  );
});
