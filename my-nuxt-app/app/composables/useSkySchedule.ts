export type SkyMode='auto'|'day'|'night'

// A preview URL only overrides this tab. Ordinary visits follow the device clock.
export function useSkySchedule(){
  const route=useRoute()
  const router=useRouter()
  const mode=computed<SkyMode>(()=>{
    const requested=route.query.sky
    return requested==='day'||requested==='night'?requested:'auto'
  })
  const isNight=(hour:number)=>hour>=20||hour<6
  const scheduled=ref(isNight(new Date().getHours()))
  const night=computed(()=>mode.value==='night'||(mode.value==='auto'&&scheduled.value))
  let timer:ReturnType<typeof setTimeout>|undefined
  let active=false
  function sync(){
    clearTimeout(timer)
    if(!active||document.hidden)return
    const now=new Date()
    scheduled.value=isNight(now.getHours())
    if(mode.value==='auto'){
      // Re-read the clock on the next minute boundary, including after a time zone change.
      timer=setTimeout(sync,60000-now.getSeconds()*1000-now.getMilliseconds()+10)
    }
  }
  function select(value:SkyMode){
    if(value===mode.value)return
    const query={...route.query}
    if(value==='auto')delete query.sky
    else query.sky=value
    void router.replace({path:route.path,query,hash:route.hash})
  }
  function start(){
    if(active)return
    active=true
    sync()
    document.addEventListener('visibilitychange',sync)
    window.addEventListener('pageshow',sync)
    window.addEventListener('focus',sync)
  }
  function stop(){
    active=false
    clearTimeout(timer)
    document.removeEventListener('visibilitychange',sync)
    window.removeEventListener('pageshow',sync)
    window.removeEventListener('focus',sync)
  }
  watch(mode,sync,{flush:'sync'})
  onMounted(start)
  onActivated(start)
  onDeactivated(stop)
  onBeforeUnmount(stop)
  return {mode,night,select}
}
