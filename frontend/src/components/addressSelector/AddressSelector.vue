<template>
  <v-radio-group
    :model-value="choice"
    aria-label="Report address"
    hide-details
    @update:model-value="changeChoice"
  >
    <v-expansion-panels v-model="openPanel" variant="accordion">
      <v-expansion-panel value="business" readonly>
        <v-expansion-panel-title :hide-actions="true">
          <div class="address-panel-title">
            <v-radio
              value="business"
              label="Business address"
              hide-details
              @click.stop="changeChoice('business')"
            />
            <div id="companyAddress" class="ml-8">
              {{ sourceAddress || 'No business address available.' }}
            </div>
          </div>
        </v-expansion-panel-title>
      </v-expansion-panel>

      <v-expansion-panel
        v-if="isEditMode && overrideAddress"
        value="existing"
        readonly
      >
        <v-expansion-panel-title :hide-actions="true">
          <div class="address-panel-title">
            <v-radio
              value="existing"
              label="Report address"
              hide-details
              @click.stop="changeChoice('existing')"
            />
            <div class="ml-8">{{ overrideAddress }}</div>
          </div>
        </v-expansion-panel-title>
      </v-expansion-panel>

      <v-expansion-panel value="custom">
        <v-expansion-panel-title>
          <v-radio
            value="custom"
            label="Use a different address"
            hide-details
            @click.stop="changeChoice('custom')"
          />
        </v-expansion-panel-title>
        <v-expansion-panel-text>
          <v-row>
            <v-col cols="12">
              <FormFieldLabel
                text="Street address"
                html-for="manualStreetAddress"
                required
              />
              <v-text-field
                id="manualStreetAddress"
                :model-value="manualAddress.street"
                bg-color="white"
                hide-details
                @update:model-value="updateAddressField('street', $event)"
              />
            </v-col>
            <v-col cols="12" md="6">
              <FormFieldLabel text="City" html-for="manualCity" required />
              <v-text-field
                id="manualCity"
                :model-value="manualAddress.city"
                bg-color="white"
                hide-details
                @update:model-value="updateAddressField('city', $event)"
              />
            </v-col>
            <v-col cols="12" md="6">
              <FormFieldLabel
                text="Province"
                html-for="manualProvince"
                required
              />
              <v-text-field
                id="manualProvince"
                :model-value="manualAddress.province"
                bg-color="white"
                hide-details
                @update:model-value="updateAddressField('province', $event)"
              />
            </v-col>
            <v-col cols="12" md="6">
              <FormFieldLabel
                text="Postal code"
                html-for="manualPostalCode"
                required
              />
              <v-text-field
                id="manualPostalCode"
                :model-value="manualAddress.postalCode"
                bg-color="white"
                hide-details
                @update:model-value="updateAddressField('postalCode', $event)"
              />
            </v-col>
            <v-col cols="12" md="6">
              <FormFieldLabel
                text="Country"
                html-for="manualCountry"
                required
              />
              <v-text-field
                id="manualCountry"
                :model-value="manualAddress.country"
                bg-color="white"
                hide-details
                @update:model-value="updateAddressField('country', $event)"
              />
            </v-col>
          </v-row>
          <p v-if="addressError" class="text-error mt-2" role="alert">
            {{ addressError }}
          </p>
        </v-expansion-panel-text>
      </v-expansion-panel>
    </v-expansion-panels>
  </v-radio-group>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import {
  formatManualAddress,
  type AddressChoice,
  type IManualAddress,
} from './addressSelector';
import FormFieldLabel from '../FormFieldLabel.vue';

const props = defineProps<{
  modelValue: string | null;
  choice: AddressChoice;
  sourceAddress: string;
  overrideAddress: string | null | undefined;
  isEditMode: boolean;
  manualAddress: IManualAddress;
  isSubmit: boolean;
}>();

const emit = defineEmits<{
  (event: 'update:modelValue', value: string | null): void;
  (event: 'update:choice', value: AddressChoice): void;
  (event: 'update:manualAddress', value: IManualAddress): void;
}>();

const openPanel = ref<AddressChoice | null>(null);

watch(
  () => props.choice,
  (choice) => {
    openPanel.value = choice === 'custom' ? 'custom' : null;
  },
  { immediate: true },
);

const addressError = computed(() => {
  if (!props.isSubmit || props.choice !== 'custom') return '';
  if (!props.modelValue?.trim()) return 'Enter an address to continue.';
  if (props.modelValue && props.modelValue.length > 1000) {
    return 'The combined address must be 1,000 characters or fewer.';
  }
  return '';
});

function changeChoice(choice: AddressChoice) {
  if (choice === 'existing' && !props.isEditMode) return;
  emit('update:choice', choice);

  if (choice === 'business') {
    emit('update:modelValue', null);
  } else if (choice === 'existing') {
    emit('update:modelValue', props.overrideAddress ?? '');
  } else {
    emit('update:modelValue', formatManualAddress(props.manualAddress));
  }
}

function updateAddressField(field: keyof IManualAddress, value: string | null) {
  const manualAddress = {
    ...props.manualAddress,
    [field]: value ?? '',
  };
  emit('update:manualAddress', manualAddress);
  if (props.choice === 'custom') {
    emit('update:modelValue', formatManualAddress(manualAddress));
  }
}
</script>

<style scoped lang="scss"></style>
