/**
 * Parking locations data for Las Vegas
 * Includes hotels with free parking and MGM properties
 */

export interface ParkingOption {
  name: string;
  lat: number;
  lng: number;
  isFree: boolean;
  isMGM: boolean;
}

/**
 * Hotels with free parking in Las Vegas
 */
const freeParkingHotels: ParkingOption[] = [
  // North Strip
  { name: 'Wynn Las Vegas', lat: 36.1275, lng: -115.1665, isFree: true, isMGM: false },
  { name: 'Encore', lat: 36.1275, lng: -115.1665, isFree: true, isMGM: false },
  { name: 'Venetian', lat: 36.1219, lng: -115.1702, isFree: true, isMGM: false },
  { name: 'Palazzo', lat: 36.1219, lng: -115.1702, isFree: true, isMGM: false },
  { name: 'Treasure Island', lat: 36.1247, lng: -115.1717, isFree: true, isMGM: false },
  { name: 'Circus Circus', lat: 36.1358, lng: -115.1750, isFree: true, isMGM: false },
  { name: 'Strat', lat: 36.1474, lng: -115.1567, isFree: true, isMGM: false },
  { name: 'Sahara Las Vegas', lat: 36.1447, lng: -115.1600, isFree: true, isMGM: false },
  
  // Central Strip
  { name: 'Flamingo', lat: 36.1151, lng: -115.1744, isFree: true, isMGM: false },
  { name: 'LINQ', lat: 36.1179, lng: -115.1753, isFree: true, isMGM: false },
  { name: 'Harrah\'s', lat: 36.1168, lng: -115.1753, isFree: true, isMGM: false },
  { name: 'Caesars Palace', lat: 36.1168, lng: -115.1753, isFree: true, isMGM: false },
  { name: 'Planet Hollywood', lat: 36.1094, lng: -115.1736, isFree: true, isMGM: false },
  { name: 'Paris Las Vegas', lat: 36.1125, lng: -115.1708, isFree: true, isMGM: false },
  { name: 'Bally\'s', lat: 36.1136, lng: -115.1725, isFree: true, isMGM: false },
  { name: 'Cromwell', lat: 36.1108, lng: -115.1722, isFree: true, isMGM: false },
  
  // South Strip
  { name: 'Tropicana', lat: 36.1022, lng: -115.1714, isFree: true, isMGM: false },
  { name: 'Hooters', lat: 36.1008, lng: -115.1711, isFree: true, isMGM: false },
  
  // Off-Strip / Downtown
  { name: 'Golden Nugget', lat: 36.1703, lng: -115.1444, isFree: true, isMGM: false },
  { name: 'Four Queens', lat: 36.1703, lng: -115.1444, isFree: true, isMGM: false },
  { name: 'The D', lat: 36.1703, lng: -115.1444, isFree: true, isMGM: false },
  { name: 'El Cortez', lat: 36.1703, lng: -115.1444, isFree: true, isMGM: false },
  
  // Convention Area
  { name: 'Westgate Las Vegas', lat: 36.1400, lng: -115.1520, isFree: true, isMGM: false },
  { name: 'Fountainbleau', lat: 36.1330, lng: -115.1545, isFree: true, isMGM: false },
  { name: 'Resorts World', lat: 36.1275, lng: -115.1665, isFree: true, isMGM: false },
];

/**
 * MGM Properties (user has free parking card)
 */
const mgmProperties: ParkingOption[] = [
  { name: 'MGM Grand', lat: 36.1018, lng: -115.1705, isFree: true, isMGM: true },
  { name: 'Bellagio', lat: 36.1125, lng: -115.1753, isFree: true, isMGM: true },
  { name: 'Aria', lat: 36.1086, lng: -115.1764, isFree: true, isMGM: true },
  { name: 'Mandalay Bay', lat: 36.0929, lng: -115.1767, isFree: true, isMGM: true },
  { name: 'Luxor', lat: 36.0955, lng: -115.1761, isFree: true, isMGM: true },
  { name: 'Excalibur', lat: 36.0989, lng: -115.1756, isFree: true, isMGM: true },
  { name: 'New York-New York', lat: 36.1022, lng: -115.1744, isFree: true, isMGM: true },
  { name: 'Park MGM', lat: 36.1022, lng: -115.1744, isFree: true, isMGM: true },
  { name: 'Mirage', lat: 36.1219, lng: -115.1702, isFree: true, isMGM: true },
  { name: 'Delano', lat: 36.0929, lng: -115.1767, isFree: true, isMGM: true },
  { name: 'Vdara', lat: 36.1086, lng: -115.1764, isFree: true, isMGM: true },
  { name: 'NoMad Las Vegas', lat: 36.1022, lng: -115.1744, isFree: true, isMGM: true },
];

/**
 * All parking options (free parking hotels + MGM properties)
 */
export const allParkingOptions: ParkingOption[] = [
  ...freeParkingHotels,
  ...mgmProperties,
];

