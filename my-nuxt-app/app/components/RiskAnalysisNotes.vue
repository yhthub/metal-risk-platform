<template>
  <section class="analysis-notes" :class="{ printable }" aria-label="输入与适用性提示">
    <h4>输入与适用性提示</h4>
    <ul>
      <li v-for="(item, index) in warnings" :key="index">{{ readable(item) }}</li>
    </ul>
  </section>
</template>

<script setup lang="ts">
defineProps<{ warnings: string[]; printable?: boolean }>()

// Preserve the original, machine-readable response in downloads.
const readable = (item: string) => String(item)
  .replace(/alcohol_any_past_year/g, '近一年饮酒情况')
  .replace(/smoking/g, '吸烟情况')
  .replace(/education/g, '教育程度')
  .replace(/marital/g, '婚姻状况')
</script>

<style scoped>
.analysis-notes { padding:18px 22px; margin:18px 0; color:#425e75; background:#f1f6fa; border-left:3px solid #597d97; border-radius:0 10px 10px 0; font-size:14px; line-height:1.7; }
.analysis-notes h4 { margin:0; font-size:15px; color:#122f47; font-weight:650; }
.analysis-notes ul { margin:8px 0 0; padding-left:1.35em; }
.analysis-notes li+li { margin-top:5px; }
.analysis-notes.printable { margin:0; padding:0; background:transparent; border:0; color:inherit; line-height:1.6; font-size:13px; }
.analysis-notes.printable h4 { font-size:inherit; }
@media(max-width:650px) { .analysis-notes { padding:14px 15px; } }
@media print {
  .analysis-notes.printable { color:#111; font-size:9pt; line-height:1.5; }
  .analysis-notes h4 { break-after:avoid; }
  .analysis-notes li { break-inside:avoid; }
}
</style>
