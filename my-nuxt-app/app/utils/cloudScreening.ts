import type { Screening } from './clinicalPressure'

// v6.3 stores the full original-table statistics separately from the model's estimates.
// Map only the BP data contract. reviewScreening then validates counts and mean ranges.
export function screeningFromAnalysis(data:unknown,id:string,total:number):Screening {
  const {metadata:m,kpis:k}=(data??{}) as {
    metadata?:{
      file_id:string;outcome_id:string;total_records:number;adult_records:number
      analysis_records:number;excluded_records:number;generated_outcomes:{key:string;unit:string}[]
    }
    kpis?:{
      total_records:number;analysis_records:number;hypertension_count:number
      mean_sbp:number|null;mean_dbp:number|null
    }
  }
  if(!m||!k||m.file_id!==id||m.outcome_id!=='blood_pressure'||
    !Number.isSafeInteger(total)||total<1||m.total_records!==total||k.total_records!==total||
    !Number.isSafeInteger(m.adult_records)||!Number.isSafeInteger(m.analysis_records)||
    k.analysis_records!==m.analysis_records||m.excluded_records!==total-m.analysis_records||
    !Array.isArray(m.generated_outcomes)||!['mean_sbp_mmHg','mean_dbp_mmHg'].every(key=>
      m.generated_outcomes.some(field=>field?.key===key&&field.unit==='mmHg')
    ))throw Error('本次原表汇总未通过核对')
  return {
    file_id:id,available:true,total,adult:m.adult_records,measured:m.analysis_records,
    insufficient:m.adult_records-m.analysis_records,raised:k.hypertension_count,
    mean_sbp:k.mean_sbp,mean_dbp:k.mean_dbp,
    // v6.3 does not report either count. In particular, means cannot rule out single high readings.
    age_unknown:null,severe_count:null
  }
}
