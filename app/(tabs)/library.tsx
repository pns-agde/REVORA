import { useMemo, useState } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity, TextInput,
} from 'react-native';
import { Star, Play, Square, Check } from 'lucide-react-native';
import { ENGINES, CATEGORIES } from '@/constants/engines';
import EngineGlyph from '@/components/EngineGlyph';
import { useDrive } from '@/context/DriveContext';
import { useBreakpoint } from '@/hooks/useBreakpoint';
import { settingsStore } from '@/services/storage/settingsStore';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { driveController } from '@/services/driveController';
import { Colors, Spacing, FontSize, radius } from '@/constants/theme';
import type { EngineCategory, EngineSpec } from '@/types/engine';

type Filter = EngineCategory | 'Tous' | 'Favoris';

export default function LibraryScreen() {
  const { engine: currentEngine, selectEngine, running, settings } = useDrive();
  const { columns, isWide } = useBreakpoint();
  const insets = useSafeAreaInsets();
  const [favorites, setFavorites] = useState<string[]>(settingsStore.getFavorites());
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<Filter>('Tous');
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    let list = ENGINES;
    if (category === 'Favoris') list = list.filter((e) => favorites.includes(e.id));
    else if (category !== 'Tous') list = list.filter((e) => e.category === category);
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter((e) => e.name.toLowerCase().includes(q) || e.character.toLowerCase().includes(q));
    }
    return list;
  }, [query, category, favorites]);

  const toggleFav = (id: string) => {
    void settingsStore.toggleFavorite(id).then(setFavorites);
  };

  const preview = async (e: EngineSpec) => {
    if (busyId) return;
    setBusyId(e.id);
    try {
      if (previewId === e.id) {
        await driveController.stop();
        setPreviewId(null);
      } else {
        if (previewId || running) await driveController.stop();
        await driveController.start(e, settings, { demo: true });
        setPreviewId(e.id);
      }
    } finally {
      setBusyId(null);
    }
  };

  const choose = async (e: EngineSpec) => {
    if (previewId) {
      await driveController.stop();
      setPreviewId(null);
    }
    await selectEngine(e.id);
  };

  const chips: Filter[] = ['Tous', 'Favoris', ...CATEGORIES];

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={[styles.header, isWide && styles.headerWide]}>
        <Text style={styles.title}>Bibliothèque de moteurs</Text>
        <TextInput
          style={[styles.search, isWide && { maxWidth: 420, alignSelf: 'center', width: '100%' }]}
          placeholder="Rechercher un moteur..."
          placeholderTextColor={Colors.textMuted}
          value={query}
          onChangeText={setQuery}
        />
        <FlatList
          horizontal
          data={chips}
          keyExtractor={(c) => c}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={isWide ? { justifyContent: 'center', gap: 8 } : { gap: 8 }}
          style={{ flexGrow: 0 }}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.chip, category === item && styles.chipActive]}
              onPress={() => setCategory(item)}
            >
              <Text style={[styles.chipText, category === item && styles.chipTextActive]}>{item}</Text>
            </TouchableOpacity>
          )}
        />
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(e) => e.id}
        key={`grid-${columns}`}
        numColumns={columns}
        contentContainerStyle={isWide ? { padding: Spacing.lg, gap: Spacing.md, maxWidth: 1200, alignSelf: 'center', width: '100%', paddingBottom: Spacing.xl + 24 } : { padding: Spacing.md, gap: Spacing.sm, paddingBottom: Spacing.xl + 24 }}
        columnWrapperStyle={columns > 1 ? { gap: Spacing.md } : undefined}
        renderItem={({ item }) => (
          <View style={columns > 1 ? { flex: 1 / columns } : undefined}>
            <EngineCard
              engine={item}
              isCurrent={currentEngine.id === item.id}
              isFavorite={favorites.includes(item.id)}
              isPreviewing={previewId === item.id}
              onToggleFav={() => toggleFav(item.id)}
              onPreview={() => preview(item)}
              onSelect={() => choose(item)}
              busy={busyId === item.id}
            />
          </View>
        )}
        ListEmptyComponent={<Text style={styles.empty}>Aucun moteur trouvé.</Text>}
      />
    </View>
  );
}

