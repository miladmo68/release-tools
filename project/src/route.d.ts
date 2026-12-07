import type { Destination, RouteLeg, RouteStop, RouteSummary } from './types';
type Catalog = Map<string, Destination>;
export function isValidRoute(route: RouteStop[], catalog: Catalog): boolean;
export function addStop(route: RouteStop[], id: string, catalog: Catalog): RouteStop[];
export function removeStop(route: RouteStop[], id: string, catalog: Catalog): RouteStop[];
export function moveStop(route: RouteStop[], id: string, direction: number, catalog: Catalog): RouteStop[];
export function setNights(route: RouteStop[], id: string, nights: number, catalog: Catalog): RouteStop[];
export function summarizeRoute(route: RouteStop[], catalog: Catalog): RouteSummary & { legs: RouteLeg[] };
