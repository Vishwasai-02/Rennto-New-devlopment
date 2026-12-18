import React, { createContext, useContext, ReactNode, useState, useEffect, useCallback, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { compactOwnerAccountsForStorage, safeSetItem } from '../services/storage/asyncStorageSafe';
import { tokenStorage } from '../services/storage/tokenStorage';
import { validateAccountsAgainstBackend } from './ownerAccountSync';
import {
  activateOwnerAccountSessionOperation,
  loadOwnerAccountsOperation,
  logoutActiveOwnerAccountOperation,
} from './ownerAccountOperations';

export interface OwnerAccount {
  id: string;
  ownerId?: string;
  propertyId?: string;
  name?: string;
  owner_name?: string;
  phone?: string;
  property_name?: string;
  location?: string;
  area?: string;
  property_type?: string;
  propertyType?: string;
  property_image?: string;
  profileImage?: string | null;
  status?: string;
  suspension_reason?: string;
  lastLogin?: string;
}

export interface LogoutActiveAccountResult {
  loggedOutAll: boolean;
  nextAccount: OwnerAccount | null;
}

interface OwnerAccountContextType {
  accounts: OwnerAccount[];
  selectedAccount: OwnerAccount | null;
  loadAccounts: (force?: boolean) => Promise<OwnerAccount[]>;
  switchAccount: (id: string) => Promise<{ success: boolean; error?: string }>;
  logoutActiveAccount: (onResetBuildingData?: () => void) => Promise<LogoutActiveAccountResult>;
  addAccount: (account: OwnerAccount) => Promise<void>;
  setSelectedAccount?: (account: OwnerAccount | null) => void;
}

export const OwnerAccountContext = createContext<OwnerAccountContextType>({
  accounts: [],
  selectedAccount: null,
  loadAccounts: async () => [],
  switchAccount: async () => ({ success: true }),
  logoutActiveAccount: async () => ({ loggedOutAll: true, nextAccount: null }),
  addAccount: async () => {},
});

export const useOwnerAccount = () => useContext(OwnerAccountContext);

export const OwnerAccountProvider = ({ children }: { children: ReactNode }) => {
  const [accounts, setAccounts] = useState<OwnerAccount[]>([]);
  const [selectedAccount, setSelectedAccount] = useState<OwnerAccount | null>(null);
  const inFlightLoadRef = useRef<Promise<OwnerAccount[]> | null>(null);
  const switchSeqRef = useRef<number>(0);

  const loadAccounts = useCallback(async (force = false) => {
    if (inFlightLoadRef.current) {
      if (!force) {
        return inFlightLoadRef.current;
      }
      await inFlightLoadRef.current.catch(() => {});
    }

    const task = loadOwnerAccountsOperation(setAccounts, setSelectedAccount).finally(() => {
      if (inFlightLoadRef.current === task) {
        inFlightLoadRef.current = null;
      }
    });

    inFlightLoadRef.current = task;
    return task;
  }, []);

  const activateAccountSession = useCallback(
    async (
      resolvedTarget: OwnerAccount,
      options: { snapshotPrevPhone?: boolean } = {}
    ): Promise<void> => {
      await activateOwnerAccountSessionOperation(resolvedTarget, setSelectedAccount, options);
    },
    []
  );

  const switchAccount = useCallback(async (id: string) => {
    const reqSeq = ++switchSeqRef.current;
    try {
      let currentList = accounts;
      let target = currentList.find(a => a.id === id);
      if (!target) {
        const raw = await AsyncStorage.getItem('loggedInOwnerAccounts');
        if (raw) {
          const list: OwnerAccount[] = JSON.parse(raw);
          if (Array.isArray(list)) {
            currentList = list;
            target = list.find(a => a.id === id);
          }
        }
      }
      if (!target) {
        return { success: false, error: 'Account not found' };
      }

      // Activate immediately for fast UI switching, then validate against backend in background.
      await activateAccountSession(target, { snapshotPrevPhone: true });

      void validateAccountsAgainstBackend([target])
        .then(async (targetValidation) => {
          if (reqSeq !== switchSeqRef.current) return;
          if (targetValidation.accounts.length === 0) {
            const remaining = currentList.filter(a => a.id !== id);
            if (remaining.length > 0) {
              const compacted = await compactOwnerAccountsForStorage(remaining);
              await safeSetItem('loggedInOwnerAccounts', JSON.stringify(compacted), { optional: true });
              setAccounts(compacted);
              if (reqSeq === switchSeqRef.current) {
                await activateAccountSession(compacted[0], { snapshotPrevPhone: false });
              }
            } else {
              await AsyncStorage.removeItem('loggedInOwnerAccounts').catch(() => {});
              setAccounts([]);
              setSelectedAccount(null);
            }
            if (remaining.length === 0) {
              tokenStorage.notifyAuthExpired('OWNER');
            }
            return;
          }

          const resolvedTarget = targetValidation.accounts[0] || target;
          if (targetValidation.changed) {
            const syncedList = currentList.map(a => (a.id === id ? resolvedTarget : a));
            setAccounts(syncedList);
            setSelectedAccount(prev => (prev?.id === id ? resolvedTarget : prev));
            await safeSetItem('loggedInOwnerAccounts', JSON.stringify(syncedList), { optional: true });
          }
        })
        .catch(() => {
          // Keep locally activated session on transient validation/network error
        });

      return { success: true };
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  }, [accounts, selectedAccount, activateAccountSession]);

  const logoutActiveAccount = useCallback(
    async (onResetBuildingData?: () => void): Promise<LogoutActiveAccountResult> =>
      logoutActiveOwnerAccountOperation({
        accounts,
        selectedAccount,
        setAccounts,
        setSelectedAccount,
        activateAccountSession,
        onResetBuildingData,
      }),
    [accounts, selectedAccount, activateAccountSession]
  );

  const addAccount = useCallback(async (newAcc: OwnerAccount) => {
    try {
      const updated = await compactOwnerAccountsForStorage([
        newAcc,
        ...accounts.filter(a => a.id !== newAcc.id),
      ]);
      setAccounts(updated);
      setSelectedAccount(updated[0] || newAcc);
      await safeSetItem('loggedInOwnerAccounts', JSON.stringify(updated));
      await safeSetItem('selectedAccountId', newAcc.id);
      if (newAcc.phone) {
        await safeSetItem('ownerPhone', newAcc.phone);
        await safeSetItem('userPhone', newAcc.phone);
      }
    } catch (e) {
      console.log('Error adding account:', e);
    }
  }, [accounts]);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  return (
    <OwnerAccountContext.Provider
      value={{
        accounts,
        selectedAccount,
        loadAccounts,
        switchAccount,
        logoutActiveAccount,
        addAccount,
        setSelectedAccount,
      }}
    >
      {children}
    </OwnerAccountContext.Provider>
  );
};

export default OwnerAccountContext;
