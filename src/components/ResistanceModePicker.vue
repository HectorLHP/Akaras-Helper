<template>
  <div class="resistance-mode">
    <v-select :model-value="modelValue" @update:model-value="$emit('update:modelValue',$event)"
      :items="options" label="Resistance entry mode" variant="solo" density="compact" hide-details
      :menu-props="{contentClass:'jewelry-field-menu'}" />
    <p v-if="modelValue==='totals'">Enter all four displayed resistance totals. If only All Res is shown, enter it alone; otherwise leave known All Res blank to infer it or enter 0 if you know there is none.</p>
    <p v-else>Enter each separate affix, excluding the All Res contribution from the individual resistances. Use displayed totals for values from the game tooltip.</p>
    <p>Changing modes clears only resistance entries.</p>
  </div>
</template>
<script setup>
defineProps({modelValue:{type:String,required:true}})
defineEmits(['update:modelValue'])
const options=[
  {title:'Separate affix rolls',value:'separate'},
  {title:'Displayed tooltip totals',value:'totals'}
]
</script>
<style scoped>
.resistance-mode { width:100%; margin:0 0 12px; }
.resistance-mode p { background:#252019; color:#ebdfc8; font-size:.78rem; line-height:1.4; margin:3px 0 0; padding:5px 8px; border-radius:4px; }
</style>
