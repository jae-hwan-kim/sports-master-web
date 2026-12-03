import * as Sentry from '@sentry/react-native'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { apiClient } from '@/api/client'
import type { components } from '@/types/schema'

export type CreateReportDto = components['schemas']['CreateReportDto']
export type CreateBlockDto = components['schemas']['CreateBlockDto']
export type ReportReason = CreateReportDto['reason']
export type BlockedUser = components['schemas']['BlockResponseDto']

export function useReport() {
  return useMutation({
    mutationFn: async (payload: CreateReportDto) => {
      await apiClient.post('/reports', payload)
    },
    onError: (error) => Sentry.captureException(error, { tags: { flow: 'report' } }),
  })
}

export function useBlock() {
  return useMutation({
    mutationFn: async (payload: CreateBlockDto) => {
      await apiClient.post('/blocks', payload)
    },
    onError: (error) => Sentry.captureException(error, { tags: { flow: 'block' } }),
  })
}

export function useBlockedUsers() {
  return useQuery({
    queryKey: ['blocks'],
    queryFn: async () => {
      const { data } = await apiClient.get<{ data: BlockedUser[] }>('/blocks')
      return data.data
    },
  })
}

export function useUnblock() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (blockId: number) => {
      await apiClient.delete(`/blocks/${blockId}`)
    },
    // 차단을 풀면 명인·리뷰·진단 목록이 모두 달라짐
    onSuccess: () => queryClient.invalidateQueries(),
    onError: (error) => Sentry.captureException(error, { tags: { flow: 'unblock' } }),
  })
}
