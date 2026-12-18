import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Image, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../../../../../utils/LanguageContext';
import { localizeFloorText, localizeRoomText } from '../../../../../utils/translations/domainLabels';
import { Issue, IssueStatus } from '../../../../../context/IssuesContext';
import { issueStyles } from '../css/IssuesScreen.styles';

interface IssueItemCardProps {
  issue: Issue;
  onUpdateStatus: (id: string, status: IssueStatus) => void;
}

const STATUS_THEMES: Record<
  IssueStatus,
  { bg: string; text: string; border: string; labelKey: string }
> = {
  Pending: { bg: '#FEF3C7', text: '#D97706', border: '#F59E0B', labelKey: 'pending_status_short' },
  'In Progress': { bg: '#DBEAFE', text: '#2563EB', border: '#3B82F6', labelKey: 'in_progress_status' },
  Completed: { bg: '#DCFCE7', text: '#16A34A', border: '#22C55E', labelKey: 'resolved_status' },
};

export const IssueItemCard: React.FC<IssueItemCardProps> = ({
  issue,
  onUpdateStatus,
}) => {
  const { t } = useLanguage();
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const theme = STATUS_THEMES[issue.status] || STATUS_THEMES.Pending;

  return (
    <View style={issueStyles.issueCard}>
      {/* TOP ROW: AVATAR, TENANT INFO & STATUS BADGE */}
      <View style={issueStyles.issueCardTop}>
        <View style={issueStyles.issueTenantWrap}>
          <View style={issueStyles.tenantAvatar}>
            <Text style={issueStyles.tenantAvatarText}>
              {(issue.tenantName || 'T').charAt(0).toUpperCase()}
            </Text>
          </View>
          <View>
            <Text style={issueStyles.tenantName}>{issue.tenantName}</Text>
            <Text style={issueStyles.tenantRoom}>
              {issue.propertyName ? `${issue.propertyName} • ` : ''}
              {issue.roomNo ? localizeRoomText(issue.roomNo, t) : t('not_available')}
              {issue.floorNo ? ` • ${localizeFloorText(issue.floorNo, t)}` : ''}
            </Text>
          </View>
        </View>

        <View style={[issueStyles.statusBadge, { backgroundColor: theme.bg }]}>
          <Text style={[issueStyles.statusBadgeText, { color: theme.text }]}>
            {t(theme.labelKey)}
          </Text>
        </View>
      </View>

      {/* ISSUE TITLE & DESCRIPTION */}
      <Text style={issueStyles.issueTitle}>{issue.title}</Text>
      {Boolean(issue.description) && (
        <Text style={issueStyles.issueDesc}>{issue.description}</Text>
      )}

      {/* ATTACHED PHOTO FROM TENANT */}
      {Boolean(issue.imageUri) && (
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={() => setIsPreviewOpen(true)}
          style={{
            marginTop: 6,
            marginBottom: 10,
            borderRadius: 10,
            overflow: 'hidden',
            backgroundColor: '#F1F5F9',
            borderWidth: 1,
            borderColor: '#E2E8F0',
            position: 'relative',
          }}
        >
          <Image
            source={{ uri: issue.imageUri }}
            style={{ width: '100%', height: 140 }}
            resizeMode="cover"
          />
          <View
            style={{
              position: 'absolute',
              bottom: 6,
              right: 6,
              backgroundColor: 'rgba(15, 23, 42, 0.75)',
              borderRadius: 6,
              paddingHorizontal: 8,
              paddingVertical: 4,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 4,
            }}
          >
            <Ionicons name="camera-outline" size={13} color="#FFFFFF" />
            <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '700' }}>
              {t('view_photo')}
            </Text>
          </View>
        </TouchableOpacity>
      )}

      {Boolean(issue.imageUri) && (
        <Modal
          visible={isPreviewOpen}
          transparent
          animationType="fade"
          onRequestClose={() => setIsPreviewOpen(false)}
        >
          <View
            style={{
              flex: 1,
              backgroundColor: 'rgba(0, 0, 0, 0.94)',
              justifyContent: 'center',
              alignItems: 'center',
              padding: 16,
            }}
          >
            <TouchableOpacity
              style={{
                position: 'absolute',
                top: 50,
                right: 20,
                zIndex: 20,
                padding: 8,
                backgroundColor: 'rgba(255, 255, 255, 0.2)',
                borderRadius: 20,
              }}
              onPress={() => setIsPreviewOpen(false)}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons name="close" size={24} color="#FFFFFF" />
            </TouchableOpacity>

            <Image
              source={{ uri: issue.imageUri }}
              style={{ width: '100%', height: '70%', borderRadius: 14 }}
              resizeMode="contain"
            />
            <Text style={{ color: '#FFFFFF', fontSize: 15, fontWeight: '700', marginTop: 14 }}>
              {issue.title}
            </Text>
          </View>
        </Modal>
      )}

      {/* FOOTER: CREATED DATE & QUICK STATUS UPDATE BUTTONS */}
      <View style={issueStyles.issueFooter}>
        <Text style={issueStyles.issueDate}>
          {t('raised_prefix')}: {issue.createdAt}
        </Text>

        <View style={issueStyles.actionBtnsRow}>
          {issue.status !== 'In Progress' && issue.status !== 'Completed' && (
            <TouchableOpacity
              onPress={() => onUpdateStatus(issue.id, 'In Progress')}
              style={issueStyles.statusActionBtn}
              activeOpacity={0.7}
            >
              <Text style={issueStyles.statusActionText}>{t('start_work')}</Text>
            </TouchableOpacity>
          )}

          {issue.status !== 'Completed' && (
            <TouchableOpacity
              onPress={() => onUpdateStatus(issue.id, 'Completed')}
              style={[issueStyles.statusActionBtn, { backgroundColor: '#DCFCE7' }]}
              activeOpacity={0.7}
            >
              <Text style={[issueStyles.statusActionText, { color: '#16A34A' }]}>
                {t('resolve_action')}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
};

export default IssueItemCard;
