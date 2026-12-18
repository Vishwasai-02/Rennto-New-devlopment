import { SharingType, AmenityConfig } from '../HostelDetailsScreen/hostel.data';

export interface HeaderImagesSectionProps {
  topInset?: number;
  onBack: () => void;
  onShare: () => void;
  images?: any[];
  showFloatingHeader?: boolean;
}

export interface ThumbnailItem {
  id: string;
  source: any;
  title: string;
  category: string;
}

export interface HostelDetailsSectionProps {
  title: string;
  category: string;
  ownerName?: string;
  statusBadge?: string;
  monthlyPrice: number;
  startingPrice?: number;
  selectedSharing: SharingType;
  isAcSelected: boolean;
  onSelectSharing: (plan: SharingType) => void;
  onToggleAc: (isAc: boolean) => void;
  onScheduleVisit?: () => void;
  wardenPhone?: string;
  onCall?: () => void;
  onWhatsApp?: () => void;
  aboutText?: string;
  baseRent?: number;
  acExtraCharge?: number;
  securityDeposit?: string | number;
  plans?: any[];
  sharingTypesText?: string;
  hasAcSupport?: boolean;
  hasNonAcSupport?: boolean;
}

export type DetailsSectionProps = HostelDetailsSectionProps;

export interface AmenitiesFacilitiesSectionProps {
  customAmenities?: AmenityConfig[];
  facilities?: string[];
}

export interface LocationSectionProps {
  address?: string;
  title?: string;
  mapImage?: any;
  onOpenMap?: () => void;
}

export interface LandmarkItem {
  name: string;
  distance: string;
  icon: string;
}
