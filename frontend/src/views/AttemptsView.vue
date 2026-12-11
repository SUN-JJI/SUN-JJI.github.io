<script setup lang="ts">
import { computed, ref, watchEffect } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useChallengeStore } from '../stores/challenge'
import AppIcon from '../components/ui/AppIcon.vue'
import ResultsPreviewBanner from '../components/layout/ResultsPreviewBanner.vue'
import { attemptLayout } from '../lib/attemptLayout'
import type { AttemptResult } from '../types/challenge'

const store = useChallengeStore()
const route = useRoute()
const router = useRouter()
const isPreview = computed(() => route.query.preview === 'excel')
const preview = computed(() => isPreview.value ? store.workbookPreview : null)
const expandedTeamId = ref<string | null>(null)
const param = (value: string | string[] | undefined) => typeof value === 'string' ? value : ''
const activeScenario = computed(
  () => store.scenarioById(param(route.params.scenarioId)) ?? store.scenarios.find(
    (scenario) => scenario.tasks.some((task) => task.status === 'active')
  )
)
const activeTask = computed(
  () => activeScenario.value?.tasks.find(
    (task) => task.id === param(route.params.taskId) && task.status === 'active'
  ) ?? activeScenario.value?.tasks.find((task) => task.status === 'active')
)
const teamRows = computed(
  () => activeScenario.value && activeTask.value
    ? store.attemptsByTask(activeScenario.value.id, activeTask.value.id, preview.value?.snapshot)
      .map(team => ({ ...team, summaryAttempt: selectSummaryAttempt(team.attempts) })) : []
)
const selectedTeam = computed(() => teamRows.value.find((team) => team.teamId === expandedTeamId.value))
const layout = computed(() => attemptLayout(activeTask.value?.id,
  activeTask.value?.id === 'task-04' && teamRows.value.some(team =>
    team.attempts.some(attempt => attempt.round !== null))))
const videoMode = computed(() => layout.value.video)
const timeLabel = computed(() => layout.value.timeLabel)
const showsResult = computed(() => layout.value.hasResult)

watchEffect(() => {
  if (activeScenario.value && activeTask.value && (!route.params.scenarioId || !route.params.taskId))
    router.replace({ path: `/attempts/${activeScenario.value.id}/${activeTask.value.id}`, query: route.query })
})

