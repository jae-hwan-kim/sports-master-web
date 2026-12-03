import { useCallback } from 'react'
import { ActivityIndicator, Alert, FlatList, Platform, Pressable, View } from 'react-native'

import { Text } from '@/components/AppText'
import { PanelScreen } from '@/components/PanelScreen'
import { type BlockedUser, useBlockedUsers, useUnblock } from '@/hooks/useModeration'
import { useScreenInsets } from '@/hooks/useScreenInsets'
import { extractApiErrorMessage } from '@/utils/signupValidation'

// 저장한 명인 목록의 카드와 같은 그림자 — 흰 카드가 밝은 배경에 묻히지 않게
const CARD_SHADOW = Platform.select({
  ios: {
    shadowColor: '#8B8B8B',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
  },
  android: { elevation: 3 },
})

export function BlockedUsersScreen() {
  const insets = useScreenInsets()
  const { data: blocks, isLoading, isError } = useBlockedUsers()
  const { mutate: unblock, isPending } = useUnblock()

  const handleUnblock = useCallback(
    (id: number) =>
      unblock(id, {
        onError: (error) =>
          Alert.alert('해제 실패', extractApiErrorMessage(error, '잠시 후 다시 시도해주세요')),
      }),
    [unblock]
  )

  const renderItem = useCallback(
    ({ item }: { item: BlockedUser }) => (
      <View
        className="h-[64px] flex-row items-center justify-between rounded-lg bg-white pl-4 pr-3"
        style={CARD_SHADOW}
      >
        <Text
          className="flex-1 font-pretendard-semibold text-[14px] text-secondary"
          numberOfLines={1}
        >
          {item.name}
        </Text>
        <Pressable
          hitSlop={8}
          disabled={isPending}
          onPress={() => handleUnblock(item.id)}
          accessibilityRole="button"
          accessibilityLabel={`${item.name} 차단 해제`}
          className="h-[36px] items-center justify-center rounded-lg bg-primary px-3"
        >
          <Text className="font-pretendard-medium text-[12px] text-white">차단 해제</Text>
        </Pressable>
      </View>
    ),
    [handleUnblock, isPending]
  )

  return (
    <PanelScreen
      title="차단 목록"
      subtitle="차단한 사용자의 프로필·리뷰·진단요청은 보이지 않습니다"
    >
      {isLoading ? (
        <ActivityIndicator className="mt-10" color="#C6A75E" />
      ) : (
        <FlatList
          data={blocks ?? []}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderItem}
          contentContainerStyle={{ padding: 24, gap: 8, paddingBottom: insets.bottom + 24 }}
          ListEmptyComponent={
            <Text className="mt-10 text-center font-pretendard-medium text-[14px] text-[#74768E]">
              {isError ? '목록을 불러오지 못했습니다' : '차단한 사용자가 없습니다'}
            </Text>
          }
        />
      )}
    </PanelScreen>
  )
}
