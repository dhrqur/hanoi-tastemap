export type PlaceImage = {
  id: number;
  place_id: number;
  image_url: string;
  alt_text?: string;
  is_cover?: boolean;
  sort_order?: number;
  created_at?: string;
};

export type Place = {
  id: number;
  name: string;
  category: string;
  district: string;
  address: string;
  map_url?: string;
  price_min?: number;
  price_max?: number;
  opening_hours?: string;
  description?: string;
  image_url?: string;
  tags?: string[];
  amenities?: string[];
  rating_avg?: number;
  is_active?: boolean;
  is_featured?: boolean;
  featured_order?: number;
  created_at?: string;
  place_images?: PlaceImage[];
};

export type Experience = {
  id: number;
  user_id?: string | null;
  place_id: number;
  rating: number;
  content: string;
  image_url?: string;
  is_visible: boolean;
  created_at: string;
};
