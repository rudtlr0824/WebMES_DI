import { apiClient } from "@/shared/lib";
import type { Rout } from "./types";

export const getRoutList = async (): Promise<Rout[]> => {
  const response = await apiClient.get(`/cd/rout`);
  return response.data;
};
