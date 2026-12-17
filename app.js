const SVC="03b80e5a-ede8-4b33-a751-6ce34ec4c700",CHR="7772e5db-3868-4112-a1a9-f2669d106bf3";let bleChar=null;
let curBank=0,curSlot=0,curScene=0;
const defBlocks=()=>[{id:"ng",name:"NOISE GATE",cc:0,on:false},{id:"cmp",name:"COMP",cc:1,on:false},{id:"amp",name:"AMP",cc:2,on:true},{id:"cab",name:"CAB IR",cc:3,on:true},{id:"mod",name:"MOD",cc:4,on:false},{id:"dly",name:"DELAY",cc:5,on:false},{id:"rev",name:"REVERB",cc:6,on:false},{id:"eq",name:"EQ",cc:7,on:false},{id:"bst",name:"BOOST",cc:8,on:false}];
const defParams=()=>({ngThresh:30,compSust:50,gain:65,volume:80,bass:50,mid:55,treble:60,modDepth:40,modRate:45,delayMix:30,delayTime:40,delayFb:35,reverbMix:35,reverbDecay:50});
const ccMap={ngThresh:20,compSust:21,gain:10,volume:11,bass:12,mid:13,treble:14,modDepth:22,modRate:23,delayMix:15,delayTime:24,delayFb:25,reverbMix:16,reverbDecay:26};
let scenes=[0,1,2,3].map(()=>({blocks:defBlocks(),params:defParams()}));
const log=m=>{const b=document.getElementById("log");b.innerHTML="> "+m+"<br>"+b.innerHTML;};function initSelectors(){
  const sb=document.getElementById("selBank"),ss=document.getElementById("selSlot");
  for(let i=1;i<=8;i++)sb.innerHTML+=`<option value="${i-1}">Banco ${i}</option>`;
  ["A","B","C","D"].forEach((l,i)=>ss.innerHTML+=`<option value="${i}">Slot ${l}</option>`);
  sb.onchange=ss.onchange=()=>{curBank=+sb.value;curSlot=+ss.value;const pc=curBank*4+curSlot;document.getElementById("pName").value=`${curBank+1}${["A","B","C","D"][curSlot]}_Preset`;sendMidi([0xC0,pc]);log(`Preset ${curBank+1}${["A","B","C","D"][curSlot]} (PC #${pc})`);};
}
function renderUI(){
  const sc=scenes[curScene];
  document.getElementById("sceneBar").innerHTML=[0,1,2,3].map(i=>`<button class="scene-btn ${i===curScene?"active":""}" onclick="setScene(${i})">CENA ${i+1}</button>`).join("");
  document.getElementById("pGrid").innerHTML=sc.blocks.map((b,i)=>`<div class="pedal ${b.on?"active":""}" onclick="tog(${i})"><span class="led ${b.on?"on":""}"></span><strong>${b.name}</strong></div>`).join("");
  document.getElementById("sBox").innerHTML=Object.keys(sc.params).map(k=>`<label><span>${k.toUpperCase()}</span><span id="v-${k}">${sc.params[k]}</span></label><input type="range" min="0" max="100" value="${sc.params[k]}" oninput="upd('${k}',this.value)">`).join("");
}async function sendMidi(b){if(bleChar)try{await bleChar.writeValueWithoutResponse(new Uint8Array([0x80,0x80,...b]));}catch(e){}}
async function syncScene(){const sc=scenes[curScene];for(const b of sc.blocks)await sendMidi([0xB0,b.cc,b.on?0x7F:0]);for(const k of Object.keys(sc.params))await sendMidi([0xB0,ccMap[k]||30,Math.round(sc.params[k]*1.27)]);}
function setScene(i){curScene=i;renderUI();syncScene();log("Cena "+(i+1)+" ativada.");}
function tog(i){const b=scenes[curScene].blocks[i];b.on=!b.on;renderUI();sendMidi([0xB0,b.cc,b.on?0x7F:0]);}
function upd(k,v){scenes[curScene].params[k]=Number(v);document.getElementById("v-"+k).innerText=v;sendMidi([0xB0,ccMap[k]||30,Math.round(v*1.27)]);}
document.getElementById("btnBle").onclick=async()=>{try{const d=await navigator.bluetooth.requestDevice({filters:[{services:[SVC]}]});const s=await(await d.gatt.connect()).getPrimaryService(SVC);bleChar=await s.getCharacteristic(CHR);document.getElementById("bleLed").classList.add("on");log("Conectado: "+d.name);syncScene();}catch(e){log("Erro BLE: "+e.message);}};
document.getElementById("fIn").onchange=async e=>{
  const f=e.target.files[0];if(!f)return;const ext=f.name.split(".").pop().toLowerCase(),bytes=new Uint8Array(await f.arrayBuffer());
  document.getElementById("pName").value=f.name.replace(/\.[^/.]+$/,"");const txt=new TextDecoder().decode(bytes);
  if(ext==="json"||txt.trim().startsWith("{")){
    try{const d=JSON.parse(txt);if(d.scenes&&Array.isArray(d.scenes)){scenes=d.scenes;}else{if(d.params)Object.assign(scenes[curScene].params,d.params);if(d.blocks)d.blocks.forEach((b,i)=>{if(scenes[curScene].blocks[i])scenes[curScene].blocks[i].on=Boolean(b.on);});}log("Preset JSON (4 cenas) carregado!");}catch(err){log("Erro JSON");}
  }else{
    const sc=scenes[curScene];sc.blocks.forEach((b,i)=>{if(bytes[i+2]!==undefined)b.on=(bytes[i+2]&1)===1||bytes[i+2]>63;});
    Object.keys(sc.params).forEach((k,i)=>{if(bytes[i+11]!==undefined)sc.params[k]=Math.min(100,Math.round((bytes[i+11]/127)*100));});
    log("Preset ."+ext+" aplicado na Cena "+(curScene+1));
  }
  renderUI();syncScene();
};
document.getElementById("btnSave").onclick=()=>{
  const n=document.getElementById("pName").value.trim()||"TankG_Preset";
  const out={name:n,bank:curBank+1,slot:["A","B","C","D"][curSlot],format:"UltraRig-Alpha14.1",scenes};
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(out,null,2)],{type:"application/json"}));
  a.download=n+".json";a.click();log("Salvo (4 cenas): "+n+".json");
};
initSelectors();renderUI();