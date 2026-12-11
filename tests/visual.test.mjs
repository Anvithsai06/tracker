import {it,expect} from 'vitest'
import {catalog,matching,guide,groups,anatomy,movement} from '../packages/exercise-library/src/index.ts'
it('every original movement has different endpoint geometry, cues and an exact primary group',()=>{
 const renders=new Set()
 for(const e of catalog.exercises){
 expect(matching(e.group)).toContain(e)
 expect(guide(e).steps[1]).toEqual(e.move)
 expect(guide(e).pattern).toBeTruthy()
 expect(movement(e,0)).not.toEqual(movement(e,1))
 for(const t of [0,.2,.5,.8,1])expect(movement(e,t)).not.toMatch(/undefined|NaN|Infinity/)
 renders.add(movement(e,.4))
 }
 expect(renders.size).toBe(22)
})
it('projects group surfaces for front, reverse and oblique orientations',()=>{
 for(const g of groups){
 const frames=[0,45,90,180].map(angle=>anatomy(angle,g))
 expect(new Set(frames).size).toBe(4)
 for(const frame of frames)expect(frame).toContain('#ad92ff')
 }
 expect(anatomy(0,'Chest','Triceps')).toContain('#61e7d5')
})
