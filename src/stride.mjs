import {rushAmount,dashDuration} from './adventure.mjs'
import {trickPose} from './freestyle.mjs'

const unit=x=>Math.max(0,Math.min(1,x))
const ease=x=>unit(x)**2*(3-2*unit(x))
// All timing is simulation time, so the contacts also work in replays and slow frames.
export function stride(r,idle=false){
  const board=!!r.kit.board,t=r.time,abs=Math.abs(r.lean)
  const action=trickPose(r),arc=r.trick?.arc
  const age=arc?t-arc.start:0
  const elapsed=t-Math.max(r.landed,r.drift)
  const impact=ease(elapsed/.095)*(1-ease((elapsed-.095)/.37))
  const lip=r.map.jumps[r.flights.length]
  const approach=lip&&!arc?ease(1-(lip.s-r.s)/Math.max(1,r.vs*.28)):0
  const preparation=r.loadAt==null?.8*approach:ease((t-r.loadAt)/.1)
  const compression=arc?(r.hop?1:.8)*(1-ease(age/Math.min(.18,arc.duration*.27))):preparation
  const planted=idle||arc?0:ease(elapsed/.34)*(1-compression)
  const lift=action.air
  const {tuck,spread}=action
  const crouch=idle?0:unit(r.speed/22)
  // Double-pole thrust gives way to a compact aerodynamic tuck. The snowboard
  // keeps both feet bound, using an edge pump and shoulders for the same effort.
  const kickTime=t-(r.dashEnd-dashDuration)
  const stroke=r.dashEnd>t?Math.sin(Math.PI*unit(kickTime/.56))**2*planted:0
  const rush=rushAmount(r)*(1-lift)*(1-.62*stroke)
  const drive=planted*(1-r.brake)*(1-abs*.82)*(1-.9*rush)*
    Math.max(1-ease((t-2.1)/1.55),.82*(1-ease((r.speed-8)/8)))
  const phase=t*6.38+.033*r.s
  const beat=Math.sin(phase),forward=Math.cos(phase)
  const push=board?0:drive
  const swing=push*Math.cos(phase-.51)
  const shift=push*beat
  const roll=board?drive*beat*.27+stroke*.22:0
  const sweep=Math.sin(.177*r.s+.67*Math.sin(.12*r.s))
  const load=planted*crouch*(.5+.5*sweep)
  const pump=drive*(.5+.5*Math.cos(phase*2-.72))+(1-drive)*load
  const lean=r.lean+roll
  const hipX=(board?.26:.31)*lean+.136*shift+(board?.043:0)
  const hipY=1.002-(board?.054:0)-.087*crouch-.084*Math.abs(lean)-.075*r.brake
    -.125*compression-.139*impact-.20*tuck-.095*rush-.067*stroke
    -(.056+.042*drive)*pump-.048*drive
  const hipZ=board?.02+.068*drive*forward:.059+.085*crouch+.048*pump+.066*r.brake+.051*rush
  return {board,lean,drive,push,phase,swing,shift,load,pump,crouch,rush,stroke,action,
    tuck,spread,lift,impact,compression,hipX,hipY,hipZ}
}
// Coordinates in the downhill frame. Only a planted ski leaves a cut in the snow.
export function boot(p,d,brake){
  const {board,lean,push,tuck,phase,load,swing,spread,lift,rush}=p
  if(board)return {x:0,y:.034,z:-d*.272,yaw:1.47-.28*d,pitch:0,roll:0,raised:false}
  const recovery=Math.max(0,-d*Math.sin(phase))**1.5*push
  const kick=push*.5*(1+d*Math.cos(phase-.46))
  const width=.169+.156*brake+.066*Math.abs(lean)+.17*kick+.033*load+.316*spread-.035*rush
  const z=d*(.224*swing-.159*lean+.064*tuck+.033*load)+.107*tuck
  return {x:d*width,y:.023*Math.abs(lean)+.16*recovery+.066*tuck+.12*spread,
    z,yaw:d*(.184*brake-.192*kick-.39*spread),roll:-.46*lean+d*(.24*brake+.19*kick+.24*spread),
    pitch:.097*recovery*Math.cos(phase)*d+.12*spread+.08*tuck*d+.045*lift,raised:recovery>.18}
}
