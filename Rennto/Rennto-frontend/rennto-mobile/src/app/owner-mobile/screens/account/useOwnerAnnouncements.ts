import { useState, useEffect, useCallback, useMemo } from "react";
import { Alert } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useBuilding } from "../../../../context/BuildingContext";
import { useMaintenance } from "../../../../context/MaintenanceContext";
import { useLanguage } from "../../../../utils/LanguageContext";
import { announcementApi } from "../../../../services/api/announcementApi";
import { resolveOwnerPhone } from "./hooks/ownerAccountUtils";
import {
  AnnouncementCategory,
  OwnerAnnouncementItem,
  QUICK_TEMPLATES,
} from "./announcements/announcementTypes";

export const getAnnouncementsStorageKey = (phone?: string) => {
  const clean = (phone || "").replace(/\D/g, "").slice(-10);
  return clean ? `@rennto_owner_announcements_${clean}` : "@rennto_owner_announcements";
};

async function readStoredAnnouncements(phone: string): Promise<OwnerAnnouncementItem[]> {
  const storageKey = getAnnouncementsStorageKey(phone);
  const raw =
    (await AsyncStorage.getItem(storageKey)) ||
    (await AsyncStorage.getItem("@rennto_owner_announcements"));
  if (raw) {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed;
    }
  }
  return [];
}

