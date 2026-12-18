import React from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../../../../../utils/LanguageContext';
import { localizeBedText } from '../../../../../utils/translations/domainLabels';
import { Tenant } from '../domain/building.types';
import { BUILDING_COLORS } from '../domain/building.constants';
import { modalStyles } from '../css/BuildingModals.styles';

interface TenantsListModalProps {
  visible: boolean;
  tenants: Tenant[];
  totalBeds?: number;
  onClose: () => void;
  onDeleteTenant: (tenantId: string) => void;
  onBlockTenant: (tenantName: string, tenantId?: string) => void;
  onUnblockTenant?: (tenantName: string) => void;
  isTenantBlocked?: (name: string) => boolean;
  onAddTenantPress?: () => void;
}

export const TenantsListModal: React.FC<TenantsListModalProps> = ({
  visible,
  tenants,
  totalBeds,
  onClose,
  onDeleteTenant,
  onBlockTenant,
  onUnblockTenant,
  isTenantBlocked,
  onAddTenantPress,
}) => {
  const { t: tr } = useLanguage();
  const isRoomFull = totalBeds !== undefined && tenants.length >= Math.max(1, totalBeds);
  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={modalStyles.popupOverlay}>
        <View style={modalStyles.popupCard}>
          {/* HEADER */}
          <View style={modalStyles.popupHeader}>
            <Text style={modalStyles.popupTitle}>{tr('current_occupants')}</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons
                name="close-circle"
                size={26}
                color={BUILDING_COLORS.lightGray}
              />
            </TouchableOpacity>
          </View>

          {/* LIST */}
          <ScrollView
            style={{ padding: 16 }}
            contentContainerStyle={{ paddingBottom: 24 }}
          >
            {tenants.map((t) => {
              const isBlocked =
                t.status === 'Blocked' ||
                Boolean(t.isBlocked) ||
                Boolean(isTenantBlocked?.(t.name));

              return (
                <View
                  key={t.id}
                  style={[
                    modalStyles.tenantItemCard,
                    isBlocked && { borderColor: '#FCA5A5', borderWidth: 1.5, backgroundColor: '#FFF5F5' },
                  ]}
                >
                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <View style={{ flex: 1, marginRight: 8 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text
                          style={{
                            fontSize: 16,
                            fontWeight: '800',
                            color: BUILDING_COLORS.darkText,
                          }}
                        >
                          {t.name}
                        </Text>
                        {isBlocked && (
                          <View style={{ backgroundColor: '#FEE2E2', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 }}>
                            <Text style={{ color: '#DC2626', fontSize: 10, fontWeight: '800' }}>
                              {tr('blocked_upper')}
                            </Text>
                          </View>
                        )}
                      </View>
                      <Text
                        style={{
                          fontSize: 13,
                          color: BUILDING_COLORS.grayText,
                          marginTop: 2,
                        }}
                      >
                        {localizeBedText(String(t.bed), tr)} • {t.phone}
                        {t.rent ? ` • ${t.rent.startsWith('₹') ? t.rent : `₹${t.rent}`}${tr('per_mo')}` : ''}
                      </Text>
                      {Boolean(t.checkIn || t.aadharId) && (
                        <Text
                          style={{
                            fontSize: 11,
                            color: '#64748B',
                            marginTop: 3,
                          }}
                        >
                          {t.checkIn ? `${tr('joined_prefix')}: ${t.checkIn}` : ''}
                          {t.checkIn && t.aadharId ? ' • ' : ''}
                          {t.aadharId ? `${tr('aadhaar_short_label')}: ${t.aadharId}` : ''}
                        </Text>
                      )}

                      {/* PROMINENT YOU BLOCKED THIS CANDIDATE BADGE */}
                      {isBlocked && (
                        <View
                          style={{
                            backgroundColor: '#FEE2E2',
                            borderColor: '#FCA5A5',
                            borderWidth: 1,
                            borderRadius: 6,
                            paddingVertical: 3,
                            paddingHorizontal: 8,
                            marginTop: 6,
                            flexDirection: 'row',
                            alignItems: 'center',
                            alignSelf: 'flex-start',
                            gap: 5,
                          }}
                        >
                          <Ionicons name="ban" size={13} color="#DC2626" />
                          <Text style={{ color: '#DC2626', fontSize: 12, fontWeight: '700' }}>
                            {tr('you_blocked_candidate')}
                          </Text>
                        </View>
                      )}
                    </View>

                    <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                      <TouchableOpacity
                        onPress={() => Linking.openURL(`tel:${t.phone}`).catch(() => {})}
                        style={{
                          padding: 8,
                          borderRadius: 10,
                          backgroundColor: BUILDING_COLORS.successLight,
                        }}
                      >
                        <Ionicons
                          name="call"
                          size={16}
                          color={BUILDING_COLORS.success}
                        />
                      </TouchableOpacity>

                      <TouchableOpacity
                        onPress={() => {
                          if (isBlocked && onUnblockTenant) {
                            onUnblockTenant(t.name);
                          } else {
                            onBlockTenant(t.name, t.id);
                          }
                        }}
                        style={{
                          padding: 8,
                          borderRadius: 10,
                          backgroundColor: isBlocked
                            ? 'rgba(220, 38, 38, 0.15)'
                            : 'rgba(245, 158, 11, 0.1)',
                        }}
                      >
                        <Ionicons
                          name={isBlocked ? 'ban' : 'ban-outline'}
                          size={16}
                          color={isBlocked ? '#DC2626' : BUILDING_COLORS.warning}
                        />
                      </TouchableOpacity>

                      <TouchableOpacity
                        onPress={() => onDeleteTenant(t.id)}
                        style={{
                          padding: 8,
                          borderRadius: 10,
                          backgroundColor: 'rgba(239, 68, 68, 0.1)',
                        }}
                      >
                        <Ionicons
                          name="trash-outline"
                          size={16}
                          color={BUILDING_COLORS.error}
                        />
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              );
            })}
          </ScrollView>

          {/* BOTTOM ACTION: ADD TENANT MANUALLY ONLY WHEN VACANT BEDS REMAIN */}
          <View style={{ padding: 16, borderTopWidth: 1, borderTopColor: '#F1F5F9' }}>
            {isRoomFull ? (
              <View
                style={{
                  backgroundColor: '#F0FDF4',
                  borderWidth: 1,
                  borderColor: '#BBF7D0',
                  paddingVertical: 11,
                  paddingHorizontal: 14,
                  borderRadius: 12,
                  flexDirection: 'row',
                  justifyContent: 'center',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <Ionicons name="checkmark-circle" size={18} color={BUILDING_COLORS.success} />
                <Text style={{ color: '#15803D', fontWeight: '700', fontSize: 13 }}>
                  {totalBeds === 1
                    ? tr('single_bed_occupied')
                    : tr('all_beds_occupied_ratio', {
                        occupied: String(tenants.length),
                        total: String(totalBeds),
                      })}
                </Text>
              </View>
            ) : (
              <TouchableOpacity
                style={{
                  backgroundColor: BUILDING_COLORS.primary,
                  paddingVertical: 12,
                  paddingHorizontal: 16,
                  borderRadius: 12,
                  flexDirection: 'row',
                  justifyContent: 'center',
                  alignItems: 'center',
                  gap: 8,
                }}
                onPress={() => {
                  onClose();
                  onAddTenantPress?.();
                }}
                activeOpacity={0.8}
              >
                <Ionicons name="person-add" size={18} color="#FFFFFF" />
                <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 14 }}>
                  {tr('add_tenant_manually_btn')}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default TenantsListModal;
