export const tracks=[
 {id:1,title:'Clockwork Lap'},
 {id:2,title:'A Major Liquid Sprint'},
 {id:4,title:'Dune Rally'},
 {id:5,title:'F# Minor Ostinato'},
 {id:6,title:'Dragon Loop'},
 {id:9,title:'Aut Ridge Chase'}
]
export function pickTrack(course:number,random=Math.random){
 return tracks.find(t=>t.id===course+1)??tracks[Math.floor(random()*tracks.length)]
}