function EngineCard({
  engine, isCurrent, isFavorite, isPreviewing, onToggleFav, onPreview, onSelect, busy,
}: {
  engine: EngineSpec;
  isCurrent: boolean;
  isFavorite: boolean;
  isPreviewing: boolean;
  onToggleFav: () => void;
  onPreview: () => void;
  onSelect: () => void;
  busy: boolean;
}) {
  return (
    <TouchableOpacity style={[styles.card, isCurrent && styles.cardCurrent]} onPress={onSelect} activeOpacity={0.85}>
      <View style={[styles.thumb]}>
        <EngineGlyph glyph={engine.glyph} color={engine.color} size={52} />
      </View>
      <View style={styles.cardBody}>
        <View style={styles.cardTitleRow}>
          <Text style={styles.cardName}>{engine.name}</Text>
          <TouchableOpacity onPress={onToggleFav} hitSlop={10}>
            <Star size={20} color={isFavorite ? Colors.warning : Colors.textMuted} fill={isFavorite ? Colors.warning : 'transparent'} />
          </TouchableOpacity>
        </View>
        <Text style={styles.cardCat}>{engine.category}</Text>
        <Text style={styles.cardChar} numberOfLines={2}>{engine.character}</Text>
        <View style={styles.specRow}>
          <Text style={styles.spec}>{engine.maxRpm} tr/min max</Text>
          <Text style={styles.spec}>{engine.gears} rapports</Text>
        </View>
      </View>
      <TouchableOpacity
        style={[styles.previewBtn, isPreviewing && styles.previewBtnActive, busy && { opacity: 0.5 }]}
        onPress={onPreview}
        disabled={busy}
      >
        {isPreviewing
          ? <Square size={20} color={Colors.text} />
          : <Play size={20} color={Colors.text} fill={Colors.text} />}
      </TouchableOpacity>
      {isCurrent && (
        <View style={styles.currentBadge}>
          <Check size={14} color="#0A0C10" />
        </View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  header: { padding: Spacing.md, paddingBottom: Spacing.sm, gap: Spacing.sm },
  headerWide: { alignItems: 'center', gap: Spacing.md, paddingTop: Spacing.lg },
  title: { color: Colors.text, fontSize: FontSize.xxl, fontWeight: '700' },
  search: {
    backgroundColor: Colors.surface, borderRadius: radius.md, color: Colors.text,
    paddingHorizontal: Spacing.md, paddingVertical: 12, borderWidth: 1, borderColor: Colors.border,
    fontSize: FontSize.md, width: '100%',
  },
  chip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: radius.full,
    backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border,
  },
  chipActive: { backgroundColor: Colors.accent, borderColor: Colors.accent },
  chipText: { color: Colors.textMuted, fontSize: FontSize.sm, fontWeight: '600' },
  chipTextActive: { color: '#0A0C10' },
  empty: { color: Colors.textMuted, textAlign: 'center', padding: Spacing.xl },
  card: {
    flexDirection: 'row', backgroundColor: Colors.surface, borderRadius: radius.md,
    padding: Spacing.md, gap: Spacing.md, borderWidth: 1, borderColor: Colors.border,
    alignItems: 'center',
  },
  cardCurrent: { borderColor: Colors.accent, borderWidth: 2 },
  thumb: { width: 60, height: 60, borderRadius: radius.sm, backgroundColor: Colors.surfaceLight, alignItems: 'center', justifyContent: 'center' },
  cardBody: { flex: 1, gap: 2 },
  cardTitleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  cardName: { color: Colors.text, fontSize: FontSize.md, fontWeight: '700', flex: 1, marginRight: 8 },
  cardCat: { color: Colors.textMuted, fontSize: FontSize.xs, textTransform: 'uppercase', letterSpacing: 0.5 },
  cardChar: { color: Colors.textMuted, fontSize: FontSize.sm, lineHeight: 18 },
  specRow: { flexDirection: 'row', gap: Spacing.md, marginTop: 4 },
  spec: { color: Colors.neutral500, fontSize: FontSize.xs },
  previewBtn: {
    width: 44, height: 44, borderRadius: radius.full, backgroundColor: Colors.accent,
    alignItems: 'center', justifyContent: 'center',
  },
  previewBtnActive: { backgroundColor: Colors.redline },
  currentBadge: {
    position: 'absolute', top: -6, right: -6, width: 24, height: 24, borderRadius: 12,
    backgroundColor: Colors.success, alignItems: 'center', justifyContent: 'center',
  },
});
