export type IssueSeverity = 'High' | 'Medium' | 'Low';
export type IssueStatus = 'Open' | 'In Progress' | 'Resolved';
export type IssueFilter = 'All' | IssueSeverity | 'Resolved';

export interface IssueItem {
  id: string;
  title: string;
  category: string;
  severity: IssueSeverity;
  status: IssueStatus;
  createdAt: string;
  description?: string;
  imageUri?: string;
  ownerNote?: string;
  resolvedAt?: string;
  resolvedAtIso?: string;
  canReopen?: boolean;
}
