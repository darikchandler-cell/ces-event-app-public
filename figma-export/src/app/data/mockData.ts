// Mock data for CES Event Navigator

export type StripZone = 'north' | 'central' | 'south' | 'convention' | 'downtown' | 'airport' | 'off-strip';

export interface Event {
  id: string;
  title: string;
  location: string;
  address: string;
  startTime: Date;
  endTime: Date;
  zone: StripZone;
  description: string;
  lat: number;
  lng: number;
  imageUrl?: string;
}

export interface UserRoute {
  id: string;
  name: string;
  events: string[];
  totalTime: number;
  totalDistance: number;
  created: Date;
}

export const zoneColors = {
  north: '#ef4444',        // Red - Primary danger color
  central: '#3b82f6',      // Blue - Primary color
  south: '#10b981',        // Green - Secondary/success color
  convention: '#8b5cf6',   // Purple - Chart color
  downtown: '#f59e0b',     // Amber - Warning color
  airport: '#06b6d4',      // Cyan - Info/teal variant
  'off-strip': '#6b7280'   // Gray - Neutral
};

export const zoneNames = {
  north: 'North Strip',
  central: 'Central Strip',
  south: 'South Strip',
  convention: 'Convention Center',
  downtown: 'Downtown',
  airport: 'Airport Area',
  'off-strip': 'Off-Strip'
};

/**
 * Gets the display name for a zone, with special handling for LVCC
 */
export function getZoneDisplayName(zone: StripZone, location?: string): string {
  if (zone === 'convention' && location) {
    const locationLower = location.toLowerCase();
    if (locationLower.includes('lvcc') || locationLower.includes('las vegas convention center')) {
      return 'LVCC';
    }
  }
  return zoneNames[zone] || zoneNames['off-strip'];
}

