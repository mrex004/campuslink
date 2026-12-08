// North-up local drawing coordinates, transcribed from the SDU Central Campus plan.
// The 0–100 m scale spans about 132 units in the reference drawing.
// POIs are outdoor meeting points on adjacent walks, not indoor doors or GPS fixes.
const nodes = {
  north:[256,262], northWalk:[256,280], nwSports:[256,551], westDining:[193,551],
  westDorm:[193,690], dorm6:[193,730], westLane:[193,859], west:[46,859],
  dining:[304,551], sportsWest:[409,551], stadiumTurn:[420,551], stadium:[420,509],
  zhixin:[489,551], zhixinMid:[591,551], eastSports:[790,551],
  diningSouth:[299,690], middle:[409,690], zhixinSouth:[500,690], scienceNorth:[591,690],
  eastNorth:[790,690], science:[696,690], westLake:[299,859], lake:[409,859],
  chemistry:[409,900], scienceWest:[591,804], scienceEast:[790,804],
  hotel:[790,851], southeastTurn:[790,900], southScience:[591,900],
  libWest:[409,1016], library:[500,1016], libEast:[591,1016],
  avenueWest:[409,1077], avenueMid:[500,1077], avenueEast:[591,1077],
  eastCampus:[790,1077], squareWest:[409,1190], squareMid:[500,1190],
  squareEast:[559,1190], eastEnd:[790,1190], lab:[286,1190],
  southApproach:[409,1236], south:[409,1274]
};
const roads = [
  ['north','northWalk','nwSports','dining','sportsWest','stadiumTurn','zhixin','zhixinMid','eastSports'],
  ['stadiumTurn','stadium'],['nwSports','westDining','westDorm','dorm6','westLane'],
  ['west','westLane','westLake','lake'],['westDorm','diningSouth','middle','zhixinSouth','scienceNorth','science','eastNorth'],
  ['diningSouth','westLake'],['sportsWest','middle','lake','chemistry','libWest','avenueWest','squareWest','southApproach','south'],
  ['scienceNorth','scienceWest','southScience','libEast','avenueEast'],
  ['eastSports','eastNorth','scienceEast','hotel','southeastTurn','eastCampus','eastEnd'],
  ['scienceWest','scienceEast'],['chemistry','southScience'],['libWest','library','libEast'],
  ['avenueWest','avenueMid','squareEastBend','avenueEast','eastCampus'],['avenueMid','squareMid'],
  ['lab','squareWest','squareMid','squareEast','eastEnd'],['squareEastBend','squareEast']
];
nodes.squareEastBend=[559,1077];
const rect=(kind,x,y,w,h)=>({kind,points:[[x,y],[x+w,y],[x+w,y+h],[x,y+h]]});
const areas=[
  {kind:'campus',points:[[42,240],[605,198],[624,385],[947,354],[958,542],[894,546],[893,664],[958,670],[970,1192],[988,1272],[165,1274],[161,984],[52,866]]},
  rect('track',282,290,117,230),rect('field',293,310,94,191),
  rect('track',453,250,130,230),rect('field',467,268,102,190),
  rect('building',212,571,175,67),rect('building',426,568,102,43),
  rect('building',547,572,208,48),rect('building',559,649,186,27),
  rect('building',714,397,60,112),rect('building',73,710,106,24),
  rect('building',210,719,75,23),rect('building',311,721,76,20),
  rect('building',631,709,119,27),rect('building',685,734,69,46),
  rect('water',430,714,48,60),rect('water',218,819,64,26),
  rect('building',811,817,80,63),rect('building',428,962,148,30),
  rect('building',470,926,66,62),rect('building',224,1155,98,27),
  rect('green',429,1091,61,80),rect('green',512,1091,36,80),
  rect('green',424,1201,123,31)
];
const places = [
  ['北门','north'],['中心校区图书馆','library','图书馆'],['学生宿舍6号楼','dorm6','6号宿舍'],
  ['齐园餐厅','dining'],['知新楼','zhixin','知新楼A座'],['南门','south'],
  ['邵逸夫科学馆','science','科学馆'],['西门','west'],['中心校区体育场','stadium','体育场'],
  ['理综楼','lab'],['学人大厦','hotel']
].map(([name,node,label=name])=>({name,node,label}));
export const survey = {
  width:1012,height:1120,metersPerUnit:100/132,
  // Trim the off-campus area north of the selected footways.
  nodes:Object.fromEntries(Object.entries(nodes).map(([id,[x,y]])=>[id,[x,y-180]])),roads,places,
  areas:areas.map(({kind,points})=>({kind,points:points.map(([x,y])=>[x,y-180])})),
  sources:[
    {title:'山东大学校长办公室 · 中心校区平面图',url:'https://www.dbxb.sdu.edu.cn/info/1025/1037.htm',date:'2016-03-14'},
    {title:'2025 年会议手册 · 会场地图及交通路线，第94页',url:'https://cmsfiles.zhongkefu.com.cn/gdyjhc/upload/gdyjh/file/20250712/1752331971609721.pdf#page=99',date:'2025-07'}
  ]
};
