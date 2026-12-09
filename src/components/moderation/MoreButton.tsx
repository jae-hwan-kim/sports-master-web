import { Pressable } from 'react-native'

import { Text } from '@/components/AppText'

// 신고·차단 메뉴를 여는 더보기 버튼
export function MoreButton({ onPress, label }: { onPress: () => void; label: string }) {
  return (
    <Pressable
      hitSlop={8}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      className="h-11 w-11 items-center justify-center"
    >
      <Text className="font-pretendard-extrabold text-[20px] text-[#74768E]">⋯</Text>
    </Pressable>
  )
}
