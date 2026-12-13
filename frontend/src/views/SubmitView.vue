<script setup lang="ts">
  import { computed, ref } from 'vue'
  import { useChallengeStore } from '../stores/challenge'
  import AppIcon from '../components/ui/AppIcon.vue'
  import ScenarioCard from '../components/ui/ScenarioCard.vue'
  import step1Img from '../assets/submit-step-1.png'
  import step2Img from '../assets/submit-step-2.png'
  import step3Img from '../assets/submit-step-3.png'
  import step4Img from '../assets/submit-step-4.png'

  interface SubmitStep {
    step: number
    title: string
    summary: string
    subNote?: string
    highlightLabel?: string
    highlight?: string
    image: string
    imageAlt: string
  }

  const store = useChallengeStore()

  const repository =
    import.meta.env.VITE_GITHUB_SUBMISSION_REPOSITORY?.trim() || 'MASLeaderboard/test'
  const repositoryUrl =
    repository && /^[\w.-]+\/[\w.-]+$/.test(repository) ? `https://github.com/${repository}` : ''

  const submitSteps: SubmitStep[] = [
    {
      step: 1,
      title: '제출 파일을 업로드하세요.',
      summary:
        '아래 태스크 카드에서 GitHub 제출 링크를 연 뒤,\n파일을 드래그하거나 선택해 올립니다.',
      subNote: 'Fire Edit는 팀명.txt,\n나머지 태스크는 팀명.zip을 올립니다.',
      highlightLabel: '업로드 파일명',
      highlight: '팀명.zip \n Fire Edit : 팀명.txt',
      image: step1Img,
      imageAlt: '1단계: GitHub 업로드 영역에 팀명.zip 또는 팀명.txt 파일을 올리는 화면',
    },
    {
      step: 2,
      title: 'Commit 제목에 팀 이름을 적으세요.',
      summary: 'Commit changes 영역의 첫 번째 입력란에\n팀 이름만 입력합니다.',
      subNote: '예시: team-alpha.zip을 올렸다면 team-alpha 입력',
      highlightLabel: '입력 예시',
      highlight: 'team-alpha',
      image: step2Img,
      imageAlt: '2단계: Commit changes 첫 번째 제목 입력란에 팀이름을 작성하는 화면',
    },
    {
      step: 3,
      title: '새 브랜치를 만들고 Propose changes를 누르세요.',
      summary:
        '두 번째 버튼(Create a new branch...)을 선택한 뒤,\n브랜치명에 팀명을 적고 초록색 버튼을 누릅니다.',
      subNote: 'main 브랜치 직접 커밋이 아닌 새 브랜치 옵션을 선택해야 합니다.',
      highlightLabel: '클릭 버튼',
      highlight: 'Propose changes',
      image: step3Img,
      imageAlt:
        '3단계: 새 브랜치 옵션을 선택하고 브랜치명에 팀이름을 입력한 뒤 Propose changes를 누르는 화면',
    },
    {
      step: 4,
      title: 'PR 제목을 수정하고\n제출을 완료하세요.',
      summary:
        'Add a title 입력란을 아래 형식에 맞게 고친 뒤,\n오른쪽 아래 Create pull request 버튼을 누르면 끝납니다.',
      subNote: '자동으로 채워진 팀명 앞에 [시나리오_태스크]를 붙여 주세요.',
      highlightLabel: 'PR 제목 형식',
      highlight: '[시나리오_태스크] 팀명',
      image: step4Img,
      imageAlt:
        '4단계: Open a pull request 화면에서 제목을 작성하고 Create pull request 버튼을 누르는 화면',
    },
  ]

  const currentIndex = ref(0)
  const imageErrorMap = ref<Record<number, boolean>>({})

  const currentStep = computed(() => submitSteps[currentIndex.value])

  function goToStep(index: number) {
    currentIndex.value = index
  }

  function nextStep() {
    currentIndex.value = (currentIndex.value + 1) % submitSteps.length
  }

  function prevStep() {
    currentIndex.value = (currentIndex.value - 1 + submitSteps.length) % submitSteps.length
  }

  function handleImageError(step: number) {
    imageErrorMap.value[step] = true
  }

  function submissionUrl(folder?: string) {
    if (!folder) return repositoryUrl
    return `${repositoryUrl}/upload/main/${folder.split('/').map(encodeURIComponent).join('/')}`
  }
