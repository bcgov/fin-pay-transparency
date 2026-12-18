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
                :max-width="
                  $vuetify.display.xs ? $vuetify.display.width : '50%'
                "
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
                :error="isSubmit && !manualAddress.address_line1?.trim()"
              />
              <v-text-field
                id="manualStreetAddress"
                ref="manualStreetAddress"
                :model-value="manualAddress.address_line1"
                :rules="requiredRules"
                bg-color="white"
                @update:model-value="
                  updateAddressField('address_line1', $event)
                "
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
                :error="isSubmit && !manualAddress.postal_code?.trim()"
              />
              <v-text-field
                id="manualPostalCode"
                ref="manualPostalCode"
                :model-value="manualAddress.postal_code"
                :rules="requiredRules"
                bg-color="white"
                @update:model-value="updateAddressField('postal_code', $event)"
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
        </v-expansion-panel-text>
      </v-expansion-panel>
    </v-expansion-panels>
  </v-radio-group>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue';
import type { IReportAddress } from '../../common/types';
import type { AddressChoice } from './addressSelector';
import FormFieldLabel from '../util/FormFieldLabel.vue';

const props = defineProps<{
  choice: AddressChoice | null;
  sourceAddress: string;
  manualAddress: IReportAddress;
  isSubmit: boolean;
}>();

const emit = defineEmits<{
  (event: 'update:choice', value: AddressChoice): void;
  (event: 'update:manualAddress', value: IReportAddress): void;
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

function changeChoice(choice: AddressChoice | null) {
  if (!choice) return;
  emit('update:choice', choice);
}

function updateAddressField(field: keyof IReportAddress, value: string | null) {
  const manualAddress = {
    ...props.manualAddress,
    [field]: value ?? '',
  };
  emit('update:manualAddress', manualAddress);
}
</script>

<style scoped lang="scss"></style>
