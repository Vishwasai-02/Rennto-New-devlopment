export type IssueFilter = 'All' | 'Pending' | 'In Progress' | 'Completed';

export interface IssueStatusCardConfig {
  key: IssueFilter;
  label: string;
  countKey: 'all' | 'pending' | 'inProgress' | 'completed';
  bgColor: string;
  borderColor: string;
  textColor: string;
  numberColor: string;
}
