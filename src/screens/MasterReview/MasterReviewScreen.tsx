import { useNavigation, useRoute } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'

import { useCallback, useMemo, useState } from 'react'
import { ActivityIndicator, Alert, FlatList, Pressable, View } from 'react-native'

import { ArrowBackIcon, LinkIcon } from '@/assets/icons'
import InfoSvg from '@/assets/icons/info.svg'
import LogoSvg from '@/assets/icons/logo.svg'
import { Text } from '@/components/AppText'
import { type ModerationAction, ModerationSheet } from '@/components/moderation/ModerationSheet'
import { DeleteRequestDialog } from '@/components/review/DeleteRequestDialog'
import { RatingsSummary } from '@/components/review/RatingsSummary'
import { ReviewFilterTabs, ReviewSort } from '@/components/review/ReviewFilterTabs'
import { ReviewInfoModal } from '@/components/review/ReviewInfoModal'
import { ReviewData, ReviewItem as ReviewItemComponent } from '@/components/review/ReviewItem'
import { useDeleteReviewRequest } from '@/hooks/useDeleteReviewRequest'
import { ReviewItem as ReviewItemHook, useMyReviews } from '@/hooks/useMyReviews'
import { useRequestReviewLink } from '@/hooks/useRequestReviewLink'
import { useReviewSummary } from '@/hooks/useReviewSummary'
import { useScreenInsets } from '@/hooks/useScreenInsets'
import type { MasterProfileStackParamList } from '@/navigation/MasterProfileStackNavigator'

// ISO → 'YYYY.MM.DD'
function toDisplayDate(iso: string) {
  return iso.slice(0, 10).replace(/-/g, '.')
}

function toReviewData(item: ReviewItemHook): ReviewData {
  return {
    id: item.id,
    nickname: item.customerNickname ?? '익명',
    avatarUri: item.customerProfileImageUrl ?? undefined,
    rating: item.rating,
    date: toDisplayDate(item.createdAt),
    content: item.content,
    photoUris: item.imageUrls,
  }
}

