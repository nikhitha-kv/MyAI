declare module 'react-native-safe-area-context' {
  import type * as React from 'react';
  import type { ViewProps } from 'react-native';

  export type Edge = 'top' | 'right' | 'bottom' | 'left';
  export interface EdgeInsets {
    top: number;
    right: number;
    bottom: number;
    left: number;
  }
  export interface SafeAreaViewProps extends ViewProps {
    edges?: readonly Edge[];
    mode?: 'padding' | 'margin';
    children?: React.ReactNode;
  }
  export const SafeAreaView: React.ComponentType<SafeAreaViewProps>;
  export const SafeAreaProvider: React.ComponentType<{ children?: React.ReactNode }>;
  export function useSafeAreaInsets(): EdgeInsets;
}

declare module 'node:sqlite' {
  export class DatabaseSync {
    constructor(location: string);
    exec(sql: string): void;
    prepare(sql: string): {
      run: (...params: unknown[]) => { lastInsertRowid: number | bigint; changes: number | bigint };
      get: (...params: unknown[]) => unknown;
      all: (...params: unknown[]) => unknown[];
    };
    close(): void;
  }
}
