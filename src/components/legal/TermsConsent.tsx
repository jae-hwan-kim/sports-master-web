import { useState } from 'react'
import { Pressable, View } from 'react-native'

import { Text } from '@/components/AppText'
import { Checkbox } from '@/components/Checkbox'
import { LegalDocumentModal } from '@/components/legal/LegalDocumentModal'
import type { LegalDocumentType } from '@/components/legal/legalDocuments'

const LINKS: { type: LegalDocumentType; label: string }[] = [
  { type: 'terms', label: '이용약관 보기' },
  { type: 'privacy', label: '개인정보 처리방침 보기' },
]

// 필수 동의 체크박스 + 문서 보기 링크 — 모드선택 화면과 미동의 계정 동의 창이 공용
export function TermsConsent({ checked, onToggle }: { checked: boolean; onToggle: () => void }) {
  const [document, setDocument] = useState<LegalDocumentType | null>(null)

  return (
    <View className="gap-1">
      <Checkbox label="(필수) 이용약관에 동의합니다" checked={checked} onToggle={onToggle} />
      <Text className="text-[12px] font-medium text-gray2">
        욕설·음란물·혐오 표현 등 부적절한 콘텐츠는 허용되지 않으며, 위반 시 이용이 제한됩니다
      </Text>
      <View className="flex-row gap-5">
        {LINKS.map((link) => (
          <Pressable
            key={link.type}
            hitSlop={8}
            className="py-2"
            accessibilityRole="button"
            accessibilityLabel={link.label}
            onPress={() => setDocument(link.type)}
          >
            <Text className="text-[12px] font-medium text-gray2 underline">{link.label}</Text>
          </Pressable>
        ))}
      </View>
      <LegalDocumentModal type={document} onClose={() => setDocument(null)} />
    </View>
  )
}
