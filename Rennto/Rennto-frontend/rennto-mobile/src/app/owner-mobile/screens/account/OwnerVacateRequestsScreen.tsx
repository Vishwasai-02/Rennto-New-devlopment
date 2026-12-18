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
  StatusBar,
  Platform,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { FocusAwareStatusBar } from "../../../../components/common/FocusAwareStatusBar";
import { EmptyState } from "../../../../components/common/EmptyState";
import { useNavigation } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import BASE_URL, { fetchWithAuth } from "../../../../config/Api";
import { stayRequestApi } from "../../../../services/api/stayRequestApi";
import { BookingContext } from "../../../../context/BookingContext";
import COLORS from "../../../../theme/colors";
import { useLanguage } from "../../../../utils/LanguageContext";
import styles from "./OwnerVacateRequestsScreen.styles";
import { OwnerVacateRequestCard } from "./components/OwnerVacateRequestCard";
import { OwnerVacateActionModals } from "./components/OwnerVacateActionModals";

export default function OwnerVacateRequestsScreen() {
  const insets = useSafeAreaInsets();
  const statusBarHeight = insets.top || (Platform.OS === "android" ? StatusBar.currentHeight || 24 : 44);
  const { t } = useLanguage();
  const navigation = useNavigation<any>();
  const bookingCtx = useContext(BookingContext);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [requests, setRequests] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState("all"); // all, pending, approved, declined
  const [isScrolled, setIsScrolled] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [ownerPhone, setOwnerPhone] = useState("");

  // Modal State for Confirmation
  const [selectedReq, setSelectedReq] = useState<any>(null);
  const [approveModalVisible, setApproveModalVisible] = useState(false);
  const [declineModalVisible, setDeclineModalVisible] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const fetchVacateRequests = useCallback(async (isRefresh = false) => {
    if (!isRefresh) setLoading(true);
    try {
      const storedOwner =
        bookingCtx?.userPhone ||
        (await AsyncStorage.getItem("ownerPhone")) ||
        (await AsyncStorage.getItem("userPhone")) ||
        "";
      setOwnerPhone(storedOwner);

      const [legacyRes, stayRes] = await Promise.allSettled([
        storedOwner
          ? fetchWithAuth(
              `${BASE_URL}/api/vacate/requests/?owner_phone=${encodeURIComponent(storedOwner)}`
            )
          : Promise.resolve(null),
        stayRequestApi.getOwnerStayRequests(),
      ]);

      let legacyList: any[] = [];
      if (legacyRes.status === "fulfilled" && legacyRes.value && legacyRes.value.ok) {
        const data = await legacyRes.value.json();
        legacyList = Array.isArray(data) ? data : data.requests || [];
      }

      let stayVacateList: any[] = [];
      if (stayRes.status === "fulfilled") {
        const rawStay = stayRes.value?.data?.data ?? stayRes.value?.data ?? [];
        if (Array.isArray(rawStay)) {
          stayVacateList = rawStay
            .filter(
              (r: any) =>
                r.requestType === "Vacate Notice" || r.type === "Vacate Notice"
            )
            .map((r: any) => ({
              id: String(r.id),
              requestSource: "stay_request",
              status: r.status || "Pending",
              tenant_name: r.tenantName || "Tenant",
              tenant_phone: r.tenantPhone || "N/A",
              property_name: r.propertyName || "Property",
              room_number: r.currentRoom || "N/A",
              floor_number: r.currentFloor || "N/A",
              bed_number: r.currentBed || null,
              created_at: r.effectiveDate || r.dateSubmitted || r.createdAtIso || "",
              remarks: r.reason || "",
              effectiveDate: r.effectiveDate || "",
              effectiveTime: r.effectiveTime || r.vacatedTime || "",
              vacatedDate: r.vacatedDate || r.effectiveDate || "",
              vacatedTime: r.vacatedTime || r.effectiveTime || "",
            }));
        }
      }

      const mergedMap = new Map<string, any>();
      [...stayVacateList, ...legacyList].forEach((item) => {
        const key = String(item.id);
        if (!mergedMap.has(key)) mergedMap.set(key, item);
      });
      setRequests(Array.from(mergedMap.values()));
    } catch {
      setRequests([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [bookingCtx?.userPhone]);

  useEffect(() => {
    fetchVacateRequests();
  }, [fetchVacateRequests]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchVacateRequests(true);
  };

  const handleApproveConfirm = async () => {
    if (!selectedReq) return;
    setActionLoading(true);
    try {
      if (selectedReq.requestSource === "stay_request") {
        await stayRequestApi.updateOwnerStayRequestStatus(
          String(selectedReq.id),
          "Approved",
          "",
          {
            effectiveDate: selectedReq.vacatedDate || selectedReq.effectiveDate || undefined,
            effectiveTime: selectedReq.vacatedTime || selectedReq.effectiveTime || undefined,
          }
        );
        setApproveModalVisible(false);
        Alert.alert(
          "Success",
          "Tenant vacate request accepted.",
          [{ text: "OK", onPress: () => fetchVacateRequests(true) }]
        );
        return;
      }

      const res = await fetchWithAuth(
        `${BASE_URL}/api/vacate/requests/${selectedReq.id}/action/`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "approve",
            owner_phone: ownerPhone,
          }),
        }
      );
      if (res.ok) {
        setApproveModalVisible(false);
        Alert.alert(
          t("success"),
          t("vacate_approved_removed_msg"),
          [{ text: t("ok"), onPress: () => fetchVacateRequests(true) }]
        );
      } else {
        const err = await res.json().catch(() => null);
        Alert.alert(t("error"), err?.error || t("failed_approve_vacate"));
      }
    } catch {
      Alert.alert(t("error"), t("network_error_retry"));
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeclineConfirm = async () => {
    if (!selectedReq) return;
    setActionLoading(true);
    try {
      if (selectedReq.requestSource === "stay_request") {
        await stayRequestApi.updateOwnerStayRequestStatus(
          String(selectedReq.id),
          "Rejected"
        );
        setDeclineModalVisible(false);
        Alert.alert(t("success"), t("vacate_request_declined_msg"), [
          { text: t("ok"), onPress: () => fetchVacateRequests(true) },
        ]);
        return;
      }

      const res = await fetchWithAuth(
        `${BASE_URL}/api/vacate/requests/${selectedReq.id}/action/`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "decline",
            owner_phone: ownerPhone,
          }),
        }
      );
      if (res.ok) {
        setDeclineModalVisible(false);
        Alert.alert(t("success"), t("vacate_request_declined_msg"), [
          { text: t("ok"), onPress: () => fetchVacateRequests(true) },
        ]);
      } else {
        const err = await res.json().catch(() => null);
        Alert.alert(t("error"), err?.error || t("failed_decline_vacate"));
      }
    } catch {
      Alert.alert(t("error"), t("network_error_retry"));
    } finally {
      setActionLoading(false);
    }
  };

  // Filter & Search Logic
  const filteredRequests = requests.filter((r) => {
    try {
      const status = (r.status || "").toLowerCase();
      let matchesTab = true;

      switch (activeTab) {
        case "pending":
          matchesTab = status === "pending";
          break;
        case "approved":
          matchesTab = status === "approved" || status === "accepted";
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
      const tenantName = (r.tenant_name || r.tenant?.name || "").toLowerCase();
      const propName = (r.property_name || r.propertyName || "").toLowerCase();
      const room = (r.room_number || r.property?.room || "").toLowerCase();

      return (
        tenantName.includes(query) ||
        propName.includes(query) ||
        room.includes(query)
      );
    } catch {
      return true;
    }
  });

  const pendingCount = requests.filter((r) => (r.status || "").toLowerCase() === "pending").length;
  const approvedCount = requests.filter((r) => ["approved", "accepted"].includes((r.status || "").toLowerCase())).length;
  const declinedCount = requests.filter((r) => ["declined", "rejected"].includes((r.status || "").toLowerCase())).length;

  return (
    <View style={{ flex: 1, backgroundColor: "#FFFFFF" }}>
      <FocusAwareStatusBar barStyle="dark-content" />

      {/* Dynamic Status Bar Container - Visible ONLY when scrolling in white screen theme (#FFFFFF) */}
      {isScrolled && (
        <View
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: statusBarHeight,
            backgroundColor: "#FFFFFF",
            zIndex: 1000,
            borderBottomWidth: 1,
            borderBottomColor: "#F1F5F9",
          }}
        />
      )}

      <View style={[styles.container, { backgroundColor: "#FFFFFF", flex: 1 }]}>
        {/* Header */}
        <View style={[styles.header, { paddingTop: statusBarHeight + 12 }]}>
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="arrow-back" size={24} color="#1F2937" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>{t("vacate_requests") || "Vacate Requests"}</Text>
          <Text style={styles.headerSubtitle}>
            Manage and review all tenant vacate requests
          </Text>
        </View>
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <Ionicons name="search-outline" size={18} color="#9CA3AF" style={{ marginRight: 8 }} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by tenant, property, or room..."
          placeholderTextColor="#9CA3AF"
          value={searchQuery}
          onChangeText={setSearchQuery}
          clearButtonMode="while-editing"
        />
        {Boolean(searchQuery) && (
          <TouchableOpacity onPress={() => setSearchQuery("")}>
            <Ionicons name="close-circle" size={18} color="#9CA3AF" />
          </TouchableOpacity>
        )}
      </View>

      {/* Tabs */}
      <View style={styles.tabBar}>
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
            Pending ({pendingCount})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === "approved" && styles.tabActive]}
          onPress={() => setActiveTab("approved")}
        >
          <Text style={[styles.tabText, activeTab === "approved" && styles.tabTextActive]}>
            Approved ({approvedCount})
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === "declined" && styles.tabActive]}
          onPress={() => setActiveTab("declined")}
        >
          <Text style={[styles.tabText, activeTab === "declined" && styles.tabTextActive]}>
            Declined ({declinedCount})
          </Text>
        </TouchableOpacity>
      </View>

      {/* Content */}
      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={COLORS.PRIMARY} />
          <Text style={styles.loadingText}>Loading vacate requests...</Text>
        </View>
      ) : filteredRequests.length === 0 ? (
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <EmptyState
            imageSource={require('../../../../../assets/images/empty_vacate_requests.png')}
            title="No Vacate Requests"
            subtitle={
              activeTab === "pending"
                ? "There are no pending tenant vacate notices or departure requests at this moment."
                : "No vacate requests found matching your selected filter."
            }
          />
        </View>
      ) : (
        <FlatList
          data={filteredRequests}
          keyExtractor={(item) => `vacate-req-${item.id}`}
          scrollEventThrottle={16}
          onScroll={(e) => {
            const y = e.nativeEvent.contentOffset.y;
            if (y > 10 && !isScrolled) {
              setIsScrolled(true);
            } else if (y <= 10 && isScrolled) {
              setIsScrolled(false);
            }
          }}
          renderItem={({ item }) => (
            <OwnerVacateRequestCard
              item={item}
              navigation={navigation}
              onApprovePress={(req) => {
                setSelectedReq(req);
                setApproveModalVisible(true);
              }}
              onDeclinePress={(req) => {
                setSelectedReq(req);
                setDeclineModalVisible(true);
              }}
            />
          )}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={[COLORS.PRIMARY]}
              tintColor={COLORS.PRIMARY}
            />
          }
        />
      )}

      {/* Confirmation Modals */}
      <OwnerVacateActionModals
        approveModalVisible={approveModalVisible}
        setApproveModalVisible={setApproveModalVisible}
        declineModalVisible={declineModalVisible}
        setDeclineModalVisible={setDeclineModalVisible}
        actionLoading={actionLoading}
        selectedReq={selectedReq}
        handleApproveConfirm={handleApproveConfirm}
        handleDeclineConfirm={handleDeclineConfirm}
      />
      </View>
    </View>
  );
}
