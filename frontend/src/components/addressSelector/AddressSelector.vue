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
            <div id="companyAddress" class="ml-10">
              {{ sourceAddress || 'No business address available.' }}
              <v-tooltip
                text="This address is taken from the Business BCeID account and is only used for this report."
                :width="$vuetify.display.xs ? $vuetify.display.width : '50%'"
              >
                <template #activator="{ props: activatorProps }">
                  <v-icon-btn
                    v-bind="activatorProps"
                    variant="text"
                    icon="fa:fas fa-circle-info"
                    size="small"
                    color="primary"
                    aria-label="More Information"
                  />
                </template>
              </v-tooltip>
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
            <div class="ml-10">{{ overrideAddress }}</div>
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
          <v-row class="gr-0">
            <v-col cols="12">
              <FormFieldLabel
                text="Street address"
                html-for="manualStreetAddress"
                required
                :error="isSubmit && !manualAddress.street?.trim()"
              />
              <v-text-field
                id="manualStreetAddress"
                ref="manualStreetAddress"
                :model-value="manualAddress.street"
                :rules="requiredRules"
                bg-color="white"
                @update:model-value="updateAddressField('street', $event)"
              />
            </v-col>
            <v-col cols="12" md="6">
              <FormFieldLabel
                text="City"
                html-for="manualCity"
                required
                :error="isSubmit && !manualAddress.city?.trim()"
              />
              <v-text-field
                id="manualCity"
                ref="manualCity"
                :model-value="manualAddress.city"
                :rules="requiredRules"
                bg-color="white"
                @update:model-value="updateAddressField('city', $event)"
              />
            </v-col>
            <v-col cols="12" md="6">
              <FormFieldLabel
                text="Province"
                html-for="manualProvince"
                required
                :error="isSubmit && !manualAddress.province?.trim()"
              />
              <v-text-field
                id="manualProvince"
                ref="manualProvince"
                :model-value="manualAddress.province"
                :rules="requiredRules"
                bg-color="white"
                @update:model-value="updateAddressField('province', $event)"
              />
            </v-col>
            <v-col cols="12" md="6">
              <FormFieldLabel
                text="Postal code"
                html-for="manualPostalCode"
                required
                :error="isSubmit && !manualAddress.postalCode?.trim()"
              />
              <v-text-field
                id="manualPostalCode"
                ref="manualPostalCode"
                :model-value="manualAddress.postalCode"
                :rules="requiredRules"
                bg-color="white"
                @update:model-value="updateAddressField('postalCode', $event)"
              />
            </v-col>
            <v-col cols="12" md="6">
              <FormFieldLabel
                text="Country"
                html-for="manualCountry"
                required
                :error="isSubmit && !manualAddress.country?.trim()"
              />
              <v-text-field
                id="manualCountry"
                ref="manualCountry"
                :model-value="manualAddress.country"
                :rules="requiredRules"
                bg-color="white"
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
import FormFieldLabel from '../util/FormFieldLabel.vue';

const props = defineProps<{
  modelValue: string | null;
  choice: AddressChoice | null;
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
const requiredRules = [
  (value: string) => !!value?.trim() || 'Complete this field.',
];

watch(
  () => props.choice,
  (choice) => {
    openPanel.value = choice === 'custom' ? 'custom' : null;
  },
  { immediate: true },
);

const addressError = computed(() => {
  if (!props.isSubmit || props.choice !== 'custom') return '';
  if (props.modelValue && props.modelValue.length > 1000) {
    return 'The combined address must be 1,000 characters or fewer.';
  }
  return '';
});

function changeChoice(choice: AddressChoice | null) {
  if (!choice) return;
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