function selectScenario(id: string) {
  const scenario = store.scenarioById(id)
  const task = scenario?.tasks.find((item) => item.status === 'active')
  if (task) 
    router.push({ path: `/attempts/${id}/${task.id}`, query: route.query })
}
function toggleTeam(teamId: string) {
  expandedTeamId.value = expandedTeamId.value === teamId ? null : teamId
}
function selectSummaryAttempt(attempts: AttemptResult[]) {
  const normalAttempts = attempts.filter(attempt => attempt.measurementStatus === '정상')
  const candidates = normalAttempts.length ? normalAttempts : attempts
  // The store sorts attempts by round, so tied scores keep the earlier round.
  return candidates.reduce<AttemptResult | undefined>((best, attempt) => {
    if (!best || (attempt.finalScore ?? -Infinity) > (best.finalScore ?? -Infinity)) return attempt
    return best
  }, undefined)
}
function formatSubmittedTime(attempt?: AttemptResult) {
  if (attempt?.submitTimeSeconds != null) return `${attempt.submitTimeSeconds} s`
  return attempt?.submittedAt ? new Date(attempt.submittedAt).toLocaleString(
    'ko-KR', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }
  ) : '없음'
}
function formatScore(value: number | null) {
  return value === null ? '—' : value.toFixed(value >= 10 ? 1 : 3)
}
function formatTime(attempt?: AttemptResult) {
  const end = attempt?.metrics?.endTime
  return typeof end === 'number' ? `${end} s` : formatSubmittedTime(attempt)
}
function formatResult(attempt?: AttemptResult) {
  return attempt?.completed == null ? '—' : attempt.completed ? '예' : '아니요'
}
function metric(attempt: AttemptResult, key: string) {
  const value = attempt.metrics?.[key]
  return typeof value === 'number'
    ? value.toLocaleString('ko-KR', { useGrouping: false, maximumFractionDigits: 12 })
    : value ?? '—'
}
function bytes(attempt: AttemptResult, key: string) {
  const amount = attempt.metrics?.[key]
  return typeof amount === 'number' ? `${amount.toLocaleString('ko-KR')} B` : '—'
}
type DetailColumn = { label: string; show: (row: AttemptResult) => string | number | boolean }
const column = (label: string, show: DetailColumn['show']): DetailColumn => ({ label, show })
const detailColumns = computed<DetailColumn[]>(() => {
  if (videoMode.value) {
    return [
      column('시나리오', row => metric(row, 'videoScenario')),
      column('로봇뷰', row => metric(row, 'robotView')),
      column('정합성', row => metric(row, 'accuracy')),
      column('일관성', row => metric(row, 'consistency')),
      column('심미성', row => metric(row, 'aesthetics')),
      column('생성 속도', row => metric(row, 'generationSpeed')),
      column('평가 상태', row => metric(row, 'evaluationStatus')),
    ]
  }
  const columns = [column('회차', row => row.round ?? '—')]
  if (showsResult.value) columns.push(column(layout.value.resultLabel, formatResult))
  if (layout.value.fireSearch) {
    columns.push(
      column('찾은 사람', row => metric(row, 'found')),
      column('화재 인식 점수', row => metric(row, 'fireRecognitionScore')),
      column('사람 보고 점수', row => metric(row, 'reportScore')),
    )
  } else if (layout.value.orders) {
    columns.push(column('시도', row => metric(row, 'trial')), column('주문 목록', row => metric(row, 'orderList')),
      column('끝난 사유', row => metric(row, 'finishReason')))
  }
  columns.push(column(timeLabel.value, formatTime))
  if (layout.value.hasMapRates) {
    columns.push(column('탐사율', row => row.explorationRate === null ? '—' : `${row.explorationRate}%`),
      column('일치율', row => row.consistencyRate === null ? '—' : `${row.consistencyRate}%`))
  }
  columns.push(column('접촉', row => row.contacts ?? '—'))
  if (layout.value.orders) {
    columns.push(column('통신량', row => bytes(row, 'communicationBytes')),
      column('최소 통신 크기', row => bytes(row, 'minimumCommunicationBytes')),
      column('과제 점수', row => formatScore(row.taskScore)))
  } else {
    columns.push(column('과제 점수', row => formatScore(row.taskScore)),
      column('통신량', row => bytes(row, 'communicationBytes')))
  }
  columns.push(column('통신 절약', row => row.communicationSavings?.toLocaleString('ko-KR', {
    useGrouping: false, maximumFractionDigits: 12,
  }) ?? '—'),
    column('최종 점수', row => formatScore(row.finalScore)),
    column('실시간 비율', row => metric(row, 'realTimeRatio')),
    column('측정 상태', row => row.measurementStatus))
  return columns
})
</script>

