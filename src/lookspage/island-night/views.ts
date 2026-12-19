export const views = [
  ...['whole','wrecked','overrun'].flatMap(state=>['150','40','socket','door'].map(d=>state+'-'+d)),
  ...["held","out","den"].flatMap(state=>["20","5"].map(d=>state+"-"+d)),
  "gate-in","gate-out","air-nest","air-cargo","air-ready",
  ...["shed","stable","fuel","cargo","resort","pen"].flatMap(n=>[n+"-30",n+"-job"]),
  "station-30","station-rack","armoury-30","armoury-rack","shelter-30","shelter-faces","resort-pool","boat","jeep","control","restaurant","lodge","shed-taken",
  "track","roam","edge","field","town-2500","town-500","land-grass","land-forest","land-scrub","land-high","land-beach","tour-zone",
]