</script>

<template>
  <div class="page-stack flex flex-col gap-6">
    <div class="page-heading">
      <div>
        <span class="eyebrow">SUBMIT</span>
        <h1><strong>Submit</strong></h1>
        <p class="font-medium">참여한 태스크마다 GitHub에서 PR을 하나씩 열어 제출하세요.</p>
      </div>
      <div
        v-if="repositoryUrl"
        class="data-page-actions"
      >
        <a
          :href="repositoryUrl"
          target="_blank"
          rel="noopener noreferrer"
          class="data-page-action release-shortcut"
        >
          <AppIcon
            name="file"
            :size="17"
          />
          제출 저장소
        </a>
      </div>
    </div>

    <!-- 통합 제출 가이드 카드 (상단: 제출 파일 형식 / 하단: GitHub 제출 방법) -->
    <section
      class="submit-guide flex flex-col"
      aria-label="제출 안내"
    >
      <!-- 1. 상단: 제출 파일 형식 -->
      <div
        class="p-6 pb-5"
        aria-labelledby="file-guide-title"
      >
        <div class="mb-3.5 flex items-center justify-between gap-2">
          <h2
            id="file-guide-title"
            class="text-[17px] font-bold tracking-tight text-[#191f28]"
          >
            제출 파일 형식
          </h2>
          <span class="text-xs font-medium text-[#8b95a1]">
            항목을 클릭하면 상세 규칙을 확인할 수 있습니다
          </span>
        </div>

        <div class="grid items-start gap-3 md:grid-cols-2">
          <details class="format-option">
            <summary>
              <span>
                <span class="guide-label">Fire Edit를 제외한 태스크</span>
                <b class="text-[15.5px] font-bold text-[#191f28]">팀명.zip</b>
                <span class="guide-note">25 MB 초과 시 터미널에서 git push</span>
              </span>
              <AppIcon
                name="chevron"
                :size="17"
              />
            </summary>
            <div class="guide-body">
              <p>
                ZIP을 내 Fork의 새 브랜치에 커밋하고, 원본 저장소의
                <code>main</code>
                으로 PR을 여세요.
              </p>
              <p>
                ZIP이 25 MB를 넘으면 터미널에서
                <code>git push</code>
                하세요. 100 MB를 넘으면 운영진에게 문의하세요.
              </p>
            </div>
          </details>

          <details class="format-option fire-edit">
            <summary>
              <span>
                <span class="guide-label">Fire Edit</span>
                <b class="text-[15.5px] font-bold text-[#191f28]">팀명.txt</b>
                <span class="guide-note">Google Drive 폴더 URL 한 줄</span>
              </span>
              <AppIcon
                name="chevron"
                :size="17"
              />
            </summary>
            <div class="guide-body">
              <p>Drive에 아래 구조로 올리고 채점자의 다운로드 권한을 확인하세요.</p>
              <p>
                폴더 공유 URL을
                <code>팀명.txt</code>
                에 넣어
                <code>[시나리오_태스크] 팀명</code>
                으로 PR을 여세요.
              </p>
              <pre class="overflow-x-auto rounded-lg p-3 text-xs"><code>TEAM_20261120/
  ├── log.txt    프레임별 처리 시간 6,705줄
  ├── frames.zip 편집된 프레임 6,705장 (약 9 GB)
  └── readme.md  팀 이름, 모델 설명, 사용 GPU</code></pre>
              <p>
                로그 한 줄 예시
                <code>sp1_r1 000000 0.5120</code>
              </p>
            </div>
          </details>
        </div>
      </div>

      <!-- 구분선 -->
      <div class="border-t border-[#f2f4f6]" />

      <!-- 2. 하단: GitHub에서 파일 제출하는 방법 (큰 이미지 + 단계별 설명) -->
      <div
        class="p-6 pt-5"
        aria-labelledby="web-guide-title"
      >
        <div class="mb-5 flex items-center justify-between gap-3">
          <h2
            id="web-guide-title"
            class="text-[19px] font-bold tracking-tight text-[#191f28]"
          >
            GitHub에서 파일 제출하는 방법
          </h2>
          <span class="step-pill-counter">{{ currentStep.step }} / {{ submitSteps.length }}</span>
        </div>

        <div class="grid items-center gap-7 lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]">
          <!-- 왼쪽: 크게 확보된 캡처 이미지 + 하단 숫자 페이지네이션 -->
          <div class="flex flex-col gap-3.5">
            <button
              type="button"
              class="step-image-frame group"
              :aria-label="`${currentStep.step}단계 이미지 (클릭하면 다음 단계로 이동)`"
              @click="nextStep"
            >
              <img
                v-if="!imageErrorMap[currentStep.step]"
                :src="currentStep.image"
                :alt="currentStep.imageAlt"
                class="step-image"
                @error="handleImageError(currentStep.step)"
              />
              <div
                v-else
                class="step-image-placeholder"
              >
                <span class="step-chip">STEP {{ currentStep.step }}</span>
                <p class="text-sm font-bold text-[#191f28]">{{ currentStep.title }}</p>
                <p class="text-xs text-[#6b7684]">이미지를 불러올 수 없습니다</p>
              </div>

              <span class="next-image-toast">클릭해서 다음 단계 보기</span>
            </button>

            <!-- 하단 숫자 버튼 -->
            <div
              class="flex items-center justify-center gap-1.5"
              role="tablist"
              aria-label="제출 단계 선택"
            >
              <button
                type="button"
                class="step-nav-arrow"
                aria-label="이전 단계"
                @click="prevStep"
              >
                ‹
              </button>

              <button
                v-for="(item, idx) in submitSteps"
                :key="item.step"
                type="button"
                role="tab"
                :aria-selected="currentIndex === idx"
                :aria-label="`${item.step}단계: ${item.title}`"
                class="step-number-btn"
                :class="{ active: currentIndex === idx }"
                @click="goToStep(idx)"
              >
                {{ item.step }}
              </button>

              <button
                type="button"
                class="step-nav-arrow"
                aria-label="다음 단계"
                @click="nextStep"
              >
                ›
              </button>
            </div>
          </div>

          <!-- 오른쪽: 단계별 설명 -->
          <div class="flex h-full flex-col justify-between gap-5 py-1">
            <div class="flex flex-col gap-3">
              <div>
                <span class="step-chip">STEP {{ currentStep.step }}</span>
              </div>

              <h3
                class="whitespace-pre-line break-keep text-[19px] leading-snug font-bold tracking-tight text-[#191f28]"
              >
                {{ currentStep.title }}
              </h3>

              <p
                class="whitespace-pre-line break-keep text-[15px] leading-[1.65] font-medium text-[#333d4b]"
              >
                {{ currentStep.summary }}
              </p>

              <p
                v-if="currentStep.subNote"
                class="whitespace-pre-line break-keep text-[13.5px] leading-relaxed text-[#6b7684]"
              >
                {{ currentStep.subNote }}
              </p>

              <div
                v-if="currentStep.highlight"
                class="step-highlight-pill mt-1"
              >
                <span
                  v-if="currentStep.highlightLabel"
                  class="text-[11px] font-semibold text-[#6b7684]"
                >
                  {{ currentStep.highlightLabel }}
                </span>
                <code class="whitespace-pre-line text-[14px] font-bold text-[#1b64da]">
                  {{ currentStep.highlight }}
                </code>
              </div>
            </div>

            <div class="flex items-center justify-between pt-2">
              <span class="text-xs text-[#8b95a1]">사진 클릭 시 다음 단계</span>
              <button
                type="button"
                class="next-step-cta"
                @click="nextStep"
              >
                {{ currentIndex === submitSteps.length - 1 ? '처음부터 다시' : '다음 단계' }}
                <span aria-hidden="true">→</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>

    <p
      v-if="!repositoryUrl"
      class="panel"
      role="status"
    >
      제출 저장소 링크가 아직 설정되지 않았습니다.
    </p>
    <p
      v-if="store.loading"
      class="panel"
      role="status"
    >
      태스크를 불러오는 중입니다…
    </p>
    <section
      v-else-if="store.error"
      class="panel"
      role="alert"
    >
      <h2><strong>태스크를 불러올 수 없습니다.</strong></h2>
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
      v-else
      class="scenario-grid grid gap-5 md:grid-cols-2 xl:grid-cols-3"
      aria-label="태스크별 제출 링크"
    >
      <ScenarioCard
        v-for="(scenario, index) in store.scenarios"
        :key="scenario.id"
        :scenario="scenario"
        :number="index + 1"
      >
        <div
          v-for="task in scenario.tasks"
          :key="task.id"
          class="download-task-row"
        >
          <component
            :is="repositoryUrl ? 'a' : 'div'"
            :href="repositoryUrl ? submissionUrl(task.submissionFolder) : undefined"
            :target="repositoryUrl ? '_blank' : undefined"
            :rel="repositoryUrl ? 'noopener noreferrer' : undefined"
            class="download-task-link"
          >
            <span>
              <b class="font-bold">{{ task.name }}</b>
              <span class="ml-auto inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap">
                <small :class="{ 'txt-badge': task.id === 'task-04' }">
                  {{ task.id === 'task-04' ? 'TXT' : 'ZIP' }}
                </small>
                <small>
                  {{
                    !repositoryUrl
                      ? '링크 준비 중'
                      : task.submissionFolder
                        ? 'GitHub 제출'
                        : 'GitHub 저장소'
                  }}
                </small>
              </span>
            </span>
            <AppIcon
              v-if="repositoryUrl"
              name="chevron"
            />
          </component>
        </div>
      </ScenarioCard>
    </section>
  </div>
