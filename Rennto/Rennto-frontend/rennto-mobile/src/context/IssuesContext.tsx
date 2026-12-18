import React, {
  createContext,
  useContext,
  useState,
  useMemo,
  useCallback,
  useEffect,
  useRef,
} from 'react';
import { issueApi } from '../services/api/issueApi';
import { tokenStorage } from '../services/storage/tokenStorage';
import { OwnerAccountContext } from './OwnerAccountContext';

export type IssueStatus = 'Pending' | 'In Progress' | 'Completed';
export type IssueSeverity = 'High' | 'Medium' | 'Low';

export interface Issue {
  id: string;
  propertyId?: string;
  propertyName?: string;
  ownerId?: string;
  ownerName?: string;
  tenantId?: string;
  tenantName: string;
  tenantPhone?: string;
  roomNo?: string;
  floorNo?: string;
  bedNo?: string;
  title: string;
  description: string;
  status: IssueStatus;
  severity?: IssueSeverity;
  createdAt: string;
  createdAtIso?: string;
  category?: string;
  imageUri?: string;
  ownerNote?: string;
  isRead?: boolean;
  resolvedAt?: string;
  resolvedAtIso?: string;
  canReopen?: boolean;
}

interface IssuesContextType {
  issues: Issue[];
  unreadCount: number;
  isLoading: boolean;
  refreshIssues: () => Promise<void>;
  addIssue: (
    issue: Omit<Issue, 'id' | 'createdAt' | 'status'> & {
      status?: IssueStatus;
      createdAt?: string;
    }
  ) => Promise<Issue>;
  updateIssueStatus: (id: string, status: IssueStatus) => Promise<void>;
  reopenIssue: (id: string) => Promise<void>;
  deleteIssue: (id: string) => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllRead: () => Promise<void>;
  clearAllIssues: () => void;
  resetDefaultIssues: () => void;
  counts: {
    all: number;
    pending: number;
    inProgress: number;
    completed: number;
  };
}

const mapBackendIssue = (raw: any): Issue => ({
  id: String(raw.id),
  propertyId: raw.propertyId || raw.property_id,
  propertyName: raw.propertyName || raw.property_name || '',
  ownerId: raw.ownerId || raw.owner_id,
  ownerName: raw.ownerName || raw.owner_name || '',
  tenantId: raw.tenantId || raw.tenant_id,
  tenantName: raw.tenantName || raw.tenant_name || 'Tenant',
  tenantPhone: raw.tenantPhone || raw.tenant_phone || '',
  roomNo: raw.roomNo || raw.room_number || '',
  floorNo: raw.floorNo || raw.floor || '',
  bedNo: raw.bedNo || raw.bed_number || '',
  title: raw.title || '',
  description: raw.description || '',
  status: (raw.status as IssueStatus) || 'Pending',
  severity: (raw.severity as IssueSeverity) || 'Medium',
  createdAt: raw.createdAt || raw.created_at || 'Just now',
  createdAtIso: raw.createdAtIso || undefined,
  category: raw.category || 'Maintenance',
  imageUri: raw.imageUri || raw.image_url || undefined,
  ownerNote: raw.ownerNote || raw.owner_note || '',
  isRead: Boolean(raw.isRead ?? raw.is_read ?? false),
  resolvedAt: raw.resolvedAt || raw.resolved_at || '',
  resolvedAtIso: raw.resolvedAtIso || raw.resolved_at || undefined,
  canReopen: raw.canReopen !== undefined ? Boolean(raw.canReopen) : undefined,
});

const IssuesContext = createContext<IssuesContextType | undefined>(undefined);

