import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createResource, deleteResource, listResource, updateResource } from "../services/resources";

export function useCrudResource(resourceName) {
  const queryClient = useQueryClient();
  const queryKey = ["resource", resourceName];

  const query = useQuery({
    queryKey,
    queryFn: () => listResource(resourceName)
  });

  const createMutation = useMutation({
    mutationFn: (payload) => createResource(resourceName, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey })
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) => updateResource(resourceName, id, payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey })
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => deleteResource(resourceName, id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey })
  });

  return {
    rows: Array.isArray(query.data) ? query.data : [],
    loading: query.isLoading,
    error: query.error?.message || createMutation.error?.message || updateMutation.error?.message || deleteMutation.error?.message || "",
    setError: () => {},
    refresh: () => queryClient.invalidateQueries({ queryKey }),
    createItem: (payload) => createMutation.mutateAsync(payload),
    updateItem: (id, payload) => updateMutation.mutateAsync({ id, payload }),
    deleteItem: (id) => deleteMutation.mutateAsync(id)
  };
}