export function MasterReviewScreen() {
  const insets = useScreenInsets()
  const nav = useNavigation<NativeStackNavigationProp<MasterProfileStackParamList>>()
  // 고객이 명인 상세에서 들어오면 expertProfileId가 있음 → 그 명인의 리뷰를 읽기 전용으로 표시
  const expertProfileId = (useRoute().params as { expertProfileId?: number } | undefined)
    ?.expertProfileId
  const readOnly = expertProfileId !== undefined

  const [activeSort, setActiveSort] = useState<ReviewSort>('latest')
  const [isDeleteMode, setIsDeleteMode] = useState(false)
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())
  const [deleteDialogVisible, setDeleteDialogVisible] = useState(false)
  const [infoModalVisible, setInfoModalVisible] = useState(false)
  const [moderation, setModeration] = useState<ModerationAction[] | null>(null)

  // 고객이 보는 목록은 신고만, 명인 본인 목록에서는 작성 회원 차단도 가능
  const openModeration = useCallback(
    (reviewId: number) => {
      const actions: ModerationAction[] = [
        { kind: 'report', label: '리뷰 신고', targetType: 'review', targetId: reviewId },
        { kind: 'report', label: '작성자 신고', targetType: 'review_author', targetId: reviewId },
      ]
      if (!readOnly) {
        actions.push({
          kind: 'block',
          label: '작성자 차단',
          targetType: 'review_author',
          targetId: reviewId,
        })
      }
      setModeration(actions)
    },
    [readOnly]
  )

  const sortParam = activeSort === 'best' ? 'best' : 'latest'

  const { data: summary } = useReviewSummary(expertProfileId)

  const {
    data: reviewsData,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useMyReviews({
    sort: sortParam,
    expertProfileId,
  })

  const { mutate: deleteReviewRequest, isPending: isDeleting } = useDeleteReviewRequest()
  const { mutate: requestReviewLink, isPending: isRequestingLink } = useRequestReviewLink()

  // 페이지 목록 flatten
  const reviews = useMemo(
    () => reviewsData?.pages.flatMap((page) => page.data) ?? [],
    [reviewsData]
  )

  // 별점 분포 배열 [5점, 4점, 3점, 2점, 1점]
  const distribution = useMemo<[number, number, number, number, number]>(() => {
    const d = summary?.ratingDistribution ?? {}
    return [d['5'] ?? 0, d['4'] ?? 0, d['3'] ?? 0, d['2'] ?? 0, d['1'] ?? 0]
  }, [summary])

  const handleBack = useCallback(() => {
    nav.goBack()
  }, [nav])

  const handleDeleteModeToggle = useCallback(() => {
    if (!isDeleteMode) {
      setIsDeleteMode(true)
    } else if (selectedIds.size > 0) {
      setDeleteDialogVisible(true)
    } else {
      // 선택 없을 때 → 삭제 모드 취소
      setIsDeleteMode(false)
      setSelectedIds(new Set())
    }
  }, [isDeleteMode, selectedIds])

  const handleSelectChange = useCallback((id: number, selected: boolean) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (selected) {
        next.add(id)
      } else {
        next.delete(id)
      }
      return next
    })
  }, [])

  const handleDeleteConfirm = useCallback(() => {
    const ids = Array.from(selectedIds)
    Promise.allSettled(
      ids.map(
        (id) =>
          new Promise<void>((resolve, reject) =>
            deleteReviewRequest(id, { onSuccess: () => resolve(), onError: (e) => reject(e) })
          )
      )
    ).then((results) => {
      const failed = results.filter((r) => r.status === 'rejected')
      if (failed.length > 0) {
        Alert.alert('삭제 요청 일부 실패', `${failed.length}건의 삭제 요청에 실패했습니다.`)
      }
    })
    setDeleteDialogVisible(false)
    setIsDeleteMode(false)
    setSelectedIds(new Set())
  }, [selectedIds, deleteReviewRequest])

  const handleSortChange = useCallback((sort: ReviewSort) => {
    setActiveSort(sort)
    setSelectedIds(new Set())
  }, [])

  const handleReviewLinkPress = useCallback(() => {
    requestReviewLink({})
  }, [requestReviewLink])

  const renderItem = useCallback(
    ({ item }: { item: ReviewItemHook }) => (
      <View style={{ paddingHorizontal: 22 }}>
        <ReviewItemComponent
          review={toReviewData(item)}
          isDeleteMode={isDeleteMode}
          selected={selectedIds.has(item.id)}
          onSelectChange={(sel) => handleSelectChange(item.id, sel)}
          onPressMore={item.isMine ? undefined : () => openModeration(item.id)}
        />
      </View>
    ),
    [isDeleteMode, selectedIds, handleSelectChange, openModeration]
  )

  // FlatList ListHeaderComponent — 별점 요약 + 필터 탭
  const ListHeader = (
    <>
      {/* 제목 + 부제목 */}
      <View style={{ paddingHorizontal: 26, paddingTop: 12, paddingBottom: 12 }}>
        <Text
          style={{
            fontFamily: 'Pretendard-ExtraBold',
            fontSize: 28,
            lineHeight: 36,
            color: '#07091C',
          }}
        >
          리뷰
        </Text>
        <Text
          style={{
            fontFamily: 'Pretendard-Medium',
            fontSize: 12,
            color: '#74768E',
            marginTop: 4,
            lineHeight: 20,
          }}
        >
          {
            '총 별점과 작성된 리뷰를 확인할 수 있습니다.\n리뷰 삭제를 원할 경우, 삭제 요청을 통해 심사 후 처리됩니다.'
          }
        </Text>
      </View>

      {/* RatingsSummary 카드 (Figma: mx:26, h:120) */}
      <View style={{ marginHorizontal: 26, marginBottom: 10 }}>
        <RatingsSummary
          avg={summary?.averageRating ?? 0}
          distribution={distribution}
          totalCount={summary?.totalCount ?? 0}
        />
      </View>

      {/* 필터 탭 — 위아래 1px 구분선 */}
      <View
        style={{
          paddingHorizontal: 26,
          borderTopWidth: 1,
          borderBottomWidth: 1,
          borderColor: '#D9D9D9',
          backgroundColor: '#F2F2F2',
        }}
      >
        <ReviewFilterTabs
          activeSort={activeSort}
          onSortChange={handleSortChange}
          isDeleteMode={isDeleteMode}
          onDeleteModeToggle={readOnly ? undefined : handleDeleteModeToggle}
        />
      </View>
    </>
  )

  // 빈 상태 (Figma: 텍스트 + 링크 버튼 + 우측 하단 로고 배경)
  const ListEmpty = (
    <View
      style={{
        minHeight: 360,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 24,
        gap: 12,
      }}
    >
      {/* 배경 로고 — 우측 하단 */}
      <LogoSvg width={276} height={278} style={{ position: 'absolute', right: 0, bottom: 0 }} />

      <Text
        style={{
          fontFamily: 'Pretendard-ExtraBold',
          fontSize: 18,
          color: '#74768E',
          textAlign: 'center',
        }}
      >
        아직 고객의 리뷰가 없습니다
      </Text>
      {/* 링크 요청 안내는 명인 본인에게만 */}
      {!readOnly && (
        <>
          <Text
            style={{
              fontFamily: 'Pretendard-Medium',
              fontSize: 12,
              color: '#74768E',
              textAlign: 'center',
            }}
          >
            Tip. 아래 링크를 통해 고객에게 리뷰를 받을 수 있습니다.
          </Text>
          {/* 링크 버튼 */}
          <Pressable
            hitSlop={8}
            onPress={handleReviewLinkPress}
            disabled={isRequestingLink}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              height: 54,
              paddingHorizontal: 4,
              borderRadius: 8,
              backgroundColor: 'rgba(7,9,28,0.6)',
              marginTop: 8,
            }}
          >
            <LinkIcon size={44} color="#F2F2F2" />
            <Text
              style={{
                fontFamily: 'Pretendard-Medium',
                fontSize: 12,
                color: '#F2F2F2',
                paddingRight: 12,
              }}
            >
              링크로 리뷰 요청하기
            </Text>
          </Pressable>
        </>
      )}
    </View>
  )

  const ListFooter = isFetchingNextPage ? (
    <ActivityIndicator style={{ marginVertical: 16 }} color="#C6A75E" />
  ) : null

  return (
    <View style={{ flex: 1, backgroundColor: '#F2F2F2' }}>
      {/* 헤더: 뒤로가기 + i 버튼 */}
      <View style={{ paddingTop: insets.top }}>
        <View
          style={{
            height: 56,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: 16,
          }}
        >
          <Pressable
            hitSlop={8}
            onPress={handleBack}
            accessibilityRole="button"
            accessibilityLabel="뒤로가기"
          >
            <ArrowBackIcon />
          </Pressable>
          <Pressable
            hitSlop={8}
            onPress={() => setInfoModalVisible(true)}
            accessibilityRole="button"
            accessibilityLabel="리뷰 안내"
            style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
          >
            <InfoSvg width={44} height={44} />
          </Pressable>
        </View>
      </View>

      {/* 리뷰 목록 */}
      <FlatList
        data={reviews}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderItem}
        ListHeaderComponent={ListHeader}
        ListEmptyComponent={ListEmpty}
        ListFooterComponent={ListFooter}
        onEndReached={() => {
          if (hasNextPage && !isFetchingNextPage) fetchNextPage()
        }}
        onEndReachedThreshold={0.3}
        contentContainerStyle={{
          paddingBottom: isDeleteMode && selectedIds.size > 0 ? 120 : 40,
        }}
      />

      {/* 삭제 모드 하단 버튼 — 선택 항목 있을 때만 표시 */}
      {isDeleteMode && selectedIds.size > 0 && (
        <View
          style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            backgroundColor: '#FFFFFF',
            paddingTop: 12,
            paddingHorizontal: 24,
            paddingBottom: insets.bottom > 0 ? insets.bottom + 12 : 24,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: -2 },
            shadowOpacity: 0.08,
            shadowRadius: 8,
            elevation: 8,
          }}
        >
          <Pressable
            hitSlop={8}
            onPress={() => setDeleteDialogVisible(true)}
            disabled={isDeleting}
            style={{
              height: 50,
              borderRadius: 8,
              backgroundColor: '#07091C',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text
              style={{
                color: '#F2F2F2',
                fontSize: 16,
                fontFamily: 'Pretendard-SemiBold',
              }}
            >
              삭제 요청하기 ({selectedIds.size})
            </Text>
          </Pressable>
        </View>
      )}

      {/* 삭제 요청 확인 다이얼로그 */}
      <DeleteRequestDialog
        visible={deleteDialogVisible}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteDialogVisible(false)}
      />

      <ModerationSheet actions={moderation} onClose={() => setModeration(null)} />

      {/* 리뷰 안내 모달 (i 버튼) */}
      <ReviewInfoModal visible={infoModalVisible} onClose={() => setInfoModalVisible(false)} />
    </View>
  )
}
