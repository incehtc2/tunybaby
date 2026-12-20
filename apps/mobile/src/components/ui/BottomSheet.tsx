import { X } from '@/components/ui/icons';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useReducedMotion } from '@/theme/motion';
import { useTheme } from '@/theme/theme';
import { IconButton } from './IconButton';
import { Text } from './Text';

export interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  /** Sabit alt alan (ör. "Uygula (48 ürün)"). */
  footer?: ReactNode;
  /** İçerik kaydırılabilir mi. Uzun listelerde açık. */
  scroll?: boolean;
}

/**
 * Alt sayfa (spec §6.5). Filtre, sıralama ve beden tablosu için.
 * Erişilebilirlik: modal içerik dışını ekran okuyucudan gizler; kapatma düğmesi etiketli,
 * Android geri tuşu kapatır, arka plana dokunmak kapatır.
 */
export function BottomSheet({
  visible,
  onClose,
  title,
  children,
  footer,
  scroll = true,
}: BottomSheetProps) {
  const theme = useTheme();
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const Body = scroll ? ScrollView : View;

  return (
    <Modal
      visible={visible}
      transparent
      animationType={reduced ? 'fade' : 'slide'}
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.root}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('common.close')}
          onPress={onClose}
          style={[StyleSheet.absoluteFill, { backgroundColor: theme.colors.overlay }]}
        />
        <View
          accessibilityViewIsModal
          style={{
            maxHeight: '88%',
            backgroundColor: theme.colors.background,
            borderTopLeftRadius: theme.radius.sheet,
            borderTopRightRadius: theme.radius.sheet,
            paddingBottom: footer ? 0 : insets.bottom,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingLeft: theme.gutter,
              paddingRight: theme.space[2],
              paddingTop: theme.space[2],
              borderBottomWidth: theme.borderWidth.hairline,
              borderBottomColor: theme.colors.border,
            }}
          >
            <Text variant="subheading" style={styles.flex}>
              {title}
            </Text>
            <IconButton icon={X} label={t('common.close')} onPress={onClose} />
          </View>
          <Body
            {...(scroll
              ? { contentContainerStyle: { padding: theme.gutter, gap: theme.space[6] } }
              : { style: { padding: theme.gutter, gap: theme.space[6] } })}
          >
            {children}
          </Body>
          {footer ? (
            <View
              style={{
                paddingHorizontal: theme.gutter,
                paddingTop: theme.space[3],
                paddingBottom: insets.bottom + theme.space[3],
                borderTopWidth: theme.borderWidth.hairline,
                borderTopColor: theme.colors.border,
                backgroundColor: theme.colors.background,
              }}
            >
              {footer}
            </View>
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, justifyContent: 'flex-end' },
  flex: { flex: 1 },
});
