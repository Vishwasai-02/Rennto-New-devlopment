import React, { useState, useEffect } from 'react';
import { View, Text, Image, TouchableOpacity, Modal } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../../../../../utils/LanguageContext';
import {
  localizeIssueCategory,
  localizeIssueSeverity,
} from '../../../../../utils/translations/domainLabels';
import { IssueItem } from '../domain/issues.types';
import styles from '../TenantIssuesScreen.styles';

interface TenantIssueItemCardProps {
  item: IssueItem;
  onReopen?: (issueId: string) => void;
}

const STATUS_STYLES: Record<string, { bg: string; text: string; labelKey: string }> = {
  Open: { bg: '#FEF3C7', text: '#D97706', labelKey: 'pending_status_short' },
  'In Progress': { bg: '#DBEAFE', text: '#2563EB', labelKey: 'in_progress_status' },
  Resolved: { bg: '#DCFCE7', text: '#16A34A', labelKey: 'resolved_status' },
};

export const TenantIssueItemCard: React.FC<TenantIssueItemCardProps> = ({ item, onReopen }) => {
  const { t } = useLanguage();
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const statusTheme = STATUS_STYLES[item.status] || STATUS_STYLES.Open;

  useEffect(() => {
    if (item.status !== 'Resolved' || !item.resolvedAtIso) return;
    const timer = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(timer);
  }, [item.status, item.resolvedAtIso]);

  return (
    <View style={styles.issueItemCard}>
      <View style={styles.issueCardTop}>
        <Text style={[styles.issueItemTitle, { flex: 1, marginRight: 8 }]}>{item.title}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View
            style={{
              backgroundColor: statusTheme.bg,
              paddingHorizontal: 8,
              paddingVertical: 3,
              borderRadius: 6,
            }}
          >
            <Text style={{ fontSize: 11, fontWeight: '700', color: statusTheme.text }}>
              {t(statusTheme.labelKey)}
            </Text>
          </View>
          <View
            style={[
              styles.severityBadge,
              item.severity === 'High' && styles.severityHigh,
              item.severity === 'Medium' && styles.severityMedium,
              item.severity === 'Low' && styles.severityLow,
            ]}
          >
            <Text
              style={[
                styles.severityText,
                item.severity === 'High' && styles.severityTextHigh,
                item.severity === 'Medium' && styles.severityTextMedium,
                item.severity === 'Low' && styles.severityTextLow,
              ]}
            >
              {localizeIssueSeverity(item.severity, t)}
            </Text>
          </View>
        </View>
      </View>

      {item.description ? (
        <Text
          style={{
            fontSize: 13,
            color: '#64748B',
            marginTop: 4,
            marginBottom: 8,
            lineHeight: 18,
          }}
          numberOfLines={3}
        >
          {item.description}
        </Text>
      ) : null}

      {item.ownerNote ? (
        <View
          style={{
            backgroundColor: '#F8FAFC',
            borderLeftWidth: 3,
            borderLeftColor: '#6D28D9',
            paddingHorizontal: 10,
            paddingVertical: 6,
            borderRadius: 6,
            marginBottom: 8,
          }}
        >
          <Text style={{ fontSize: 11, fontWeight: '700', color: '#6D28D9', marginBottom: 2 }}>
            {t('owner_note_label')}
          </Text>
          <Text style={{ fontSize: 12, color: '#334155' }}>{item.ownerNote}</Text>
        </View>
      ) : null}

      {/* Attached Photo of Problem Thumbnail */}
      {item.imageUri ? (
        <View style={{ marginTop: 4, marginBottom: 10 }}>
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={() => setIsPreviewOpen(true)}
            style={{
              borderRadius: 10,
              overflow: 'hidden',
              backgroundColor: '#F1F5F9',
              position: 'relative',
              borderWidth: 1,
              borderColor: '#E2E8F0',
            }}
          >
            <Image
              source={{ uri: item.imageUri }}
              style={{ width: '100%', height: 130, borderRadius: 9 }}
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
                {t('photo_label')}
              </Text>
            </View>
          </TouchableOpacity>
        </View>
      ) : null}

      <View style={styles.issueCardBottom}>
        <View style={styles.categoryBadge}>
          <Text style={styles.categoryBadgeText}>{localizeIssueCategory(item.category, t)}</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          {item.status === 'Resolved' && onReopen && (() => {
            const withinOneHour = item.resolvedAtIso
              ? nowMs - new Date(item.resolvedAtIso).getTime() <= 60 * 60 * 1000
              : item.canReopen ?? true;
            return (
              <TouchableOpacity
                onPress={() => onReopen(item.id)}
                disabled={!withinOneHour}
                activeOpacity={0.75}
                style={{
                  backgroundColor: withinOneHour ? '#F5F3FF' : '#F1F5F9',
                  borderWidth: 1,
                  borderColor: withinOneHour ? '#DDD6FE' : '#E2E8F0',
                  paddingHorizontal: 10,
                  paddingVertical: 4,
                  borderRadius: 6,
                  opacity: withinOneHour ? 1 : 0.6,
                }}
              >
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: '700',
                    color: withinOneHour ? '#6D28D9' : '#64748B',
                  }}
                >
                  {withinOneHour ? t('reopen_btn') : t('reopen_expired_btn')}
                </Text>
              </TouchableOpacity>
            );
          })()}
          <Text style={styles.issueDateText}>{item.createdAt}</Text>
        </View>
      </View>

      {/* Fullscreen Modal View for Problem Photo */}
      {item.imageUri && (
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
              source={{ uri: item.imageUri }}
              style={{ width: '100%', height: '70%', borderRadius: 14 }}
              resizeMode="contain"
            />

            <View style={{ marginTop: 16, alignItems: 'center' }}>
              <Text style={{ color: '#FFFFFF', fontSize: 15, fontWeight: '700' }}>
                {item.title}
              </Text>
              <Text style={{ color: '#94A3B8', fontSize: 12, marginTop: 4 }}>
                {localizeIssueCategory(item.category, t)} •{' '}
                {t('severity_display', { severity: localizeIssueSeverity(item.severity, t) })}
              </Text>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
};
