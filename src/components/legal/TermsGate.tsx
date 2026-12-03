import { useState } from 'react'
import { ActivityIndicator, Modal, Pressable, View } from 'react-native'

import { useQuery } from '@tanstack/react-query'

import { Text } from '@/components/AppText'
import { TermsConsent } from '@/components/legal/TermsConsent'
import { useLogout } from '@/hooks/useLogout'
import { fetchMe } from '@/hooks/useMe'
import { useAgreeTerms } from '@/hooks/useTermsAgreement'
import { useAuthStore } from '@/store/authStore'

// 약관에 동의하지 않은 기존 계정은 동의하기 전까지 앱을 쓸 수 없다.
// 모드선택 전 계정은 모드선택 화면의 체크박스에서 동의를 받으므로 제외
export function TermsGate() {
  const isReady = useAuthStore((s) => !!s.accessToken && s.hasSelectedMode)
  const { data: me } = useQuery({ queryKey: ['me'], queryFn: fetchMe, enabled: isReady })
  const visible = isReady && me?.hasAgreedTerms === false

  return (
    <Modal visible={visible} transparent animationType="fade">
      {visible && <GateBody />}
    </Modal>
  )
}

function GateBody() {
  const [checked, setChecked] = useState(false)
  const { mutate: agree, isPending, isError } = useAgreeTerms()
  const logout = useLogout()
  const disabled = !checked || isPending

  return (
    <View className="flex-1 items-center justify-center bg-black/60 px-6">
      <View className="w-full max-w-[340px] rounded-2xl bg-white px-5 pb-5 pt-7">
        <Text className="text-center text-popup-lg font-semibold text-black">
          이용약관 동의가 필요합니다
        </Text>
        <View className="mt-5">
          <TermsConsent checked={checked} onToggle={() => setChecked((prev) => !prev)} />
        </View>
        {isError && (
          <Text className="mt-2 text-[12px] font-medium text-[#ea4335]">
            동의를 저장하지 못했습니다. 다시 시도해주세요
          </Text>
        )}
        <Pressable
          hitSlop={8}
          disabled={disabled}
          onPress={() => agree()}
          accessibilityRole="button"
          accessibilityLabel="동의하고 계속"
          className={`mt-5 h-[50px] items-center justify-center rounded-lg bg-primary ${disabled ? 'opacity-50' : ''}`}
        >
          {isPending ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text className="text-main font-medium text-white">동의하고 계속</Text>
          )}
        </Pressable>
        <Pressable
          hitSlop={8}
          onPress={() => logout()}
          accessibilityRole="button"
          accessibilityLabel="로그아웃"
          className="mt-2 h-11 items-center justify-center"
        >
          <Text className="text-small3 font-medium text-gray2 underline">로그아웃</Text>
        </Pressable>
      </View>
    </View>
  )
}
