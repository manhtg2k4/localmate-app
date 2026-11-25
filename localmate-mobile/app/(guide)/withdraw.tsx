import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { router } from 'expo-router';
import { CreditCard, DollarSign, Landmark, User as UserIcon } from 'lucide-react-native';
import api from '../../services/api';
import { ENDPOINTS } from '../../constants/api';
import { typography, useAppTheme } from '../../lib/theme';
import {
  AnimatedEntry,
  Button,
  Card,
  EmptyState,
  GlassHeader,
  HeroCard,
  Input,
  Screen,
  SkeletonCard,
  SkeletonListItem,
} from '../../components/ui';

export default function WithdrawScreen() {
  const { palette } = useAppTheme();
  const [balance, setBalance] = useState(0);
  const [bankName, setBankName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountHolder, setAccountHolder] = useState('');
  const [amount, setAmount] = useState('');
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadBalance = useCallback(async () => {
    try {
      const res = await api.get(ENDPOINTS.WALLET_ME);
      setBalance(res.data.data?.balance || 0);
      setLoadError(false);
    } catch (err) {
      console.error(err);
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => void loadBalance());
  }, [loadBalance]);

  const handleWithdraw = async () => {
    const numAmount = parseFloat(amount);
    if (!bankName.trim() || !accountNumber.trim() || !accountHolder.trim()) {
      setFormError('missing');
      Alert.alert('Validation Error', 'Please fill in all bank details.');
      return;
    }
    if (isNaN(numAmount) || numAmount < 10) {
      setFormError('minAmount');
      Alert.alert('Validation Error', 'Minimum withdrawal amount is $10.');
      return;
    }
    if (numAmount > balance) {
      setFormError('exceeds');
      Alert.alert('Validation Error', 'Withdrawal amount exceeds your available balance.');
      return;
    }

    setFormError('');
    setSubmitting(true);
    try {
      await api.post(ENDPOINTS.WALLET_WITHDRAW, {
        amount: numAmount,
        bankName,
        accountNumber,
        accountHolder,
      });
      Alert.alert('Success', 'Withdrawal request submitted successfully.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.message || 'Failed to process withdrawal.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen
      scroll
      keyboardAvoiding
      edges={['top', 'bottom', 'left', 'right']}
      header={<GlassHeader onBack={() => router.back()} title="Withdraw Funds" />}
      footer={
        !loading && !loadError ? (
          <View
            className="px-screen-x py-3.5"
            style={{
              backgroundColor: palette.surface,
              borderTopWidth: 1,
              borderTopColor: palette.border,
            }}
          >
            <Button
              variant="primary"
              size="lg"
              loading={submitting}
              disabled={submitting || balance < 10}
              onPress={handleWithdraw}
            >
              Submit Request
            </Button>
          </View>
        ) : undefined
      }
    >
      {loading ? (
        <View className="px-screen-x pt-4 gap-4">
          <SkeletonCard height={130} />
          <SkeletonListItem />
        </View>
      ) : loadError ? (
        <View className="flex-1 justify-center px-screen-x">
          <EmptyState
            variant="error"
            title="Could not load balance"
            description="Unable to verify your available balance."
            actionLabel="Retry"
            onActionPress={() => {
              setLoading(true);
              void loadBalance();
            }}
          />
        </View>
      ) : (
        <View className="px-screen-x pt-4 pb-6 gap-4">
          <AnimatedEntry index={0}>
            <HeroCard
              eyebrow="AVAILABLE BALANCE"
              title="Ready to withdraw"
              metricValue={`$${balance.toFixed(2)}`}
              metricLabel="USD"
              subtitle="Minimum withdrawal amount is $10.00"
            />
          </AnimatedEntry>

          <AnimatedEntry index={1}>
            <Card variant="raised" padding="lg" className="gap-4">
              <Text style={[typography.headline, { color: palette.foreground }]}>
                Bank Account Details
              </Text>

              <Input
                label="Bank Name"
                value={bankName}
                onChangeText={(v) => {
                  setBankName(v);
                  if (formError) setFormError('');
                }}
                placeholder="e.g. Vietcombank, MB Bank"
                leftIcon={Landmark}
                error={formError === 'missing' && !bankName.trim() ? 'Bank name is required' : undefined}
              />

              <Input
                label="Account Number"
                value={accountNumber}
                onChangeText={(v) => {
                  setAccountNumber(v);
                  if (formError) setFormError('');
                }}
                keyboardType="number-pad"
                leftIcon={CreditCard}
                error={
                  formError === 'missing' && !accountNumber.trim()
                    ? 'Account number is required'
                    : undefined
                }
              />

              <Input
                label="Account Holder Name"
                value={accountHolder}
                onChangeText={(v) => {
                  setAccountHolder(v);
                  if (formError) setFormError('');
                }}
                placeholder="FULL NAME IN UNACCENTED CAPS"
                leftIcon={UserIcon}
                error={
                  formError === 'missing' && !accountHolder.trim()
                    ? 'Account holder name is required'
                    : undefined
                }
              />

              <Input
                label="Withdrawal Amount ($)"
                value={amount}
                onChangeText={(v) => {
                  setAmount(v);
                  if (formError) setFormError('');
                }}
                keyboardType="decimal-pad"
                placeholder="Min $10"
                leftIcon={DollarSign}
                error={
                  formError === 'minAmount'
                    ? 'Minimum withdrawal amount is $10.'
                    : formError === 'exceeds'
                      ? 'Withdrawal amount exceeds your available balance.'
                      : undefined
                }
              />
            </Card>
          </AnimatedEntry>
        </View>
      )}
    </Screen>
  );
}
