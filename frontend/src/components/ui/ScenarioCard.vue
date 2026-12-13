<script setup lang="ts">
  import { computed } from 'vue'
  import ScenarioIcon from './ScenarioIcon.vue'
  import scenario01Image from '../../assets/01.png'
  import scenario02Image from '../../assets/02.png'
  import scenario03Image from '../../assets/03.png'

  const props = defineProps<{
    scenario: {
      id: string
      name: string
      description?: string
      tone?: string
    }
    number: number | string
  }>()

  const scenarioImages: Record<string, string> = {
    'scenario-01': scenario01Image,
    'scenario-02': scenario02Image,
    'scenario-03': scenario03Image,
  }

  const formattedNumber = computed(() =>
    typeof props.number === 'number' ? String(props.number).padStart(2, '0') : props.number,
  )
</script>

<template>
  <article
    class="scenario-card"
    :class="scenario.tone"
  >
    <header
      class="scenario-card-header"
      :style="
        scenarioImages[scenario.id]
          ? { '--scenario-image': `url(${scenarioImages[scenario.id]})` }
          : undefined
      "
    >
      <div class="scenario-number">
        {{ formattedNumber }}
      </div>
      <span class="scenario-icon">
        <ScenarioIcon
          :scenario-id="scenario.id"
          :size="24"
        />
      </span>
      <h3>
        <strong>{{ scenario.name }}</strong>
      </h3>
      <p
        v-if="scenario.description"
        class="font-medium"
      >
        {{ scenario.description }}
      </p>
    </header>
    <div class="task-list">
      <slot />
    </div>
  </article>
</template>
