import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { useUserId } from '@/features/auth/session';
import { supabase } from '@/lib/supabase';

/**
 * Bildirimler (spec §10). Uygulama içi bildirim merkezi `notifications` tablosundan okunur
 * (RLS: yalnızca sahibi; yalnızca read_at güncellenebilir).
 */

export interface AppNotification {
  id: string;
  type: string;
  title: string;
  body: string;
  orderId: string | null;
  readAt: string | null;
  createdAt: string;
}

const key = (uid: string | null) => ['notifications', uid] as const;

export async function fetchNotifications(): Promise<AppNotification[]> {
  const { data, error } = await supabase
    .from('notifications')
    .select('id,type,title,body,payload,read_at,created_at')
    .order('created_at', { ascending: false })
    .limit(50);
  if (error) throw new Error('notifications_failed', { cause: error });
  return data.map((n) => {
    const payload = (n.payload ?? {}) as { order_id?: string };
    return {
      id: n.id,
      type: n.type,
      title: n.title,
      body: n.body,
      orderId: payload.order_id ?? null,
      readAt: n.read_at,
      createdAt: n.created_at,
    };
  });
}

export function useNotifications() {
  const uid = useUserId();
  return useQuery({
    queryKey: key(uid),
    queryFn: fetchNotifications,
    enabled: !!uid,
    refetchInterval: 60_000,
  });
}

export function useUnreadCount(): number {
  const { data } = useNotifications();
  return (data ?? []).filter((n) => !n.readAt).length;
}

export function useMarkRead() {
  const uid = useUserId();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (ids: string[] | 'all') => {
      const now = new Date().toISOString();
      const q = supabase.from('notifications').update({ read_at: now }).is('read_at', null);
      const { error } = ids === 'all' ? await q : await q.in('id', ids);
      if (error) throw error;
    },
    onSettled: () => qc.invalidateQueries({ queryKey: key(uid) }),
  });
}

// ---------------------------------------------------------------------------
// Push izni ve token kaydı
// Spec §10: izin, değer önerisi anında değil, ilk siparişten sonra açıklayıcı ekranla istenir.
// ---------------------------------------------------------------------------

export async function notificationPermissionStatus(): Promise<
  'granted' | 'denied' | 'undetermined'
> {
  const s = await Notifications.getPermissionsAsync();
  return s.status;
}

/**
 * İzin ister; verilirse Expo push token'ını `push_tokens` tablosuna kaydeder.
 * TODO(spec): Token almak için EAS projectId gerekli (kullanıcının Expo hesabı, §1.2). Yoksa yalnızca
 * izin alınır; sunucudan push gönderimi (Edge Function + Expo Push API) sonraki adımda.
 */
export async function requestPushPermission(userId: string | null): Promise<boolean> {
  const { status } = await Notifications.requestPermissionsAsync();
  if (status !== 'granted') return false;
  const projectId =
    (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)?.eas?.projectId ??
    Constants.easConfig?.projectId;
  if (!userId || !projectId || Platform.OS === 'web') return true;
  try {
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
    await supabase.from('push_tokens').upsert({
      token,
      user_id: userId,
      platform: Platform.OS === 'ios' ? 'ios' : 'android',
      updated_at: new Date().toISOString(),
    });
  } catch {
    // Token alınamazsa (emülatör, ağ) izin yine de verilmiş sayılır.
  }
  return true;
}

// ---------------------------------------------------------------------------
// Kampanya bildirimi tercihi (spec §5.11: anlık kaydedilir; §9: varsayılan kapalı).
// set_consent('marketing') hem profili hem değişmez rıza geçmişini günceller.
// ---------------------------------------------------------------------------
export function useCampaignPreference() {
  const uid = useUserId();
  const qc = useQueryClient();
  const q = useQuery({
    queryKey: ['profile', 'campaign', uid],
    enabled: !!uid,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('notify_campaigns')
        .maybeSingle();
      if (error) throw error;
      return data?.notify_campaigns ?? false;
    },
  });
  const m = useMutation({
    mutationFn: async (enabled: boolean) => {
      const { error } = await supabase.rpc('set_consent', {
        p_consent: 'marketing',
        p_granted: enabled,
      });
      if (error) throw error;
    },
    onMutate: (enabled) => qc.setQueryData(['profile', 'campaign', uid], enabled),
    onSettled: () => qc.invalidateQueries({ queryKey: ['profile', 'campaign', uid] }),
  });
  return {
    enabled: q.data ?? false,
    isPending: q.isPending || m.isPending,
    setEnabled: (v: boolean) => m.mutate(v),
  };
}
