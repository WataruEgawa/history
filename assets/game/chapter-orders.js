// Fictional names for chapter powers. The last field sets the rival's rhythm.
// These are gameplay cues, not quotations or reconstructions of real orders.
const chapters = {
  'gr-salamis': ['海峡の風', 'speed', '大王の潮', 'surge'],
  'gr-actium': ['ナイルの恵み', 'restore', '西の潮目', 'finale'],
  'cn-chibi': ['江東の風', 'speed', '北軍の大波', 'twin'],
  'jp-dannoura': ['八艘飛び', 'speed', '平家の潮騒', 'surge'],
  'nl-sluys': ['北海の白帆', 'speed', '錨の連環', 'twin'],
  'in-diu': ['西岸の灯', 'guard', '大洋のうねり', 'surge'],
  'gr-lepanto': ['連合の旗', 'restore', '三日月の影', 'finale'],
  'fr-armada': ['海の女王', 'spirit', '王冠の艦隊', 'twin'],
  'kr-myeongnyang': ['不滅の水軍', 'guard', '海峡の渦', 'surge'],
  'us-chesapeake': ['湾口の守り', 'guard', '沖合の白波', 'finale'],
  'eg-aboukir': ['風上へ', 'speed', '夕映えの湾', 'twin'],
  'es-trafalgar': ['岬の守り', 'guard', '二筋の航跡', 'twin'],
  'gr-navarino': ['湾内の救い', 'restore', '湾を包む影', 'surge'],
  'us-hampton': ['鉄の船影', 'spirit', '蒸気の幕', 'twin'],
  'cl-iquique': ['太平洋の騎士', 'restore', '軍港の響き', 'finale'],
  'jp-tsushima': ['海峡の旗', 'guard', '北の長い航路', 'surge'],
  'dk-jutland': ['北海の霧', 'speed', '黄昏の反転', 'twin'],
  'au-coral': ['珊瑚の海', 'spirit', '南洋の雲', 'finale'],
  'gr-thermopylae': ['峠の盾', 'guard', '大王の行軍', 'surge'],
  'tr-issus': ['大王の近衛', 'guard', '東征の旋風', 'finale'],
  'it-cannae': ['執政官の旗', 'speed', '包囲の輪', 'twin'],
  'tr-carrhae': ['砂原の帳', 'guard', '軍団の歩み', 'surge'],
  'cn-guandu': ['魏武の旗', 'spirit', '河北の威勢', 'surge'],
  'fr-tours': ['フランクの槌', 'speed', '南からの風', 'finale'],
  'jp-yashima': ['屋島の疾風', 'speed', '沖の赤旗', 'twin'],
  'in-tarain': ['王の疾駆', 'speed', '砂塵の帰還', 'twin'],
  'gb-stirling': ['自由の声', 'spirit', '渡河の足音', 'surge'],
  'fr-crecy': ['百合の紋章', 'spirit', '丘の黒雲', 'finale'],
  'tr-ankara': ['雷帝の旗', 'spirit', '草原の覇者', 'twin'],
  'fr-agincourt': ['雨中の再起', 'restore', '王の遠征路', 'surge'],
  'it-solferino': ['丘の救護', 'restore', '帝国の鷲', 'twin'],
  'us-gettysburg': ['丘の結束', 'restore', '最後の坂', 'finale'],
  'nz-orakau': ['故郷の声', 'speed', '砦を巡る影', 'surge'],
  'jp-goryokaku': ['北の星', 'guard', '箱館の夜明け', 'finale'],
  'fr-sedan': ['帝国の残照', 'spirit', '国境の環', 'surge'],
  'za-isandlwana': ['故郷の山', 'restore', '赤い地平線', 'twin'],
  'fr-verdun-air': ['空の回廊', 'speed', '灰色の空', 'surge'],
  'fr-arras-air': ['雲間の守り', 'guard', '深紅の旋回', 'twin'],
  'gb-britain-air': ['海峡の翼', 'speed', '雲の大波', 'twin'],
  'gr-crete-air': ['島の砦', 'guard', '空からの影', 'surge'],
  'au-darwin-air': ['南の灯', 'spirit', '港の暗雲', 'twin'],
  'us-midway-air': ['環礁の風', 'spirit', '海上の転機', 'finale'],
  'pg-bismarck-air': ['海を越える声', 'restore', '海路の雲', 'twin'],
  'it-sicily-air': ['島への道標', 'restore', '夜の強風', 'surge'],
  'pl-warsaw-air': ['街の灯火', 'speed', '街を覆う雲', 'finale'],
  'nl-arnhem-air': ['橋への道', 'speed', '折り重なる雲', 'twin'],
  'kp-yalu-air': ['川面の光', 'spirit', '国境の雲', 'surge'],
  'fk-san-carlos-air': ['遥かな海路', 'spirit', '湾を渡る風', 'finale'],
};

const rhythms = {
  surge: { at: [0.66], duration: 6, speed: 1.17, hint: '終盤に6秒間加速' },
  twin: { at: [0.44, 0.78], duration: 3, speed: 1.2, hint: '中盤と終盤に3秒ずつ加速' },
  finale: { at: [0.76], duration: 4, speed: 1.27, hint: '最後に4秒間大きく加速' },
};

export function chapterOrders(stage) {
  const [order, power, threat, rhythm] = chapters[stage.id];
  return { order, power, threat, rhythm: rhythms[rhythm] };
}
