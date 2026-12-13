import {contacts} from './contact.ts'
import {Race} from './race.ts'
import {grid,pilot} from './ai.ts'
import {course} from './courses.ts'
import {gates,N} from './track.ts'
import {dealField,lane} from './learning.ts'
import assert from 'node:assert/strict'
assert.equal(lane(0,2),-1)
assert.equal(lane(12,3),-1)
for(const english of [false,true]){
 const racers=[...grid(),new Race(3)]
 const field=dealField(course+1234)
 if(english)racers.forEach((r,i)=>r.lesson.deck=field[i])
 let hits=0
 for(let i=0;i<36000;i++){
 racers.forEach(pilot);hits+=contacts(racers)
 if(racers.every(r=>r.lap.done))break
 }
 console.log('contacts',hits,racers.filter(r=>!r.lap.done).map(r=>[r.i,r.lap.number,r.lap.next,r.lesson.log.length]))
 assert(hits>0)
 console.log(course,N,gates,english,racers.filter(r=>r.lap.done).length,Math.max(...racers.map(r=>r.ticks))/60)
 assert(racers.every(r=>r.lap.done&&r.lesson.log.length===(english?9:0)))
}
