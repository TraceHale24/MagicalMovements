import { ComponentRef, useMemo, useRef, useState } from 'react';
import { GestureResponderEvent, LayoutChangeEvent, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, G, Line, Polyline, Rect, Text as SvgText } from 'react-native-svg';
import { parkBounds } from '@/lib/geo';
import { colors } from '@/lib/theme';
import { Bathroom, Park, Point } from '@/types';

interface Props {
  park: Park;
  bathrooms: Bathroom[];
  user: Point;
  route?: Point[];
  selectedId?: string | null;
  onSelect?: (id: string) => void;
  onSetLocation?: (p: Point) => void;
  height?: number;
}

const PAD = 95; // meters of padding around the walkways

/** Schematic park map drawn from the walkway graph. Tap empty space to drop your location. */
export function ParkMap({ park, bathrooms, user, route, selectedId, onSelect, onSetLocation, height = 320 }: Props) {
  const [width, setWidth] = useState(0);
  const wrapRef = useRef<ComponentRef<typeof View>>(null);

  const view = useMemo(() => {
    const b = parkBounds(park);
    const minX = b.minX - PAD;
    const maxY = b.maxY + PAD;
    const w = b.maxX - b.minX + PAD * 2;
    const h = b.maxY - b.minY + PAD * 2;
    const scale = width ? Math.min(width / w, height / h) : 1;
    const offX = (width - w * scale) / 2;
    const offY = (height - h * scale) / 2;
    const toScreen = (p: Point) => ({ x: offX + (p.x - minX) * scale, y: offY + (maxY - p.y) * scale });
    const toPark = (sx: number, sy: number): Point => ({ x: (sx - offX) / scale + minX, y: maxY - (sy - offY) / scale });
    return { scale, toScreen, toPark };
  }, [park, width, height]);

  const byId = useMemo(() => new Map(park.nodes.map((n) => [n.id, n])), [park]);
  const s = view.toScreen;
  const u = s(user);

  const handleTap = (locationX: number, locationY: number) => {
    if (!width || !Number.isFinite(locationX) || !Number.isFinite(locationY)) return;
    // A tap near a restroom pin selects it; anywhere else drops your location there.
    let nearest: { id: string; d: number } | null = null;
    for (const b of bathrooms) {
      const p = view.toScreen(b);
      const d = Math.hypot(p.x - locationX, p.y - locationY);
      if (d < 22 && (!nearest || d < nearest.d)) nearest = { id: b.id, d };
    }
    if (nearest) onSelect?.(nearest.id);
    else onSetLocation?.(view.toPark(locationX, locationY));
  };

  // locationX/Y isn't reliable across platforms (missing on web, relative to the
  // touched SVG child on some devices), so measure the map and use page coordinates.
  const handlePress = (e: GestureResponderEvent) => {
    const { pageX, pageY } = e.nativeEvent;
    wrapRef.current?.measureInWindow((x, y) => handleTap(pageX - x, pageY - y));
  };

  return (
    <View ref={wrapRef} style={[styles.wrap, { height, backgroundColor: park.accent }]} onLayout={(e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width)}>
      {width > 0 && (
        <Pressable onPress={handlePress} style={StyleSheet.absoluteFill}>
          <Svg width={width} height={height}>
            <Rect x={0} y={0} width={width} height={height} fill={park.accent} />
            {/* Walkways */}
            {park.edges.map(([a, b]) => {
              const pa = s(byId.get(a)!);
              const pb = s(byId.get(b)!);
              return <Line key={`${a}-${b}`} x1={pa.x} y1={pa.y} x2={pb.x} y2={pb.y} stroke="#FFFFFF" strokeWidth={7} strokeLinecap="round" />;
            })}
            {/* Land labels */}
            {park.lands.map((l) => {
              const p = s(l);
              return (
                <SvgText key={l.name} x={p.x} y={p.y} fontSize={9} fontWeight="700" fontFamily="System, -apple-system, Roboto, sans-serif" fill={park.color} opacity={0.55} textAnchor="middle">
                  {l.name.toUpperCase()}
                </SvgText>
              );
            })}
            {/* Entrance */}
            {(() => {
              const e = s(byId.get(park.entranceNodeId)!);
              return <Rect x={e.x - 6} y={e.y - 6} width={12} height={12} rx={3} fill={park.color} />;
            })()}
            {/* Route */}
            {route && route.length > 1 && (
              <Polyline
                points={route.map((p) => { const q = s(p); return `${q.x},${q.y}`; }).join(' ')}
                fill="none"
                stroke={colors.user}
                strokeWidth={5}
                strokeLinejoin="round"
                strokeLinecap="round"
                strokeDasharray="1 9"
              />
            )}
            {/* Restrooms */}
            {bathrooms.map((b) => {
              const p = s(b);
              const sel = b.id === selectedId;
              return (
                <G key={b.id}>
                  <Circle cx={p.x} cy={p.y} r={sel ? 13 : 9} fill={sel ? colors.user : park.color} stroke="#fff" strokeWidth={2.5} />
                  <SvgText x={p.x} y={p.y + (sel ? 4 : 3.5)} fontSize={sel ? 11 : 9} fontWeight="700" fill="#fff" textAnchor="middle">
                    WC
                  </SvgText>
                </G>
              );
            })}
            {/* You */}
            <Circle cx={u.x} cy={u.y} r={16} fill={colors.user} opacity={0.18} />
            <Circle cx={u.x} cy={u.y} r={7} fill={colors.user} stroke="#fff" strokeWidth={3} />
          </Svg>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderRadius: 18, overflow: 'hidden' },
});
