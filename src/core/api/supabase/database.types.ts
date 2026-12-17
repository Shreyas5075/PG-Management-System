/**
 * Database types matching supabase/migrations/202612170001_feature_1_browse_schema.sql.
 * Replaceable wholesale with `npm run db:types` once local Supabase is running.
 */
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type UserRole = 'seeker' | 'owner' | 'admin';
export type GenderPolicyEnum = 'male' | 'female' | 'coed';
export type PropertyStatusEnum = 'draft' | 'pending_review' | 'active' | 'suspended';
export type RoomTypeEnum = 'single' | 'double' | 'triple' | 'shared';

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          role: UserRole;
          full_name: string | null;
          phone: string | null;
          is_verified: boolean;
          avg_response_minutes: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          role?: UserRole;
          full_name?: string | null;
          phone?: string | null;
          is_verified?: boolean;
          avg_response_minutes?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          role?: UserRole;
          full_name?: string | null;
          phone?: string | null;
          is_verified?: boolean;
          avg_response_minutes?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      properties: {
        Row: {
          id: string;
          owner_id: string;
          slug: string;
          title: string;
          description: string;
          address_line: string;
          city: string;
          locality: string;
          pincode: string;
          gender_policy: GenderPolicyEnum;
          lat: number;
          lng: number;
          status: PropertyStatusEnum;
          suspension_reason: string | null;
          gate_closing_time: string | null;
          visitors_allowed: boolean;
          smoking_allowed: boolean;
          alcohol_allowed: boolean;
          non_veg_allowed: boolean;
          notice_period_days: number | null;
          starting_rent: number;
          available_beds: number;
          total_beds: number;
          amenity_codes: string[];
          cover_image_path: string | null;
          rating_avg: number | null;
          rating_count: number;
          branch_label: string;
          is_flagship: boolean;
          nearby_landmarks: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          owner_id: string;
          slug: string;
          title: string;
          description?: string;
          address_line: string;
          city: string;
          locality: string;
          pincode: string;
          gender_policy: GenderPolicyEnum;
          lat: number;
          lng: number;
          status?: PropertyStatusEnum;
          suspension_reason?: string | null;
          gate_closing_time?: string | null;
          visitors_allowed?: boolean;
          smoking_allowed?: boolean;
          alcohol_allowed?: boolean;
          non_veg_allowed?: boolean;
          notice_period_days?: number | null;
          starting_rent?: number;
          available_beds?: number;
          total_beds?: number;
          amenity_codes?: string[];
          cover_image_path?: string | null;
          rating_avg?: number | null;
          rating_count?: number;
          branch_label?: string;
          is_flagship?: boolean;
          nearby_landmarks?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          owner_id?: string;
          slug?: string;
          title?: string;
          description?: string;
          address_line?: string;
          city?: string;
          locality?: string;
          pincode?: string;
          gender_policy?: GenderPolicyEnum;
          lat?: number;
          lng?: number;
          status?: PropertyStatusEnum;
          suspension_reason?: string | null;
          gate_closing_time?: string | null;
          visitors_allowed?: boolean;
          smoking_allowed?: boolean;
          alcohol_allowed?: boolean;
          non_veg_allowed?: boolean;
          notice_period_days?: number | null;
          starting_rent?: number;
          available_beds?: number;
          total_beds?: number;
          amenity_codes?: string[];
          cover_image_path?: string | null;
          rating_avg?: number | null;
          rating_count?: number;
          branch_label?: string;
          is_flagship?: boolean;
          nearby_landmarks?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'properties_owner_id_fkey';
            columns: ['owner_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      rooms: {
        Row: {
          id: string;
          property_id: string;
          room_number: string;
          room_type: RoomTypeEnum;
          monthly_rent: number;
          security_deposit: number;
          total_beds: number;
          available_beds: number;
          has_ac: boolean;
          has_attached_bathroom: boolean;
          floor: number | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          property_id: string;
          room_number?: string;
          room_type: RoomTypeEnum;
          monthly_rent: number;
          security_deposit: number;
          total_beds: number;
          available_beds: number;
          has_ac?: boolean;
          has_attached_bathroom?: boolean;
          floor?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          property_id?: string;
          room_number?: string;
          room_type?: RoomTypeEnum;
          monthly_rent?: number;
          security_deposit?: number;
          total_beds?: number;
          available_beds?: number;
          has_ac?: boolean;
          has_attached_bathroom?: boolean;
          floor?: number | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'rooms_property_id_fkey';
            columns: ['property_id'];
            isOneToOne: false;
            referencedRelation: 'properties';
            referencedColumns: ['id'];
          },
        ];
      };
      beds: {
        Row: {
          id: string;
          room_id: string;
          bed_label: string;
          is_occupied: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          room_id: string;
          bed_label: string;
          is_occupied?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          room_id?: string;
          bed_label?: string;
          is_occupied?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'beds_room_id_fkey';
            columns: ['room_id'];
            isOneToOne: false;
            referencedRelation: 'rooms';
            referencedColumns: ['id'];
          },
        ];
      };
      property_services: {
        Row: {
          id: string;
          property_id: string;
          code: string;
          category: 'meals' | 'connectivity' | 'housekeeping' | 'safety' | 'utilities';
          title: string;
          description: string;
          timing: string | null;
          included_in_rent: boolean;
          sort_order: number;
        };
        Insert: {
          id?: string;
          property_id: string;
          code: string;
          category: 'meals' | 'connectivity' | 'housekeeping' | 'safety' | 'utilities';
          title: string;
          description?: string;
          timing?: string | null;
          included_in_rent?: boolean;
          sort_order?: number;
        };
        Update: {
          id?: string;
          property_id?: string;
          code?: string;
          category?: 'meals' | 'connectivity' | 'housekeeping' | 'safety' | 'utilities';
          title?: string;
          description?: string;
          timing?: string | null;
          included_in_rent?: boolean;
          sort_order?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'property_services_property_id_fkey';
            columns: ['property_id'];
            isOneToOne: false;
            referencedRelation: 'properties';
            referencedColumns: ['id'];
          },
        ];
      };
      amenities: {
        Row: {
          code: string;
          label_key: string;
          category: string;
          sort_order: number;
        };
        Insert: {
          code: string;
          label_key: string;
          category: string;
          sort_order?: number;
        };
        Update: {
          code?: string;
          label_key?: string;
          category?: string;
          sort_order?: number;
        };
        Relationships: [];
      };
      property_amenities: {
        Row: {
          property_id: string;
          amenity_code: string;
        };
        Insert: {
          property_id: string;
          amenity_code: string;
        };
        Update: {
          property_id?: string;
          amenity_code?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'property_amenities_property_id_fkey';
            columns: ['property_id'];
            isOneToOne: false;
            referencedRelation: 'properties';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'property_amenities_amenity_code_fkey';
            columns: ['amenity_code'];
            isOneToOne: false;
            referencedRelation: 'amenities';
            referencedColumns: ['code'];
          },
        ];
      };
      property_images: {
        Row: {
          id: string;
          property_id: string;
          storage_path: string;
          sort_order: number;
          is_cover: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          property_id: string;
          storage_path: string;
          sort_order?: number;
          is_cover?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          property_id?: string;
          storage_path?: string;
          sort_order?: number;
          is_cover?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'property_images_property_id_fkey';
            columns: ['property_id'];
            isOneToOne: false;
            referencedRelation: 'properties';
            referencedColumns: ['id'];
          },
        ];
      };
      reviews: {
        Row: {
          id: string;
          property_id: string;
          seeker_id: string;
          author_display_name: string;
          rating: number;
          comment: string;
          is_hidden: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          property_id: string;
          seeker_id: string;
          author_display_name?: string;
          rating: number;
          comment?: string;
          is_hidden?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          property_id?: string;
          seeker_id?: string;
          author_display_name?: string;
          rating?: number;
          comment?: string;
          is_hidden?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'reviews_property_id_fkey';
            columns: ['property_id'];
            isOneToOne: false;
            referencedRelation: 'properties';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: {
      get_property_owner_card: {
        Args: { p_property_id: string };
        Returns: {
          owner_id: string;
          full_name: string;
          is_verified: boolean;
          avg_response_minutes: number | null;
        }[];
      };
    };
    Enums: {
      user_role: UserRole;
      gender_policy: GenderPolicyEnum;
      property_status: PropertyStatusEnum;
      room_type: RoomTypeEnum;
    };
    CompositeTypes: Record<string, never>;
  };
}
