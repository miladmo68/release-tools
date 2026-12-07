import seed from './seed.json';
import type { Destination, RouteStop } from './types';

export const destinations: Destination[] = seed as Destination[];
export const destinationById = new Map(destinations.map((stop) => [stop.id, stop]));
export const initialRoute: RouteStop[] = [
  { id: 'reykjavik', nights: 2 },
  { id: 'thingvellir', nights: 1 },
  { id: 'seljalandsfoss', nights: 1 },
  { id: 'vik', nights: 2 },
];
