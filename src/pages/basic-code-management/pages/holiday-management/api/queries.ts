import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  deleteDayOff,
  getDayOffList,
  postDayOff,
  putDayOff,
} from "./api.service";
import { dayOffKeys } from "./query-keys";
import type { DayOffDeletePayload, DayOffWritePayload } from "./types";

export const useDayOffListQuery = () => {
  return useQuery({
    queryKey: dayOffKeys.list(),
    queryFn: getDayOffList,
  });
};

export const useDayOffInsertMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: DayOffWritePayload) => postDayOff(payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: dayOffKeys.all });
    },
  });
};

export const useDayOffUpdateMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: DayOffWritePayload) => putDayOff(payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: dayOffKeys.all });
    },
  });
};

export const useDayOffDeleteMutation = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: DayOffDeletePayload) => deleteDayOff(payload),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: dayOffKeys.all });
    },
  });
};
