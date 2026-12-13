<script setup lang="ts">
  import { computed, ref, watch } from 'vue'
  import AppIcon from '../components/ui/AppIcon.vue'
  import MetricCard from '../components/overview/MetricCard.vue'
  import { useChallengeStore } from '../stores/challenge'
  import type { WorkbookIssue } from '../lib/resultsWorkbook'

  const store = useChallengeStore()
  const selectedFile = ref<{ fileName: string; fileSize: number } | null>(null)
  const reading = ref(false)
  const issues = ref<WorkbookIssue[]>([])
  const activeSheet = ref<string | null>(null)
  const issuesBySheet = computed(() => {
    const groups = new Map<string, WorkbookIssue[]>()
    for (const issue of issues.value) {
      const group = groups.get(issue.sheet)
      if (group) group.push(issue)
      else groups.set(issue.sheet, [issue])
    }
    return groups
  })
  const visibleIssues = computed(() =>
    activeSheet.value === null ? issues.value : (issuesBySheet.value.get(activeSheet.value) ?? []),
  )
  const publishPath = 'frontend/public/data/results.json'
  const publishUrl = import.meta.env.VITE_GITHUB_UPLOAD
  const preview = computed(() => store.workbookPreview)
  const fileDetails = computed(() => selectedFile.value ?? preview.value)
  const fileName = computed(() => fileDetails.value?.fileName ?? '')
  const fileSizeLabel = computed(() => {
    if (!fileDetails.value) return ''
    const sizeInKb = fileDetails.value.fileSize / 1024
    if (sizeInKb === 0) return '0 KB'
    if (sizeInKb < 1) return '< 1 KB'
    if (sizeInKb < 1024) return `${Math.floor(sizeInKb)} KB`
    return `${Number((sizeInKb / 1024).toFixed(2))} MB`
  })
  const fileInput = ref<HTMLInputElement | null>(null)
  const dragDepth = ref(0)
  const uploadDisabled = computed(
    () => reading.value || store.loading || Boolean(store.error) || !store.scenarios.length,
  )
  const templateUrl = `${import.meta.env.BASE_URL}templates/results.xlsx`
  const counts = computed(() => {
    const snapshot = preview.value?.snapshot
    return snapshot
      ? ([
          {
            label: '팀',
            unit: '팀',
            icon: 'users',
            tone: 'blue',
            uploaded: snapshot.teams.length,
            published: store.teams.length,
          },
          {
            label: '리더보드',
            unit: '건',
            icon: 'trophy',
            tone: 'orange',
            uploaded: snapshot.leaderboard.length,
            published: store.results.length,
          },
          {
            label: '응시상세',
            unit: '건',
            icon: 'file',
            tone: 'violet',
            uploaded: snapshot.attempts.length,
            published: store.attempts.length,
          },
        ] as const)
      : []
  })
  const hasRemovals = computed(() => {
    const snapshot = preview.value?.snapshot
    if (!snapshot) return false
    const teamIds = new Set(snapshot.teams.map((team) => team.teamId))
    return (
      counts.value.some((count) => count.uploaded < count.published) ||
      store.teams.some((team) => !teamIds.has(team.teamId))
    )
  })
  const previewQuery = { preview: 'excel' }

  watch(issues, () => {
    activeSheet.value = null
  })

  function selectFile(event: Event) {
    const input = event.target as HTMLInputElement
    const file = input.files?.[0]
    input.value = ''
    if (file) void convertFile(file)
  }

  function enterDropzone(event: DragEvent) {
    if (!uploadDisabled.value && event.dataTransfer?.types.includes('Files')) dragDepth.value++
  }

  function leaveDropzone() {
    dragDepth.value = Math.max(0, dragDepth.value - 1)
  }

  function dropFile(event: DragEvent) {
    dragDepth.value = 0
    if (uploadDisabled.value) return
    const files = event.dataTransfer?.files
    if (!files?.length) return
    if (files.length > 1) {
      selectedFile.value = null
      store.workbookPreview = null
      issues.value = [{ sheet: '파일', message: '엑셀 파일을 한 번에 하나씩 올려주세요.' }]
      return
    }
    void convertFile(files[0])
  }

  async function convertFile(file: File) {
    if (uploadDisabled.value) return
    const fileMetadata = { fileName: file.name, fileSize: file.size }
    selectedFile.value = fileMetadata
    issues.value = []
    store.workbookPreview = null
    if (!/\.xlsx$/i.test(file.name) || file.size === 0 || file.size > 10 * 1024 * 1024) {
      issues.value = [{ sheet: '파일', message: '10 MB 이하의 .xlsx 파일을 선택하세요.' }]
      return
    }

    reading.value = true
    try {
      const [{ importResultsWorkbook }, bytes] = await Promise.all([
        import('../lib/resultsWorkbook'),
        file.arrayBuffer(),
      ])
      const signature = new Uint8Array(bytes, 0, Math.min(4, bytes.byteLength))
      if (
        signature.length !== 4 ||
        signature[0] !== 80 ||
        signature[1] !== 75 ||
        signature[2] !== 3 ||
        signature[3] !== 4
      ) {
        issues.value = [
          { sheet: '파일', message: '엑셀에서 암호 없이 .xlsx 형식으로 저장한 파일을 선택하세요.' },
        ]
        return
      }
      const result = importResultsWorkbook(bytes, store.scenarios, store.teams)
      issues.value = result.issues
      if (result.snapshot) {
        store.workbookPreview = {
          ...fileMetadata,
          snapshot: result.snapshot,
          warnings: result.warnings ?? [],
        }
      }
    } catch {
      issues.value = [
        {
          sheet: '파일',
          message: '엑셀 파일을 읽을 수 없습니다. 파일을 열어 .xlsx 형식으로 다시 저장하세요.',
        },
      ]
    } finally {
      reading.value = false
    }
  }

  function downloadResults() {
    if (!preview.value) return
    const json = `${JSON.stringify(preview.value.snapshot, null, 2)}\n`
    const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'results.json'
    document.body.append(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
</script>

<template>
  <div class="page-stack excel-workflow">
    <header class="page-heading">
      <div>
        <span class="eyebrow">UPLOAD</span>
        <h1><strong>결과 업로드</strong></h1>
        <p class="font-medium">엑셀을 다운받아 결과를 입력하세요.</p>
      </div>
    </header>

    <div class="panel template-guide">
      <details>
        <summary>
          <AppIcon
            class="guide-chevron"
            name="chevron"
            :size="16"
          />
          엑셀 양식 작성 방법
        </summary>
        <div class="guide-content">
          <p>
            시트 이름과 열 제목을 유지하고, '팀목록'에 참가팀을 먼저 등록한 뒤 해당 태스크 시트에
            결과를 입력해주세요.
          </p>
          <dl class="template-sheets">
            <div>
              <dt>팀목록 시트</dt>
              <dd>A8부터 참가팀명을 빈 줄 없이 입력</dd>
            </div>
            <div>
              <dt>리더보드 시트</dt>
              <dd>팀명 선택 후 태스크별 종합 점수·지표 입력</dd>
            </div>
            <div>
              <dt>응시상세 시트</dt>
              <dd>팀명 선택 후 회차별 상세 기록 입력</dd>
            </div>
          </dl>
        </div>
      </details>
      <a
        class="excel-button fill-button guide-download"
        :href="templateUrl"
        download="입력양식.xlsx"
      >
        <AppIcon
          name="download"
          :size="16"
        />
        양식 다운로드
      </a>
    </div>

    <section
      class="panel excel-card"
      aria-labelledby="upload-title"
    >
      <h2 id="upload-title">작성한 엑셀 업로드</h2>
      <p id="workbook-help">파일은 이 브라우저에서만 처리됩니다.</p>
      <div
        class="upload-picker"
        :class="{ 'is-dragging': dragDepth > 0 }"
        :aria-busy="reading"
        @dragenter.prevent="enterDropzone"
        @dragover.prevent
        @dragleave.prevent="leaveDropzone"
        @drop.prevent="dropFile"
      >
        <input
          id="results-workbook"
          ref="fileInput"
          class="sr-only"
          type="file"
          tabindex="-1"
          aria-label="엑셀 양식 작성 방법"
          aria-describedby="workbook-help"
          accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          :disabled="uploadDisabled"
          @change="selectFile"
        />
        <button
          v-if="fileDetails"
          class="dropzone selected-workbook"
          type="button"
          :disabled="uploadDisabled"
          @click="fileInput?.click()"
        >
          <span class="excel-tile workbook-file-icon">
            <AppIcon
              name="file"
              :size="23"
            />
          </span>
          <span class="workbook-file-details">
            <strong :title="fileName">{{ fileName }}</strong>
            <span class="upload-format">{{ fileSizeLabel }} · 파일 변경</span>
          </span>
        </button>
        <button
          v-else
          class="dropzone"
          type="button"
          :disabled="uploadDisabled"
          @click="fileInput?.click()"
        >
          <span class="excel-tile upload-tile">
            <AppIcon
              name="upload"
              :size="22"
            />
          </span>
          <strong>파일을 놓거나 클릭해 선택하세요</strong>
          <span class="upload-format">.xlsx 파일 · 최대 10 MB</span>
        </button>
      </div>
      <p
        v-if="store.loading || reading"
        class="upload-message"
        role="status"
      >
        {{ reading ? `${fileName} 검증 중` : '사이트 데이터를 불러오는 중입니다.' }}
      </p>
      <div
        v-if="store.error"
        class="upload-message"
        role="alert"
      >
        <p>{{ store.error }}</p>
        <button
          class="excel-button outline-button"
          type="button"
          @click="store.load"
        >
          다시 시도
        </button>
      </div>
    </section>

    <section
      v-if="issues.length"
      class="panel excel-card report-card"
      aria-labelledby="issues-heading"
    >
      <div class="report-heading">
        <div
          class="excel-tile issue-tile"
          aria-hidden="true"
        >
          !
        </div>
        <div>
          <h2 id="issues-heading">수정이 필요한 항목 {{ issues.length }}개</h2>
          <p role="alert">아래 항목을 수정한 뒤 엑셀 파일을 다시 올려주세요.</p>
        </div>
      </div>
      <div
        class="issue-filters"
        role="group"
        aria-label="오류 시트 필터"
      >
        <button
          type="button"
          :aria-pressed="activeSheet === null"
          aria-controls="issue-table"
          @click="activeSheet = null"
        >
          전체
          <span>{{ issues.length }}</span>
        </button>
        <button
          v-for="[sheet, sheetIssues] in issuesBySheet"
          :key="sheet"
          type="button"
          :aria-pressed="activeSheet === sheet"
          aria-controls="issue-table"
          @click="activeSheet = sheet"
        >
          {{ sheet }}
          <span>{{ sheetIssues.length }}</span>
        </button>
      </div>
      <div
        class="issue-table-scroll"
        tabindex="0"
        role="region"
        aria-label="엑셀 검증 오류 목록"
      >
        <table
          id="issue-table"
          class="issue-table"
        >
          <thead>
            <tr>
              <th scope="col">시트</th>
              <th scope="col">행</th>
              <th scope="col">열</th>
              <th scope="col">오류 사유</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="(issue, index) in visibleIssues"
              :key="index"
            >
              <td>
                <span class="sheet-badge">
                  {{ issue.sheet }}
                </span>
              </td>
              <td>{{ issue.row ?? '—' }}</td>
              <td>{{ issue.column ?? '—' }}</td>
              <td>{{ issue.message }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section
      v-if="preview"
      class="panel excel-card report-card"
      aria-labelledby="preview-summary"
    >
      <div class="report-heading">
        <div class="excel-tile template-tile">
          <AppIcon
            name="check"
            :size="24"
          />
        </div>
        <div>
          <h2 id="preview-summary">검증 완료</h2>
          <p role="status">{{ preview.fileName }}</p>
        </div>
      </div>
      <div
        class="result-stats"
        role="group"
        aria-label="업로드 결과 요약"
      >
        <MetricCard
          v-for="count in counts"
          :key="count.label"
          :label="count.label"
          :value="count.uploaded"
          :unit="count.unit"
          :tone="count.tone"
          :hint="`현재 공개 ${count.published}${count.unit}`"
        >
          <AppIcon
            :name="count.icon"
            :size="28"
          />
        </MetricCard>
      </div>
      <div
        v-if="hasRemovals || preview.warnings.length"
        class="result-notes"
      >
        <p v-if="hasRemovals">
          기존 팀이 빠져 있거나 공개 중인 결과보다 건수가 적어요. 공개 전에 누락된 결과가 없는지
          확인해 주세요.
        </p>
        <ul
          v-if="preview.warnings.length"
          aria-label="변환 안내"
        >
          <li
            v-for="warning in preview.warnings"
            :key="`${warning.sheet}-${warning.row}-${warning.column}`"
          >
            <strong>{{ warning.sheet }} {{ warning.row }}행 · {{ warning.column }}</strong>
            {{ warning.message }}
          </li>
        </ul>
      </div>
      <div class="result-actions">
        <div class="result-preview-links">
          <RouterLink
            class="excel-button outline-button"
            :to="{
              name: 'leaderboard',
              params: {
                scenarioId: preview.snapshot.leaderboard[0]?.scenarioId,
                taskId: preview.snapshot.leaderboard[0]?.taskId,
              },
              query: previewQuery,
            }"
          >
            리더보드 미리보기
            <AppIcon
              name="chevron"
              :size="16"
            />
          </RouterLink>
          <RouterLink
            class="excel-button outline-button"
            :to="{
              name: 'attempts',
              params: {
                scenarioId: preview.snapshot.attempts[0]?.scenarioId,
                taskId: preview.snapshot.attempts[0]?.taskId,
              },
              query: previewQuery,
            }"
          >
            응시상세 미리보기
            <AppIcon
              name="chevron"
              :size="16"
            />
          </RouterLink>
        </div>
        <button
          class="excel-button fill-button"
          type="button"
          @click="downloadResults"
        >
          <AppIcon
            name="download"
            :size="18"
          />
          results.json 다운로드
        </button>
      </div>
      <aside
        class="publish-callout"
        aria-labelledby="publish-heading"
      >
        <h3 id="publish-heading">GitHub에서 결과 공개</h3>
        <p>다운로드한 JSON으로 아래 파일을 교체하는 PR을 올려주세요.</p>
        <div class="publish-path">
          <pre><code>{{ publishPath }}</code></pre>
          <a
            class="excel-button fill-button"
            :href="publishUrl"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub 결과 업로드 페이지로 이동 (새 탭)"
          >
            경로 이동
          </a>
        </div>
      </aside>
    </section>
  </div>
</template>

<style scoped>
  .excel-workflow {
    margin-inline: auto;
    gap: 16px;
  }
  .excel-workflow .page-heading {
    margin-bottom: 4px;
  }
  .excel-card {
    min-width: 0;
  }
  .excel-card h2 {
    margin: 0;
    color: var(--ink);
    font-size: 20px;
    font-weight: 800;
    letter-spacing: -0.038em;
    line-height: 1.28;
  }
  .excel-card p {
    margin: 7px 0 0;
    color: #59677d;
    font-size: 14px;
    line-height: 1.6;
  }
  .excel-tile {
    display: grid;
    width: 48px;
    height: 48px;
    flex: none;
    place-items: center;
    border-radius: 9px;
  }
  .template-tile {
    color: var(--green);
    background: #edf8f2;
  }
  .template-guide {
    position: relative;
    padding: 0;
  }
  .template-guide summary {
    display: flex;
    min-height: 54px;
    align-items: center;
    gap: 8px;
    padding: 10px 132px 10px 14px;
    border-radius: 13px;
    color: var(--ink);
    font-size: 14px;
    font-weight: 700;
    list-style: none;
    cursor: pointer;
  }
  .template-guide summary::-webkit-details-marker {
    display: none;
  }
  .guide-chevron {
    flex: none;
    color: var(--muted);
  }
  .template-guide details[open] .guide-chevron {
    rotate: 90deg;
  }
  .guide-content {
    padding: 12px 18px;
    border-top: 1px solid var(--line);
  }
  .guide-content p {
    margin: 0;
    color: var(--muted);
    font-size: 13px;
  }
  .template-sheets {
    margin: 8px 0 0;
  }
  .template-sheets > div {
    display: grid;
    grid-template-columns: minmax(4.5rem, auto) minmax(0, 1fr);
    gap: 8px;
    padding: 5px 0;
    font-size: 13px;
  }
  .template-sheets dt {
    color: var(--ink);
    font-weight: 700;
  }
  .template-sheets dd {
    margin: 0;
    color: var(--muted);
  }
  .excel-button {
    display: inline-flex;
    min-height: 43px;
    max-width: 100%;
    align-items: center;
    justify-content: center;
    gap: 8px;
    padding: 8px 14px;
    border: 1px solid transparent;
    border-radius: 11px;
    font-size: 14px;
    font-weight: 750;
    line-height: 1.35;
    text-align: center;
  }
  .excel-button svg {
    flex: none;
  }
  .excel-workflow :focus-visible {
    outline: 2px solid var(--blue);
    outline-offset: 2px;
  }
  .outline-button {
    border-color: #dbe4f0;
    background: #fff;
    color: #263e63;
  }
  .outline-button:hover {
    border-color: #a7bde8;
    background: #f5f8ff;
  }
  .fill-button {
    background: var(--blue);
    color: #fff;
  }
  .fill-button:hover {
    background: #204fc5;
  }
  .fill-button:disabled {
    cursor: wait;
    opacity: 0.55;
  }
  .guide-download {
    position: absolute;
    top: 11px;
    right: 11px;
    min-height: 32px;
    padding: 4px 8px;
    border-radius: 7px;
    font-size: 12px;
  }
  .upload-picker {
    margin-top: 16px;
  }
  .dropzone {
    display: grid;
    width: 100%;
    min-height: 164px;
    min-width: 0;
    align-content: center;
    justify-items: center;
    gap: 8px;
    padding: 19px 12px;
    border: 1px dashed #c4cddd;
    border-radius: 10px;
    background: #f8fafc;
    color: #263e63;
    text-align: center;
    transition:
      border-color 0.18s ease,
      background 0.18s ease;
  }
  .upload-picker.is-dragging .dropzone,
  .dropzone:hover:not(:disabled) {
    border-color: var(--blue);
    background: #e9f1ff;
  }
  .upload-tile,
  .workbook-file-icon {
    background: var(--blue-soft);
    color: var(--blue);
  }
  .dropzone strong {
    font-size: 14px;
    font-weight: 750;
  }
  .upload-format {
    max-width: 100%;
    color: #59677d;
    font-size: 12px;
    line-height: 1.2;
    overflow-wrap: anywhere;
  }
  .selected-workbook {
    border-style: solid;
  }
  .workbook-file-details {
    display: grid;
    gap: 3px;
    max-width: 100%;
    min-width: 0;
  }
  .workbook-file-details strong {
    overflow: hidden;
    color: var(--ink);
    font-size: 14px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .dropzone:disabled {
    cursor: wait;
  }
  .upload-message {
    overflow-wrap: anywhere;
  }
  .upload-message .excel-button {
    margin-top: 8px;
  }

  .report-card {
    display: grid;
    gap: 16px;
  }
  .report-heading {
    display: flex;
    align-items: center;
    gap: 12px;
    overflow-wrap: anywhere;
  }
  .report-heading p {
    margin-top: 4px;
  }
  .issue-tile {
    background: #fdefed;
    color: #a33e37;
    font-size: 23px;
    font-weight: 850;
  }
  .issue-filters {
    display: flex;
    flex-wrap: wrap;
    gap: 5px;
  }
  .issue-filters button {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 6px 9px;
    border: 1px solid transparent;
    border-radius: 7px;
    color: var(--muted);
    font-size: 13px;
    font-weight: 650;
  }
  .issue-filters button:hover {
    background: #f6f8fa;
  }
  .issue-filters button[aria-pressed='true'] {
    border-color: #dbe4fa;
    background: #f1f5ff;
    color: #244baf;
  }
  .issue-filters span {
    font-size: 11px;
    font-variant-numeric: tabular-nums;
  }
  .issue-table-scroll {
    max-height: 360px;
    overflow: auto;
    border: 1px solid var(--line);
    border-radius: 9px;
  }
  .issue-table {
    width: 100%;
    border-collapse: separate;
    border-spacing: 0;
    font-size: 13px;
    text-align: left;
  }
  .issue-table th,
  .issue-table td {
    padding: 8px 10px;
    vertical-align: top;
    overflow-wrap: anywhere;
  }
  .issue-table th {
    position: sticky;
    top: 0;
    background: #f6f8fa;
    color: var(--muted);
    font-weight: 700;
  }
  .issue-table td {
    border-top: 1px solid var(--line);
  }
  .issue-table :is(th, td):nth-child(-n + 3) {
    width: 1%;
    white-space: nowrap;
  }
  .issue-table :is(th, td):nth-child(2) {
    text-align: right;
    font-variant-numeric: tabular-nums;
  }
  .issue-table td:nth-child(3) {
    font-weight: 650;
  }
  .sheet-badge {
    display: inline-block;
    padding: 2px 6px;
    border-radius: 4px;
    background: #eef2f7;
    color: #364761;
    font-size: 11px;
    font-weight: 700;
  }
  .result-stats {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 16px;
  }
  .result-stats :deep(.metric-card) {
    min-width: 0;
  }
  .result-stats :deep(.metric-icon) {
    flex-shrink: 0;
    width: 60px;
    height: 60px;
  }
  .result-stats :deep(.metric-card p) {
    font-size: 15px;
    line-height: 1.4;
  }
  .result-stats :deep(.metric-card strong) {
    font-size: 30px;
    line-height: 1;
    font-variant-numeric: tabular-nums;
  }
  .result-stats :deep(.metric-card small) {
    display: inline;
    color: var(--muted);
    font-weight: 500;
    font-size: 13px;
    white-space: nowrap;
    margin-left: 4px;
  }
  .result-notes {
    padding: 11px 13px;
    border-radius: 10px;
    background: #fff6e9;
    color: #694a17;
    font-size: 13px;
  }
  .result-notes p {
    margin: 0;
    color: inherit;
    font-size: inherit;
  }
  .result-notes p + ul {
    margin-top: 4px;
  }
  .result-actions,
  .result-preview-links {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }
  .result-actions {
    justify-content: space-between;
  }
  .publish-callout {
    padding: 14px;
    border: 1px solid var(--line);
    border-radius: 9px;
    background: #f8fafc;
  }
  .publish-callout h3 {
    margin: 0;
    color: var(--ink);
    font-size: 14px;
  }
  .publish-callout p {
    margin-top: 4px;
    font-size: 13px;
  }
  .publish-path {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-top: 10px;
    padding: 6px 6px 6px 10px;
    border: 1px solid var(--line);
    border-radius: 7px;
    background: #fff;
  }
  .publish-path pre {
    margin: 0;
    min-width: 0;
    color: var(--ink);
    font-size: 12px;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  .publish-path .excel-button {
    flex: none;
    min-height: 32px;
    padding: 4px 8px;
    border-radius: 6px;
    font-size: 12px;
  }

  @media (max-width: 520px) {
    .result-stats {
      grid-template-columns: 1fr;
      gap: 10px;
    }
    .excel-card {
      padding: 15px;
    }
    .issue-table th,
    .issue-table td {
      padding: 7px 5px;
    }
    .issue-table :is(th, td):nth-child(3) {
      width: 25%;
      white-space: normal;
    }
    .sheet-badge {
      padding-inline: 4px;
    }
    .result-actions > .fill-button {
      width: 100%;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .dropzone {
      transition: none;
    }
  }
</style>
