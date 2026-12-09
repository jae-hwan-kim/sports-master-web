import { useState } from 'react'
import { ActivityIndicator, FlatList, Modal, Pressable, View } from 'react-native'

import { useQueryClient } from '@tanstack/react-query'

import { Text } from '@/components/AppText'
import {
  type CreateBlockDto,
  type CreateReportDto,
  type ReportReason,
  useBlock,
  useReport,
} from '@/hooks/useModeration'
import { useScreenInsets } from '@/hooks/useScreenInsets'
import { extractApiErrorMessage } from '@/utils/signupValidation'

export type ModerationAction =
  | { kind: 'report'; label: string; targetType: CreateReportDto['targetType']; targetId: number }
  | { kind: 'block'; label: string; targetType: CreateBlockDto['targetType']; targetId: number }

const REASONS: { value: ReportReason; label: string }[] = [
  { value: 'abuse', label: '욕설·혐오 표현' },
  { value: 'obscene', label: '음란물' },
  { value: 'false_info', label: '허위 정보' },
  { value: 'spam', label: '광고·스팸' },
  { value: 'other', label: '기타' },
]

type Step =
  | { name: 'menu' }
  | { name: 'reason'; action: Extract<ModerationAction, { kind: 'report' }> }
  | { name: 'confirmBlock'; action: Extract<ModerationAction, { kind: 'block' }> }
  | { name: 'done'; title: string; description: string }
  | { name: 'error'; description: string }

type Row = { key: string; label: string; onPress: () => void }

type Props = {
  // null이면 닫힘
  actions: ModerationAction[] | null
  onClose: () => void
  // 신고·차단이 끝난 뒤 (대상이 화면에서 사라지므로 상세 화면은 뒤로 이동)
  onCompleted?: () => void
  // 다른 Modal 안이거나, 완료 후 화면을 닫는 곳에서는 Modal 없이 겹쳐 그린다.
  // iOS는 Modal과 그 부모가 동시에 닫히면 보이지 않는 창이 남아 앱 전체 터치가 막힌다
  inline?: boolean
}

// 신고·차단 공용 하단 시트 — 메뉴 → 사유 선택/차단 확인 → 결과를 한 화면 안에서 전환
// (iOS는 Modal을 연달아 열고 닫으면 두 번째가 뜨지 않을 수 있음)
export function ModerationSheet({ actions, onClose, onCompleted, inline = false }: Props) {
  const body = actions && (
    <SheetBody actions={actions} onClose={onClose} onCompleted={onCompleted} />
  )

  if (inline) {
    return body ? <View className="absolute inset-0 z-50">{body}</View> : null
  }
  return (
    <Modal visible={actions !== null} transparent animationType="fade" onRequestClose={onClose}>
      {body}
    </Modal>
  )
}

function SheetBody({ actions, onClose, onCompleted }: Props & { actions: ModerationAction[] }) {
  const insets = useScreenInsets()
  const queryClient = useQueryClient()
  const report = useReport()
  const block = useBlock()
  const [step, setStep] = useState<Step>({ name: 'menu' })
  const isPending = report.isPending || block.isPending

  const fail = (error: unknown) =>
    setStep({
      name: 'error',
      description: extractApiErrorMessage(error, '처리하지 못했습니다. 잠시 후 다시 시도해주세요'),
    })

  const submitReport = (
    action: Extract<ModerationAction, { kind: 'report' }>,
    reason: ReportReason
  ) =>
    report.mutate(
      { targetType: action.targetType, targetId: action.targetId, reason },
      {
        onSuccess: () =>
          setStep({
            name: 'done',
            title: '신고가 접수되었습니다',
            description: '신고한 대상은 더 이상 보이지 않으며, 운영자가 확인 후 조치합니다',
          }),
        onError: fail,
      }
    )

  const submitBlock = (action: Extract<ModerationAction, { kind: 'block' }>) =>
    block.mutate(
      { targetType: action.targetType, targetId: action.targetId },
      {
        onSuccess: () =>
          setStep({
            name: 'done',
            title: '차단했습니다',
            description: '설정의 차단 목록에서 해제할 수 있습니다',
          }),
        onError: fail,
      }
    )

  const finish = () => {
    onClose()
    onCompleted?.()
    queryClient.invalidateQueries()
  }

  let title = '신고·차단'
  let description: string | null = null
  let rows: Row[] = []

  if (step.name === 'menu') {
    rows = actions.map((action) => ({
      key: `${action.kind}-${action.targetType}`,
      label: action.label,
      onPress: () =>
        setStep(
          action.kind === 'report' ? { name: 'reason', action } : { name: 'confirmBlock', action }
        ),
    }))
  } else if (step.name === 'reason') {
    title = '신고 사유 선택'
    rows = REASONS.map((reason) => ({
      key: reason.value,
      label: reason.label,
      onPress: () => submitReport(step.action, reason.value),
    }))
  } else if (step.name === 'confirmBlock') {
    title = '차단하시겠습니까?'
    description = '상대의 프로필·리뷰·진단요청이 더 이상 보이지 않습니다'
    rows = [{ key: 'confirm', label: '차단하기', onPress: () => submitBlock(step.action) }]
  } else if (step.name === 'done') {
    title = step.title
    description = step.description
    rows = [{ key: 'done', label: '확인', onPress: finish }]
  } else {
    title = '오류'
    description = step.description
  }

  const isDone = step.name === 'done'

  return (
    <View className="flex-1 justify-end bg-black/50">
      <Pressable
        className="flex-1"
        accessibilityRole="button"
        accessibilityLabel="닫기"
        onPress={isDone ? finish : onClose}
        disabled={isPending}
      />
      <View
        className="rounded-t-2xl bg-white px-6 pt-6"
        style={{ paddingBottom: insets.bottom + 16 }}
      >
        <Text className="text-center text-popup-lg font-semibold text-black">{title}</Text>
        {description && (
          <Text className="mt-3 text-center text-small3 font-medium text-gray2">{description}</Text>
        )}
        {isPending ? (
          <ActivityIndicator className="my-8" color="#C6A75E" />
        ) : (
          <FlatList
            className="mt-4 grow-0"
            data={rows}
            scrollEnabled={false}
            keyExtractor={(row) => row.key}
            renderItem={({ item }) => (
              <Pressable
                hitSlop={4}
                onPress={item.onPress}
                accessibilityRole="button"
                accessibilityLabel={item.label}
                className="h-[50px] items-center justify-center border-b border-[#D9D9D9]"
              >
                <Text className="text-main font-medium text-black">{item.label}</Text>
              </Pressable>
            )}
          />
        )}
        {!isDone && !isPending && (
          <Pressable
            hitSlop={8}
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="취소"
            className="mt-3 h-[50px] items-center justify-center rounded-lg bg-primary"
          >
            <Text className="text-main font-medium text-white">취소</Text>
          </Pressable>
        )}
      </View>
    </View>
  )
}
