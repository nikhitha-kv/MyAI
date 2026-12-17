import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useMyAITheme } from '@/theme/ThemeProvider';

export function ModuleHeader({
  title,
  subtitle,
  rightNode,
}: {
  title: string;
  subtitle?: string;
  rightNode?: React.ReactNode;
}) {
  const router = useRouter();
  const { theme } = useMyAITheme();
  const c = theme.colors;

  return (
    <View style={styles.header}>
      <Pressable
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/(tabs)'))}
        style={[styles.backBtn, { backgroundColor: c.surface, borderColor: c.border }]}
      >
        <Ionicons name="arrow-back" size={20} color={c.text} />
      </Pressable>
      <View style={styles.titleCol}>
        <Text style={[styles.title, { color: c.text }]}>{title}</Text>
        {subtitle ? (
          <Text style={[styles.sub, { color: c.textSecondary }]} numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {rightNode}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 4,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleCol: {
    flex: 1,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
  },
  sub: {
    fontSize: 12,
    marginTop: 1,
  },
});
