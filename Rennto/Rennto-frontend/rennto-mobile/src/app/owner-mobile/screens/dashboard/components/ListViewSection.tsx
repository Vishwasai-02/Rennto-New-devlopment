import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Tenant, Floor } from '../domain/building.types';
import { BUILDING_COLORS, getAvatarColor } from '../domain/building.constants';
import { floorStyles } from '../css/BuildingFloor.styles';
import { EmptyState } from '../../../../../components/common/EmptyState';
import { TenantDetailsModal } from './TenantDetailsModal';
import { useLanguage } from '../../../../../utils/LanguageContext';

interface ListViewSectionProps {
  tenants: (Tenant & { floorLabel?: string; roomLabel?: string })[];
  floor?: Floor;
  floors?: Floor[];
  activeFloorIndex?: number;
  onSelectFloor?: (index: number) => void;
  allTenants?: (Tenant & { floorLabel?: string; roomLabel?: string })[];
  onDeleteTenant: (tenantId: string) => void;
  onBlockTenant: (name: string, tenantId?: string) => void;
  onUnblockTenant?: (name: string) => void;
  isTenantBlocked?: (name: string) => boolean;
}

export const ListViewSection: React.FC<ListViewSectionProps> = ({
  tenants,
  floor,
  allTenants,
  onDeleteTenant,
  onBlockTenant,
  onUnblockTenant,
  isTenantBlocked,
}) => {
  const { t } = useLanguage();
  const [showAll, setShowAll] = useState(false);
  const [selectedTenant, setSelectedTenant] = useState<
    (Tenant & { floorLabel?: string; roomLabel?: string }) | null
  >(null);

  // Whenever the active floor changes, reset showAll to false so user sees the newly selected floor
  useEffect(() => {
    setShowAll(false);
  }, [floor?.id]);

  const displayTenants = showAll ? (allTenants || tenants) : tenants;

  return (
    <View style={floorStyles.roomGridCard}>
      {/* HEADER: TITLE + TENANTS COUNT + OPTIONAL VIEW ALL TOGGLE */}
      <View style={floorStyles.roomGridHeader}>
        <View style={floorStyles.roomGridTitleRow}>
          <Ionicons
            name="people-outline"
            size={20}
            color={BUILDING_COLORS.primary}
          />
          <Text style={floorStyles.roomGridTitle}>
            {showAll ? (t('all_tenants') || 'All Tenants') : `${floor?.label || t('floor') || 'Floor'} ${t('tenants') || 'Tenants'}`}
          </Text>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          {Boolean(allTenants && allTenants.length > 0) && (
            <TouchableOpacity
              onPress={() => setShowAll((prev) => !prev)}
              style={{
                backgroundColor: showAll ? BUILDING_COLORS.primary : '#F1F5F9',
                paddingHorizontal: 8,
                paddingVertical: 3,
                borderRadius: 12,
              }}
              activeOpacity={0.7}
            >
              <Text
                style={{
                  fontSize: 10,
                  fontWeight: '700',
                  color: showAll ? '#FFFFFF' : BUILDING_COLORS.grayText,
                }}
              >
                {showAll ? (t('by_floor') || 'By Floor') : (t('all') || 'All')}
              </Text>
            </TouchableOpacity>
          )}

          <Text style={floorStyles.roomGridSubtitle}>
            {displayTenants.length} {displayTenants.length === 1 ? (t('tenant') || 'Tenant') : (t('tenants') || 'Tenants')}
          </Text>
        </View>
      </View>

      {/* TENANTS LIST OR EMPTY STATE */}
      {displayTenants.length === 0 ? (
        <EmptyState
          imageSource={require('../../../../../../assets/images/empty_stay.png')}
          title={t('no_registered_tenants') || 'No Registered Tenants'}
          subtitle={
            showAll
              ? (t('no_tenants_registered') || 'No tenants registered in the building. Add new tenants or assign rooms.')
              : (t('no_tenants_on_floor') ? `${t('no_tenants_on_floor')} ${floor?.label || ''}` : `No tenants assigned to ${floor?.label || 'this floor'} yet.`)
          }
          compact
        />
      ) : (
        <View style={{ gap: 10 }}>
          {displayTenants.map((tenant) => {
            const avatarBg = getAvatarColor(tenant.name);
            const isBlocked =
              tenant.status === 'Blocked' ||
              Boolean(tenant.isBlocked) ||
              Boolean(isTenantBlocked?.(tenant.name));

            return (
              <TouchableOpacity
                key={tenant.id}
                onPress={() => setSelectedTenant(tenant)}
                activeOpacity={0.75}
                style={[
                  floorStyles.listTenantCard,
                  {
                    padding: 12,
                    borderRadius: 18,
                    marginBottom: 0,
                    backgroundColor: isBlocked ? '#FFF5F5' : '#FFFFFF',
                    borderColor: isBlocked ? '#FCA5A5' : '#F1F5F9',
                    borderWidth: 1,
                  },
                ]}
              >
                {/* TOP ROW: AVATAR, NAME, DETAILS & CALL */}
                <View style={floorStyles.listTenantTop}>
                  <View
                    style={[
                      floorStyles.listAvatar,
                      {
                        width: 38,
                        height: 38,
                        borderRadius: 19,
                        backgroundColor: isBlocked ? '#DC2626' : avatarBg,
                      },
                    ]}
                  >
                    <Text style={[floorStyles.listAvatarText, { fontSize: 15 }]}>
                      {(tenant.name || 'T').charAt(0).toUpperCase()}
                    </Text>
                  </View>

                  <View style={[floorStyles.listTenantInfo, { marginLeft: 10 }]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <Text style={[floorStyles.listTenantName, { fontSize: 14 }]} numberOfLines={1}>
                        {tenant.name}
                      </Text>
                      {isBlocked && (
                        <View style={{ backgroundColor: '#FEE2E2', paddingHorizontal: 5, paddingVertical: 1.5, borderRadius: 4 }}>
                          <Text style={{ color: '#DC2626', fontSize: 9, fontWeight: '800' }}>{t('blocked') || 'BLOCKED'}</Text>
                        </View>
                      )}
                    </View>
                    <Text style={[floorStyles.listTenantDetails, { fontSize: 11 }]}>
                      {tenant.floorLabel && showAll ? `${tenant.floorLabel} • ` : ''}
                      {tenant.roomLabel ? `${t('room') || 'Room'} ${tenant.roomLabel}` : 'Room N/A'}
                      {tenant.bed ? ` • ${t('bed') || 'Bed'} ${tenant.bed}` : ''}
                    </Text>
                  </View>

                  <TouchableOpacity
                    onPress={() => Linking.openURL(`tel:${tenant.phone}`).catch(() => {})}
                    style={[floorStyles.listCallBtn, { width: 34, height: 34, borderRadius: 17 }]}
                    activeOpacity={0.7}
                  >
                    <Ionicons name="call" size={16} color={BUILDING_COLORS.success} />
                  </TouchableOpacity>
                </View>

                {/* PROMINENT BLOCKED CANDIDATE BANNER */}
                {isBlocked && (
                  <View
                    style={{
                      backgroundColor: '#FEE2E2',
                      borderColor: '#FCA5A5',
                      borderWidth: 1,
                      borderRadius: 6,
                      paddingVertical: 4,
                      paddingHorizontal: 8,
                      marginTop: 6,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, flex: 1 }}>
                      <Ionicons name="ban" size={13} color="#DC2626" />
                      <Text style={{ color: '#DC2626', fontWeight: '800', fontSize: 11 }}>
                        {t('blocked_candidate') || 'Blocked candidate'}
                      </Text>
                    </View>
                    {onUnblockTenant && (
                      <TouchableOpacity
                        onPress={() => onUnblockTenant(tenant.name)}
                        style={{
                          backgroundColor: '#DC2626',
                          paddingHorizontal: 6,
                          paddingVertical: 2,
                          borderRadius: 4,
                        }}
                      >
                        <Text style={{ color: '#FFFFFF', fontSize: 10, fontWeight: '700' }}>Unblock</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                )}

                <View style={[floorStyles.listSeparator, { marginVertical: 8 }]} />

                {/* BOTTOM ROW: RENT / BED & ACTION BUTTONS */}
                <View style={floorStyles.listTenantBottom}>
                  <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap', flex: 1 }}>
                    {Boolean(tenant.rent) && (
                      <View style={[floorStyles.listMetaPill, { paddingVertical: 3, paddingHorizontal: 7, borderRadius: 8 }]}>
                        <Ionicons
                          name="cash"
                          size={12}
                          color={BUILDING_COLORS.primary}
                        />
                        <Text style={[floorStyles.listMetaText, { fontSize: 11 }]}>
                          {tenant.rent.startsWith('₹') ? tenant.rent : `₹${tenant.rent}`}
                        </Text>
                      </View>
                    )}
                    {Boolean(tenant.bed) && (
                      <View style={[floorStyles.listMetaPill, { paddingVertical: 3, paddingHorizontal: 7, borderRadius: 8 }]}>
                        <Ionicons
                          name="bed"
                          size={12}
                          color={BUILDING_COLORS.primaryLight}
                        />
                        <Text style={[floorStyles.listMetaText, { fontSize: 11 }]}>Bed {tenant.bed}</Text>
                      </View>
                    )}
                  </View>

                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    <TouchableOpacity
                      onPress={() => {
                        if (isBlocked && onUnblockTenant) {
                          onUnblockTenant(tenant.name);
                        } else {
                          onBlockTenant(tenant.name, tenant.id);
                        }
                      }}
                      style={[
                        floorStyles.listActionBtn,
                        {
                          width: 30,
                          height: 30,
                          borderRadius: 15,
                          backgroundColor: isBlocked
                            ? 'rgba(220, 38, 38, 0.15)'
                            : 'rgba(245, 158, 11, 0.1)',
                        },
                      ]}
                      activeOpacity={0.7}
                    >
                      <Ionicons
                        name={isBlocked ? 'ban' : 'ban-outline'}
                        size={14}
                        color={isBlocked ? '#DC2626' : BUILDING_COLORS.warning}
                      />
                    </TouchableOpacity>

                    <TouchableOpacity
                      onPress={() => onDeleteTenant(tenant.id)}
                      style={[
                        floorStyles.listActionBtn,
                        {
                          width: 30,
                          height: 30,
                          borderRadius: 15,
                          backgroundColor: 'rgba(239, 68, 68, 0.1)',
                        },
                      ]}
                      activeOpacity={0.7}
                    >
                      <Ionicons
                        name="trash-outline"
                        size={14}
                        color={BUILDING_COLORS.error}
                      />
                    </TouchableOpacity>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {/* POPUP MESSAGE: TENANT DETAILS MODAL */}
      <TenantDetailsModal
        visible={!!selectedTenant}
        tenant={selectedTenant}
        floor={floor}
        onClose={() => setSelectedTenant(null)}
      />
    </View>
  );
};

export default ListViewSection;
