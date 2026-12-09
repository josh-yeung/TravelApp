/** Contracts for the explore-city Edge Function. */

export type ExploreCategoryId =
  | "popular"
  | "restaurants"
  | "landmarks"
  | "photo-spots";

export interface ExploreCityRequest {
  name: string;
  lat?: number;
  lng?: number;
  category?: ExploreCategoryId;
}

export interface ExploreCityExperienceDto {
  id: string;
  name: string;
  category: string;
  neighborhood: string;
  ratingLabel: string;
  imageUrl: string;
  coordinates: [number, number];
}

export interface ExploreCityResponse {
  city: {
    name: string;
    tagline: string;
    coordinates: [number, number];
  };
  category: ExploreCategoryId;
  experiences: ExploreCityExperienceDto[];
}
