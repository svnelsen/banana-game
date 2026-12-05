"use strict";

window.bananaCurriculum = (() => {
  const words = text => text.split(" ");
  const a = [["cap","cape"],["tap","tape"],["mad","made"],["mat","mate"],["can","cane"],["rat","rate"]];
  const i = [["kit","kite"],["bit","bite"],["pin","pine"],["fin","fine"],["rip","ripe"],["hid","hide"]];
  const rounds = [
    null,
    {title:"Magic Transformation A_E", note:"Разбуди букву A", type:"transform", pairs:a, vowel:"a"},
    {title:"Banana Hunt A_E", note:"Найди слово на слух", type:"hunt", fields:[
      words("cap cape tap tape"),words("mad made mat mate can cane"),words("rat rate cake cat make mat lake lap snake")]},
    {title:"Magic Transformation I_E", note:"Разбуди букву I", type:"transform", pairs:i, vowel:"i"},
    {title:"Banana Hunt I_E", note:"Слушай короткое и долгое I", type:"hunt", fields:[
      words("kit kite bit bite"),words("pin pine fin fine rip ripe"),words("hid hide bike big like lip time shine white")]},
    {title:"Super Banana Hunt", note:"Испытание за золотой банан", type:"hunt", golden:true, fields:[
      words("cap cape kit kite mad made pin pine cake"),words("tap tape bit bite rat rate fin fine snake"),words("bat cat gate late wide ride side slide plate")]},
    {title:"Sound Hunt", note:"Найди все слова со звуком", type:"sound", fields:[
      words("cap kite cake mad pin tape snake bit made"),words("kit bike cap pine fine cake pin white fin"),
      words("cape cat kite mad mat tape rat fine lake"),words("bike kit bit cake pin pine rip ripe made")],
      sounds:["a-long","i-long","a-short","i-short"], targets:[
      words("cake tape snake made"),words("bike pine fine white"),words("cat mad mat rat"),words("kit bit pin rip")]},
    {title:"Catch the Magic E", note:"Добавь, убери или оставь E", type:"catch",
      items:[["cap","cape"],["mat","mate"],["rat","rate"],["pin","pine"],["bit","bite"],["hid","hide"],
        ["tape","tap"],["made","mad"],["cane","can"],["kite","kit"],["ripe","rip"],["fine","fin"],
        ...words("mad cape kit fine rate pine").map(word=>[word,word])]},
    {title:"Read & Check", note:"Сначала прочитай сам", type:"read", fields:[
      words("cape mad tape rat cake name"),words("kite pin bite fine hide white"),words("snake slide plate shine ride gate")]},
    {title:"Reading Fluency Pyramids", note:"Прочитай пирамидки", type:"pyramids", lines:[
      ["I","I can","I can make","I can make a","I can make a cake."],
      ["He","He can","He can ride","He can ride a","He can ride a bike."],
      ["I","I can","I can see","I can see a","I can see a snake."],
      ["She","She has","She has a","She has a white","She has a white kite."],
      ["We","We can","We can swim","We can swim in","We can swim in the","We can swim in the lake."],
      ["The","The sun","The sun can","The sun can shine."]]},
    {title:"Interactive Worksheet", note:"Реши задания и сохрани лист", type:"sheet"}
  ];
  return {rounds, words};
})();