export const IssuesProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { selectedAccount } = useContext(OwnerAccountContext);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const fetchSeqRef = useRef<number>(0);
  const lastScopeKeyRef = useRef<string>('');

  const accountScopeKey = useMemo(() => {
    const id = String(selectedAccount?.id || '').trim();
    const phone = String(selectedAccount?.phone || '').replace(/\D/g, '').slice(-10);
    return id || phone ? `${id}_${phone}` : '';
  }, [selectedAccount?.id, selectedAccount?.phone]);

  const refreshIssues = useCallback(async () => {
    const reqSeq = ++fetchSeqRef.current;
    try {
      const token = await tokenStorage.getAccessToken();
      const activeRole = await tokenStorage.getActiveRole();
      if (!token || !activeRole) {
        if (reqSeq === fetchSeqRef.current) setIssues([]);
        return;
      }

      setIsLoading(true);
      const rawAccId = String(selectedAccount?.id || selectedAccount?.propertyId || '').trim();
      const isUuidAccId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawAccId);
      const activePropertyCode = rawAccId.startsWith('PRP-') ? rawAccId : undefined;
      const activePropertyId = !activePropertyCode && isUuidAccId ? rawAccId : undefined;
      const res =
        activeRole === 'OWNER'
          ? await issueApi.getOwnerIssues(
              activePropertyCode
                ? { propertyCode: activePropertyCode }
                : activePropertyId
                  ? { propertyId: activePropertyId }
                  : undefined
            )
          : await issueApi.getTenantIssues();

      if (reqSeq !== fetchSeqRef.current) return;
      const serverList = res.data?.data ?? res.data ?? [];
      if (Array.isArray(serverList)) {
        const mapped = serverList.map(mapBackendIssue).sort((a, b) => {
          const ta = a.createdAtIso ? Date.parse(a.createdAtIso) : Date.parse(a.createdAt);
          const tb = b.createdAtIso ? Date.parse(b.createdAtIso) : Date.parse(b.createdAt);
          return (Number.isNaN(tb) ? 0 : tb) - (Number.isNaN(ta) ? 0 : ta);
        });
        setIssues(mapped);
      }
    } catch {
      // Retain existing issues for current scope on transient network error
    } finally {
      if (reqSeq === fetchSeqRef.current) {
        setIsLoading(false);
      }
    }
  }, [selectedAccount?.id, selectedAccount?.propertyId]);

  useEffect(() => {
    const scopeChanged = Boolean(
      lastScopeKeyRef.current && lastScopeKeyRef.current !== accountScopeKey
    );
    if (scopeChanged) {
      fetchSeqRef.current += 1;
      setIssues([]);
    }
    lastScopeKeyRef.current = accountScopeKey;
    const timer = setTimeout(() => {
      void refreshIssues();
    }, 0);
    return () => clearTimeout(timer);
  }, [accountScopeKey, refreshIssues]);

  const addIssue: IssuesContextType['addIssue'] = async (newIssueData) => {
    const res = await issueApi.createTenantIssue({
      propertyId: newIssueData.propertyId,
      title: newIssueData.title,
      description: newIssueData.description || '',
      category: newIssueData.category || 'Maintenance',
      severity: newIssueData.severity || 'Medium',
      roomNo: newIssueData.roomNo,
      floorNo: newIssueData.floorNo,
      bedNo: newIssueData.bedNo,
      imageUri: newIssueData.imageUri,
    });

    const createdRaw = res.data?.data ?? res.data;
    const created = mapBackendIssue(createdRaw);
    setIssues((prev) => [created, ...prev.filter((i) => i.id !== created.id)]);
    return created;
  };

  const updateIssueStatus = async (id: string, status: IssueStatus) => {
    setIssues((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, status, isRead: true } : item
      )
    );
    try {
      const res = await issueApi.updateOwnerIssueStatus(id, { status });
      const updatedRaw = res.data?.data ?? res.data;
      if (updatedRaw?.id) {
        const updated = mapBackendIssue(updatedRaw);
        setIssues((prev) =>
          prev.map((item) => (item.id === id ? updated : item))
        );
      }
    } catch (err: any) {
      await refreshIssues();
      const msg =
        err?.response?.data?.error?.message ||
        err?.response?.data?.message ||
        '';
      if (msg) {
        const { Alert } = require('react-native');
        Alert.alert('Action Not Allowed', msg);
      }
    }
  };

  const deleteIssue = async (id: string) => {
    setIssues((prev) => prev.filter((item) => item.id !== id));
    try {
      await issueApi.deleteTenantIssue(id);
    } catch (err: any) {
      await refreshIssues();
      const msg =
        err?.response?.data?.error?.message ||
        err?.response?.data?.message ||
        '';
      if (msg) {
        const { Alert } = require('react-native');
        Alert.alert('Action Not Allowed', msg);
      }
    }
  };

  const reopenIssue = async (id: string) => {
    setIssues((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, status: 'Pending', canReopen: false } : item
      )
    );
    try {
      const res = await issueApi.reopenTenantIssue(id);
      const updatedRaw = res.data?.data ?? res.data;
      if (updatedRaw?.id) {
        const updated = mapBackendIssue(updatedRaw);
        setIssues((prev) =>
          prev.map((item) => (item.id === id ? updated : item))
        );
      }
    } catch (err: any) {
      await refreshIssues();
      const msg =
        err?.response?.data?.error?.message ||
        err?.response?.data?.message ||
        'Issues can only be reopened within 1 hour of being resolved.';
      const { Alert } = require('react-native');
      Alert.alert('Unable to Reopen Issue', msg);
    }
  };

  const markAsRead = async (id: string) => {
    setIssues((prev) =>
      prev.map((item) => (item.id === id ? { ...item, isRead: true } : item))
    );
    try {
      await issueApi.markOwnerIssuesRead(id);
    } catch {
      // silent
    }
  };

  const markAllRead = async () => {
    setIssues((prev) => prev.map((item) => ({ ...item, isRead: true })));
    try {
      await issueApi.markOwnerIssuesRead();
    } catch {
      // silent
    }
  };

  const clearAllIssues = () => {
    setIssues([]);
  };

  const resetDefaultIssues = () => {
    refreshIssues();
  };

  const unreadCount = useMemo(() => {
    return issues.filter((item) => !item.isRead && item.status === 'Pending')
      .length;
  }, [issues]);

  const counts = useMemo(() => {
    let pending = 0;
    let inProgress = 0;
    let completed = 0;

    issues.forEach((item) => {
      if (item.status === 'Pending') pending++;
      else if (item.status === 'In Progress') inProgress++;
      else if (item.status === 'Completed') completed++;
    });

    return {
      all: issues.length,
      pending,
      inProgress,
      completed,
    };
  }, [issues]);

  return (
    <IssuesContext.Provider
      value={{
        issues,
        unreadCount,
        isLoading,
        refreshIssues,
        addIssue,
        updateIssueStatus,
        reopenIssue,
        deleteIssue,
        markAsRead,
        markAllRead,
        clearAllIssues,
        resetDefaultIssues,
        counts,
      }}
    >
      {children}
    </IssuesContext.Provider>
  );
};

export const useIssues = (): IssuesContextType => {
  const context = useContext(IssuesContext);
  if (!context) {
    throw new Error('useIssues must be used within an IssuesProvider');
  }
  return context;
};

export default IssuesContext;