</template>

<style scoped>
  .guide-body code,
  .guide-body pre {
    background-color: #ffffff;
    border: 1px solid #e5e8eb;
    padding: 2px 5px;
    border-radius: 5px;
    color: #333d4b;
  }

  .download-task-link .txt-badge {
    background: #fff0e8;
  }

  .submit-guide {
    overflow: hidden;
    border: 1px solid #e5e8eb;
    border-radius: 16px;
    background: #ffffff;
    box-shadow: 0 2px 8px rgba(15, 23, 42, 0.03);
  }

  /* 상단 2열 제출 파일 형식 박스 */
  .format-option {
    border: 1px solid #eef0f3;
    border-radius: 12px;
    background: #f9fafb;
    transition:
      border-color 0.15s ease,
      background-color 0.15s ease;
  }

  .format-option:hover {
    border-color: #d1d6db;
  }

  .format-option[open] {
    background: #f9fafb;
    border-color: #d1d6db;
  }

  .format-option summary {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    padding: 0.85rem 1.1rem;
    cursor: pointer;
    list-style: none;
  }

  .format-option summary::-webkit-details-marker {
    display: none;
  }

  .format-option summary:focus-visible {
    outline: 2px solid #3182f6;
    outline-offset: -3px;
    border-radius: 12px;
  }

  .format-option summary > span {
    display: grid;
    gap: 0.15rem;
  }

  .guide-label {
    font-size: 0.75rem;
    font-weight: 700;
    color: #6b7684;
  }

  .guide-note {
    font-size: 0.8rem;
    color: #8b95a1;
  }

  .fire-edit .guide-label {
    color: var(--orange);
  }

  .format-option[open] summary > svg {
    transform: rotate(90deg);
  }

  .guide-body {
    display: grid;
    gap: 0.55rem;
    margin: 0;
    padding: 0.2rem 1.1rem 1rem;
    font-size: 0.82rem;
    line-height: 1.6;
    color: #4e5968;
  }

  /* 하단 GitHub 제출 단계 UI */
  .step-pill-counter {
    padding: 0.25rem 0.7rem;
    border-radius: 999px;
    background: #f2f4f6;
    color: #4e5968;
    font-size: 0.8rem;
    font-weight: 700;
  }

  .step-image-frame {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 100%;
    aspect-ratio: 16 / 9.2;
    overflow: hidden;
    border: 1px solid #e5e8eb;
    border-radius: 12px;
    background: #f9fafb;
    cursor: pointer;
    transition:
      border-color 0.15s ease,
      box-shadow 0.15s ease;
  }

  .step-image-frame:hover {
    border-color: #3182f6;
    box-shadow: 0 6px 16px rgba(49, 130, 246, 0.08);
  }

  .step-image-frame:focus-visible {
    outline: 2px solid #3182f6;
    outline-offset: 2px;
  }

  .step-image {
    width: 100%;
    height: 100%;
    object-fit: contain;
    background: #ffffff;
  }

  .step-image-placeholder {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.4rem;
    width: 100%;
    height: 100%;
    padding: 1.25rem;
    text-align: center;
  }

  .next-image-toast {
    position: absolute;
    right: 0.75rem;
    bottom: 0.75rem;
    padding: 0.35rem 0.75rem;
    border-radius: 999px;
    background: rgba(25, 31, 40, 0.78);
    color: #ffffff;
    font-size: 0.75rem;
    font-weight: 600;
    opacity: 0;
    transform: translateY(2px);
    transition:
      opacity 0.15s ease,
      transform 0.15s ease;
  }

  .step-image-frame:hover .next-image-toast {
    opacity: 1;
    transform: translateY(0);
  }

  .step-number-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 2rem;
    height: 2rem;
    border-radius: 999px;
    background: #f2f4f6;
    color: #4e5968;
    font-size: 0.82rem;
    font-weight: 700;
    cursor: pointer;
    transition: all 0.15s ease;
  }

  .step-number-btn:hover {
    background: #e5e8eb;
    color: #191f28;
  }

  .step-number-btn.active {
    background: #3182f6;
    color: #ffffff;
  }

  .step-nav-arrow {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 2rem;
    height: 2rem;
    border-radius: 999px;
    color: #8b95a1;
    font-size: 1.1rem;
    font-weight: 700;
    cursor: pointer;
    transition:
      background-color 0.15s ease,
      color 0.15s ease;
  }

  .step-nav-arrow:hover {
    background: #f2f4f6;
    color: #191f28;
  }

  .step-chip {
    display: inline-block;
    padding: 0.22rem 0.6rem;
    border-radius: 6px;
    background: #e8f3ff;
    color: #1b64da;
    font-size: 0.75rem;
    font-weight: 800;
    letter-spacing: 0.02em;
  }

  .step-highlight-pill {
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
    padding: 0.75rem 0.95rem;
    border-radius: 12px;
    background: #f4f8ff;
    word-break: break-all;
  }

  .next-step-cta {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    padding: 0.45rem 0.85rem;
    border-radius: 8px;
    background: #e8f3ff;
    color: #1b64da;
    font-size: 0.82rem;
    font-weight: 700;
    cursor: pointer;
    transition: background-color 0.15s ease;
  }

  .next-step-cta:hover {
    background: #d3e6ff;
  }
</style>
