import React, { useState, useEffect } from 'react';
import { View, Text, FlatList, TouchableOpacity, ActivityIndicator, Image, Modal, Alert, Platform, StatusBar } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { FocusAwareStatusBar } from '../../../../components/common/FocusAwareStatusBar';
import { EmptyState } from '../../../../components/common/EmptyState';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as Print from 'expo-print';
import { useLanguage } from '../../../../utils/LanguageContext';
import COLORS from '../../../../theme/colors';
import BASE_URL, { fetchWithAuth } from '../../../../config/Api';
import { useNetwork } from '../../../../hooks/useNetwork';
import OfflineView from '../../../../components/OfflineView';
import styles from './OwnerPaymentHistoryScreen.styles';

export default function OwnerPaymentHistoryScreen({ route, navigation }: any) {
    const insets = useSafeAreaInsets();
    const statusBarHeight = insets.top || (Platform.OS === 'android' ? StatusBar.currentHeight || 24 : 44);
    const { t } = useLanguage();
    const { isConnected } = useNetwork();
    const { phone } = route?.params || {};
    const [payments, setPayments] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [selectedImage, setSelectedImage] = useState<string | null>(null);
    const [isScrolled, setIsScrolled] = useState(false);

    useEffect(() => {
        fetchPaymentHistory();
    }, [isConnected]);

    const fetchPaymentHistory = async () => {
        try {
            setLoading(true);

            let ownerPhone = phone;
            if (!ownerPhone) {
                ownerPhone = await AsyncStorage.getItem('ownerPhone');
            }
            if (!ownerPhone) {
                console.warn('No owner phone found for payment history.');
                setPayments([]);
                setLoading(false);
                return;
            }

            let phoneToUse = ownerPhone.trim();
            const rawAccounts = await AsyncStorage.getItem('loggedInOwnerAccounts');
            if (rawAccounts) {
                const accounts = JSON.parse(rawAccounts);
                const account = accounts.find((a: any) => String(a.id) === String(ownerPhone) || String(a.phone) === String(ownerPhone));
                if (account && account.phone) {
                    phoneToUse = account.phone;
                }
            }

            const response = await fetchWithAuth(`${BASE_URL}/api/owner-payments/${encodeURIComponent(phoneToUse)}/`);
            const data = await response.json();

            const paymentsArray = Array.isArray(data) ? data : (data.data || []);

            if (paymentsArray.length >= 0) {
                // Filter out synthetic 'not yet paid' records (txn_ref starts with PEND- without screenshot usually)
                // We want to show all real payment attempts (Success, Paid, Pending Verification, Cash, etc)
                const historyPayments = paymentsArray.filter((p: any) => {
                    if (p.txn_ref && String(p.txn_ref).startsWith('PEND-') && !p.payment_screenshot) {
                        return false;
                    }
                    return true;
                });

                setPayments(historyPayments);
            }
        } catch (error) {
            console.error('Fetch payment history error:', error);
            setPayments([]);
        } finally {
            setLoading(false);
        }
    };

    const downloadReport = async () => {
        if (payments.length === 0) {
            console.log("No Data", "There is no payment history to download for this month.");
            return;
        }

        try {
            const monthNames = [
                "January", "February", "March", "April", "May", "June",
                "July", "August", "September", "October", "November", "December"
            ];
            const currentMonthName = monthNames[new Date().getMonth()];
            
            // Generate PDF content using HTML
            let htmlContent = `
                <html>
                <head>
                    <style>
                        body { font-family: 'Helvetica', 'Arial', sans-serif; padding: 20px; }
                        h1 { text-align: center; color: #333; }
                        table { width: 100%; border-collapse: collapse; margin-top: 20px; }
                        th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
                        th { background-color: #f2f2f2; color: #333; }
                        tr:nth-child(even) { background-color: #f9f9f9; }
                        .status-success { color: green; font-weight: bold; }
                        .status-pending { color: orange; font-weight: bold; }
                        .total { font-weight: bold; font-size: 1.2em; text-align: right; margin-top: 20px; }
                    </style>
                </head>
                <body>
                    <h1>Payment Report</h1>
                    <table>
                        <tr>
                            <th>Tenant Name</th>
                            <th>Property Name</th>
                            <th>Amount</th>
                            <th>Payment Type</th>
                            <th>Date</th>
                            <th>Status</th>
                        </tr>
            `;

            let totalAmount = 0;

            payments.forEach((item: any) => {
                const isCash = item.txn_ref && String(item.txn_ref).startsWith('CASH-');
                const paymentType = isCash ? 'Cash' : 'UPI';
                const formattedDate = new Date(item.created_at).toLocaleDateString();
                const tenantName = (item.tenant_name || 'Tenant').replace(/</g, "&lt;").replace(/>/g, "&gt;");
                const propertyName = (item.property_name || 'N/A').replace(/</g, "&lt;").replace(/>/g, "&gt;");
                const statusStr = (item.status || 'Pending').toUpperCase();
                const statusClass = (statusStr === 'SUCCESS' || statusStr === 'PAID' || statusStr === 'VERIFIED') ? 'status-success' : 'status-pending';

                if (statusStr === 'SUCCESS' || statusStr === 'PAID' || statusStr === 'VERIFIED') {
                    totalAmount += Number(item.amount) || 0;
                }

                htmlContent += `
                    <tr>
                        <td>${tenantName}</td>
                        <td>${propertyName}</td>
                        <td>₹${item.amount}</td>
                        <td>${paymentType}</td>
                        <td>${formattedDate}</td>
                        <td class="${statusClass}">${statusStr}</td>
                    </tr>
                `;
            });

            htmlContent += `
                    </table>
                    <div class="total">Total Collected: ₹${totalAmount}</div>
                </body>
                </html>
            `;

            const { uri } = await Print.printToFileAsync({ html: htmlContent });

            // Move the file to the cache directory with a proper name and extension
            const pdfName = `Payment_Report_${new Date().getTime()}.pdf`;
            const newUri = (FileSystem as any).cacheDirectory + pdfName;
            
            await FileSystem.moveAsync({
                from: uri,
                to: newUri,
            });

            const isAvailable = await Sharing.isAvailableAsync();
            if (isAvailable) {
                await Sharing.shareAsync(newUri, {
                    mimeType: 'application/pdf',
                    dialogTitle: `Save Payment Report`,
                    UTI: 'com.adobe.pdf'
                });
            } else {
                console.log("Sharing Not Available", "Sharing is not available on this device.");
            }
        } catch (error) {
            console.error("Error generating report:", error);
            console.log("Error", "Failed to generate and download payment report.");
        }
    };

    const renderPaymentItem = ({ item }: { item: any }) => {
        const isCash = item.txn_ref && String(item.txn_ref).startsWith('CASH-');
        const paymentType = isCash ? 'Cash Payment' : 'UPI Payment';
        const rawStatus = (item.status || 'Pending').toLowerCase();
        let isSuccess = false;
        let badgeBg = '#FEF9C3';
        let badgeTextColor = '#CA8A04';
        let badgeIcon: any = 'time';

        switch (rawStatus) {
            case 'success':
            case 'paid':
            case 'verified':
                isSuccess = true;
                badgeBg = '#DCFCE7';
                badgeTextColor = '#15803D';
                badgeIcon = 'checkmark-circle';
                break;
            case 'failed':
            case 'rejected':
                isSuccess = false;
                badgeBg = '#FEE2E2';
                badgeTextColor = '#DC2626';
                badgeIcon = 'close-circle';
                break;
            case 'pending':
            default:
                isSuccess = false;
                badgeBg = '#FEF9C3';
                badgeTextColor = '#CA8A04';
                badgeIcon = 'time';
                break;
        }

        return (
            <View style={styles.paymentCard}>
                <View style={styles.cardHeader}>
                    <View>
                        <Text style={styles.tenantName}>{item.tenant_name || 'Tenant'}</Text>
                        <Text style={styles.propertyName}>{item.property_name}</Text>
                    </View>
                    <Text style={styles.amount}>₹{item.amount}</Text>
                </View>

                <View style={styles.paymentInfoRow}>
                    <View style={styles.typeBadge}>
                        <Ionicons name={isCash ? "cash-outline" : "qr-code-outline"} size={14} color="#6366F1" />
                        <Text style={styles.typeText}>{paymentType}</Text>
                    </View>
                    {item.payment_screenshot && (
                        <TouchableOpacity onPress={() => setSelectedImage(item.payment_screenshot)}>
                            <Image source={{ uri: item.payment_screenshot }} style={styles.thumbnail} />
                        </TouchableOpacity>
                    )}
                </View>

                <View style={styles.cardFooter}>
                    <View style={styles.dateRow}>
                        <Ionicons name="calendar-outline" size={14} color={COLORS.TEXT_LIGHT} />
                        <Text style={styles.dateText}>
                            {new Date(item.created_at).toLocaleDateString()}
                        </Text>
                    </View>
                    <View style={[styles.statusBadge, { backgroundColor: badgeBg }]}>
                        <Ionicons name={badgeIcon} size={14} color={isSuccess ? (COLORS.SUCCESS as any) : badgeTextColor} />
                        <Text style={[styles.statusText, { color: badgeTextColor }]}>{item.status || 'Pending'}</Text>
                    </View>
                </View>
            </View>
        );
    };

    if (loading) {
        return (
            <View style={styles.centered}>
                <ActivityIndicator size="large" color={COLORS.PRIMARY} />
            </View>
        );
    }

  if (isConnected === false && payments.length === 0) {
    return <OfflineView />;
  }

  return (
        <View style={styles.container}>
            <FocusAwareStatusBar barStyle="dark-content" />
            {/* Dynamic Status Bar Container - Visible ONLY when scrolling in white screen theme (#FFFFFF) */}
            {isScrolled && (
                <View
                    style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        right: 0,
                        height: statusBarHeight,
                        backgroundColor: '#FFFFFF',
                        zIndex: 1000,
                        borderBottomWidth: 1,
                        borderBottomColor: '#E2E8F0',
                    }}
                />
            )}

            <View style={[styles.header, { backgroundColor: '#FFFFFF', zIndex: 999, paddingTop: statusBarHeight + 12, paddingBottom: 16 }]}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <Ionicons name="arrow-back" size={24} color={COLORS.TEXT_PRIMARY} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>{t("payment_history") || "Payment History"}</Text>
                <TouchableOpacity onPress={downloadReport} style={styles.downloadBtn}>
                    <Ionicons name="download-outline" size={22} color={COLORS.PRIMARY || "#6366F1"} />
                </TouchableOpacity>
            </View>

            {/* Premium information banner showing active calendar month */}
            <View style={styles.monthBanner}>
                <Ionicons name="information-circle-outline" size={18} color="#4F46E5" />
                <Text style={styles.monthBannerText}>
                    {t("showing_all_payment_history") || "Showing all payment history"}
                </Text>
            </View>

            <FlatList
                data={payments}
                renderItem={renderPaymentItem}
                keyExtractor={(item, index) => index.toString()}
                contentContainerStyle={[
                    styles.listContainer,
                    payments.length === 0 && { flexGrow: 1, justifyContent: 'center' },
                ]}
                ListEmptyComponent={
                    <EmptyState
                        imageSource={require('../../../../../assets/images/empty_payments.png')}
                        title={t('no_payment_records') || 'No Payment Records'}
                        subtitle={t('no_payment_records_sub') || 'Rent receipts, security deposit vouchers, and transaction records will appear here.'}
                    />
                }
                scrollEventThrottle={16}
                onScroll={(e) => {
                    const y = e.nativeEvent.contentOffset.y;
                    if (y > 10 && !isScrolled) {
                        setIsScrolled(true);
                    } else if (y <= 10 && isScrolled) {
                        setIsScrolled(false);
                    }
                }}
                refreshing={loading}
                onRefresh={fetchPaymentHistory}
            />

            <Modal visible={!!selectedImage} transparent={true} onRequestClose={() => setSelectedImage(null)} animationType="fade">
                <View style={styles.modalOverlay}>
                    <TouchableOpacity style={styles.closeModalBtn} onPress={() => setSelectedImage(null)}>
                        <Ionicons name="close" size={32} color="#FFF" />
                    </TouchableOpacity>
                    {selectedImage && (
                        <Image source={{ uri: selectedImage }} style={styles.fullImage} resizeMode="contain" />
                    )}
                </View>
            </Modal>
        </View>
    );
}

