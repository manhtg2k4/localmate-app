import React, { useCallback, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { router } from 'expo-router';
import { ArrowDownLeft, Clock, DollarSign, Landmark, TrendingUp } from 'lucide-react-native';
import api from '../../services/api';
import { ENDPOINTS } from '../../constants/api';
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
      header={<GlassHeader title="My Wallet" />}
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
            title="Could not load wallet"
            description="Unable to fetch your balance and payout history."
            actionLabel="Retry"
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
              eyebrow="GUIDE WALLET"
              title="Available Balance"
              metricValue={`$${available.toFixed(2)}`}
              metricLabel="USD"
              subtitle={
                available < 1
                  ? 'Earn at least $1.00 to request a bank payout.'
                  : 'Ready to transfer directly to your bank account.'
              }
              ctaLabel="Withdraw Funds"
              ctaIcon={Landmark}
              onCtaPress={
                available >= 1 ? () => router.push('/(guide)/withdraw') : undefined
              }
            />
          </AnimatedEntry>

          {/* Bento KPIs */}
          <AnimatedEntry index={1}>
            <BentoGrid>
              <BentoTile
                span="1x1"
                icon={Clock}
                iconTone="warning"
                label="Pending"
                value={`$${pending.toFixed(2)}`}
                subtitle="Held in escrow"
              />
              <BentoTile
                span="1x1"
                icon={DollarSign}
                iconTone="primary"
                label="Total Earned"
                value={`$${totalEarned.toFixed(2)}`}
                subtitle="Lifetime net"
              />
              <BentoTile
                span="2x1"
                icon={TrendingUp}
                iconTone="success"
                label="Earnings Velocity"
                title="Payout Performance"
                trend="Active"
                trendTone="success"
              >
                <View className="mt-1 flex-row items-center justify-between">
                  <Text className="text-caption text-muted-foreground">
                    15% platform fee already deducted
                  </Text>
                  <Sparkline data={PAYOUT_TREND} width={112} height={36} />
                </View>
              </BentoTile>
            </BentoGrid>
          </AnimatedEntry>

          {/* Withdrawal History */}
          <AnimatedEntry index={2} className="gap-3">
            <SectionHeader title="Withdrawal History" />
            {transactions.length === 0 ? (
              <Card variant="raised" padding="none">
                <EmptyState
                  icon={Landmark}
                  title="No withdrawals yet"
                  description="Your completed bank payouts and pending requests will appear here."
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
                        subtitle={new Date(tx.createdAt).toLocaleDateString()}
                        value={`-$${tx.amount}`}
                        valueTone="danger"
                        icon={ArrowDownLeft}
                        iconTone={isCompleted ? 'success' : 'warning'}
                        rightSlot={
                          <Badge
                            label={tx.status.toUpperCase()}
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