<template>
  <div class="page-stack flex flex-col gap-6">
    <div class="page-heading">
      <div>
        <span class="eyebrow">ATTEMPT DETAILS</span>
        <h1><strong>Attempts</strong></h1>
        <p class="font-medium">팀별 응시 현황과 회차별 측정 결과를 확인하세요.</p>
      </div>
      <button v-if="!isPreview" class="data-page-action refresh-action" :disabled="store.loading" @click="store.load">
        새로고침
      </button>
    </div>
    <ResultsPreviewBanner v-if="isPreview" :file-name="preview?.fileName" :public-path="route.path" />
    <template v-if="isPreview && !preview"></template>
    <p v-else-if="store.loading && !preview" class="panel" role="status">응시 데이터를 불러오는 중입니다…</p>
    <section v-else-if="store.error && !preview" class="panel">
      <h2>데이터를 표시할 수 없습니다.</h2>
      <p class="form-error" role="alert">
        {{ store.error }}
      </p>
      <button class="primary-button compact" @click="store.load">
        다시 시도
      </button>
    </section>
    <template v-else>
      <div v-if="!isPreview && store.warnings.length" class="panel" role="status">
        <b>일부 데이터가 제외되었습니다.</b>
        <ul>
          <li v-for="warning in store.warnings" :key="warning">
            {{ warning }}
          </li>
        </ul>
      </div>
      <section v-if="store.scenarios.length" class="leader-tabs" aria-label="응시 상세 분류">
        <div class="scenario-tabs" role="tablist" aria-label="시나리오 선택">
          <button v-for="scenario in store.scenarios" 
            :key="scenario.id" type="button" role="tab" 
            :aria-selected="scenario.id === activeScenario?.id" 
            :disabled="!scenario.tasks.some((task) => task.status === 'active')" 
            :class="{ 
              active: scenario.id === activeScenario?.id, 
              disabled: !scenario.tasks.some((task) => task.status === 'active') 
            }" 
            @click="selectScenario(scenario.id)"
          >
            {{ scenario.name }}
            <small v-if="!scenario.tasks.some((task) => task.status === 'active')">준비 중</small>
          </button>
        </div>
        <div v-if="activeScenario" class="task-segment-section" role="tabpanel">
          <div class="task-segments" aria-label="세부 태스크 선택">
          <RouterLink v-for="task in activeScenario.tasks" 
            :key="task.id" 
            :to="task.status === 'active' ? { path: `/attempts/${activeScenario.id}/${task.id}`, query: route.query } : route.fullPath"
            :aria-current="task.id === activeTask?.id ? 'page' 
            : undefined" :aria-disabled="task.status !== 'active'" 
            :class="{ disabled: task.status !== 'active' }"
          >
            {{ task.name }}
            <small v-if="task.status !== 'active'">준비 중</small>
          </RouterLink>
        </div>
      </div>
      </section>

      <section v-if="activeScenario && activeTask" class="board-section">
        <div class="board-heading">
          <div>
            <div class="breadcrumb">
              응시 상세 
              <AppIcon name="chevron" :size="13" /> 
              {{ activeScenario.name }} 
              <AppIcon name="chevron" :size="13" /> 
              {{ activeTask.name }}
            </div>
            <h2><strong>{{ activeScenario.name }} {{ activeTask.name }}</strong></h2>
            <p>팀 행을 선택하면 해당 팀의 {{ videoMode ? '영상별 평가' : '회차별 측정 결과' }}가 펼쳐집니다.</p>
          </div>
          <div class="board-meta">
            <span>
              <i class="live-dot"></i>
              {{ teamRows.length }} teams
            </span>
          </div>
        </div>
        <div class="table-shell">
          <div class="table-scroll">
            <table class="leader-table attempts-summary-table">
              <thead>
                <tr>
                  <th class="cell-team">팀</th>
                  <template v-if="!videoMode">
                    <th>대표 회차</th>
                    <th v-if="showsResult">{{ layout.resultLabel }}</th>
                    <th>{{ timeLabel }}</th>
                    <th>최종 점수</th>
                    <th>측정 상태</th>
                  </template>
                  <th>{{ videoMode ? '전체 영상' : '전체 기록' }}</th>
                </tr>
              </thead>
              <tbody>
                <template v-for="team in teamRows" :key="team.teamId">
                  <tr class="attempt-team-row" 
                    :class="{ expanded: expandedTeamId === team.teamId }" tabindex="0" 
                    :aria-expanded="expandedTeamId === team.teamId" 
                    @click="toggleTeam(team.teamId)" 
                    @keydown.enter="toggleTeam(team.teamId)"
                  >
                    <td class="team-cell">
                      <!-- <span class="team-logo">{{ team.teamName.charAt(0) }}</span> -->
                      <b class="ml-2!">{{ team.teamName }}</b>
                    </td>
                    <template v-if="!videoMode">
                      <td>{{ team.summaryAttempt?.round }}회차</td>
                      <td v-if="showsResult">{{ formatResult(team.summaryAttempt) }}</td>
                      <td>{{ formatTime(team.summaryAttempt) }}</td>
                      <td class="cell-score">{{ formatScore(team.summaryAttempt?.finalScore ?? null) }}</td>
                      <td>
                        <span class="status-pill" :class="String(team.summaryAttempt?.measurementStatus ?? '').replaceAll(' ', '-')">
                          {{ team.summaryAttempt?.measurementStatus }}
                        </span>
                      </td>
                    </template>
                    <td>{{ team.attempts.length }}{{ videoMode ? '개' : '건' }}
                      <span class="attempt-chevron">{{ expandedTeamId === team.teamId ? '▲' : '▼' }}</span>
                    </td>
                  </tr>
                </template>
                <tr v-if="teamRows.length === 0">
                  <td :colspan="videoMode ? 2 : showsResult ? 7 : 6">등록된 응시 결과가 없습니다.</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div class="table-note">
            <span>i</span>
            {{ videoMode ? '팀 행을 클릭하면 영상별 평가를 확인할 수 있습니다.' : '상단에는 팀별 첫 기록이 표시됩니다. 팀 행을 클릭하면 전체 기록을 확인할 수 있습니다.' }}
          </div>
        </div>
      </section>

      <section v-if="selectedTeam && activeScenario && activeTask" class="board-section attempt-detail-section">
        <div class="board-heading">
          <div>
            <div class="breadcrumb">{{ videoMode ? '영상별 평가' : '회차별 측정 결과' }}
              <AppIcon name="chevron" :size="13" /> 
              {{ selectedTeam.teamName }}
            </div>
            <h2><strong>{{ selectedTeam.teamName }}</strong></h2>
            <p>{{ activeScenario.name }} · {{ activeTask.name }} · 총 {{ selectedTeam.attempts.length }}건</p>
          </div>
          <button class="detail-close-button" type="button" @click="expandedTeamId = null">
            상세 닫기
          </button>
        </div>
        <div class="table-scroll">
            <table class="leader-table attempt-detail-table">
            <thead>
              <tr>
                <th v-for="col in detailColumns" :key="col.label">{{ col.label }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="attempt in selectedTeam.attempts" :key="attempt.attemptId">
                <td v-for="col in detailColumns" :key="col.label">
                  <span v-if="col.label === '측정 상태' || col.label === '평가 상태'" class="status-pill"
                    :class="String(col.show(attempt)).replaceAll(' ', '-')">{{ col.show(attempt) }}</span>
                  <template v-else>{{ col.show(attempt) }}</template>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>
  </div>
</template>

<style scoped>
  .attempt-team-row { 
    cursor: pointer; 
  }
  .attempt-team-row:focus-visible { 
    outline: 2px solid var(--blue); 
    outline-offset: -2px; 
  }
  .attempt-team-row.expanded { 
    background: #f1f6ff; 
  }
  .attempt-chevron { 
    margin-left: 8px; 
    color: var(--blue); 
    font-size: 9px; 
  }
  .attempt-detail-section { 
    animation: detail-in 160ms ease-out; 
  }
  .attempt-detail-table th, 
  .attempt-detail-table td { 
    padding-block: 14px; 
  }
  .detail-close-button { 
    border: 1px solid var(--line); 
    border-radius: 8px; 
    background: #fff; 
    padding: 8px 12px; 
    color: var(--muted); 
    font-size: 11px; 
    font-weight: 700; 
    cursor: pointer; 
  }
  .detail-close-button:hover { 
    border-color: var(--blue); 
    color: var(--blue); 
  }
  @keyframes detail-in { 
    from { opacity: 0; transform: translateY(-5px); } to { opacity: 1; transform: translateY(0); } 
  }
</style>
