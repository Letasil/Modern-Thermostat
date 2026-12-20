import "../modern-thermostat.js";

const report = document.querySelector("#result");
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const calls = [];
const passed = [];
const errors = [];
let nextId = 0;
window.addEventListener("error", e => errors.push(e.message));
window.addEventListener("unhandledrejection", e => errors.push(String(e.reason)));

function check(condition, label) {
  if (!condition) throw new Error(label + " | service calls " + JSON.stringify(calls));
  passed.push(label);
}
const baseAttrs = {min_temp:4, max_temp:30, temperature:21, current_temperature:20,
  target_temp_step:0.5, hvac_modes:["off","heat","auto","cool"], preset_modes:["boost"]};
function fixture(options = {}) {
  const id = "climate.test_" + ++nextId;
  const contact = "binary_sensor.window_" + nextId;
  const card = document.createElement("modern-thermostat");
  const config = {entity:id, window_open_delay_seconds:0,
    window_close_delay_seconds:0, ...options};
  if (!config.window_entities?.length && !config.window_entity) config.window_entity=contact;
  card.setConfig(config);
  const update = async (mode, temperature, windowState = "off", attrs = {}, connected = true, contactStates = {}) => {
    const contacts=[...new Set([...(Array.isArray(config.window_entities)?config.window_entities:[]),config.window_entity].filter(value=>typeof value==="string"&&value.trim()).map(value=>value.trim()))];
    const sensorStates=Object.fromEntries(contacts.map(entityId=>[entityId,{entity_id:entityId,state:entityId===contact?windowState:(contactStates[entityId]??"off"),attributes:{}}]));
    card.hass = {language:"en", config:{unit_system:{temperature:"°C"}}, connection:{connected},
      states:{[id]:{entity_id:id,state:mode,attributes:{...baseAttrs, temperature,...attrs}},...sensorStates},
      callService:(domain, service, data) => {
        calls.push({domain,service,...data});
        return Promise.resolve();
      }};
    await card.updateComplete;
    await pause(12);
  };
  const root = () => card.shadowRoot;
  const target = () => root().querySelector("button[data-history-entity] .mt-main-btn-value")?.textContent;
  const click = selector => {
    const button=root().querySelector(selector);
    if (!button) throw Error("Missing control " + selector);
    button.click();
    return card.updateComplete;
  };
  document.body.append(card);
  return {card,id,contact,config,update,root,target,click};
}
async function run() {
  const rooms = [fixture(),fixture({compact:true}),fixture({window_auto_off:false})];
  for (const room of rooms) {
    localStorage.setItem("modern-thermostat:setpoint:"+room.id, JSON.stringify({temperature:30,pendingRestore:true}));
    localStorage.setItem("modern-thermostat:window-restore:"+room.id,"heat");
  }
  for (const mode of ["heat","auto","off","unknown","unavailable","heat"]) {
    for (const value of [4,30,18.5,null,"",undefined]) {
      await Promise.all(rooms.map(r=>r.update(mode,value)));
      check(calls.length===0,"Passive "+mode+" / "+String(value));
    }
  }
  await Promise.all(rooms.map(r=>r.update("heat",4)));
  check(rooms.every(r=>parseFloat(r.target())===4),"Minimum shown on multiple cards with stale storage");
  for (const r of rooms) {
    await r.update("off",4,"on");
    await r.update("off",18,"on");
    await r.update("heat",18,"off");
    check(parseFloat(r.target())===18 && !calls.length,"External window script and schedule "+r.id);
    await r.update("heat",30,"off",{},false);
    await r.update("heat",4);
    r.card.remove();document.body.append(r.card);await r.card.updateComplete;
    check(parseFloat(r.target())===4&&!calls.length,"Disconnect and remount "+r.id);
  }
  const r=rooms[0];
  await r.update("heat",21);
  await r.click("button[data-history-entity]");
  await r.click(".mt-adj-btn:last-child");
  await pause(380);
  check(calls.length===1 && calls[0].temperature===21.5 && calls[0].entity_id===r.id,"Explicit plus targets one room");
  await r.update("heat",18);
  check(parseFloat(r.target())===18,"New schedule supersedes pending adjustment");
  await r.click(".mt-adj-btn");
  await pause(380);
  check(calls.at(-1).temperature===17.5,"Minus uses updated schedule");
  await r.update("heat",4);
  check(r.root().querySelector(".mt-adj-btn").disabled,"Lower boundary");
  await r.update("heat",30);
  check(r.root().querySelector(".mt-adj-btn:last-child").disabled,"Upper boundary");
  const count=calls.length;
  await r.update("heat",20,"on");
  await r.click("button[data-history-entity]");
  check(!r.root().querySelector(".mt-adj-btn") && calls.length===count,"Window locks controls");
  await r.update("heat",20,"off",{max_temp:4});
  check(!r.target() && calls.length===count,"Invalid range disables target");
  await r.update("heat",20);
  await r.click(".mt-btn-row button");
  await r.click(".mt-mode-option:has([icon='mdi:power'])");
  check(calls.at(-1).hvac_mode==="off","Manual HVAC off");
  await r.update("off",4);
  await r.click(".mt-mode-option:has([icon='mdi:fire'])");
  await r.update("heat",4);
  check(calls.at(-1).hvac_mode==="heat" && calls.length===count+2,"Manual heat never restores a cached target");
  for(const features of [0,128]){
    const w=fixture({window_auto_off:true});
    const start=calls.length;
    await w.update("auto",21,"on",{supported_features:features});
    check(calls.length===start+1 && calls.at(-1).service===(features?"turn_off":"set_hvac_mode"),"Opt-in open "+features);
    await w.update("off",4,"on");
    await w.update("off",4,"off");
    check(calls.length===start+2 && calls.at(-1).hvac_mode==="auto","Opt-in restores mode only "+features);
    await w.update("auto",18);
    check(calls.length===start+2 && parseFloat(w.target())===18,"Opt-in respects schedule "+features);
  }
  const w=fixture({window_auto_off:true});
  const start=calls.length;
  await w.update("off",4,"on");await w.update("off",4,"off");
  check(calls.length===start,"Already off stays off");
  await w.update("heat",18,"on",{hvac_modes:["heat"]});await w.update("heat",18,"off");
  check(calls.length===start,"No off capability");
  await w.update("heat",18,"unknown");
  w.card.setConfig({...w.config,window_open_delay_seconds:1});
  await w.update("heat",18,"on");await w.update("heat",18,"off");
  await pause(1050);
  check(calls.length===start,"Short window opening cancels pending action");
  await w.update("heat",18,"on");w.card.remove();await pause(1050);
  check(calls.length===start,"Unmount cancels pending action");
  const contactA="binary_sensor.window_multi_a",contactB="binary_sensor.window_multi_b";
  const multi=fixture({window_entities:[contactA,contactB],window_auto_off:true});
  const beforeMulti=calls.length;
  await multi.update("heat",21,"off",{supported_features:128},true,{[contactA]:"on",[contactB]:"on"});
  check(calls.length===beforeMulti+1&&calls.at(-1).service==="turn_off","Any open configured contact turns thermostat off");
  await multi.update("off",4,"off",{supported_features:128},true,{[contactA]:"off",[contactB]:"on"});
  check(calls.length===beforeMulti+1,"One remaining open contact prevents restoration");
  await multi.update("off",4,"off",{supported_features:128},true,{[contactA]:"unknown",[contactB]:"off"});
  check(calls.length===beforeMulti+1,"Unknown contact prevents restoration");
  await multi.update("off",4,"off",{supported_features:128},true,{[contactA]:"off",[contactB]:"off"});
  check(calls.length===beforeMulti+2&&calls.at(-1).hvac_mode==="heat","All configured contacts closed restores previous HVAC mode");

  const dual=fixture();
  await dual.update("heat_cool",null,"off",{hvac_modes:["heat_cool"],target_temp_low:18,target_temp_high:24});
  await dual.click("button[data-history-entity]");
  await dual.click(".mt-dual-btn");
  await pause(380);
  check(calls.at(-1).entity_id===dual.id && calls.at(-1).target_temp_low===17.5 && calls.at(-1).target_temp_high===24,"Dual setpoint preserves opposite bound");
  await dual.update("heat_cool",null,"off",{hvac_modes:["heat_cool"],target_temp_low:17.5,target_temp_high:24});
  const late=fixture({window_auto_off:true});
  const beforeLate=calls.length;
  await late.update("heat",21,"on");
  await late.update("heat",21,"off"); // contact closes before the off acknowledgment
  await late.update("off",4,"off");
  await late.update("heat",18,"off");
  check(calls.length===beforeLate+2 && calls.at(-1).hvac_mode==="heat","Delayed off acknowledgment restores only the operating mode");

  const offline=fixture({window_auto_off:true});
  const beforeOffline=calls.length;
  await offline.update("heat",18,"on",{},false);
  await offline.update("unavailable",null,"on");
  check(calls.length===beforeOffline,"No HVAC commands while unavailable or disconnected");
  await offline.update("heat",18,"on");
  check(calls.length===beforeOffline+1 && calls.at(-1).hvac_mode==="off","Window state re-evaluated on recovery");
  const errorRoom=fixture();
  await errorRoom.update("heat",21);
  await errorRoom.click("button[data-history-entity]");
  let failed=0;
  errorRoom.card.hass.callService=()=>{failed++;return Promise.reject(Error("test service rejection"));};
  await errorRoom.click(".mt-adj-btn:last-child");
  await pause(5200);
  check(failed===1 && parseFloat(errorRoom.target())===21,"Rejected user command expires without retry");
  await errorRoom.update("heat",21,"off",{},false);
  await errorRoom.click(".mt-adj-btn:last-child");
  check(calls.length===beforeOffline+1,"Disconnected control sends no temperature");

  for(const compact of [false,true]){
    const view=fixture({compact});
    await view.update("heat",21,"off",{current_humidity:55,valve_position:26,battery_level:10});
    const humidity=view.root().querySelector(".mt-humidity-row span,.mt-compact-humidity span");
    check(humidity && getComputedStyle(humidity).fontWeight==="400","Humidity regular weight, compact="+compact);
    const status=[...view.root().querySelectorAll(".mt-stat-val")];
    check((compact || status.length>=2) && status.every(n=>getComputedStyle(n).fontWeight==="400"),"Status readings regular weight, compact="+compact);
  }
  const g=fixture({graph_entity:"sensor.test_graph"});
  await g.update("heat",21);
  const stamp=Date.now()/1000-60;
  const requests=[];
  g.card.hass={...g.card.hass, states:{...g.card.hass.states,"sensor.test_graph":{
    entity_id:"sensor.test_graph",state:"20",attributes:{unit_of_measurement:"°C"}}},
    callWS:async msg=>{requests.push(msg);return {"sensor.test_graph":[{s:"19",lu:stamp}],
      [g.id]:[{s:"heat",lu:stamp-86400,a:{temperature:18}},
        {s:"heat",lu:stamp-3600,a:{temperature:23}},{s:"heat",lu:stamp,a:{temperature:21}}]};}};
  await g.card.updateComplete;
  await g.click("button:has([icon='mdi:chart-line'])");
  await pause(50);
  check(!!g.root().querySelector(".mt-chart-svg") && requests.some(m=>m.entity_ids.includes(g.id)),
    "Trend opens with sensor and setpoint histories");
  const targetPath=()=>g.root().querySelector(".mt-chart-setpoint");
  check(requests.at(-1).minimal_response===false,"Request full climate attributes for setpoint-only changes");
  const path=targetPath().getAttribute("d");
  check(/^M2\.00 /.test(path)&&path.endsWith("H798.00")&&(path.match(/ V/g)||[]).length===2,"Recorded setpoint holds until each change");
  check(targetPath().getBBox().y>=99 && targetPath().getBBox().y+targetPath().getBBox().height<=178,"Targets outside measured range remain visible");
  function luminance(channels){
    const linear=channels.map(v=>v/255).map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4);
    return linear[0]*0.2126+linear[1]*0.7152+linear[2]*0.0722;
  }
  for(const dark of [false,true]){
    const bg=dark?"rgb(28, 28, 28)":"rgb(250, 250, 250)";
    g.card.style.setProperty("--card-background-color",bg);
    g.card.hass={...g.card.hass,themes:{darkMode:dark}};
    await g.card.updateComplete;
    const style=getComputedStyle(targetPath()),background=getComputedStyle(g.root().querySelector(".mt-chart-frame")).backgroundColor;
    check(style.strokeWidth==="1px","Setpoint stroke is one pixel, dark="+dark);
    check(style.stroke===(dark?"rgb(255, 230, 138)":"rgb(150, 113, 0)"),"Theme selects intended yellow, dark="+dark);
    const values=[style.stroke,background].map(c=>luminance(c.match(/\d+/g).map(Number))).sort((a,b)=>a-b);
    check((values[1]+0.05)/(values[0]+0.05)>=3,"Setpoint has graphical contrast on rendered chart, dark="+dark);
  }
  for(const width of [320,480,700]){
    g.card.style.cssText="display:block;width:"+width+"px";
    const svg=g.root().querySelector(".mt-chart-svg"),bounds=svg.getBoundingClientRect();
    const tip=g.root().querySelector(".mt-chart-tooltip");
    function hover(x){
      svg.dispatchEvent(new PointerEvent("pointermove",{clientX:x,clientY:bounds.top+100}));
      return tip.getBoundingClientRect();
    }
    const left=hover(bounds.left+1);
    const right=hover(bounds.right-1);
    check(Math.abs(left.width-right.width)<1 && left.height===right.height && right.width>110 &&
      left.left>=bounds.left && right.right<=bounds.right+1,"Tooltip geometry at both edges, width "+width);
  }
  const originalHass=g.card.hass, originalHistory=g.card._graphHistory;
  const range=[{s:"heat_cool",lu:stamp-3600,a:{target_temp_low:18,target_temp_high:24}},
    {s:"unavailable",lu:stamp-1800,a:{}},{s:"heat_cool",lu:stamp,a:{target_temp_low:19,target_temp_high:23}}];
  g.card._graphHistory={...g.card._graphHistory,setpoint:range};
  const rangeState={...g.card.hass.states[g.id],state:"heat_cool",attributes:{target_temp_low:19,target_temp_high:23}};
  g.card.hass={...g.card.hass,states:{...g.card.hass.states,[g.id]:rangeState}};
  await g.card.updateComplete;
  const boundsLines=[...g.root().querySelectorAll(".mt-chart-setpoint")];
  check(boundsLines.length===2&&boundsLines.every(p=>(p.getAttribute("d").match(/M/g)||[]).length===2),"Dual bounds resume after a gap without drawing across it");
  g.card._graphHistory={...g.card._graphHistory,setpoint:[{s:"heat",lu:stamp-86400,a:{temperature:68}}]};
  g.card.hass={...g.card.hass,states:{...g.card.hass.states,[g.id]:{...rangeState,state:"heat",attributes:{temperature:68,temperature_unit:"°F"}}}};
  await g.card.updateComplete;
  const chart=g.root().querySelector(".mt-chart-svg"),rect=chart.getBoundingClientRect();
  chart.dispatchEvent(new PointerEvent("pointermove",{clientX:rect.right-1,clientY:rect.top+100}));
  check(/Setpoint: 20(?:[.,]0)?\s*°C/.test(g.root().querySelector(".mt-chart-tooltip").textContent),"Setpoints use the measured series temperature unit");
  g.card._graphHistory={...g.card._graphHistory,setpoint:[]};
  g.card.hass={...g.card.hass,states:{...g.card.hass.states,[g.id]:{...rangeState,attributes:{}}}};
  await g.card.updateComplete;
  check(!targetPath()&&g.root().querySelector(".mt-chart-line"),"No target data leaves only the measured temperature");
  await g.click("button:has([icon='mdi:chart-line'])");
  check(!g.root().querySelector(".mt-chart-svg"),"Trend closes");
  g.card.hass=originalHass;g.card._graphHistory=originalHistory;await g.card.updateComplete;
  let detail;
  g.card.addEventListener("hass-more-info",event=>{detail=event.detail;});
  const header=g.root().querySelector(".mt-header");
  header.dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",bubbles:true}));
  check(detail?.entityId===g.id,"Keyboard opens thermostat details");
  await g.click(".mt-btn-row button");
  await g.click(".mt-mode-option:has([icon='mdi:rocket-launch'])");
  check(calls.at(-1).preset_mode==="boost","Boost mode sends the selected preset");
  const langCount=calls.length;
  for(const language of ["de","en","es","fr","nl","tr","ru","ar","pl"]){
    g.card.hass={...g.card.hass,language};
    await g.card.updateComplete;
    check(parseFloat(g.target())===21 && calls.length===langCount,"Language update "+language);
  }
  const editor=await dual.card.constructor.getConfigElement();editor.hass=dual.card.hass;editor.setConfig(dual.config);
  document.body.append(editor);await editor.updateComplete;
  check(!!editor.shadowRoot,"Editor renders");
  check(editor.shadowRoot.querySelectorAll(".window-contact-row").length===1,"Editor renders the existing single window contact");
  editor.shadowRoot.querySelector(".window-contact-add").click();await editor.updateComplete;
  check(editor.shadowRoot.querySelectorAll(".window-contact-row").length===2,"Editor adds a second window contact");
  editor.setConfig({...dual.config});await editor.updateComplete;
  check(editor.shadowRoot.querySelectorAll(".window-contact-row").length===2,"Pending selection survives parent config refresh");
  let saved;editor.addEventListener("config-changed",event=>saved=event.detail.config);
  const secondPicker=editor.shadowRoot.querySelectorAll(".window-contact-row ha-entity-picker")[1];
  secondPicker.dispatchEvent(new CustomEvent("value-changed",{detail:{value:"binary_sensor.window_added"},bubbles:true,composed:true}));
  await editor.updateComplete;
  check(editor._config.window_entities.includes("binary_sensor.window_added"),"Editor saves the selected additional contact");
  editor.setConfig(JSON.parse(JSON.stringify(saved)));await editor.updateComplete;
  check(saved.window_entities.length===2 && saved.window_entities[0]===dual.contact && !saved.window_entity,"Both contact IDs survive config round trip");
  editor.shadowRoot.querySelectorAll(".window-contact-remove")[1].click();await editor.updateComplete;
  check(!editor._config.window_entities.includes("binary_sensor.window_added"),"Editor removes an additional contact");
  // Existing browser installations keep working until the first server save.
  // Once provisioned, neither another tab nor an old card config may send HVAC calls.
  const native=fixture({window_auto_off:true,window_server:true});
  const nativeStart=calls.length;
  await native.update("heat",21,"on");
  await native.update("off",4,"off");
  check(calls.length===nativeStart,"A server-managed thermostat has no browser timers");
  const shared=fixture({window_auto_off:true});
  const sharedId="mt_window_"+shared.id.slice(8);
  await shared.update("heat",21,"off");
  shared.card.hass={...shared.card.hass,states:{...shared.card.hass.states,
    [shared.contact]:{state:"on",attributes:{}},
    "automation.existing":{entity_id:"automation.existing",state:"on",attributes:{id:sharedId}}}};
  await shared.card.updateComplete;
  await pause(40);
  check(calls.length===nativeStart,"An existing native automation suppresses legacy browser actions");
  const admin=await native.card.constructor.getConfigElement();
  let policy, helper, category, registered, posted=0;
  const key="mt_window_"+native.id.slice(8);
  const api={...native.card.hass,user:{is_admin:true},callWS:async data=>{
    switch(data.type){
      case "input_select/list":return helper?[helper]:[];
      case "input_select/create":helper={id:data.name,name:data.name,options:data.options};
        api.states["input_select."+key]={state:"idle",attributes:{options:data.options}};return helper;
      case "config/category_registry/list":return category?[category]:[];
      case "config/category_registry/create":return category={name:data.name,category_id:"heat"};
      case "config/entity_registry/list":return [{entity_id:"automation.test",unique_id:key,platform:"automation"}];
      case "config/entity_registry/update":registered=data;return data;
      case "config/entity_registry/get":return data.entity_id==="automation.test"?registered:{platform:"input_select",unique_id:key};
      default:throw Error(data.type);
    }
  },callApi:async(method,path,body)=>{
    if(method==="GET"){if(!policy)throw {status_code:404};return structuredClone(policy);}
    if(method==="POST"){posted++;policy=structuredClone(body);}
    if(method==="DELETE")policy=null;
  }};
  admin.hass=api;
  admin.setConfig({entity:native.id,window_entity:native.contact,window_auto_off:true,window_open_delay:2,window_close_delay:3,custom:"keep"});
  document.body.append(admin);
  await admin.updateComplete;
  const applyNative=async()=>{
    admin.shadowRoot.querySelector(".mt-server-save").click();
    for(let i=0;i<100&&admin._savingWindow;i++)await pause(10);
    await admin.updateComplete;
  };
  await applyNative();
  check(policy?.variables.mt_window_settings.open===120 && policy.variables.mt_window_settings.close===180,"Legacy minutes converted to seconds");
  check(admin._config.window_server && admin._config.custom==="keep","Server flag preserves unrelated options");
  check(category.name==="Modern Thermostat" && registered.categories.automation==="heat","Category assigned by editor");
  await applyNative();
  check(posted===1,"Repeat save reuses automation and helper");
  admin._set("window_close_delay_seconds",45);
  await admin.updateComplete;await applyNative();
  check(posted===2 && policy.variables.mt_window_settings.close===45,"Update existing native configuration");
  admin._set("window_auto_off",false);
  await admin.updateComplete;await applyNative();
  check(!policy && helper,"Disable removes owned automation without deleting helper");
  admin.hass={...api,user:{is_admin:false}};
  await admin.updateComplete;
  check(!admin.shadowRoot.querySelector(".mt-server-save"),"Only admins can provision automations");
  admin.remove();shared.card.remove();native.card.remove();
  const burst=fixture();
  await burst.update("heat",28);
  await burst.click("button[data-history-entity]");
  const begin=calls.length;
  for(let click=1;click<=14;click++){
    await burst.click(".mt-adj-btn");
    if(click===8)await burst.update("heat",26);
    if(click===12)await burst.update("heat",28);
    check(parseFloat(burst.target())===28-click*0.5,"Minus follows click "+click+" despite delayed HA values");
  }
  await pause(380);
  check(calls.length===begin+1&&calls.at(-1).temperature===21,"Burst sends only 21 degrees");
  await burst.update("heat",21);
  await burst.update("heat",27.5);
  check(parseFloat(burst.target())===21,"Late intermediate echo after confirmation keeps the final target");
  await pause(4100);
  check(calls.length===begin+2&&calls.at(-1).temperature===21,"Unconfirmed final setpoint is retried once");
  await burst.update("heat",21);
  await pause(4100);
  check(calls.length===begin+2&&!burst.card._targetEdit&&parseFloat(burst.target())===21,"Confirmed target settles without another write");
  await burst.update("heat",19);
  check(parseFloat(burst.target())===19,"Subsequent external schedule is displayed");
  await burst.click(".mt-adj-btn:last-child");
  await burst.update("heat",19,"on");
  await pause(380);
  check(calls.length===begin+2,"Window opening cancels queued write");
  const slow=fixture();
  await slow.update("heat",25);
  await slow.click("button[data-history-entity]");
  let finish;
  const sent=[];
  slow.card.hass.callService=(_domain,_service,data)=>{
    sent.push(data.temperature);
    return new Promise(resolve=>{finish=resolve;});
  };
  await slow.click(".mt-adj-btn");await pause(380);
  await slow.click(".mt-adj-btn");await slow.click(".mt-adj-btn");await pause(380);
  check(sent.length===1&&parseFloat(slow.target())===23.5,"Further clicks stay responsive during an outstanding write");
  finish();await pause(380);
  check(sent.join(",")==="24.5,23.5","Final edit follows the first outstanding request in order");
  finish();slow.card.remove();
  const silent=fixture();
  await silent.update("heat",22);
  await silent.click("button[data-history-entity]");
  const silentStart=calls.length;
  await silent.click(".mt-adj-btn:last-child");
  await pause(8600);
  check(calls.length===silentStart+2&&!silent.card._targetEdit&&parseFloat(silent.target())===22,
    "A thermostat that never confirms receives at most two writes and shows its reported setpoint");
  await silent.click(".mt-adj-btn");
  silent.card.setConfig({...silent.config,entity:"climate.replacement"});
  await pause(380);
  check(calls.length===silentStart+2,"Reassigning the card cancels queued writes to either entity");
  check(errors.length===0,"No browser errors: "+errors.join(", "));
}
try {
  await run();
  report.textContent="PASS "+passed.length+" checks\n"+passed.join("\n");
} catch (error) {
  report.textContent="FAIL after "+passed.length+" checks\n"+error+"\n"+error.stack;
}
if (new URLSearchParams(location.search).has("report"))
  await fetch("/test-result",{method:"POST",body:report.textContent});
