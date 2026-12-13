<script setup lang="ts">
  import { computed, nextTick, ref } from 'vue'
  import { useChallengeStore } from '../stores/challenge'
  import AppIcon from '../components/ui/AppIcon.vue'
  import ScenarioCard from '../components/ui/ScenarioCard.vue'

  const store = useChallengeStore()
  const query = ref('')
  const checkingAsset = ref('')
  const unavailableDownload = ref<{
    scenario: string
    task: string
    asset: string
    reason: 'missing' | 'check-failed' | 'unconfigured'
  } | null>(null)
  const confirmDownload = ref<HTMLButtonElement | null>(null)

  let downloadTrigger: HTMLElement | null = null
  const releaseRepository = import.meta.env.VITE_GITHUB_RELEASE_REPOSITORY
  const releaseTag = import.meta.env.VITE_GITHUB_RELEASE_TAG
  const useLatestRelease = releaseTag === 'latest'
  const releasePageUrl =
    releaseRepository && releaseTag
      ? useLatestRelease
        ? `https://github.com/${releaseRepository}/releases/latest`
        : `https://github.com/${releaseRepository}/releases/tag/${encodeURIComponent(releaseTag)}`
      : ''
  const releaseDownloadUrl = (asset: string) =>
    releasePageUrl && asset
      ? useLatestRelease
        ? `https://github.com/${releaseRepository}/releases/latest/download/${encodeURIComponent(asset)}`
        : `https://github.com/${releaseRepository}/releases/download/${encodeURIComponent(releaseTag)}/${encodeURIComponent(asset)}`
      : ''

  let releaseAssetsRequest: Promise<string[]> | null = null
  const releaseApiUrl =
    releaseRepository && releaseTag
      ? useLatestRelease
        ? `https://api.github.com/repos/${releaseRepository}/releases/latest`
        : `https://api.github.com/repos/${releaseRepository}/releases/tags/${encodeURIComponent(releaseTag)}`
      : ''

  const downloadNotice = computed(() => {
    switch (unavailableDownload.value?.reason) {
      case 'check-failed':
        return {
          title: '파일 상태를 확인할 수 없습니다.',
          description: '잠시 후 다시 시도하거나 릴리즈에서 파일 상태를 확인해 주세요.',
        }
      case 'unconfigured':
        return {
          title: '다운로드 링크가 준비되지 않았습니다.',
          description: '릴리즈가 연결되면 여기에서 ZIP을 다운로드할 수 있습니다.',
        }
      default:
        return {
          title: '아직 자료가 준비되지 않았습니다.',
          description: '릴리즈에 ZIP 파일이 올라오면 바로 다운로드할 수 있습니다.',
        }
    }
  })

  function showDownloadNotice(
    scenario: string,
    task: string,
    asset: string,
    reason: NonNullable<typeof unavailableDownload.value>['reason'],
  ) {
    unavailableDownload.value = { scenario, task, asset, reason }
    void nextTick(() => confirmDownload.value?.focus())
  }

  function closeDownloadNotice() {
    unavailableDownload.value = null
    downloadTrigger?.focus()
    downloadTrigger = null
  }

  function cycleNoticeFocus(event: KeyboardEvent) {
    const dialog = event.currentTarget as HTMLElement
    const controls = [...dialog.querySelectorAll<HTMLElement>('button, a[href]')]
    const first = controls[0]
    const last = controls.at(-1)
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last?.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first?.focus()
    }
  }

  const downloadAsset = async (
    scenarioName: string,
    taskName: string,
    asset: string,
    event: MouseEvent,
  ) => {
    if (checkingAsset.value) return
    downloadTrigger = event.currentTarget instanceof HTMLElement ? event.currentTarget : null
    if (!releaseApiUrl) {
      showDownloadNotice(scenarioName, taskName, asset, 'unconfigured')
      return
    }
    checkingAsset.value = asset
    try {
      releaseAssetsRequest ??= fetch(releaseApiUrl, {
        headers: { Accept: 'application/vnd.github+json' },
      }).then(async (response) => {
        if (!response.ok) throw new Error(`GitHub API 요청 실패 (${response.status})`)
        const release = (await response.json()) as { assets?: { name?: string }[] }
        return (
          release.assets?.flatMap((item) => (typeof item.name === 'string' ? [item.name] : [])) ??
          []
        )
      })
      const assets = await releaseAssetsRequest
      if (assets.includes(asset)) {
        window.location.assign(releaseDownloadUrl(asset))
        return
      }
      releaseAssetsRequest = null
      showDownloadNotice(scenarioName, taskName, asset, 'missing')
    } catch {
      releaseAssetsRequest = null
      showDownloadNotice(scenarioName, taskName, asset, 'check-failed')
    } finally {
      checkingAsset.value = ''
    }
  }

  const normalizedQuery = computed(() => query.value.trim().toLocaleLowerCase('ko'))
  const scenarios = computed(() =>
    store.scenarios
      .map((scenario, index) => ({
        ...scenario,
        number: index + 1,
        tasks: scenario.tasks.filter((task) =>
          `${scenario.name} ${task.name}`.toLocaleLowerCase('ko').includes(normalizedQuery.value),
        ),
      }))
      .filter((scenario) => scenario.tasks.length > 0),
  )
