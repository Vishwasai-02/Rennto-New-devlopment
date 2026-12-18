import NetInfo, { NetInfoState, NetInfoStateType } from '@react-native-community/netinfo';

export interface NetworkSnapshot {
  isConnected: boolean;
  isInternetReachable: boolean | null;
  isOffline: boolean;
  connectionType: NetInfoStateType | null;
  initialized: boolean;
}

type NetworkListener = (snapshot: NetworkSnapshot) => void;

let currentSnapshot: NetworkSnapshot = {
  isConnected: true,
  isInternetReachable: null,
  isOffline: false,
  connectionType: null,
  initialized: false,
};

const listeners = new Set<NetworkListener>();
let unsubscribeNetInfo: (() => void) | null = null;

export function deriveSnapshotFromNetInfo(state: NetInfoState): NetworkSnapshot {
  const isConnected = state.isConnected !== false;
  const isInternetReachable =
    typeof state.isInternetReachable === 'boolean' ? state.isInternetReachable : null;
  // Treat explicit false on either isConnected or isInternetReachable as offline;
  // null on isInternetReachable (initial probe) does not trigger a false offline state.
  const isOffline = state.isConnected === false || state.isInternetReachable === false;

  return {
    isConnected: !isOffline && isConnected,
    isInternetReachable,
    isOffline,
    connectionType: state.type ?? null,
    initialized: true,
  };
}

function updateSnapshot(next: NetworkSnapshot): void {
  const changed =
    currentSnapshot.isConnected !== next.isConnected ||
    currentSnapshot.isInternetReachable !== next.isInternetReachable ||
    currentSnapshot.isOffline !== next.isOffline ||
    currentSnapshot.connectionType !== next.connectionType ||
    currentSnapshot.initialized !== next.initialized;

  currentSnapshot = next;

  if (changed) {
    listeners.forEach((listener) => {
      try {
        listener(currentSnapshot);
      } catch {
        // Ignore subscriber errors
      }
    });
  }
}

export const networkState = {
  getSnapshot(): NetworkSnapshot {
    return currentSnapshot;
  },

  isOffline(): boolean {
    return currentSnapshot.isOffline;
  },

  isConnected(): boolean {
    return currentSnapshot.isConnected;
  },

  startMonitoring(): () => void {
    if (!unsubscribeNetInfo) {
      NetInfo.fetch()
        .then((state) => updateSnapshot(deriveSnapshotFromNetInfo(state)))
        .catch(() => {});

      unsubscribeNetInfo = NetInfo.addEventListener((state) => {
        updateSnapshot(deriveSnapshotFromNetInfo(state));
      });
    }

    return () => {
      if (listeners.size === 0 && unsubscribeNetInfo) {
        unsubscribeNetInfo();
        unsubscribeNetInfo = null;
      }
    };
  },

  async refresh(): Promise<NetworkSnapshot> {
    try {
      const state = await NetInfo.fetch();
      const next = deriveSnapshotFromNetInfo(state);
      updateSnapshot(next);
      return next;
    } catch {
      return currentSnapshot;
    }
  },

  subscribe(listener: NetworkListener): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
