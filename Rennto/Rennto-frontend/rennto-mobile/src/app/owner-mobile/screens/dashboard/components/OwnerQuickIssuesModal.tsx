import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { Feather, Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../../../../../utils/LanguageContext';
import { localizeFloorText, localizeRoomText } from '../../../../../utils/translations/domainLabels';
import { Issue } from '../../../../../context/IssuesContext';

interface OwnerQuickIssuesModalProps {
  visible: boolean;
  onClose: () => void;
  issues: Issue[];
  onSelectIssue: (issue: Issue) => void;
  onViewAllIssues: () => void;
  onMarkAllRead?: () => void;
}

export const OwnerQuickIssuesModal: React.FC<OwnerQuickIssuesModalProps> = ({
  visible,
  onClose,
  issues,
  onSelectIssue,
  onViewAllIssues,
  onMarkAllRead,
}) => {
  const { t } = useLanguage();
  const pendingIssues = issues.filter((i) => i.status !== 'Completed');
  const displayIssues = pendingIssues.length > 0 ? pendingIssues : issues;
  const localizeStatus = (status: string) => {
    if (status === 'Completed' || status === 'Resolved') return t('resolved_status');
    if (status === 'In Progress') return t('in_progress_status');
    return t('pending_status_short');
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <View style={styles.cardContainer}>
          {/* Header */}
          <View style={styles.headerRow}>
            <View style={styles.titleWrap}>
              <View style={styles.bellIconWrap}>
                <Ionicons name="notifications" size={18} color="#7C3AED" />
              </View>
              <View>
                <Text style={styles.modalTitle}>{t('tenant_complaints')}</Text>
                <Text style={styles.modalSubtitle}>
                  {t('active_issues_count', { count: String(displayIssues.length) })}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              onPress={onClose}
              style={styles.closeBtn}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather name="x" size={20} color="#64748B" />
            </TouchableOpacity>
          </View>

          {/* Issues List (Short View) */}
          <ScrollView
            style={styles.issuesScroll}
            showsVerticalScrollIndicator={false}
          >
            {displayIssues.length > 0 ? (
              displayIssues.map((item) => (
                <TouchableOpacity
                  key={item.id}
                  style={styles.issueItemCard}
                  activeOpacity={0.75}
                  onPress={() => {
                    onSelectIssue(item);
                    onClose();
                  }}
                >
                  <View style={styles.itemTopRow}>
                    <View style={styles.itemTitleRow}>
                      <View style={styles.redDot} />
                      <Text style={styles.itemTitle} numberOfLines={1}>
                        {item.title}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.statusPill,
                        {
                          backgroundColor:
                            item.status === 'Completed'
                              ? '#DCFCE7'
                              : item.status === 'In Progress'
                              ? '#FEF3C7'
                              : '#FEE2E2',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusText,
                          {
                            color:
                              item.status === 'Completed'
                                ? '#16A34A'
                                : item.status === 'In Progress'
                                ? '#D97706'
                                : '#DC2626',
                          },
                        ]}
                      >
                        {localizeStatus(item.status)}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.itemBottomRow}>
                    <Text style={styles.itemLocationText}>
                      {localizeRoomText(item.roomNo || '102', t)} ({localizeFloorText(item.floorNo || '1', t)}) • {item.tenantName}
                    </Text>
                    <Text style={styles.itemTimeText}>{item.createdAt}</Text>
                  </View>
                </TouchableOpacity>
              ))
            ) : (
              <View style={styles.emptyContainer}>
                <View style={styles.emptyIconCircle}>
                  <Feather name="bell-off" size={32} color="#7C3AED" />
                </View>
                <Text style={styles.emptyTitle}>{t('no_notifications')}</Text>
                <Text style={styles.emptySubtitle}>{t('all_caught_up')}</Text>
              </View>
            )}
          </ScrollView>

          {/* Footer Actions */}
          <View style={styles.footerRow}>
            {onMarkAllRead && displayIssues.length > 0 ? (
              <TouchableOpacity
                style={styles.markReadBtn}
                onPress={onMarkAllRead}
                activeOpacity={0.7}
              >
                <Text style={styles.markReadText}>{t('mark_read')}</Text>
              </TouchableOpacity>
            ) : null}

            <TouchableOpacity
              style={styles.viewAllBtn}
              onPress={() => {
                onClose();
                onViewAllIssues();
              }}
              activeOpacity={0.8}
            >
              <Text style={styles.viewAllBtnText}>{t('open_issues_screen')}</Text>
              <Ionicons name="arrow-forward" size={15} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  cardContainer: {
    width: '100%',
    maxHeight: '75%',
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    padding: 18,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 8,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    marginBottom: 12,
  },
  titleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  bellIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F5F3FF',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  modalSubtitle: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  closeBtn: {
    padding: 6,
    borderRadius: 16,
    backgroundColor: '#F8FAFC',
  },
  issuesScroll: {
    maxHeight: 280,
  },
  issueItemCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  itemTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  itemTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    paddingRight: 8,
  },
  redDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#EF4444',
  },
  itemTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E293B',
    flex: 1,
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  itemBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemLocationText: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  itemTimeText: {
    fontSize: 11,
    color: '#94A3B8',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
  },
  emptyIconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: '#F5F3FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  emptySubtitle: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 2,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  markReadBtn: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
  },
  markReadText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  viewAllBtn: {
    flex: 1,
    backgroundColor: '#7C3AED',
    paddingVertical: 11,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  viewAllBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
});

export default OwnerQuickIssuesModal;
