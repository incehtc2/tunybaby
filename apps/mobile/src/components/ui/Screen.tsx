import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { useTheme } from '@/theme/theme';
import { OfflineBanner } from './OfflineBanner';

export interface ScreenProps {
  children: ReactNode;
  scroll?: boolean;
  /** Form ekranlarında klavye içeriği kapatmasın. */
  keyboard?: boolean;
  edges?: Edge[];
  /** Kenar boşluğu uygulansın mı (tam genişlik galeri gibi durumlarda kapatılır). */
  padded?: boolean;
  surface?: 'background' | 'surface';
}

/** Ekran kabı: güvenli alan, kenar boşluğu (16/20), çevrimdışı şeridi, isteğe bağlı kaydırma. */
export function Screen({
  children,
  scroll = false,
  keyboard = false,
  edges = ['top', 'left', 'right'],
  padded = true,
  surface = 'background',
}: ScreenProps) {
  const theme = useTheme();
  const padding = padded ? { paddingHorizontal: theme.gutter } : null;
  const content = scroll ? (
    <ScrollView
      contentContainerStyle={[
        styles.grow,
        padding,
        { paddingVertical: theme.space[6], gap: theme.space[6] },
      ]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.fill, padding]}>{children}</View>
  );

  return (
    <SafeAreaView edges={edges} style={[styles.fill, { backgroundColor: theme.colors[surface] }]}>
      <OfflineBanner />
      {keyboard ? (
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.fill}
        >
          {content}
        </KeyboardAvoidingView>
      ) : (
        content
      )}
    </SafeAreaView>
  );
}

/**
 * fill: kap ekran yüksekliğiyle sınırlı (flex: 1). Yalnızca flexGrow verilirse web'de kap içerik kadar
 * büyür, içteki kaydırma alanı ekranla sınırlanmaz ve sayfa kaymaz.
 * grow: kaydırılan içerik kısa olsa da en az ekran boyu olsun.
 */
const styles = StyleSheet.create({ fill: { flex: 1 }, grow: { flexGrow: 1 } });
