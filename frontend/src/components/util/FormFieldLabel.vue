<template>
  <div
    class="text-body-large font-weight-bold"
    :class="{ 'text-no-wrap': noWrap }"
  >
    <component
      :is="htmlFor ? 'label' : 'span'"
      :id="labelId"
      :for="htmlFor"
      :class="{
        'text-error': error,
        'text-disabled': disabled,
      }"
    >
      {{ text }}
    </component>
    <span
      v-if="required"
      class="text-error font-weight-bold text-title-large"
      aria-hidden="true"
    >
      {{ marker }}
    </span>
    <v-tooltip
      v-if="tooltip"
      :id="tooltipId"
      :text="tooltip"
      :max-width="$vuetify.display.xs ? $vuetify.display.width : '50%'"
    >
      <template #activator="{ props }">
        <v-icon-btn
          v-bind="props"
          variant="text"
          icon="fa:fas fa-circle-info"
          size="small"
          color="primary"
          aria-label="More Information"
        />
      </template>
    </v-tooltip>
    <span v-if="optionalText" class="text-title-small text-bcds-text-secondary">
      {{ optionalText }}
    </span>
  </div>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    text: string;
    htmlFor?: string;
    labelId?: string;
    required?: boolean;
    marker?: string;
    error?: boolean;
    disabled?: boolean;
    noWrap?: boolean;
    tooltip?: string;
    tooltipId?: string;
    optionalText?: string;
  }>(),
  {
    htmlFor: '',
    labelId: '',
    marker: '*',
    required: false,
    error: false,
    disabled: false,
    noWrap: false,
    tooltip: '',
    tooltipId: '',
    optionalText: '',
  },
);
</script>
