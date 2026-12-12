import { Organization, Property, UserProfile } from '../../../src/types';

export const SECONDARY_ORG_ID = 'org-abu-dhabi-marina';

export const SECONDARY_ORG: Organization = {
  id: SECONDARY_ORG_ID,
  name: 'Abu Dhabi Marina Capital Holdings LLC',
  logo: 'https://images.unsplash.com/photo-1542314831-c6a4d2729a61?auto=format&fit=crop&w=120&h=120&q=80',
  businessEmail: 'leasing@abudhabimarina.ae',
  phone: '+971 2 612 8800',
  country: 'United Arab Emirates',
  city: 'Abu Dhabi',
  timeZone: 'Asia/Dubai (UTC+4)',
  defaultCurrency: 'AED',
  vatRate: 5,
  subscriptionPlan: 'Professional',
  status: 'active',
  createdAt: '2026-03-01T08:00:00Z',
  updatedAt: '2026-11-01T12:00:00Z',
};

export const SECONDARY_PROPERTIES: Property[] = [
  {
    id: 'prop-ad-corniche-01',
    organizationId: SECONDARY_ORG_ID,
    name: 'Al Reem Waterfront Marina Tower',
    type: 'Residential',
    description: 'Ultra-luxury high rise on Al Reem Island overlooking the Arabian Gulf.',
    address: 'Al Reem Island Central Boulevard',
    buildingName: 'Marina Tower 1',
    area: 'Al Reem Island',
    city: 'Abu Dhabi',
    country: 'United Arab Emirates',
    floors: 48,
    totalUnits: 180,
    occupiedUnits: 165,
    status: 'Active',
    coverImage: 'https://images.unsplash.com/photo-1542314831-c6a4d2729a61?auto=format&fit=crop&w=800&q=80',
    amenities: ['Private Marina Berth', 'Infinity Pool', '24/7 Concierge'],
    createdAt: '2026-03-05T10:00:00Z',
  },
];

export const SECONDARY_USERS: UserProfile[] = [
  {
    uid: 'user-abudhabi-manager-01',
    organizationId: SECONDARY_ORG_ID,
    email: 'khalid@abudhabimarina.ae',
    fullName: 'Khalid Al-Nuaimi',
    role: 'PROPERTY_MANAGER',
    status: 'active',
    createdAt: '2026-03-05T10:00:00Z',
  },
];
