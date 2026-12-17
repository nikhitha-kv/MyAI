import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Path, Rect, Text as SvgText } from 'react-native-svg';

import { useMyAITheme } from '@/theme/ThemeProvider';

export function ProgressRing({
  progressPct,
  size = 96,
  strokeWidth = 10,
  color,
  label,
  sublabel,
}: {
  progressPct: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  label: string;
  sublabel?: string;
}) {
  const { theme } = useMyAITheme();
  const c = theme.colors;
  const ringColor = color ?? c.primary;
  const clamped = Math.max(0, Math.min(100, progressPct));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <View style={[styles.ringContainer, { width: size, height: size }]}>
      <Svg width={size} height={size}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={c.chartGrid}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={ringColor}
          strokeWidth={strokeWidth}
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={dashOffset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          fill="none"
        />
      </Svg>
      <View style={styles.ringCenter}>
        <Text style={[styles.ringLabel, { color: c.text }]}>{label}</Text>
        {sublabel ? (
          <Text style={[styles.ringSub, { color: c.textSecondary }]}>{sublabel}</Text>
        ) : null}
      </View>
    </View>
  );
}

export function SimpleBarChart({
  data,
  targetValue,
  barColor,
  unit = '',
  height = 140,
}: {
  data: { label: string; value: number }[];
  targetValue?: number;
  barColor?: string;
  unit?: string;
  height?: number;
}) {
  const { theme } = useMyAITheme();
  const c = theme.colors;
  const color = barColor ?? c.primary;
  const width = 300;
  const padBottom = 24;
  const padTop = 16;
  const chartHeight = height - padBottom - padTop;

  const maxVal = Math.max(
    targetValue ?? 0,
    ...data.map((d) => d.value),
    1
  );

  const slotWidth = width / Math.max(1, data.length);
  const barWidth = Math.min(26, slotWidth * 0.52);

  const targetY =
    targetValue && targetValue > 0
      ? padTop + chartHeight - (targetValue / maxVal) * chartHeight
      : null;

  return (
    <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
      {targetY !== null && (
        <Line
          x1={8}
          y1={targetY}
          x2={width - 8}
          y2={targetY}
          stroke={c.textMuted}
          strokeDasharray="4 4"
          strokeWidth={1}
        />
      )}
      {data.map((d, idx) => {
        const barH = Math.max(3, (d.value / maxVal) * chartHeight);
        const x = idx * slotWidth + (slotWidth - barWidth) / 2;
        const y = padTop + chartHeight - barH;
        return (
          <React.Fragment key={`${d.label}-${idx}`}>
            <Rect
              x={x}
              y={y}
              width={barWidth}
              height={barH}
              rx={6}
              fill={d.value > 0 ? color : c.chartGrid}
              fillOpacity={d.value > 0 ? 0.9 : 0.7}
            />
            {d.value > 0 && (
              <SvgText
                x={x + barWidth / 2}
                y={Math.max(11, y - 4)}
                fontSize={9}
                fill={c.textSecondary}
                textAnchor="middle"
              >
                {`${Math.round(d.value)}${unit}`}
              </SvgText>
            )}
            <SvgText
              x={x + barWidth / 2}
              y={height - 6}
              fontSize={10}
              fill={c.textMuted}
              textAnchor="middle"
            >
              {d.label}
            </SvgText>
          </React.Fragment>
        );
      })}
    </Svg>
  );
}

export function TrendLineChart({
  points,
  lineColor,
  height = 150,
}: {
  points: { label: string; value: number }[];
  lineColor?: string;
  height?: number;
}) {
  const { theme } = useMyAITheme();
  const c = theme.colors;
  const stroke = lineColor ?? c.primary;

  if (points.length === 0) {
    return null;
  }

  const width = 300;
  const padX = 20;
  const padTop = 18;
  const padBottom = 24;
  const chartW = width - padX * 2;
  const chartH = height - padTop - padBottom;

  const vals = points.map((p) => p.value);
  const minV = Math.min(...vals);
  const maxV = Math.max(...vals);
  const span = Math.max(1, maxV - minV);

  const coords = points.map((p, idx) => {
    const x =
      points.length === 1
        ? width / 2
        : padX + (idx / (points.length - 1)) * chartW;
    const y = padTop + chartH - ((p.value - minV) / span) * chartH;
    return { ...p, x, y };
  });

  const pathD = coords
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');

  return (
    <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`}>
      <Line
        x1={padX}
        y1={padTop + chartH / 2}
        x2={width - padX}
        y2={padTop + chartH / 2}
        stroke={c.chartGrid}
        strokeWidth={1}
      />
      {coords.length > 1 && (
        <Path
          d={pathD}
          stroke={stroke}
          strokeWidth={3}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      {coords.map((pt, idx) => (
        <React.Fragment key={`${pt.label}-${idx}`}>
          <Circle cx={pt.x} cy={pt.y} r={4.5} fill={c.surface} stroke={stroke} strokeWidth={2.5} />
          {(idx === 0 || idx === coords.length - 1 || coords.length <= 6) && (
            <>
              <SvgText
                x={pt.x}
                y={Math.max(12, pt.y - 8)}
                fontSize={9}
                fill={c.textSecondary}
                textAnchor="middle"
              >
                {pt.value.toFixed(1)}
              </SvgText>
              <SvgText
                x={pt.x}
                y={height - 6}
                fontSize={9}
                fill={c.textMuted}
                textAnchor="middle"
              >
                {pt.label}
              </SvgText>
            </>
          )}
        </React.Fragment>
      ))}
    </Svg>
  );
}

const styles = StyleSheet.create({
  ringContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringCenter: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringLabel: {
    fontSize: 16,
    fontWeight: '800',
  },
  ringSub: {
    fontSize: 10,
    fontWeight: '600',
  },
});
