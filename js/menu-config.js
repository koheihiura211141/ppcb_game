const base='assets/menu/';
// Original artwork is retained; explicitly requested edits use separate assets.
export const menuCharacters={
 guide:{name:'川上守',image:base+'mamoru.png',line:'今日はなにして遊ぶ？',scale:1,x:11,y:0},
 story:{name:'正良ジンタ',image:base+'jinta.png',line:'ぜんいんたおそー',scale:1,x:0,y:0},
 free:{name:'日向ヒカル',image:base+'hikaru.png',line:'好きな相手と勝負だぜ！',scale:1,x:0,y:0},
 encyclopedia:{name:'藤本シゲオ',image:base+'shigeo.png',line:'能力はちゃんと確認しておいたほうがいいよ……。',scale:1,x:0,y:0},
 tutorial:{name:'白原クリス',image:base+'chris.png',line:'ここでルールを覚えて',scale:1,x:0,y:0},
 settings:{name:'瀬村ツキコ',image:base+'tsukiko-fair.png',line:'いい感じに調整してね～',scale:1.12,x:-3,y:0}
};
export const menuItems=[['story','ストーリー','book','#ef679a','#df6576'],['free','フリーバトル','battle','#4ba8d6','#4ba8d6'],['encyclopedia','能力図鑑','stars','#ae72ce','#ae72ce'],['tutorial','チュートリアル','beginner','#8bbc49','#8bbc49'],['settings','設定','gear','#ee9b44','#ae72ce']];
