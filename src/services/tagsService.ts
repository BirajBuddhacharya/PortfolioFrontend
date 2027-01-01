"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { QueryKeys } from "../lib/queryKeys";
import { ApiUrls } from "../lib/apiUrls";
import { api, type ApiResponse } from "../lib/apiClient";
import type { Tag } from "../types/tag";
import { TagsOrderByEnum } from "./common/enum/TagsOrderByEnum";

export const useTags = ({ orderBy }: { orderBy?: TagsOrderByEnum } = {}) =>
  useQuery({
    queryKey: [QueryKeys.TAGS, orderBy],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<Tag[]>>(ApiUrls.PUBLIC_TAGS, {
        params: { orderBy },
      });
      return data.data;
    },
    staleTime: 5 * 60 * 1000,
  });

export const useTagSearch = (search: string) =>
  useQuery({
    queryKey: [QueryKeys.TAGS, "search", search],
    queryFn: async () => {
      const { data } = await api.get<ApiResponse<Tag[]>>(
        search
          ? `${ApiUrls.TAGS}?search=${encodeURIComponent(search)}`
          : ApiUrls.TAGS,
      );
      return data.data;
    },
    staleTime: 30 * 1000,
    enabled: true,
  });

export const useCreateTag = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: { name: string; color?: string }) => {
      const { data } = await api.post<ApiResponse<Tag>>(ApiUrls.TAGS, payload);
      return data.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QueryKeys.TAGS] });
    },
  });
};

export const useDeleteTag = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await api.delete(ApiUrls.TAG_DETAIL.replace(":id", id));
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [QueryKeys.TAGS] });
    },
  });
};
