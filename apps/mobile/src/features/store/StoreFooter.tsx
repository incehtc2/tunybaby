import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { BrandLogo } from '@/components/BrandLogo';
import { Badge, Text } from '@/components/ui';
import {
  Clock,
  Mail,
  Phone,
  RotateCcw,
  ShieldCheck,
  Truck,
  type LucideIcon,
} from '@/components/ui/icons';
import { useTheme } from '@/theme/theme';
import { mailHref, openLink, phoneHref } from './contact';

type LegalDoc = 'shipping' | 'returns' | 'distanceSales' | 'preInformation' | 'kvkk' | 'privacy';
const legal = (doc: LegalDoc) => router.push({ pathname: '/legal/[doc]', params: { doc } });

function Trust({ icon: Icon, label }: { icon: LucideIcon; label: string }) {
  const theme = useTheme();
  return (
    <View style={{ flex: 1, alignItems: 'center', gap: theme.space[1] }}>
      <Icon
        size={theme.iconSize.lg}
        color={theme.colors.primaryStrong}
        strokeWidth={theme.iconStroke}
      />
      <Text variant="caption" style={{ textAlign: 'center' }}>
        {label}
      </Text>
    </View>
  );
}

function FooterLink({
  label,
  onPress,
  icon: Icon,
}: {
  label: string;
  onPress: () => void;
  icon?: LucideIcon;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: theme.space[2],
        minHeight: theme.layout.minTouchTarget,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      {Icon ? (
        <Icon
          size={theme.iconSize.md}
          color={theme.colors.primaryStrong}
          strokeWidth={theme.iconStroke}
        />
      ) : null}
      <Text>{label}</Text>
    </Pressable>
  );
}

function Heading({ children }: { children: string }) {
  return (
    <Text variant="overline" color="primaryStrong" accessibilityRole="header">
      {children}
    </Text>
  );
}

/**
 * Mağaza alt bilgisi (ana sayfanın sonu): güven maddeleri, müşteri hizmetleri, yardım ve yasal bağlantılar,
 * ticaret bilgileri (spec §13). Bağlantılar en az 48 px dokunma alanına sahiptir.
 */
export function StoreFooter() {
  const theme = useTheme();
  const { t } = useTranslation();
  const phone = t('store.phone');
  const email = t('store.email');

  return (
    <View
      style={{
        marginTop: theme.space[4],
        paddingHorizontal: theme.gutter,
        paddingTop: theme.space[6],
        paddingBottom: theme.space[8],
        gap: theme.space[6],
        backgroundColor: theme.colors.surface,
        borderTopWidth: theme.borderWidth.hairline,
        borderTopColor: theme.colors.accent,
      }}
    >
      <View style={{ alignItems: 'center' }}>
        <BrandLogo />
      </View>

      <View style={{ flexDirection: 'row', gap: theme.space[2] }}>
        <Trust icon={ShieldCheck} label={t('footer.trustPayment')} />
        <Trust icon={RotateCcw} label={t('footer.trustReturns')} />
        <Trust icon={Truck} label={t('footer.trustShipping')} />
      </View>

      <View>
        <Heading>{t('footer.customerService')}</Heading>
        <FooterLink
          icon={Phone}
          label={t('footer.callUs', { phone })}
          onPress={() => openLink(phoneHref(phone))}
        />
        <FooterLink
          icon={Mail}
          label={t('footer.mailUs', { email })}
          onPress={() => openLink(mailHref(email))}
        />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.space[2] }}>
          <Clock
            size={theme.iconSize.md}
            color={theme.colors.textSecondary}
            strokeWidth={theme.iconStroke}
          />
          <Text color="textSecondary">{t('store.hours')}</Text>
        </View>
      </View>

      <View>
        <Heading>{t('footer.helpLinks')}</Heading>
        <FooterLink label={t('footer.help')} onPress={() => router.push('/help')} />
        <FooterLink label={t('footer.lookup')} onPress={() => router.push('/orders/lookup')} />
        <FooterLink label={t('footer.shipping')} onPress={() => legal('shipping')} />
        <FooterLink label={t('footer.returns')} onPress={() => legal('returns')} />
      </View>

      <View>
        <Heading>{t('footer.legalLinks')}</Heading>
        <FooterLink label={t('legal.distanceSales')} onPress={() => legal('distanceSales')} />
        <FooterLink label={t('legal.preInformation')} onPress={() => legal('preInformation')} />
        <FooterLink label={t('legal.kvkk')} onPress={() => legal('kvkk')} />
        <FooterLink label={t('legal.privacy')} onPress={() => legal('privacy')} />
      </View>

      <View style={{ gap: theme.space[1] }}>
        <Heading>{t('footer.company')}</Heading>
        <Text variant="caption" color="textSecondary">
          {t('store.companyTitle')}
        </Text>
        <Text variant="caption" color="textSecondary">
          {t('store.companyAddress')}
        </Text>
        <Text variant="caption" color="textSecondary">
          {t('store.companyTax')}
        </Text>
        <Text variant="caption" color="textSecondary">
          {t('store.companyMersis')}
        </Text>
        <View style={{ marginTop: theme.space[2], alignSelf: 'flex-start' }}>
          <Badge label={t('store.demoNotice')} tone="warning" />
        </View>
      </View>

      <Text variant="caption" color="textTertiary" style={{ textAlign: 'center' }}>
        {t('footer.copyright', { year: new Date().getFullYear() })}
      </Text>
    </View>
  );
}
