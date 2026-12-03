import { useNavigation } from '@react-navigation/native'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'

import { useState } from 'react'
import { ScrollView, View } from 'react-native'

import { Text } from '@/components/AppText'
import { RoleCard } from '@/components/RoleCard'
import { ScreenHeader } from '@/components/ScreenHeader'
import { TermsConsent } from '@/components/legal/TermsConsent'
import { useScreenInsets } from '@/hooks/useScreenInsets'
import { useAgreeTerms } from '@/hooks/useTermsAgreement'
import { RootStackParamList } from '@/navigation/RootNavigator'
import { useAuthStore } from '@/store/authStore'

type Role = 'master' | 'customer'

// 회원가입 완료 후 명인/고객 역할 선택 화면
// '회원가입_모드선택' / '회원가입_고객선택' / '회원가입_명인선택' 3개 프레임을 카드 순서 차이 변형으로 보고 단일 화면으로 흡수
// 카드는 1차 탭에서 바로 다음 화면으로 넘어가지 않고 선택 상태(그라데이션 보더)만 표시 —
// 이미 선택된 카드를 한 번 더 탭해야 실제로 다음 화면으로 진행
// 이 화면 시점엔 계정이 아직 생성되지 않았다(draft만 존재) — 역할 선택은 다음 화면(MasterVerification
// 선택완료·나중에 / CustomerWelcome 진입)에서 register 호출 시 mode로 함께 전달된다.
export function SignUpRoleSelectScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>()
  const insets = useScreenInsets()
  const [selectedRole, setSelectedRole] = useState<Role | null>(null)

  const [agreed, setAgreed] = useState(false)
  const [notice, setNotice] = useState('')
  // 소셜 가입은 계정이 이미 있으므로 동의를 바로 기록, 이메일 가입은 register 요청에 함께 보냄
  const isSignedIn = useAuthStore((s) => !!s.accessToken)
  const { mutate: agreeTerms, isPending } = useAgreeTerms()

  const proceed = (screen: 'MasterVerification' | 'CustomerWelcome') => {
    if (!isSignedIn) {
      navigation.navigate(screen)
      return
    }
    agreeTerms(undefined, {
      onSuccess: () => navigation.navigate(screen),
      onError: () => setNotice('동의를 저장하지 못했습니다. 다시 시도해주세요'),
    })
  }

  // 1차 탭은 선택, 같은 카드를 다시 탭하면 약관 동의 확인 후 진행
  const handlePress = (role: Role) => {
    if (isPending) return
    if (selectedRole !== role) {
      setSelectedRole(role)
      return
    }
    if (!agreed) {
      setNotice('이용약관에 동의해야 계속할 수 있습니다')
      return
    }
    proceed(role === 'master' ? 'MasterVerification' : 'CustomerWelcome')
  }

  return (
    <View className="flex-1 bg-[#F2F2F2]">
      <ScreenHeader onBack={() => navigation.goBack()} />

      <ScrollView
        className="flex-1 px-[26px]"
        contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
      >
        {/* Title — Figma: 헤더(상단여백54+네비바56=110) 아래 34px 고정 */}
        <Text className="mt-[34px] font-pretendard-extrabold text-[28px] text-black">모드선택</Text>
        <Text className="mt-2 text-[13px] font-medium text-gray2">
          전문가인 명인, 이용자인 고객 중 선택해주세요
        </Text>

        {/* Role Cards — 고정 2개, 반복 리스트 아님. 카드 간 간격 16px 고정(Figma) */}
        <View className="mt-[60px] items-center gap-4">
          <RoleCard
            variant="master"
            title="명인입니다"
            description="물리치료사, 건강운동관리사 자격증으로 명인이 될 준비가 되어있습니다"
            selected={selectedRole === 'master'}
            onPress={() => handlePress('master')}
          />
          <RoleCard
            variant="customer"
            title="고객입니다"
            description="명인과 함께 건강한 운동과 몸을 만들고 싶습니다"
            selected={selectedRole === 'customer'}
            onPress={() => handlePress('customer')}
          />
        </View>

        <View className="mt-8">
          <TermsConsent
            checked={agreed}
            onToggle={() => {
              setAgreed((prev) => !prev)
              setNotice('')
            }}
          />
          {!!notice && (
            <Text className="mt-1 text-[12px] font-medium text-[#ea4335]">{notice}</Text>
          )}
        </View>
      </ScrollView>
    </View>
  )
}