// Mock events for CES
export const mockEvents: Event[] = [
  {
    id: '1',
    title: 'AI & Machine Learning Summit',
    location: 'Wynn Las Vegas',
    address: '3131 S Las Vegas Blvd, Las Vegas, NV 89109',
    startTime: new Date(Date.now() + 2 * 60 * 60 * 1000), // 2 hours from now
    endTime: new Date(Date.now() + 4 * 60 * 60 * 1000),
    zone: 'north',
    description: 'Explore the latest developments in artificial intelligence and machine learning. Industry leaders will showcase cutting-edge AI applications and discuss the future of intelligent systems.',
    lat: 36.1272,
    lng: -115.1657
  },
  {
    id: '2',
    title: 'Automotive Tech Showcase',
    location: 'The Venetian',
    address: '3355 S Las Vegas Blvd, Las Vegas, NV 89109',
    startTime: new Date(Date.now() + 3.5 * 60 * 60 * 1000),
    endTime: new Date(Date.now() + 5.5 * 60 * 60 * 1000),
    zone: 'north',
    description: 'Discover the future of transportation with autonomous vehicles, electric cars, and innovative mobility solutions.',
    lat: 36.1212,
    lng: -115.1698
  },
  {
    id: '3',
    title: '5G & Connectivity Forum',
    location: 'Caesars Palace',
    address: '3570 S Las Vegas Blvd, Las Vegas, NV 89109',
    startTime: new Date(Date.now() + 1 * 60 * 60 * 1000),
    endTime: new Date(Date.now() + 3 * 60 * 60 * 1000),
    zone: 'central',
    description: 'Learn about the latest in 5G technology, IoT connectivity, and next-generation wireless networks.',
    lat: 36.1162,
    lng: -115.1745
  },
  {
    id: '4',
    title: 'Smart Home Revolution',
    location: 'Bellagio',
    address: '3600 S Las Vegas Blvd, Las Vegas, NV 89109',
    startTime: new Date(Date.now() + 5 * 60 * 60 * 1000),
    endTime: new Date(Date.now() + 7 * 60 * 60 * 1000),
    zone: 'central',
    description: 'Experience the latest in smart home technology, from intelligent thermostats to voice-controlled appliances.',
    lat: 36.1126,
    lng: -115.1767
  },
  {
    id: '5',
    title: 'Gaming & Esports Expo',
    location: 'MGM Grand',
    address: '3799 S Las Vegas Blvd, Las Vegas, NV 89109',
    startTime: new Date(Date.now() + 4 * 60 * 60 * 1000),
    endTime: new Date(Date.now() + 6 * 60 * 60 * 1000),
    zone: 'south',
    description: 'Join the gaming community for demonstrations of the latest gaming hardware, VR experiences, and esports tournaments.',
    lat: 36.1023,
    lng: -115.1697
  },
  {
    id: '6',
    title: 'Health Tech Innovation',
    location: 'Mandalay Bay',
    address: '3950 S Las Vegas Blvd, Las Vegas, NV 89119',
    startTime: new Date(Date.now() + 6 * 60 * 60 * 1000),
    endTime: new Date(Date.now() + 8 * 60 * 60 * 1000),
    zone: 'south',
    description: 'Explore innovative health technology solutions including wearables, telemedicine, and AI-powered diagnostics.',
    lat: 36.0911,
    lng: -115.1742
  },
  {
    id: '7',
    title: 'Startup Pitch Competition',
    location: 'Las Vegas Convention Center',
    address: '3150 Paradise Rd, Las Vegas, NV 89109',
    startTime: new Date(Date.now() + 7 * 60 * 60 * 1000),
    endTime: new Date(Date.now() + 9 * 60 * 60 * 1000),
    zone: 'convention',
    description: 'Watch emerging startups pitch their innovative ideas to investors and industry leaders.',
    lat: 36.1323,
    lng: -115.1538
  },
  {
    id: '8',
    title: 'Robotics & Automation Demo',
    location: 'Palazzo',
    address: '3325 S Las Vegas Blvd, Las Vegas, NV 89109',
    startTime: new Date(Date.now() + 24 * 60 * 60 * 1000), // Tomorrow
    endTime: new Date(Date.now() + 26 * 60 * 60 * 1000),
    zone: 'north',
    description: 'See the latest advancements in robotics and industrial automation.',
    lat: 36.1243,
    lng: -115.1688
  },
  {
    id: '9',
    title: 'Cybersecurity Summit',
    location: 'Aria Resort',
    address: '3730 S Las Vegas Blvd, Las Vegas, NV 89158',
    startTime: new Date(Date.now() + 25 * 60 * 60 * 1000),
    endTime: new Date(Date.now() + 27 * 60 * 60 * 1000),
    zone: 'central',
    description: 'Learn about the latest security threats and solutions to protect your digital assets.',
    lat: 36.1068,
    lng: -115.1766
  },
  {
    id: '10',
    title: 'Blockchain & Crypto Forum',
    location: 'Cosmopolitan',
    address: '3708 S Las Vegas Blvd, Las Vegas, NV 89109',
    startTime: new Date(Date.now() + 30 * 60 * 60 * 1000),
    endTime: new Date(Date.now() + 32 * 60 * 60 * 1000),
    zone: 'central',
    description: 'Explore the future of blockchain technology and cryptocurrency innovations.',
    lat: 36.1097,
    lng: -115.1739
  },
  {
    id: '11',
    title: 'Keynote Address: Future of Tech',
    location: 'Allegiant Stadium',
    address: '3333 Al Davis Way, Las Vegas, NV 89118',
    startTime: new Date(Date.now() + 8 * 60 * 60 * 1000),
    endTime: new Date(Date.now() + 10 * 60 * 60 * 1000),
    zone: 'airport',
    description: 'Join industry leaders for the opening keynote address discussing the future of technology.',
    lat: 36.0908,
    lng: -115.1836
  },
  {
    id: '12',
    title: 'Entertainment Tech Showcase',
    location: 'T-Mobile Arena',
    address: '3780 S Las Vegas Blvd, Las Vegas, NV 89109',
    startTime: new Date(Date.now() + 12 * 60 * 60 * 1000),
    endTime: new Date(Date.now() + 14 * 60 * 60 * 1000),
    zone: 'south',
    description: 'Experience the latest in entertainment technology, from immersive audio to next-gen displays.',
    lat: 36.1027,
    lng: -115.1789
  }
];

export const parkingLocations = [
  { id: 'p1', name: 'Wynn Parking', lat: 36.1275, lng: -115.1665, zone: 'north' },
  { id: 'p2', name: 'Venetian Parking', lat: 36.1219, lng: -115.1702, zone: 'north' },
  { id: 'p3', name: 'Caesars Parking', lat: 36.1168, lng: -115.1753, zone: 'central' },
  { id: 'p4', name: 'MGM Parking', lat: 36.1018, lng: -115.1705, zone: 'south' },
  { id: 'p5', name: 'LVCC Parking', lat: 36.1330, lng: -115.1545, zone: 'convention' }
];