import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import {
  archiveStockItem,
  createStockItem,
  fetchActiveStockItems,
  fetchArchivedStockItems,
  fetchStockItemEvents,
  restoreStockItem,
  updateStockItemData,
} from "../api/stock.api";

export const stockKeys = {
  all: ["stock"] as const,
  active: () => [...stockKeys.all, "active"] as const,
  archived: () => [...stockKeys.all, "archived"] as const,
  history: () => [...stockKeys.all, "history"] as const,
};

export function useActiveStockItems() {
  return useQuery({
    queryKey: stockKeys.active(),
    queryFn: fetchActiveStockItems,
  });
}

export function useArchivedStockItems() {
  return useQuery({
    queryKey: stockKeys.archived(),
    queryFn: fetchArchivedStockItems,
  });
}

export function useStockItemEvents() {
  return useQuery({
    queryKey: stockKeys.history(),
    queryFn: fetchStockItemEvents,
  });
}

export function useCreateStockItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createStockItem,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: stockKeys.all });
    },
  });
}

export function useUpdateStockItemData() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updateStockItemData,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: stockKeys.all });
    },
  });
}

export function useArchiveStockItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: archiveStockItem,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: stockKeys.all });
    },
  });
}

export function useRestoreStockItem() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: restoreStockItem,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: stockKeys.all });
    },
  });
}
