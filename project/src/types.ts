export type StopKind = 'City & culture' | 'Geology' | 'Waterfalls' | 'Black sand' | 'Glacier country' | 'Ice lagoon' | 'Mountain coast';

export interface Destination {
  id: string;
  name: string;
  region: string;
  eyebrow: string;
  kind: StopKind;
  latitude: number;
  longitude: number;
  nightly: number;
  suggestedNights: number;
  image: string;
  intro: string;
  detail: string;
  highlight: string;
  season: string;
}

export interface RouteStop { id: string; nights: number }
export interface RouteLeg { from: string; to: string; km: number }
export interface RouteSummary { nights: number; estimatedStay: number; indicativeKm: number; legs: RouteLeg[] }
