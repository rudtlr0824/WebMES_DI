import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  deleteItemRep,
  getItemRepList,
  postItemRep,
  putItemRep,
} from "./api.service";
import { itemRepKeys } from "./query-keys";
import type { ItmRepWritePayload } from "./types";

export const useItemRepListQuery = () => {
  return useQuery({
    queryKey: itemRepKeys.list(),
    queryFn: getItemRepList,
  });
};

export const useItemRepInsertMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: ItmRepWritePayload) => postItemRep(payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: itemRepKeys.all });
    },
  });
};

export const useItemRepUpdateMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: ItmRepWritePayload) => putItemRep(payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: itemRepKeys.all });
    },
  });
};

export const useItemRepDeleteMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (carTpCd: string) => deleteItemRep(carTpCd),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: itemRepKeys.all });
    },
  });
};
