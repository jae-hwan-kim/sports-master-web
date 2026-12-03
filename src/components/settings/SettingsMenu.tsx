import { useNavigation } from '@react-navigation/native'
import { NativeStackNavigationProp } from '@react-navigation/native-stack'

import { useState } from 'react'
import { FlatList, Linking, Pressable, View } from 'react-native'

import { ArrowNextIcon } from '@/assets/icons'
import LogoSvg from '@/assets/icons/logo.svg'
import { type AccountExitAction, AccountExitDialogs } from '@/components/AccountExitDialogs'
import { Text } from '@/components/AppText'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { ScreenHeader } from '@/components/ScreenHeader'
import { SUPPORT_EMAIL } from '@/components/legal/legalDocuments'
import { useScreenInsets } from '@/hooks/useScreenInsets'
import { RootStackParamList } from '@/navigation/RootNavigator'

// Figma 276×278의 80% — 큰 기기 기준 최대 크기
const LOGO_WIDTH = 220
const LOGO_HEIGHT = 222

export type SettingMenuItem = {
  id: string
  label: string
  onPress: () => void
}

type Props = {
  // 역할별 메뉴 항목 (로그아웃·계정탈퇴는 공통으로 아래에 붙음)
  items: SettingMenuItem[]
}

// 명인·고객 설정 메뉴 공통 화면 — 항목 목록 + 로그아웃/계정탈퇴 + 로고 워터마크
export function SettingsMenu({ items }: Props) {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>()
  const insets = useScreenInsets()
  const [exitAction, setExitAction] = useState<AccountExitAction>(null)
  const [contactVisible, setContactVisible] = useState(false)
  const [logoAreaHeight, setLogoAreaHeight] = useState(0)
  // 계정탈퇴와 최소 16 간격 확보, 공간이 너무 작으면 숨김
  const logoFitHeight = logoAreaHeight - insets.bottom - 36 - 16
  const logoSize =
    logoFitHeight < 80 ? 0 : Math.min(LOGO_WIDTH, logoFitHeight * (LOGO_WIDTH / LOGO_HEIGHT))

  const SETTINGS_ITEMS: SettingMenuItem[] = [
    ...items,
    { id: 'blocks', label: '차단 목록', onPress: () => navigation.navigate('BlockedUsers') },
    { id: 'contact', label: '문의하기', onPress: () => setContactVisible(true) },
    { id: 'logout', label: '로그아웃', onPress: () => setExitAction('logout') },
    { id: 'withdraw', label: '계정탈퇴', onPress: () => setExitAction('withdraw') },
  ]

  return (
    <View className="flex-1 bg-[#F2F2F2]">
      <ScreenHeader onBack={() => navigation.goBack()} />

      <Text className="pb-[29px] pl-[26px] pt-[20px] text-[28px] font-extrabold text-[#07091C]">
        설정
      </Text>

      <FlatList
        data={SETTINGS_ITEMS}
        className="shrink grow-0"
        keyExtractor={(item) => item.id}
        ItemSeparatorComponent={() => <View style={{ height: 4 }} />}
        renderItem={({ item }) => (
          <Pressable
            hitSlop={8}
            onPress={item.onPress}
            className="flex-row items-center justify-between bg-[#F2F2F2] pl-6 pr-[4px]"
            style={{
              height: 72,
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.1,
              shadowRadius: 2,
              elevation: 2,
            }}
          >
            <Text className="text-[16px] font-semibold text-[#07091C]">{item.label}</Text>
            <ArrowNextIcon size={44} />
          </Pressable>
        )}
      />

      {/* 로고 워터마크 — Figma 1125-5014(276×278, 화면 하단 36 위, 계정탈퇴 아래).
          목록 아래 남은 공간 안에서만 그려서 작은 기기에서도 계정탈퇴 버튼을 덮지 않음 */}
      <View
        pointerEvents="none"
        className="flex-1 overflow-hidden"
        onLayout={(e) => setLogoAreaHeight(e.nativeEvent.layout.height)}
      >
        {logoSize > 0 && (
          <View className="absolute right-[-30px]" style={{ bottom: insets.bottom + 36 }}>
            <LogoSvg width={logoSize} height={logoSize * (LOGO_HEIGHT / LOGO_WIDTH)} />
          </View>
        )}
      </View>

      <AccountExitDialogs action={exitAction} onClose={() => setExitAction(null)} />

      <ConfirmDialog
        visible={contactVisible}
        title="문의하기"
        description={`신고·이용 문의는 아래 메일로 보내주세요\n${SUPPORT_EMAIL}`}
        confirmLabel="메일 보내기"
        cancelLabel="닫기"
        onConfirm={() => {
          setContactVisible(false)
          Linking.openURL(`mailto:${SUPPORT_EMAIL}`).catch(() => {})
        }}
        onCancel={() => setContactVisible(false)}
      />
    </View>
  )
}
