'use strict';
const Dango=(()=>{
 // Each row of the bamboo tray is read from the painted tip to the handle.
 const shop=[
  {name:'樱桥初灯',rows:['012','120','201'],orders:['012','021','201'],budget:1},
  {name:'落花流水',rows:['101','202','010'],orders:['101','200','210'],budget:2},
  {name:'风铃夜话',rows:['002','110','221'],orders:['002','112','120'],budget:4},
  {name:'花火收摊',rows:['102','200','121'],orders:['201','101','220'],budget:6}
 ];
 const names=['樱花','米白','抹茶'];
 function begin(i=0){const r=shop[i];return {i,rows:r.rows.slice(),served:0,moves:0,points:0,mistakes:0}}
 function found(s){return !s.rows.length}
 function price(s){return s.points-5*s.moves-10*s.mistakes}
 function move(s,kind,a,b){
   const valid=i=>Number.isInteger(i)&&i>=0&&i<s.rows.length;
   if(!valid(a))return null;
   const rows=s.rows.slice(),r=rows[a];
   if(kind==='flip')rows[a]=[...r].reverse().join('');
   else if(kind==='swap'&&valid(b)&&a!==b){rows[a]=rows[b][0]+r.slice(1);rows[b]=r[0]+rows[b].slice(1)}
   else if(kind==='serve'){
    if(r!==shop[s.i].orders[s.served])return {...s,mistakes:s.mistakes+1};
    rows.splice(a,1);
    return {...s,rows,served:s.served+1,points:s.points+100};
   }else return null;
   if(rows.every((r,i)=>r===s.rows[i]))return null;
   return {...s,rows,moves:s.moves+1}
 }
 return {shop,names,begin,found,price,move}
})();
if(typeof module!=='undefined')module.exports=Dango;
