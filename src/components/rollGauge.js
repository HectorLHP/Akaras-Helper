// The legacy score is computed in logic.js. This only visualizes its exact
// half-point increments, with a distinct possible range when inference differs.
export function gaugeSegments(score,scoreMax,hasResult=true){
 if(!hasResult||!Number.isFinite(score)||!Number.isFinite(scoreMax)||score<0||scoreMax>6||scoreMax<score||!Number.isInteger(score*2)||!Number.isInteger(scoreMax*2))return []
 return Array.from({length:12},(_,i)=>i<score*2?'confirmed':i<scoreMax*2?'possible':'empty')
}
