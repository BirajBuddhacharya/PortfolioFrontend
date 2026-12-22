'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, type ApiResponse } from '../lib/apiClient';
import { ApiUrls } from '../lib/apiUrls';
import { QueryKeys } from '../lib/queryKeys';
import type {
  ApiKey,
  CreateApiKeyPayload,
  CreatedApiKey,
} from '../types/apiKey';

export const useApiKeys = () =>
  useQuery({
    queryKey: [QueryKeys.API_KEYS],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<ApiKey[]>>(ApiUrls.API_KEYS);
      return data.data;
    },
  });

export const useCreateApiKey = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreateApiKeyPayload) => {
      const { data } = await api.post<ApiResponse<CreatedApiKey>>(
        ApiUrls.API_KEYS,
        payload,
      );
      return data.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: [QueryKeys.API_KEYS] }),
  });
};

export const useRevokeApiKey = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data } = await api.patch<ApiResponse<ApiKey>>(
        ApiUrls.API_KEY_REVOKE.replace(':id', id),
      );
      return data.data;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: [QueryKeys.API_KEYS] }),
  });
};

export const useDeleteApiKey = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(ApiUrls.API_KEY_DETAIL.replace(':id', id));
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: [QueryKeys.API_KEYS] }),
  });
};
