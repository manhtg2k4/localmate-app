import React, { forwardRef, useCallback } from 'react';
import { Text, View } from 'react-native';
import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetScrollView,
  BottomSheetView,
  type BottomSheetBackdropProps,
  type BottomSheetModalProps,
} from '@gorhom/bottom-sheet';
import { radius, typography, useAppTheme } from '../../lib/theme';

export interface AppBottomSheetProps
  extends Omit<BottomSheetModalProps, 'children' | 'backdropComponent'> {
  title?: string;
  subtitle?: string;
  scrollable?: boolean;
  children: React.ReactNode;
}

/**
 * Themed bottom sheet built on @gorhom/bottom-sheet with 28px top radius,
 * dimmed backdrop, and tactile handle indicator.
 */
export const AppBottomSheet = forwardRef<BottomSheetModal, AppBottomSheetProps>(
  function AppBottomSheet(
    {
      title,
      subtitle,
      scrollable = false,
      snapPoints = ['55%'],
      enablePanDownToClose = true,
      children,
      ...rest
    },
    ref,
  ) {
    const { palette, shadow } = useAppTheme();
    const shadowPair = shadow('lg');

    const renderBackdrop = useCallback(
      (backdropProps: BottomSheetBackdropProps) => (
        <BottomSheetBackdrop
          {...backdropProps}
          appearsOnIndex={0}
          disappearsOnIndex={-1}
          opacity={0.45}
          pressBehavior="close"
        />
      ),
      [],
    );

    const header = (title || subtitle) ? (
      <View className="px-5 pb-3 pt-1">
        {title ? (
          <Text style={[typography.title2, { color: palette.foreground }]}>{title}</Text>
        ) : null}
        {subtitle ? (
          <Text className="mt-1" style={[typography.caption, { color: palette.mutedForeground }]}>
            {subtitle}
          </Text>
        ) : null}
      </View>
    ) : null;

    const Container = scrollable ? BottomSheetScrollView : BottomSheetView;

    return (
      <BottomSheetModal
        ref={ref}
        snapPoints={snapPoints}
        enablePanDownToClose={enablePanDownToClose}
        backdropComponent={renderBackdrop}
        backgroundStyle={[
          {
            backgroundColor: palette.surfaceOverlay,
            borderTopLeftRadius: radius.sheet,
            borderTopRightRadius: radius.sheet,
            borderWidth: 1,
            borderColor: palette.border,
          },
          shadowPair.far,
        ]}
        handleIndicatorStyle={{
          backgroundColor: palette.neutral[300],
          width: 40,
          height: 4,
          borderRadius: 9999,
        }}
        {...rest}
      >
        <Container className="px-5 pb-8">
          {header}
          {children}
        </Container>
      </BottomSheetModal>
    );
  },
);
