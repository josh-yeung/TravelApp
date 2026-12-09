/** Shared destination identity used by Explore, Plan, and trip generation. */
export type DestinationKind = "city" | "region";

export interface Destination {
  id: string;
  name: string;
  region: string;
  /** City = plan as-is; region = Edge expands into concrete cities. */
  kind: DestinationKind;
}
