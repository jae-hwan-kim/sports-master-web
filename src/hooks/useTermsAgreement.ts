import * as Sentry from '@sentry/react-native'

import { useMutation, useQueryClient } from '@tanstack/react-query'

import { apiClient } from '@/api/client'

// 로그인한 계정의 이용약관 동의 기록 (이메일 가입은 register 요청에 함께 보냄)
export function useAgreeTerms() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async () => {
      await apiClient.post('/users/me/terms-agreement')
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['me'] }),
    onError: (error) => Sentry.captureException(error, { tags: { flow: 'terms-agreement' } }),
  })
}
