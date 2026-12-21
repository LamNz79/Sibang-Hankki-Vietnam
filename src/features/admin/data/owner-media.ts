import { apiFetch, apiSend } from "@/lib/api/client";
import { apiEndpoints } from "@/lib/api/endpoints";

export type RestaurantImage = {
  id: string;
  imageUrl: string;
  altText: string | null;
  sortOrder: number;
};
export type RestaurantImageInput = Omit<RestaurantImage, "id">;

const mediaPaths = (restaurantId?: string) => restaurantId ? {
  collection: apiEndpoints.systemAdminRestaurantMedia(restaurantId),
  item: (id: string) => apiEndpoints.systemAdminRestaurantMediaItem(restaurantId, id),
} : {
  collection: apiEndpoints.ownerMedia,
  item: apiEndpoints.ownerMediaItem,
};

export const getOwnerMedia = (signal?: AbortSignal, restaurantId?: string) =>
  apiFetch<{ images: RestaurantImage[] }>(
    mediaPaths(restaurantId).collection,
    { cache: "no-store", signal },
  );

export const createRestaurantImage = (input: RestaurantImageInput, restaurantId?: string) =>
  apiSend<RestaurantImage>("POST", mediaPaths(restaurantId).collection, input);
export const updateRestaurantImage = ({ id, ...input }: RestaurantImage, restaurantId?: string) =>
  apiSend<RestaurantImage>("PUT", mediaPaths(restaurantId).item(id), input);
export const deleteRestaurantImage = (id: string, restaurantId?: string) =>
  apiSend<void>("DELETE", mediaPaths(restaurantId).item(id));
