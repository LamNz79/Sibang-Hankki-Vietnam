import { apiFetch, apiSend } from "@/lib/api/client";
import { apiEndpoints } from "@/lib/api/endpoints";

export type MenuCategory = { id: string; name: string; displayOrder: number };
export type MenuItem = {
  id: string;
  categoryId: string | null;
  name: string;
  description: string | null;
  price: number;
  currency: string;
  imageUrl: string | null;
  available: boolean;
};
export type OwnerMenu = { categories: MenuCategory[]; items: MenuItem[] };
export type CategoryInput = Omit<MenuCategory, "id">;
export type ItemInput = Omit<MenuItem, "id">;

const menuPaths = (restaurantId?: string) => restaurantId ? {
  menu: apiEndpoints.systemAdminRestaurantMenu(restaurantId),
  categories: apiEndpoints.systemAdminRestaurantMenuCategories(restaurantId),
  category: (id: string) => apiEndpoints.systemAdminRestaurantMenuCategory(restaurantId, id),
  items: apiEndpoints.systemAdminRestaurantMenuItems(restaurantId),
  item: (id: string) => apiEndpoints.systemAdminRestaurantMenuItem(restaurantId, id),
} : {
  menu: apiEndpoints.ownerMenu,
  categories: apiEndpoints.ownerMenuCategories,
  category: apiEndpoints.ownerMenuCategory,
  items: apiEndpoints.ownerMenuItems,
  item: apiEndpoints.ownerMenuItem,
};

export const getOwnerMenu = (signal?: AbortSignal, restaurantId?: string) =>
  apiFetch<OwnerMenu>(menuPaths(restaurantId).menu, { cache: "no-store", signal });

export const createCategory = (input: CategoryInput, restaurantId?: string) =>
  apiSend<MenuCategory>("POST", menuPaths(restaurantId).categories, input);
export const updateCategory = ({ id, ...input }: MenuCategory, restaurantId?: string) =>
  apiSend<MenuCategory>("PUT", menuPaths(restaurantId).category(id), input);
export const deleteCategory = (id: string, restaurantId?: string) =>
  apiSend<void>("DELETE", menuPaths(restaurantId).category(id));
export const createItem = (input: ItemInput, restaurantId?: string) =>
  apiSend<MenuItem>("POST", menuPaths(restaurantId).items, input);
export const updateItem = ({ id, ...input }: MenuItem, restaurantId?: string) =>
  apiSend<MenuItem>("PUT", menuPaths(restaurantId).item(id), input);
export const deleteItem = (id: string, restaurantId?: string) =>
  apiSend<void>("DELETE", menuPaths(restaurantId).item(id));
