import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { Badge, ListRow, Screen, Text } from '@/components/ui';
import type { ReactNode } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Clock,
  Mail,
  Package,
  PackageSearch,
  Phone,
  RotateCcw,
  Truck,
} from '@/components/ui/icons';
import { mailHref, openLink, phoneHref } from '@/features/store/contact';
import { useTheme } from '@/theme/theme';

interface Faq {
  q: string;
  a: string;
}

function FaqItem({ faq }: { faq: Faq }) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);
  const Icon = open ? ChevronUp : ChevronDown;
  return (
    <View
      style={{
        borderBottomWidth: theme.borderWidth.hairline,
        borderBottomColor: theme.colors.border,
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={faq.q}
        onPress={() => setOpen((o) => !o)}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: theme.space[3],
          minHeight: theme.layout.minTouchTarget + theme.space[2],
        }}
      >
        <Text variant="bodyStrong" style={{ flex: 1 }}>
          {faq.q}
        </Text>
        <Icon
          size={theme.iconSize.md}
          color={theme.colors.primaryStrong}
          strokeWidth={theme.iconStroke}
        />
      </Pressable>
      {open ? (
        <Text color="textSecondary" style={{ paddingBottom: theme.space[4] }}>
          {faq.a}
        </Text>
      ) : null}
    </View>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  const theme = useTheme();
  return (
    <View
      style={{
        padding: theme.space[4],
        borderRadius: theme.radius.card,
        backgroundColor: theme.colors.surface,
      }}
    >
      <Text
        variant="subheading"
        accessibilityRole="header"
        style={{ marginBottom: theme.space[1] }}
      >
        {title}
      </Text>
      {children}
    </View>
  );
}

/** Yardım ve iletişim (spec §13): müşteri hizmetleri, kısayollar, sık sorulan sorular. */
export default function HelpScreen() {
  const theme = useTheme();
  const { t } = useTranslation();
  const phone = t('store.phone');
  const email = t('store.email');
  const faqs = t('help.faqs', { returnObjects: true }) as readonly Faq[];

  return (
    <Screen scroll edges={['left', 'right', 'bottom']}>
      <Stack.Screen options={{ title: t('help.title') }} />
      <Text color="textSecondary">{t('help.lead')}</Text>

      <Section title={t('help.contact')}>
        <ListRow
          icon={Phone}
          label={phone}
          detail={t('store.hours')}
          onPress={() => openLink(phoneHref(phone))}
        />
        <ListRow icon={Mail} label={email} onPress={() => openLink(mailHref(email))} />
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: theme.space[2],
            marginTop: theme.space[3],
          }}
        >
          <Clock
            size={theme.iconSize.sm}
            color={theme.colors.textSecondary}
            strokeWidth={theme.iconStroke}
          />
          <Text variant="caption" color="textSecondary">
            {t('store.hours')}
          </Text>
        </View>
        <View style={{ marginTop: theme.space[3], alignSelf: 'flex-start' }}>
          <Badge label={t('store.demoNotice')} tone="warning" />
        </View>
      </Section>

      <Section title={t('help.shortcuts')}>
        <ListRow icon={Package} label={t('help.myOrders')} onPress={() => router.push('/orders')} />
        <ListRow
          icon={PackageSearch}
          label={t('footer.lookup')}
          onPress={() => router.push('/orders/lookup')}
        />
        <ListRow
          icon={Truck}
          label={t('footer.shipping')}
          onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'shipping' } })}
        />
        <ListRow
          icon={RotateCcw}
          label={t('footer.returns')}
          onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: 'returns' } })}
        />
      </Section>

      <View>
        <Text variant="heading" accessibilityRole="header" style={{ marginBottom: theme.space[2] }}>
          {t('help.faq')}
        </Text>
        {faqs.map((f) => (
          <FaqItem key={f.q} faq={f} />
        ))}
      </View>
    </Screen>
  );
}
