export const views = [
  ...['whole','wrecked','overrun'].flatMap(state=>['150','40','socket','door'].map(d=>state+'-'+d)),
  ...["held","out","den"].flatMap(state=>["20","5"].map(d=>state+"-"+d)),
  "gate-in","gate-out","air-nest","air-cargo","air-ready",
]
