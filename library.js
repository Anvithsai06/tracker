const groups='Shoulders,Chest,Back,Biceps,Triceps,Forearms,Core,Glutes,Quadriceps,Hamstrings,Calves'.split(',')
const exercises=`Lateral raise|Traps|Stand tall with weights beside thighs|Lead with elbows to shoulder level|Shrugging
Shoulder press|Triceps|Hold weights above elbows at ear level|Press overhead with ribs tucked|Arching your back
Floor press|Triceps|Lie down with elbows resting beside ribs|Press weights over chest|Bouncing elbows
Push-up|Triceps|Brace in a high plank|Lower chest between hands then push away|Dropping hips
Bent-over row|Biceps|Hinge with a neutral spine|Draw weight toward lower ribs|Twisting shoulders
Reverse fly|Rear delts|Hinge forward with arms hanging|Sweep arms outward with soft elbows|Swinging
Biceps curl|Forearms|Face palms forward by thighs|Curl toward shoulders keeping elbows still|Rocking torso
Hammer curl|Forearms|Point thumbs forward with arms down|Curl with palms facing inward|Bending wrists
Wrist curl|Finger flexors|Sit with forearms supported palms up|Flex wrists lifting palms toward you|Lifting elbows
Reverse wrist curl|Wrist stabilizers|Support forearms palms down|Raise knuckles with forearms still|Using momentum
Overhead extension|Shoulders|Hold weight overhead with both hands|Bend elbows behind head then extend|Flaring elbows
Triceps kickback|Rear delts|Hinge and hold upper arm beside torso|Straighten elbow behind you|Moving upper arm
Crunch|Hip flexors|Lie down knees bent arms forward|Curl shoulder blades off floor|Pulling neck
Leg raise|Hip flexors|Lie flat with legs extended|Lift legs while keeping lower back down|Arching lower back
Glute bridge|Hamstrings|Lie down feet flat near hips|Push through heels and lift hips|Overextending spine
Donkey kick|Hamstrings|Start on hands and knees|Drive one heel up then switch sides|Rotating pelvis
Squat|Glutes|Stand feet shoulder width apart|Sit down between hips then stand|Knees collapsing inward
Reverse lunge|Glutes|Stand upright with feet hip width|Step back and lower rear knee then alternate|Lifting front heel
Romanian deadlift|Glutes|Stand with weights near thighs|Push hips back until hamstrings stretch then stand|Rounding spine
Standing leg curl|Calves|Balance upright near a support|Bend knee bringing heel toward glute then switch|Swinging thigh
Calf raise|Foot stabilizers|Stand tall near a support|Rise onto balls of feet and lower slowly|Bouncing
Seated calf raise|Foot stabilizers|Sit with knees over ankles|Lift heels keeping toes grounded|Rolling ankles`.split('\n').map((line,id)=>{
let [name,secondary,start,move,error]=line.split('|')
return {id,name,secondary,start,move,error,group:groups[id===8||id===9?5:id===10||id===11?4:id>>1],gear:[3,12,13,14,15,16,17,19,20,21].includes(id)?'Bodyweight':'Dumbbells',level:[4,5,11,13,17,18].includes(id)?'Intermediate':'Beginner',reps:id>=20?15:12,rest:[1,2,3,4,16,17,18].includes(id)?90:60}
})
const starters=[['Push day',2,1,3,0,10],['Pull day',4,5,6,7,8],['Leg day',16,18,17,14,20],['Upper body',3,4,1,6,11],['Lower body',17,19,15,21],['Full body',16,3,4,14,12],...groups.map((g,i)=>[g,...exercises.filter(e=>e.group===g).map(e=>e.id)])]
function prescription(id){let {reps,rest}=exercises[id];return {id,reps,rest,count:3,kg:0}}
function initial(){let plans=starters.map(([name,...ids])=>({name,items:ids.map(prescription)}));return {plans,week:[0,1,2,0,1,2,-1],history:[],body:[],prefs:{name:'Athlete',minutes:45,gear:'Both',avoid:''},custom:{}}}
