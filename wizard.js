"use strict";

window.meridianWizard = (() => {
  function stroke(c, fill, build, edge="#3b2854", width=2.2) {
    c.beginPath();build(c);
    if(fill){c.fillStyle=fill;c.fill();}
    if(edge){c.strokeStyle=edge;c.lineWidth=width;c.lineJoin="round";c.lineCap="round";c.stroke();}
  }

  function oval(c,x,y,rx,ry,fill,edge=null,tilt=0) {
    stroke(c,fill,p=>p.ellipse(x,y,rx,ry,tilt,0,Math.PI*2),edge);
  }

  function paint(c,x,y,x2,y2,colors) {
    const g=c.createLinearGradient(x,y,x2,y2);
    colors.forEach((value,i)=>g.addColorStop(i/(colors.length-1),value));
    return g;
  }

  function star(c,x,y,size,color,points=5) {
    stroke(c,color,p=>{
      for(let i=0;i<points*2;i++){
        const angle=i*Math.PI/points-Math.PI/2,r=size*(i%2?.44:1);
        const a=x+Math.cos(angle)*r,b=y+Math.sin(angle)*r;
        if(!i)p.moveTo(a,b);else p.lineTo(a,b);
      }
      p.closePath();
    },null);
  }

  function draw(canvas, pose, blink, travel) {
    const c=canvas.getContext("2d");
    c.setTransform(2,0,0,2,0,0);
    c.clearRect(0,0,230,174);
    const gold="#ffdc7e", skin="#ffdba9", edge="#493058";
    const sleepy=pose==="sleepy", joy=pose==="joy"||pose==="spark", quiet=pose==="shush";
    const robe=paint(c,57,79,143,169,["#ddbcf7","#925dd0","#542782"]);
    const fabric=paint(c,54,23,148,65,["#ae77df","#7b47ba","#442267"]);
    const cream=paint(c,60,67,118,124,["#fff6dd","#eed7b9"]);
    oval(c,105,159,54,6,"#29163c2b");
    oval(c,79,154,20,7,"#61427b",edge,-.12);
    oval(c,127,154,18,7,"#61427b",edge,.12);
    stroke(c,robe,p=>{
      p.moveTo(72,90);p.bezierCurveTo(43,118,51,138,39,151);
      p.quadraticCurveTo(85,170,157,150);p.bezierCurveTo(146,127,158,105,129,91);p.closePath();
    },edge,3);
    stroke(c,null,p=>{p.moveTo(84,108);p.quadraticCurveTo(72,132,68,154);
      p.moveTo(130,113);p.quadraticCurveTo(132,135,138,151);},"#d4a9eb",2);
    for(const [x,y,s] of [[62,138,10],[123,134,11],[96,151,7],[147,143,5]])star(c,x,y,s,gold);
    oval(c,68,105,14,9,robe,edge,-.48);
    oval(c,57,110,7,6,skin,edge,-.45);
    oval(c,67,81,12,13,skin,edge,-.3);
    oval(c,135,80,11,13,skin,edge,.24);
    oval(c,65,81,5,7,"#f1ab8b");oval(c,138,82,5,7,"#f1ab8b");
    oval(c,102,81,36,35,skin,edge);
    stroke(c,cream,p=>{
      p.moveTo(69,91);p.quadraticCurveTo(86,83,101,93);p.quadraticCurveTo(119,82,136,92);
      p.bezierCurveTo(140,113,120,125,106,135);p.bezierCurveTo(91,124,67,119,69,91);p.closePath();
    },edge,1.8);
    stroke(c,null,p=>{p.moveTo(81,108);p.quadraticCurveTo(86,116,94,121);p.moveTo(127,105);p.quadraticCurveTo(122,116,113,122);},"#bd94a1",1.3);
    for(const x of [88,116]){
      if(blink||sleepy){
        stroke(c,null,p=>{p.moveTo(x-7,80);p.quadraticCurveTo(x,85,x+7,80);},edge,2.1);
      }else{
        oval(c,x,78,10,12,"#fff9e5",edge);
        oval(c,x+2,79,5.5,7.6,"#4a2d4d");
        oval(c,x,76,2,2.7,"#fff");
      }
      stroke(c,null,p=>{p.moveTo(x-7,65);p.quadraticCurveTo(x,joy?58:62,x+6,66);},"#75505b",2);
    }
    oval(c,76,91,5,3,"#f0868390");oval(c,126,91,5,3,"#f0868390");
    oval(c,102,89,6,4,"#e99779");
    if(quiet||sleepy)oval(c,104,104,4,sleepy?5:3,"#754556");
    else stroke(c,joy?"#78344b":null,p=>{p.moveTo(94,103);p.quadraticCurveTo(103,108,113,102);
      if(joy)p.quadraticCurveTo(105,119,94,103);},"#78344b",2);
    stroke(c,fabric,p=>{
      p.moveTo(58,62);p.bezierCurveTo(63,46,74,25,91,8);
      p.bezierCurveTo(106,-3,127,1,133,10);p.quadraticCurveTo(119,12,121,22);
      p.bezierCurveTo(124,34,132,47,146,63);p.closePath();
    },edge,2.8);
    stroke(c,"#e39acb",p=>{p.moveTo(66,51);p.quadraticCurveTo(105,42,135,49);p.lineTo(142,60);p.quadraticCurveTo(104,55,61,64);p.closePath();},edge,1.6);
    star(c,95,31,9,gold);star(c,117,22,4,"#e6bfef");
    stroke(c,fabric,p=>{
      p.moveTo(42,72);p.quadraticCurveTo(74,49,114,52);p.quadraticCurveTo(156,51,174,70);
      p.quadraticCurveTo(151,65,124,68);p.quadraticCurveTo(78,66,47,77);p.closePath();
    },edge,2.8);
    if(quiet){
      stroke(c,null,p=>{p.moveTo(145,117);p.quadraticCurveTo(119,124,110,109);},"#75499e",11);
      oval(c,109,108,7,6,skin,edge);
      stroke(c,null,p=>{p.moveTo(107,107);p.lineTo(104,96);},edge,6);
      stroke(c,null,p=>{p.moveTo(107,107);p.lineTo(104,96);},skin,4);
    }
    const angle=(pose==="prepare"?-.56:pose==="sleepy"?.41:pose==="swing" ? -.64+travel*1.03 : pose==="spark"?.38:quiet?.53:joy?-.25:0);
    c.save();c.translate(143,118);c.rotate(angle);
    stroke(c,null,p=>{p.moveTo(-12,10);p.quadraticCurveTo(7,11,21,-4);},"#562c84",13);
    stroke(c,null,p=>{p.moveTo(22,-6);p.quadraticCurveTo(29,-33,38,-62);},"#70443d",6);
    stroke(c,null,p=>{p.moveTo(23,-7);p.quadraticCurveTo(31,-35,39,-63);},"#eab16c",2.5);
    oval(c,22,-5,7,6.6,skin,edge);
    star(c,40,-65,11,"#efab46");star(c,40,-65,7,gold);
    c.restore();
    if(joy)for(const [x,y,s] of [[48,44,6],[181,37,5],[194,79,7]])star(c,x,y,s,"#ffdd72",4);
    if(sleepy)for(const [x,y,s] of [[153,38,5],[165,28,4]])star(c,x,y,s,"#bd96ed",4);
  }

  function create() {
    const figure=document.createElement("span");
    figure.className="wizard-figure";
    figure.setAttribute("aria-hidden","true");
    const canvas=document.createElement("canvas");
    canvas.width=460;canvas.height=348;figure.append(canvas);
    let pose="idle", blink=false, frame=0, blinking;
    function set(next) {
      cancelAnimationFrame(frame);
      pose=next;
      figure.dataset.pose=next;
      if(next==="swing"&&!matchMedia("(prefers-reduced-motion: reduce)").matches){
        const start=performance.now();
        const tick=now=>{
          const t=Math.min(1,(now-start)/270);
          draw(canvas,pose,blink,t);
          if(t<1 && figure.isConnected) frame=requestAnimationFrame(tick);
        };
        frame=requestAnimationFrame(tick);
      }else draw(canvas,pose,blink,1);
    }
    function blinkCycle(){
      if(!figure.isConnected)return;
      if(pose==="idle"&&!matchMedia("(prefers-reduced-motion: reduce)").matches){
        blink=true;draw(canvas,pose,true,1);
        setTimeout(()=>{blink=false;if(figure.isConnected&&pose==="idle")draw(canvas,pose,false,1);},145);
      }
      blinking=setTimeout(blinkCycle,2600+Math.random()*800);
    }
    set("idle");
    blinking=setTimeout(blinkCycle,1050);
    return {element:figure,set,dispose(){clearTimeout(blinking);cancelAnimationFrame(frame);}};
  }
  return {create};
})();
