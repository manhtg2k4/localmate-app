import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { router } from 'expo-router';
import { CreditCard, DollarSign, Landmark, User as UserIcon } from 'lucide-react-native';
import api from '../../services/api';
import { ENDPOINTS } from '../../constants/api';
import { useLanguage } from '../../contexts/LanguageContext';
import { typography, useAppTheme } from '../../lib/theme';
import { CURRENCY_CODE, MIN_WITHDRAWAL_VND, formatVND, roundVND } from '../../lib/currency';
import { suggestBanks } from '../../constants/banks';
import {
  AnimatedEntry,
  Badge,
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
import { goBack } from '../../lib/navigation';

export default function WithdrawScreen() {
  const { palette } = useAppTheme();
  const { t } = useLanguage();
  const minAmountText = formatVND(MIN_WITHDRAWAL_VND);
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
    const numAmount = roundVND(parseFloat(amount));
    if (!bankName.trim() || !accountNumber.trim() || !accountHolder.trim()) {
      setFormError('missing');
      Alert.alert(t('guideAccount_validationError'), t('guideAccount_fillBankDetails'));
      return;
    }
    if (isNaN(numAmount) || numAmount < MIN_WITHDRAWAL_VND) {
      setFormError('minAmount');
      Alert.alert(
        t('guideAccount_validationError'),
        t('guideAccount_minWithdrawalError', { amount: minAmountText }),
      );
      return;
    }
    if (numAmount > balance) {
      setFormError('exceeds');
      Alert.alert(t('guideAccount_validationError'), t('guideAccount_exceedsBalance'));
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
      Alert.alert(t('guideAccount_success'), t('guideAccount_withdrawSuccess'), [
        { text: t('common_ok'), onPress: () => goBack('/(guide)') },
      ]);
    } catch (err: any) {
      Alert.alert(
        t('common_error'),
        err.response?.data?.message || t('guideAccount_withdrawFailed'),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen
      scroll
      keyboardAvoiding
      edges={['top', 'bottom', 'left', 'right']}
      header={<GlassHeader onBack={() => goBack('/(guide)')} title={t('guideAccount_withdrawFunds')} />}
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
              disabled={submitting || balance < MIN_WITHDRAWAL_VND}
              onPress={handleWithdraw}
            >
              {t('guideAccount_submitRequest')}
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
            title={t('guideAccount_balanceLoadFailedTitle')}
            description={t('guideAccount_balanceLoadFailedDesc')}
            actionLabel={t('common_retry')}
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
              eyebrow={t('guideAccount_availableBalanceEyebrow')}
              title={t('guideAccount_readyToWithdraw')}
              metricValue={formatVND(balance)}
              metricLabel={CURRENCY_CODE}
              subtitle={t('guideAccount_minWithdrawal', { amount: minAmountText })}
            />
          </AnimatedEntry>

          <AnimatedEntry index={1}>
            <Card variant="raised" padding="lg" className="gap-4">
              <Text style={[typography.headline, { color: palette.foreground }]}>
                {t('guideAccount_bankDetails')}
              </Text>

              <Input
                label={t('guideAccount_bankName')}
                value={bankName}
                onChangeText={(v) => {
                  setBankName(v);
                  if (formError) setFormError('');
                }}
                placeholder={t('guideAccount_bankNamePlaceholder')}
                leftIcon={Landmark}
                error={formError === 'missing' && !bankName.trim() ? t('guideAccount_bankNameRequired') : undefined}
              />

              {/* Quick pick: current Vietnamese banks, filtered as the guide types (tap to fill the field). */}
              {(() => {
                const picks = suggestBanks(bankName).filter(
                  (b) => b.toLowerCase() !== bankName.trim().toLowerCase(),
                );
                if (picks.length === 0) return null;
                return (
                  <View className="gap-2 -mt-2">
                    <Text style={[typography.caption, { color: palette.mutedForeground }]}>
                      {t('guideAccount_bankSuggestions')}
                    </Text>
                    <View className="flex-row flex-wrap gap-2">
                      {picks.map((bank) => (
                        <Badge
                          key={bank}
                          label={bank}
                          tone="neutral"
                          size="md"
                          onPress={() => {
                            setBankName(bank);
                            if (formError) setFormError('');
                          }}
                        />
                      ))}
                    </View>
                  </View>
                );
              })()}

              <Input
                label={t('guideAccount_accountNumber')}
                value={accountNumber}
                onChangeText={(v) => {
                  setAccountNumber(v);
                  if (formError) setFormError('');
                }}
                keyboardType="number-pad"
                leftIcon={CreditCard}
                error={
                  formError === 'missing' && !accountNumber.trim()
                    ? t('guideAccount_accountNumberRequired')
                    : undefined
                }
              />

              <Input
                label={t('guideAccount_accountHolder')}
                value={accountHolder}
                onChangeText={(v) => {
                  setAccountHolder(v);
                  if (formError) setFormError('');
                }}
                placeholder={t('guideAccount_accountHolderPlaceholder')}
                leftIcon={UserIcon}
                error={
                  formError === 'missing' && !accountHolder.trim()
                    ? t('guideAccount_accountHolderRequired')
                    : undefined
                }
              />

              <Input
                label={t('guideAccount_withdrawalAmount')}
                value={amount}
                onChangeText={(v) => {
                  setAmount(v);
                  if (formError) setFormError('');
                }}
                keyboardType="number-pad"
                placeholder={t('guideAccount_minPlaceholder', { amount: minAmountText })}
                leftIcon={DollarSign}
                error={
                  formError === 'minAmount'
                    ? t('guideAccount_minWithdrawalError', { amount: minAmountText })
                    : formError === 'exceeds'
                      ? t('guideAccount_exceedsBalance')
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
