<script setup lang="ts">
import {blankVisit, type Visit, type VisitCheck, type Setting} from '~/utils/clinicalPressure'
import {beijingDay} from '~/utils/careWorkflow'
import {hypertensionEvidence} from '~/utils/hypertensionEvidence'
const visit=defineModel<Visit>({required:true})
const props=defineProps<{check:VisitCheck;disabled:boolean}>()
const clinic=computed(()=>visit.value.setting==='clinic')
const source=computed(()=>clinic.value?hypertensionEvidence.measure:hypertensionEvidence.occupational)
const today=beijingDay(new Date())
function switchMode(event:Event){
  const setting=(event.target as HTMLSelectElement).value as Setting
  visit.value={...blankVisit(),setting}
}
function update(row:number,field:'s'|'d',evt:Event){
  visit.value.readings[row]![field]=(evt.target as HTMLInputElement).value.trim()
}
const retained=computed(()=>!props.check.third&&!!(visit.value.readings[2].s||visit.value.readings[2].d))
</script>
<template>
  <div class="readings">
    <label>实测血压来源 <span>选填</span>
      <select :value="visit.setting" :disabled="disabled" @change="switchMode">
        <option value="none">本次不补录原始读数</option>
        <option value="clinic">基层诊室</option>
        <option value="occupational">职业健康检查</option>
      </select>
    </label>
    <template v-if="visit.setting!=='none'">
      <p>{{clinic?'间隔约 1 分钟。两次相差超过 10 mmHg 时，加测并取后两次均值。':'间隔 30～60 秒。两次相差 10 mmHg 及以上时，加测并取三次均值。'}}</p>
      <label>测量日期<input type="date" v-model="visit.day" :max="today" :disabled="disabled"/></label>
      <fieldset :disabled="disabled">
        <legend>同一次检查的读数（mmHg）</legend>
        <div class="pair caption"><span/><span>收缩压</span><span>舒张压</span></div>
        <div class="pair" v-for="i in (check.third||retained)?3:2" :key="i">
          <span>第 {{i}} 次</span>
          <input type="text" inputmode="numeric" maxlength="3" autocomplete="off" :aria-label="'第'+i+'次收缩压'"
            :value="visit.readings[i-1]!.s" @input="update(i-1,'s',$event)"/>
          <input type="text" inputmode="numeric" maxlength="3" autocomplete="off" :aria-label="'第'+i+'次舒张压'"
            :value="visit.readings[i-1]!.d" @input="update(i-1,'d',$event)"/>
        </div>
        <p v-if="retained" class="incomplete">已保留第 3 次读数，仅核查异常，均值取前两次。若为误录，请手动清空该行。</p>
      </fieldset>
      <p aria-live="polite" v-if="check.error" class="incomplete">{{check.error}}</p>
      <p aria-live="polite" v-else class="ok">{{check.record?.summary}}</p>
      <a :href="source.url+(clinic?'#page=3':'#page=106')" target="_blank" rel="noopener noreferrer">{{clinic?'WS/T 872—2025 第 5 章':'GBZ 188—2025 附录 B'}}</a>
      <p>更改场景会清空读数。仅录入同一场景的合成记录。</p>
    </template>
  </div>
</template>
<style scoped>
.readings{margin-top:18px;min-width:0}
label,legend{display:block;font-size:14px;font-weight:620}
label span,p,.caption,.pair span,a{font-size:13px;font-weight:450;color:var(--muted)}
label span{margin-left:4px}
input,select{box-sizing:border-box;width:100%;min-width:0;color:var(--ink);background:white;border:1px solid #ccdae1;border-radius:8px;padding:9px;font-size:14px;font-weight:450;line-height:1.55;min-height:40px}
label input,select{margin-top:7px}
p{margin:6px 0 10px}
fieldset{padding:0;border:none;min-width:0;margin:10px 0}
.pair{display:grid;grid-template-columns:48px minmax(0,1fr) minmax(0,1fr);gap:6px;align-items:center;margin:5px 0}
.incomplete{color:#8c4d13}
.ok{color:var(--sea);font-weight:600}
a{color:var(--ocean)}
@media (max-width:920px){input,select{font-size:16px}.readings{max-width:460px}}
</style>
