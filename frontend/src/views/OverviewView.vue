<script setup lang="ts">
  import { useChallengeStore } from '../stores/challenge'
  import AppIcon from '../components/ui/AppIcon.vue'
  import ScenarioCard from '../components/ui/ScenarioCard.vue'
  import MetricCard from '../components/overview/MetricCard.vue'

  const store = useChallengeStore()
</script>

<template>
  <div class="page-stack flex flex-col gap-6">
    <section class="hero-panel">
      <div>
        <span class="eyebrow">PUBLIC HACKATHON</span>
        <h1><strong>Challenge Overview</strong></h1>
        <p class="font-medium">2026 로봇 해커톤 리더보드입니다.</p>
      </div>
      <div class="event-card">
        <span class="live-dot"></span>
        <div>
          <b>대회 운영 중</b>
          <small>2026.12.24 ~ 2026.12.25</small>
        </div>
      </div>
    </section>
    <p
      v-if="store.loading"
      class="panel"
    >
      데이터를 불러오는 중입니다…
    </p>
    <p
      v-else-if="store.error"
      class="panel form-error"
      role="alert"
    >
      {{ store.error }}
      <button
        class="table-action"
        @click="store.load"
      >
        다시 시도
      </button>
    </p>
    <section class="metrics-grid grid gap-4 md:grid-cols-2 xl:grid-cols-4">
      <MetricCard
        label="참가 팀"
        :value="store.teams.length"
        hint="총 참가 팀"
        tone="blue"
      >
        <AppIcon
          name="users"
          :size="24"
        />
      </MetricCard>
      <MetricCard
        label="완료 결과"
        :value="store.completedCount"
        hint="정상 작동한 결과"
        tone="orange"
      >
        <AppIcon
          name="trophy"
          :size="24"
        />
      </MetricCard>
      <MetricCard
        label="시나리오"
        :value="store.scenarios.length"
        hint="총 시나리오"
        tone="violet"
      >
        <AppIcon
          name="grid"
          :size="24"
        />
      </MetricCard>
      <MetricCard
        label="전체 태스크"
        :value="store.scenarios.flatMap((item) => item.tasks).length"
        hint="공개 과제"
        tone="green"
      >
        <AppIcon
          name="database"
          :size="24"
        />
      </MetricCard>
    </section>
    <section class="section-block">
      <div class="section-heading">
        <div>
          <span class="eyebrow">CHALLENGES</span>
          <h2><strong>시나리오별 태스크</strong></h2>
        </div>
        <RouterLink
          class="text-link"
          to="/leaderboard"
        >
          전체 리더보드
          <AppIcon name="arrow" />
        </RouterLink>
      </div>
      <div
        v-if="store.scenarios.length"
        class="scenario-grid grid gap-5 md:grid-cols-2 xl:grid-cols-3"
      >
        <ScenarioCard
          v-for="(scenario, index) in store.scenarios"
          :key="scenario.id"
          :scenario="scenario"
          :number="index + 1"
        >
          <RouterLink
            v-for="task in scenario.tasks"
            :key="task.id"
            :to="task.status === 'active' ? `/leaderboard/${scenario.id}/${task.id}` : ''"
            :class="{ disabled: task.status !== 'active' }"
            :aria-disabled="task.status !== 'active'"
          >
            <span class="font-semibold">{{ task.name }}</span>
            <small v-if="task.status !== 'active'">준비 중</small>
            <AppIcon
              v-else
              name="chevron"
            />
          </RouterLink>
        </ScenarioCard>
      </div>
      <div
        v-else
        class="panel"
      >
        등록된 시나리오가 없습니다.
      </div>
    </section>
  </div>
</template>
