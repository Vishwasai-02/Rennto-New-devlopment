import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { NetInfoStateType } from '@react-native-community/netinfo';
import { networkState, NetworkSnapshot } from '../services/network/networkState';

export interface NetworkContextValue {
  isConnected: boolean;
  isInternetReachable: boolean | null;
  isOffline: boolean;
  connectionType: NetInfoStateType | null;
  justReconnected: boolean;
  recheckNetwork: () => Promise<boolean>;
}

const NetworkContext = createContext<NetworkContextValue | undefined>(undefined);

export const NetworkProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [snapshot, setSnapshot] = useState<NetworkSnapshot>(() => networkState.getSnapshot());
  const [justReconnected, setJustReconnected] = useState(false);
  const wasOfflineRef = useRef<boolean>(snapshot.isOffline);
  const reconnectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const stopMonitoring = networkState.startMonitoring();
    const unsubscribe = networkState.subscribe((next) => {
      setSnapshot(next);

      if (wasOfflineRef.current && !next.isOffline) {
        setJustReconnected(true);
        if (reconnectTimerRef.current) {
          clearTimeout(reconnectTimerRef.current);
        }
        reconnectTimerRef.current = setTimeout(() => {
          setJustReconnected(false);
        }, 3000);
      } else if (next.isOffline) {
        setJustReconnected(false);
        if (reconnectTimerRef.current) {
          clearTimeout(reconnectTimerRef.current);
          reconnectTimerRef.current = null;
        }
      }

      wasOfflineRef.current = next.isOffline;
    });

    // Sync initial snapshot immediately in case it updated before subscribe
    setSnapshot(networkState.getSnapshot());

    return () => {
      unsubscribe();
      stopMonitoring();
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
      }
    };
  }, []);

  const recheckNetwork = useCallback(async (): Promise<boolean> => {
    const next = await networkState.refresh();
    return !next.isOffline;
  }, []);

  return (
    <NetworkContext.Provider
      value={{
        isConnected: snapshot.isConnected,
        isInternetReachable: snapshot.isInternetReachable,
        isOffline: snapshot.isOffline,
        connectionType: snapshot.connectionType,
        justReconnected,
        recheckNetwork,
      }}
    >
      {children}
    </NetworkContext.Provider>
  );
};

export function useNetworkContext(): NetworkContextValue {
  const ctx = useContext(NetworkContext);
  if (ctx) return ctx;

  // Safe fallback if a component renders outside NetworkProvider
  const snap = networkState.getSnapshot();
  return {
    isConnected: snap.isConnected,
    isInternetReachable: snap.isInternetReachable,
    isOffline: snap.isOffline,
    connectionType: snap.connectionType,
    justReconnected: false,
    recheckNetwork: async () => !(await networkState.refresh()).isOffline,
  };
}
