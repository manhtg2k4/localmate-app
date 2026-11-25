import React, { useMemo } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { useAppTheme } from '../../lib/theme';

export interface SparklineProps {
  data: number[];
  width?: number;
  height?: number;
  color?: string;
  strokeWidth?: number;
  showArea?: boolean;
  showEndDot?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Lightweight SVG sparkline with smooth Bezier curve and translucent area fill.
 */
export function Sparkline({
  data,
  width = 140,
  height = 44,
  color,
  strokeWidth = 2.2,
  showArea = true,
  showEndDot = true,
  style,
}: SparklineProps) {
  const { palette } = useAppTheme();
  const strokeColor = color ?? palette.primaryRole;

  const { linePath, areaPath, lastPoint } = useMemo(() => {
    if (!data || data.length < 2) {
      const midY = height / 2;
      return {
        linePath: `M 0 ${midY} L ${width} ${midY}`,
        areaPath: `M 0 ${midY} L ${width} ${midY} L ${width} ${height} L 0 ${height} Z`,
        lastPoint: { x: width, y: midY },
      };
    }

    const padY = 6;
    const padX = 4;
    const min = Math.min(...data);
    const max = Math.max(...data);
    const range = max - min || 1;
    const innerW = Math.max(width - padX * 2, 1);
    const innerH = Math.max(height - padY * 2, 1);

    const points = data.map((val, idx) => ({
      x: padX + (idx / (data.length - 1)) * innerW,
      y: padY + innerH - ((val - min) / range) * innerH,
    }));

    let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
    for (let i = 1; i < points.length; i++) {
      const prev = points[i - 1];
      const curr = points[i];
      const midX = (prev.x + curr.x) / 2;
      d += ` C ${midX.toFixed(2)} ${prev.y.toFixed(2)}, ${midX.toFixed(2)} ${curr.y.toFixed(2)}, ${curr.x.toFixed(2)} ${curr.y.toFixed(2)}`;
    }

    const last = points[points.length - 1];
    const first = points[0];
    const area = `${d} L ${last.x.toFixed(2)} ${height} L ${first.x.toFixed(2)} ${height} Z`;

    return { linePath: d, areaPath: area, lastPoint: last };
  }, [data, height, width]);

  return (
    <View style={[{ width, height }, style]}>
      <Svg width={width} height={height}>
        <Defs>
          <LinearGradient id="sparkArea" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0%" stopColor={strokeColor} stopOpacity="0.28" />
            <Stop offset="100%" stopColor={strokeColor} stopOpacity="0" />
          </LinearGradient>
        </Defs>
        {showArea ? <Path d={areaPath} fill="url(#sparkArea)" /> : null}
        <Path
          d={linePath}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {showEndDot ? (
          <Circle cx={lastPoint.x} cy={lastPoint.y} r={3.5} fill={strokeColor} />
        ) : null}
      </Svg>
    </View>
  );
}
