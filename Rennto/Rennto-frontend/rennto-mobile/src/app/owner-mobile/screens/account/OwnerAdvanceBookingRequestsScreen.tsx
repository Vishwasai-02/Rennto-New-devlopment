import React, { useState, useEffect, useCallback, useContext } from "react";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
  TextInput,
  Platform,
  StatusBar,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { FocusAwareStatusBar } from "../../../../components/common/FocusAwareStatusBar";
import { EmptyState } from "../../../../components/common/EmptyState";
import { useNavigation } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import BASE_URL, { fetchWithAuth } from "../../../../config/Api";
import { BookingContext } from "../../../../context/BookingContext";
import { useOwnerAccount } from "../../../../context/OwnerAccountContext";
import { useLanguage } from "../../../../utils/LanguageContext";
import styles from "./OwnerAdvanceBookingRequestsScreen.styles";
import { AdvanceBookingRequestCard } from "./components/AdvanceBookingRequestCard";

export default function OwnerAdvanceBookingRequestsScreen() {
  const insets = useSafeAreaInsets();
  const statusBarHeight = insets.top || (Platform.OS === "android" ? StatusBar.currentHeight || 24 : 44);
  const { t } = useLanguage();
  const navigation = useNavigation<any>();
  const bookingCtx = useContext(BookingContext);
  const { selectedAccount } = useOwnerAccount();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [requests, setRequests] = useState<any[]>([]);
  const [blockedCandidates, setBlockedCandidates] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState("all"); // all, pending, accepted, declined
  const [searchQuery, setSearchQuery] = useState("");
  const [ownerPhone, setOwnerPhone] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const fetchAdvanceRequests = useCallback(async (isRefresh = false) => {
    if (!isRefresh) setLoading(true);
    try {
      try {
        const rawBlocked = await AsyncStorage.getItem('@rennto_blocked_tenants');
        if (rawBlocked) {
          const parsed = JSON.parse(rawBlocked);
          if (Array.isArray(parsed)) {
            setBlockedCandidates(parsed);
          }
        }
      } catch {}

      const storedOwner =
        selectedAccount?.phone ||
        bookingCtx?.userPhone ||
        (await AsyncStorage.getItem("ownerPhone")) ||
        (await AsyncStorage.getItem("userPhone")) ||
        "";
      setOwnerPhone(storedOwner);

      if (!storedOwner) {
        setRequests([]);
        setLoading(false);
        setRefreshing(false);
        return;
      }

      const rawAccId = String(selectedAccount?.id || selectedAccount?.propertyId || "").trim();
      const isUuidAccId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(rawAccId);
      const propQuery = rawAccId.startsWith("PRP-")
        ? `&property_code=${encodeURIComponent(rawAccId)}`
        : isUuidAccId
          ? `&property_id=${encodeURIComponent(rawAccId)}`
          : "";

      const res = await fetchWithAuth(
        `${BASE_URL}/api/hostel-change/all/${encodeURIComponent(storedOwner)}/?status=all&size=100${propQuery}`
      );

      if (res.ok) {
        const data = await res.json();
        const rawList = Array.isArray(data?.requests)
          ? data.requests
          : Array.isArray(data?.data)
            ? data.data
            : [];
        const normalized = rawList.map((r: any) => ({
          ...r,
          tenant_name: r.tenant_name ?? r.tenantName ?? "",
          tenant_phone: r.tenant_phone ?? r.tenantPhone ?? "",
          target_property_name: r.target_property_name ?? r.targetPropertyName ?? "",
          target_hostel_name: r.target_hostel_name ?? r.targetHostelName ?? "",
          current_property_name: r.current_property_name ?? r.currentPropertyName ?? "",
          requested_floor: r.requested_floor ?? r.requestedFloor ?? "",
          requested_room: r.requested_room ?? r.requestedRoom ?? "",
          requested_bed: r.requested_bed ?? r.requestedBed ?? "",
          expected_joining_date:
            r.expected_joining_date ??
            r.expectedJoiningDate ??
            r.check_in_date ??
            r.checkInDate ??
            "",
          message_to_owner:
            r.message_to_owner ?? r.messageToOwner ?? r.reason ?? "",
          created_at: r.created_at ?? r.createdAt ?? "",
        }));
        setRequests(normalized);
      } else {
        setRequests([]);
      }
    } catch (e) {
      console.log("Error fetching owner advance booking requests:", e);
      setRequests([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [bookingCtx?.userPhone, selectedAccount?.id, selectedAccount?.propertyId, selectedAccount?.phone]);

  useEffect(() => {
    fetchAdvanceRequests();
  }, [fetchAdvanceRequests, bookingCtx?.refreshTrigger]);

  const handleApprove = async (request: any) => {
    const tenantName = (request.tenant_name || "").trim().toLowerCase();
    if (blockedCandidates.includes(tenantName)) {
      Alert.alert(
        t("candidate_blocked"),
        t("candidate_blocked_advance_desc")
      );
      return;
    }

    Alert.alert(
      t("accept_advance_booking"),
      t("accept_advance_booking_confirm", {
        tenantName: request.tenant_name || t("tenant"),
        propertyName: request.target_property_name || request.target_hostel_name || t("property_label"),
      }),
      [
        { text: t("cancel"), style: "cancel" },
        {
          text: t("accept"),
          onPress: async () => {
            try {
              setActionLoading(true);
              setRequests((prev) =>
                prev.map((r) => (r.id === request.id ? { ...r, status: "accepted" } : r))
              );

              const res = await fetchWithAuth(
                `${BASE_URL}/api/hostel-change/approve/${request.id}/`,
                {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({}),
                }
              );

              if (res.ok) {
                Alert.alert(t("success"), t("advance_booking_accepted_msg"));
                fetchAdvanceRequests(true);
                bookingCtx?.fetchUnreadCount?.();
                bookingCtx?.fetchRequests?.();
              } else {
                const errData = await res.json().catch(() => ({}));
                const errMsg =
                  errData?.error?.message ||
                  errData?.message ||
                  (typeof errData?.error === "string" ? errData.error : "") ||
                  t("failed_accept_request");
                Alert.alert(t("error"), errMsg);
                fetchAdvanceRequests(true);
              }
            } catch (err: any) {
              Alert.alert(t("error"), err.message || t("something_went_wrong"));
              fetchAdvanceRequests(true);
            } finally {
              setActionLoading(false);
            }
          },
        },
      ]
    );
  };

  const handleDecline = async (request: any) => {
    Alert.alert(
      t("decline_advance_booking_title"),
      t("confirm_decline_advance_booking_msg", { name: request.tenant_name || t("tenant_role") }),
      [
        { text: t("cancel"), style: "cancel" },
        {
          text: t("decline"),
          style: "destructive",
          onPress: async () => {
            try {
              setActionLoading(true);
              setRequests((prev) =>
                prev.map((r) => (r.id === request.id ? { ...r, status: "declined" } : r))
              );

              const res = await fetchWithAuth(
                `${BASE_URL}/api/hostel-change/reject/${request.id}/`,
                {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ rejection_reason: "Owner declined request" }),
                }
              );

              if (res.ok) {
                Alert.alert(t("notice"), t("advance_booking_declined_msg"));
                fetchAdvanceRequests(true);
                bookingCtx?.fetchUnreadCount?.();
                bookingCtx?.fetchRequests?.();
              } else {
                const errData = await res.json().catch(() => ({}));
                const errMsg =
                  errData?.error?.message ||
                  errData?.message ||
                  (typeof errData?.error === "string" ? errData.error : "") ||
                  t("failed_decline_request");
                Alert.alert(t("error"), errMsg);
                fetchAdvanceRequests(true);
              }
            } catch (err: any) {
              Alert.alert(t("error"), err.message || t("something_went_wrong"));
              fetchAdvanceRequests(true);
            } finally {
              setActionLoading(false);
            }
          },
        },
      ]
    );
  };

  // Filter requests by Tab & Search Query using switch-case logic
  const filteredRequests = requests.filter((item) => {
    try {
      const status = (item.status || "pending").toLowerCase();
      let matchesTab = true;

      switch (activeTab) {
        case "pending":
          matchesTab = status === "pending";
          break;
        case "accepted":
          matchesTab = status === "accepted" || status === "approved";
          break;
        case "declined":
          matchesTab = status === "declined" || status === "rejected";
          break;
        case "all":
        default:
          matchesTab = true;
          break;
      }

      if (!matchesTab) return false;

      if (!searchQuery.trim()) return true;
      const query = searchQuery.toLowerCase();
      const tName = (item.tenant_name || "").toLowerCase();
      const tPhone = (item.tenant_phone || "").toLowerCase();
      const pName = (item.target_property_name || item.target_hostel_name || "").toLowerCase();
      return tName.includes(query) || tPhone.includes(query) || pName.includes(query);
    } catch {
      return true;
    }
  });

  const pendingCount = requests.filter((r) => (r.status || "pending").toLowerCase() === "pending").length;
  const acceptedCount = requests.filter((r) => ["accepted", "approved"].includes((r.status || "").toLowerCase())).length;
  const declinedCount = requests.filter((r) => ["declined", "rejected"].includes((r.status || "").toLowerCase())).length;

  return (
    <View style={{ flex: 1, backgroundColor: "#FFFFFF" }}>
      <FocusAwareStatusBar barStyle="dark-content" />

      <View style={[styles.safeArea, { backgroundColor: "#FFFFFF", flex: 1 }]}>
        {/* Top Header */}
        <View style={[styles.header, { paddingTop: statusBarHeight + 12 }]}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backBtn}
            activeOpacity={0.7}
          >
            <Ionicons name="arrow-back" size={22} color="#0F172A" />
          </TouchableOpacity>
          <View style={styles.headerTitleContainer}>
            <Text style={styles.headerTitle}>{t("advance_booking_requests")}</Text>
            <Text style={styles.headerSubtitle}>{t("manage_incoming_advance_reservations")}</Text>
          </View>
          <View style={styles.headerBadge}>
            <Text style={styles.headerBadgeText}>{pendingCount}</Text>
          </View>
        </View>

        {/* Search Input */}
        <View style={styles.searchContainer}>
          <Ionicons name="search-outline" size={18} color="#94A3B8" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder={t("search_advance_bookings_placeholder")}
            placeholderTextColor="#94A3B8"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery("")}>
              <Ionicons name="close-circle" size={18} color="#94A3B8" />
            </TouchableOpacity>
          )}
        </View>

        {/* Tabs */}
        <View style={styles.tabsContainer}>
          <TouchableOpacity
            style={[styles.tab, activeTab === "all" && styles.tabActive]}
            onPress={() => setActiveTab("all")}
          >
            <Text style={[styles.tabText, activeTab === "all" && styles.tabTextActive]}>
              All ({requests.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tab, activeTab === "pending" && styles.tabActive]}
            onPress={() => setActiveTab("pending")}
          >
            <Text style={[styles.tabText, activeTab === "pending" && styles.tabTextActive]}>
              {t("pending")} ({pendingCount})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tab, activeTab === "accepted" && styles.tabActive]}
            onPress={() => setActiveTab("accepted")}
          >
            <Text style={[styles.tabText, activeTab === "accepted" && styles.tabTextActive]}>
              {t("accepted")} ({acceptedCount})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tab, activeTab === "declined" && styles.tabActive]}
            onPress={() => setActiveTab("declined")}
          >
            <Text style={[styles.tabText, activeTab === "declined" && styles.tabTextActive]}>
              {t("declined")} ({declinedCount})
            </Text>
          </TouchableOpacity>
        </View>

        {/* Content */}
        {loading ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color="#7C3AED" />
            <Text style={styles.loadingText}>{t("loading_requests")}</Text>
          </View>
        ) : (
          <FlatList
            data={filteredRequests}
            keyExtractor={(item) => `adv-req-${item.id}`}
            renderItem={({ item }) => (
              <AdvanceBookingRequestCard
                item={item}
                blockedCandidates={blockedCandidates}
                actionLoading={actionLoading}
                onApprove={handleApprove}
                onDecline={handleDecline}
              />
            )}
            contentContainerStyle={[
              styles.listContainer,
              filteredRequests.length === 0 && { flexGrow: 1, justifyContent: 'center' },
            ]}
            showsVerticalScrollIndicator={false}
            scrollEventThrottle={16}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => {
                  setRefreshing(true);
                  fetchAdvanceRequests(true);
                }}
                colors={["#7C3AED"]}
              />
            }
            ListEmptyComponent={
              <EmptyState
                imageSource={require('../../../../../assets/images/empty_advance_bookings.png')}
                title={t("no_advance_bookings")}
                subtitle={
                  searchQuery
                    ? t("no_advance_bookings_match_search")
                    : activeTab === "pending"
                    ? t("no_pending_advance_bookings_desc")
                    : t("no_advance_bookings_in_section")
                }
              />
            }
          />
        )}
      </View>
    </View>
  );
}