export function useOwnerAnnouncements() {
  const { t } = useLanguage();
  const { maintenanceMode } = useMaintenance();
  const isReadOnly = maintenanceMode === "READ_ONLY";
  const { property, floors, allTenants, isTenantBlocked } = useBuilding();

  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [category, setCategory] = useState<AnnouncementCategory>("General Update");
  const [selectedTarget, setSelectedTarget] = useState<string>("ALL");

  const [announcements, setAnnouncements] = useState<OwnerAnnouncementItem[]>([]);
  const [historyFilter, setHistoryFilter] = useState<string>("All");
  const [sending, setSending] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [ownerPhoneKey, setOwnerPhoneKey] = useState("");

  const activeTenants = useMemo(
    () =>
      allTenants.filter(
        (ten) =>
          ten.status !== "Blocked" &&
          !ten.isBlocked &&
          !isTenantBlocked(ten.name, ten.phone)
      ),
    [allTenants, isTenantBlocked]
  );

  const targetOptions = useMemo(() => {
    const opts: { key: string; label: string; count: number }[] = [
      { key: "ALL", label: "All Tenants", count: activeTenants.length },
    ];
    floors.forEach((f) => {
      const floorActiveCount = (f.rooms || []).reduce((sum, r) => {
        const activeInRoom = (r.tenants || []).filter(
          (ten) =>
            ten.status !== "Blocked" &&
            !ten.isBlocked &&
            !isTenantBlocked(ten.name, ten.phone)
        ).length;
        return sum + activeInRoom;
      }, 0);
      opts.push({
        key: f.id,
        label: f.label || `Floor ${f.floorNo}`,
        count: floorActiveCount,
      });
    });
    return opts;
  }, [floors, activeTenants.length, isTenantBlocked]);

  const currentTargetObj = useMemo(
    () =>
      targetOptions.find((o) => o.key === selectedTarget) ||
      targetOptions[0] || { key: "ALL", label: "All Tenants", count: 0 },
    [targetOptions, selectedTarget]
  );

  const loadAnnouncements = useCallback(async () => {
    try {
      const phone = await resolveOwnerPhone();
      setOwnerPhoneKey(phone);
      const localItems = await readStoredAnnouncements(phone);
      if (localItems.length > 0) {
        setAnnouncements(localItems);
      }
      try {
        const res = await announcementApi.getOwnerAnnouncements(property?.id);
        const serverItems = res?.data?.data;
        if (Array.isArray(serverItems)) {
          const mapped: OwnerAnnouncementItem[] = serverItems.map((item) => ({
            id: String(item.id),
            title: item.title,
            message: item.message,
            category: (item.category as AnnouncementCategory) || "General Update",
            targetAudience: item.targetAudience || "All Tenants",
            recipientCount: Number(item.recipientCount) || 0,
            propertyName: item.propertyName || property?.name || "My Property",
            createdAt: item.createdAt || new Date().toISOString(),
          }));
          setAnnouncements(mapped);
          const storageKey = getAnnouncementsStorageKey(phone);
          await AsyncStorage.setItem(storageKey, JSON.stringify(mapped)).catch(() => {});
          const serverPropId = serverItems[0]?.propertyId ? String(serverItems[0].propertyId) : "";
          const propKeys = Array.from(
            new Set([property?.id, serverPropId].filter(Boolean).map((v) => String(v)))
          );
          await Promise.all(
            propKeys.map((pid) =>
              AsyncStorage.setItem(
                `@rennto_property_announcements_${pid}`,
                JSON.stringify(mapped)
              ).catch(() => {})
            )
          );
        }
      } catch {
        // Keep local announcements if backend is temporarily unreachable
      }
    } catch (e) {
      console.log("Failed to load announcements:", e);
    }
  }, [property?.id, property?.name]);

  useEffect(() => {
    void loadAnnouncements();
  }, [loadAnnouncements]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadAnnouncements();
    setRefreshing(false);
  }, [loadAnnouncements]);

  const persistAnnouncements = async (
    items: OwnerAnnouncementItem[],
    serverPropertyId?: string
  ) => {
    const storageKey = getAnnouncementsStorageKey(ownerPhoneKey);
    await AsyncStorage.setItem(storageKey, JSON.stringify(items));
    const propKeys = Array.from(
      new Set([property?.id, serverPropertyId].filter(Boolean).map((v) => String(v)))
    );
    await Promise.all(
      propKeys.map((pid) =>
        AsyncStorage.setItem(
          `@rennto_property_announcements_${pid}`,
          JSON.stringify(items)
        )
      )
    );
  };

  const handleApplyTemplate = (tpl: (typeof QUICK_TEMPLATES)[number]) => {
    setCategory(tpl.category);
    setTitle(tpl.title);
    setMessage(tpl.message);
  };

  const handleSendAnnouncement = async () => {
    if (isReadOnly) {
      Alert.alert(
        t("maintenance_mode_title"),
        t("sending_announcements_unavailable")
      );
      return;
    }

    if (!title.trim()) {
      Alert.alert(t("missing_title"), t("enter_announcement_title"));
      return;
    }

    if (!message.trim()) {
      Alert.alert(t("missing_message"), t("enter_update_message_tenants"));
      return;
    }

    try {
      setSending(true);
      let createdAnnouncement: OwnerAnnouncementItem = {
        id: `ann-${Date.now()}`,
        title: title.trim(),
        message: message.trim(),
        category,
        targetAudience: currentTargetObj.label,
        recipientCount: currentTargetObj.count,
        propertyName: property?.name || "My Property",
        createdAt: new Date().toISOString(),
      };

      let serverPropertyId: string | undefined;
      try {
        const res = await announcementApi.createOwnerAnnouncement({
          title: createdAnnouncement.title,
          message: createdAnnouncement.message,
          category: createdAnnouncement.category,
          targetAudience: createdAnnouncement.targetAudience,
          recipientCount: createdAnnouncement.recipientCount,
          propertyId: property?.id,
        });
        const serverItem = res?.data?.data;
        if (serverItem?.id) {
          serverPropertyId = serverItem.propertyId ? String(serverItem.propertyId) : undefined;
          createdAnnouncement = {
            id: String(serverItem.id),
            title: serverItem.title,
            message: serverItem.message,
            category: (serverItem.category as AnnouncementCategory) || category,
            targetAudience: serverItem.targetAudience || currentTargetObj.label,
            recipientCount: Number(serverItem.recipientCount ?? currentTargetObj.count),
            propertyName: serverItem.propertyName || property?.name || "My Property",
            createdAt: serverItem.createdAt || createdAnnouncement.createdAt,
          };
        }
      } catch (apiErr: any) {
        console.warn("Announcement backend sync failed, saved locally:", apiErr?.message || apiErr);
      }

      const updated = [createdAnnouncement, ...announcements];
      setAnnouncements(updated);
      await persistAnnouncements(updated, serverPropertyId);

      setTitle("");
      setMessage("");

      Alert.alert(
        t("announcement_sent_title"),
        t("announcement_sent_body", {
          title: createdAnnouncement.title,
          count: String(currentTargetObj.count),
          unit: currentTargetObj.count === 1 ? t("tenant_role") : t("tenants"),
          audience: currentTargetObj.label,
        })
      );
    } catch (e) {
      console.error("Send announcement error:", e);
      Alert.alert(t("error"), t("could_not_send_announcement"));
    } finally {
      setSending(false);
    }
  };

  const handleReuseAnnouncement = (item: OwnerAnnouncementItem) => {
    setCategory(item.category);
    setTitle(item.title);
    setMessage(item.message);
    const matchingTarget = targetOptions.find((o) => o.label === item.targetAudience);
    if (matchingTarget) {
      setSelectedTarget(matchingTarget.key);
    }
  };

  const handleDeleteAnnouncement = (id: string) => {
    if (isReadOnly) {
      Alert.alert(
        t("maintenance_mode_title"),
        t("deleting_announcements_unavailable")
      );
      return;
    }

    Alert.alert(t("delete_announcement_title"), t("remove_announcement_history_q"), [
      { text: t("cancel"), style: "cancel" },
      {
        text: t("delete"),
        style: "destructive",
        onPress: async () => {
          const updated = announcements.filter((a) => a.id !== id);
          setAnnouncements(updated);
          await persistAnnouncements(updated);
          if (!id.startsWith("ann-")) {
            announcementApi.deleteOwnerAnnouncement(id).catch(() => {});
          }
        },
      },
    ]);
  };

  const filteredHistory = useMemo(() => {
    if (historyFilter === "All") return announcements;
    return announcements.filter((item) => item.category === historyFilter);
  }, [announcements, historyFilter]);

  return {
    t,
    property,
    title,
    setTitle,
    message,
    setMessage,
    category,
    setCategory,
    selectedTarget,
    setSelectedTarget,
    announcements,
    historyFilter,
    setHistoryFilter,
    sending,
    refreshing,
    targetOptions,
    currentTargetObj,
    filteredHistory,
    onRefresh,
    handleApplyTemplate,
    handleSendAnnouncement,
    handleReuseAnnouncement,
    handleDeleteAnnouncement,
  };
}
