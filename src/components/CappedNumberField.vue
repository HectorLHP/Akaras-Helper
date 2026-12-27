<template>
 <v-text-field
  ref="field"
  v-bind="$attrs"
  :model-value="modelValue"
  type="text"
  inputmode="numeric"
  pattern="[0-9]*"
  @input.capture="captureInput"
  @update:model-value="updateModel"
 />
</template>
<script setup>
import {ref} from 'vue'
import {normalizeNumericEntry} from './numericEntry.js'
defineOptions({inheritAttrs:false})
const props=defineProps({modelValue:{default:null},max:{type:[Number,String],required:true},min:{type:[Number,String],default:0}})
const emit=defineEmits(['update:modelValue'])
const field=ref(null)
function captureInput(event){
 const input=event.target
 if(input?.tagName!=='INPUT')return
 const normalized=normalizeNumericEntry(input.value,props.max,props.modelValue)
 if(input.value!==normalized)input.value=normalized
}
function updateModel(value){
 const normalized=normalizeNumericEntry(value,props.max,props.modelValue)
 // Vuetify can retain its internal input if the normalized model equals the
 // old prop. Correct the native element explicitly so pasted/repeated excess
 // digits never appear as an uncapped value.
 const input=field.value?.$el?.querySelector?.('input')
 if(input&&input.value!==normalized)input.value=normalized
 emit('update:modelValue',normalized)
}
</script>