</script>

<template>
  <div class="page-stack flex flex-col gap-6">
    <div class="page-heading">
      <div>
        <span class="eyebrow">PUBLIC DATA</span>
        <h1><strong>Data</strong></h1>
        <p class="font-medium">현재 공개된 시나리오와 태스크 정보를 확인하세요.</p>
      </div>
      <div class="data-page-actions">
        <a
          v-if="releasePageUrl"
          :href="releasePageUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="data-page-action release-shortcut"
        >
          <AppIcon
            name="file"
            :size="17"
          />
          릴리즈 바로가기
        </a>
        <button
          class="data-page-action refresh-action"
          type="button"
          :disabled="store.loading"
          @click="store.load"
        >
          새로고침
        </button>
      </div>
    </div>
    <section
      aria-labelledby="simulator-setup-title"
      class="flex flex-col items-start gap-3 rounded-xl border border-(--line) bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div class="flex flex-col gap-1.5">
        <h2
          id="simulator-setup-title"
          class="font-bold"
        >
          <b>실행 환경 설치</b>
        </h2>
        <p class="mt-1 text-sm text-(--muted)">GitHub 설치 방법에 따라 환경을 설치해주세요.</p>
      </div>
      <a
        href="https://github.com/mhpark-etri/Multi-Agent-Simulator#%ED%94%84%EB%A1%9C%EC%A0%9D%ED%8A%B8-%EC%8B%A4%ED%96%89-%ED%99%98%EA%B2%BD"
        target="_blank"
        rel="noopener noreferrer"
        class="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-md text-sm font-bold text-brand-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4"
        aria-label="설치 가이드 (새 탭에서 열기)"
      >
        설치 가이드 바로가기
        <span aria-hidden="true">↗</span>
      </a>
    </section>
    <div class="toolbar">
      <label class="search-box">
        <AppIcon name="search" />
        <input
          v-model="query"
          type="search"
          placeholder="시나리오 또는 태스크 검색"
        />
      </label>
      <span>
        시나리오 {{ store.scenarios.length }}개 · 태스크
        {{ store.scenarios.flatMap((item) => item.tasks).length }}개
      </span>
    </div>
    <p
      v-if="store.loading"
      class="panel"
      role="status"
    >
      데이터를 불러오는 중입니다…
    </p>
    <section
      v-else-if="store.error"
      class="panel"
      role="alert"
    >
      <h2><strong>데이터를 표시할 수 없습니다.</strong></h2>
      <p class="form-error">{{ store.error }}</p>
      <button
        class="table-action"
        type="button"
        @click="store.load"
      >
        다시 시도
      </button>
    </section>
    <section
      v-else-if="scenarios.length"
      class="scenario-grid grid gap-5 md:grid-cols-2 xl:grid-cols-3"
    >
      <ScenarioCard
        v-for="scenario in scenarios"
        :key="scenario.id"
        :scenario="scenario"
        :number="scenario.number"
      >
        <template
          v-for="task in scenario.tasks"
          :key="task.id"
        >
          <div
            v-if="task.download?.asset"
            class="download-task-row"
          >
            <b>{{ task.name }}</b>
            <div class="task-download-actions">
              <RouterLink
                v-if="task.download.readme"
                class="download-task-link"
                :to="{ name: 'data-readme', params: { scenarioId: scenario.id, taskId: task.id } }"
                :aria-label="`${scenario.name} ${task.name} README 읽기`"
              >
                <small>README 읽기</small>
              </RouterLink>
              <a
                v-if="scenario.id === 'scenario-02' && task.id === 'task-04'"
                href="https://github.com/MASLeaderboard/MASLeaderboard.github.io/releases/download/download/fire_edit_videos_1209.zip"
                class="download-task-link data-action"
                aria-label="Fire Edit DATA 다운로드"
              >
                <small>DATA 다운로드</small>
              </a>
              <component
                :is="releasePageUrl ? 'a' : 'button'"
                :href="releasePageUrl ? releaseDownloadUrl(task.download.asset) : undefined"
                :type="releasePageUrl ? undefined : 'button'"
                class="download-task-link"
                :aria-busy="checkingAsset === task.download.asset"
                :aria-label="`${scenario.name} ${task.name} ZIP 다운로드`"
                @click.prevent="
                  downloadAsset(scenario.name, task.name, task.download.asset, $event)
                "
              >
                <small>
                  {{ checkingAsset === task.download.asset ? '파일 확인 중…' : 'ZIP 다운로드' }}
                </small>
                <AppIcon name="chevron" />
              </component>
            </div>
          </div>
          <RouterLink
            v-else
            :to="task.status === 'active' ? `/leaderboard/${scenario.id}/${task.id}` : ''"
            :class="{ disabled: task.status !== 'active' }"
          >
            <span>
              <b>{{ task.name }}</b>
              <small>{{ task.status === 'active' ? task.id : '준비 중' }}</small>
            </span>
            <AppIcon
              v-if="task.status === 'active'"
              name="chevron"
            />
          </RouterLink>
        </template>
      </ScenarioCard>
    </section>
    <section
      v-else
      class="panel"
    >
      <h2>
        <strong>{{ query ? '검색 결과가 없습니다.' : '등록된 과제가 없습니다.' }}</strong>
      </h2>
      <p v-if="!query">
        <code>public/data/tasks.json</code>
        에 시나리오와 태스크를 추가해 주세요.
      </p>
    </section>
    <Teleport to="body">
      <div
        v-if="unavailableDownload"
        class="modal-backdrop"
        role="presentation"
        @click.self="closeDownloadNotice"
        @keydown.esc.stop="closeDownloadNotice"
      >
        <section
          class="download-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="download-modal-title"
          aria-describedby="download-modal-description"
          @keydown.tab="cycleNoticeFocus"
        >
          <div
            class="download-modal-icon"
            aria-hidden="true"
          >
            <AppIcon name="file" />
          </div>
          <h2 id="download-modal-title">
            <strong>{{ downloadNotice.title }}</strong>
          </h2>
          <p
            id="download-modal-description"
            class="download-modal-description"
          >
            {{ downloadNotice.description }}
          </p>
          <div class="download-file-details">
            <p class="download-modal-context">
              {{ unavailableDownload.scenario }} · {{ unavailableDownload.task }}
            </p>
            <div class="download-file-name">
              <AppIcon name="file" />
              <code>{{ unavailableDownload.asset }}</code>
            </div>
          </div>
          <div
            class="download-modal-actions"
            :class="{ 'has-release': releasePageUrl }"
          >
            <a
              v-if="releasePageUrl"
              :href="releasePageUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="download-modal-button secondary"
            >
              릴리즈 확인
            </a>
            <button
              ref="confirmDownload"
              class="download-modal-button primary"
              type="button"
              @click="closeDownloadNotice"
            >
              확인
            </button>
          </div>
        </section>
      </div>
    </Teleport>
  </div>
</template>

<style scoped>
  .download-task-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0 0.5rem;
    padding-inline-start: 4px;
    font-size: 12px;
  }

  .task-download-actions {
    display: flex;
    align-items: center;
    gap: 0.25rem;
    margin-inline-start: auto;
  }

  .task-download-actions .data-action > small {
    background: #fff0e8;
  }

  .task-download-actions .download-task-link {
    width: auto;
    white-space: nowrap;
    cursor: pointer;
  }

  .task-download-actions .download-task-link > small {
    margin-inline-start: 0;
  }
</style>
