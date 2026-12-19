import React, { useCallback, useEffect, useState } from 'react';
import { Text, View, Alert } from 'react-native';
import { router } from 'expo-router';
import { ArrowDownLeft, Clock, DollarSign, Landmark, TrendingUp } from 'lucide-react-native';
import api from '../../services/api';
import { ENDPOINTS } from '../../constants/api';
import { useLanguage } from '../../contexts/LanguageContext';
import { useSocket } from '../../contexts/SocketContext';
import { typography, useAppTheme } from '../../lib/theme';
import { CURRENCY_CODE, MIN_WITHDRAWAL_VND, formatVND } from '../../lib/currency';
import {
  AnimatedEntry,
  Badge,
  BentoGrid,
  BentoTile,
  Card,
  Divider,
  EmptyState,
  GlassHeader,
  HeroCard,
  ListItem,
  Screen,
  SectionHeader,
  SkeletonCard,
  SkeletonListItem,
  Sparkline,
} from '../../components/ui';

const PAYOUT_TREND = [120, 180, 165, 240, 290, 340, 410];

export default function WalletScreen() {
  const { palette } = useAppTheme();
  const { t, language } = useLanguage();
  const [wallet, setWallet] = useState<any>(null);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState(false);

  const loadWallet = useCallback(async () => {
    try {
      const [walletRes, txRes] = await Promise.all([
        api.get(ENDPOINTS.WALLET_ME),
        api.get(ENDPOINTS.WALLET_TRANSACTIONS),
      ]);
      setWallet(walletRes.data.data);
      setTransactions(txRes.data.data || []);
      setLoadError(false);
    } catch (err) {
      console.error(err);
      setLoadError(true);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => void loadWallet());
  }, [loadWallet]);

  // Live: the admin paid or rejected a withdrawal -> balance and history refresh by themselves.
  const { socket } = useSocket();
  useEffect(() => {
    if (!socket) return;
    const onWalletUpdated = () => void loadWallet();
    socket.on('wallet:updated', onWalletUpdated);
    return () => {
      socket.off('wallet:updated', onWalletUpdated);
    };
  }, [socket, loadWallet]);

  const statusLabel = (status: string) => {
    const key = `withdraw_${status}`;
    const label = t(key);
    return label === key ? String(status) : label;
  };

  const available = wallet?.balance || 0;
  const pending = wallet?.pendingBalance || 0;
  const totalEarned = wallet?.totalEarned || 0;

  return (
    <Screen
      scroll
      hasTabBar
      refreshing={refreshing}
      onRefresh={() => {
        setRefreshing(true);
        void loadWallet();
      }}
      header={<GlassHeader title={t('guideAccount_walletTitle')} />}
    >
      {loading ? (
        <View className="px-screen-x pt-4 gap-4">
          <SkeletonCard height={180} />
          <SkeletonListItem />
          <SkeletonListItem />
        </View>
      ) : loadError && !wallet ? (
        <View className="flex-1 justify-center px-screen-x pt-10">
          <EmptyState
            variant="error"
            title={t('guideAccount_walletLoadFailedTitle')}
            description={t('guideAccount_walletLoadFailedDesc')}
            actionLabel={t('common_retry')}
            onActionPress={() => {
              setLoading(true);
              void loadWallet();
            }}
          />
        </View>
      ) : (
        <View className="px-screen-x pt-4 gap-5">
          {/* Hero Card: Available Balance */}
          <AnimatedEntry index={0}>
            <HeroCard
              eyebrow={t('guideAccount_walletEyebrow')}
              title={t('guideAccount_availableBalance')}
              metricValue={formatVND(available)}
              metricLabel={CURRENCY_CODE}
              subtitle={
                available < MIN_WITHDRAWAL_VND
                  ? t('guideAccount_earnAtLeast', { amount: formatVND(MIN_WITHDRAWAL_VND) })
                  : t('guideAccount_readyToTransfer')
              }
              ctaLabel={t('guideAccount_withdrawFunds')}
              ctaIcon={Landmark}
              onCtaPress={() => {
                // Always visible: below the minimum we explain why instead of hiding the button.
                if (available >= MIN_WITHDRAWAL_VND) router.push('/(guide)/withdraw');
                else
                  Alert.alert(
                    t('guideAccount_withdrawFunds'),
                    t('guideAccount_earnAtLeast', { amount: formatVND(MIN_WITHDRAWAL_VND) }),
                  );
              }}
            />
          </AnimatedEntry>

          {/* Bento KPIs */}
          <AnimatedEntry index={1}>
            <BentoGrid>
              <BentoTile
                span="1x1"
                icon={Clock}
                iconTone="warning"
                label={t('guideAccount_pending')}
                value={formatVND(pending)}
                subtitle={t('guideAccount_heldInEscrow')}
              />
              <BentoTile
                span="1x1"
                icon={DollarSign}
                iconTone="primary"
                label={t('guideAccount_totalEarned')}
                value={formatVND(totalEarned)}
                subtitle={t('guideAccount_lifetimeNet')}
              />
              <BentoTile
                span="2x1"
                icon={TrendingUp}
                iconTone="success"
                label={t('guideAccount_earningsVelocity')}
                title={t('guideAccount_payoutPerformance')}
                trend={t('guideAccount_trendActive')}
                trendTone="success"
              >
                <View className="mt-1 flex-row items-center justify-between gap-3">
                  <Text
                    className="flex-1"
                    style={[typography.caption, { color: palette.mutedForeground }]}
                  >
                    {t('guideAccount_platformFee')}
                  </Text>
                  <Sparkline data={PAYOUT_TREND} width={112} height={36} />
                </View>
              </BentoTile>
            </BentoGrid>
          </AnimatedEntry>

          {/* Withdrawal History */}
          <AnimatedEntry index={2} className="gap-3">
            <SectionHeader title={t('guideAccount_withdrawalHistory')} />
            {transactions.length === 0 ? (
              <Card variant="raised" padding="none">
                <EmptyState
                  icon={Landmark}
                  title={t('guideAccount_noWithdrawals')}
                  description={t('guideAccount_noWithdrawalsDesc')}
                />
              </Card>
            ) : (
              <Card variant="raised" padding="none">
                {transactions.map((tx, idx) => {
                  const isCompleted = tx.status === 'completed';
                  return (
                    <View key={tx._id}>
                      <ListItem
                        title={`${tx.bankName} · ${tx.accountNumber}`}
                        subtitle={new Date(tx.createdAt).toLocaleDateString(language === 'vi' ? 'vi-VN' : 'en-US')}
                        value={`-${formatVND(tx.amount)}`}
                        valueTone="danger"
                        icon={ArrowDownLeft}
                        iconTone={isCompleted ? 'success' : 'warning'}
                        rightSlot={
                          <Badge
                            label={statusLabel(tx.status)}
                            tone={isCompleted ? 'success' : 'warning'}
                            size="sm"
                          />
                        }
                      />
                      {idx < transactions.length - 1 ? <Divider inset /> : null}
                    </View>
                  );
                })}
              </Card>
            )}
          </AnimatedEntry>
        </View>
      )}
    </Screen>
  );
}
