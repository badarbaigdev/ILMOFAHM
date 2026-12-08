export type PublicSiteSettings = {
  showcaseEnabled: boolean;
  reviewsEnabled: boolean;
  notificationsEnabled: boolean;
  headlinesEnabled: boolean;
  maxSchoolsShowcase: number;
  maxReviewsHome: number;
  sliderAutoplay: boolean;
  sliderIntervalMs: number;
};

export type PublicSiteSection = {
  key: string;
  title: string;
  description: string;
  isEnabled: boolean;
  sortOrder: number;
};

export type PublicSchoolCard = {
  id: string;
  name: string;
  slug: string | null;
  coverImageUrl: string | null;
  logoUrl: string | null;
  addressLine: string | null;
  city: string | null;
  region: string | null;
  postcode: string | null;
  institutionLabel: string | null;
  websiteUrl: string | null;
  adminReview: string | null;
  averageRating: number | null;
  reviewCount: number;
  includeInShowcase: boolean;
  showcaseSortOrder: number;
};

export type PublicReviewCard = {
  id: string;
  schoolId: string;
  schoolName: string;
  rating: number;
  body: string;
  reviewerDisplayName: string;
  submittedAt: string;
};

export type PublicNotificationCard = {
  id: string;
  title: string;
  description: string;
  imageUrl: string | null;
  category: string;
  startsAt: string;
  endsAt: string | null;
  priority: number;
};

export type PublicHeadlineCard = {
  id: string;
  title: string;
  shortDescription: string;
  fullDescription: string | null;
  bannerImageUrl: string | null;
  startsAt: string;
  endsAt: string | null;
  priority: number;
};

export type PublicSitePayload = {
  settings: PublicSiteSettings;
  sections: PublicSiteSection[];
  schools: PublicSchoolCard[];
  showcaseSchools: PublicSchoolCard[];
  reviews: PublicReviewCard[];
  notifications: PublicNotificationCard[];
  headlines: PublicHeadlineCard[];
  generatedAt: string;
};

export type SchoolDisplayAdminRow = {
  schoolId: string;
  name: string;
  slug: string | null;
  status: string;
  city: string | null;
  region: string | null;
  logoUrl: string | null;
  listingStatus: string;
  submittedAt: string | null;
  submittedAdminReview: string | null;
  listingReviewNotes: string | null;
  isPublicVisible: boolean;
  showLogo: boolean;
  includeInShowcase: boolean;
  showcaseSortOrder: number;
  averageRating: number | null;
  publishedReviewCount: number;
  updatedAt: string;
};

export type ReviewAdminRow = {
  id: string;
  schoolId: string;
  schoolName: string;
  reviewerDisplayName: string | null;
  body: string;
  rating: number;
  moderationStatus: string;
  isPubliclyVisible: boolean;
  submittedAt: string;
  reviewedAt: string | null;
};

export type NotificationAdminRow = {
  id: string;
  title: string;
  description: string;
  imageUrl: string | null;
  category: string;
  publicationStatus: string;
  isActive: boolean;
  startsAt: string;
  endsAt: string | null;
  displayPriority: number;
  sortOrder: number;
};

export type HeadlineAdminRow = {
  id: string;
  title: string;
  shortDescription: string;
  fullDescription: string | null;
  bannerImageUrl: string | null;
  publicationStatus: string;
  isActive: boolean;
  startsAt: string;
  endsAt: string | null;
  displayPriority: number;
  sortOrder: number;
};

export type PublicSiteOverviewStats = {
  totalSchools: number;
  publicVisibleSchools: number;
  hiddenSchools: number;
  totalReviews: number;
  approvedReviews: number;
  pendingReviews: number;
  publishedReviews: number;
  activeNotifications: number;
  activeHeadlines: number;
  enabledSections: number;
  disabledSections: number;
};
