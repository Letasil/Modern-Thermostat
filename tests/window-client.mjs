// Exercise the shipped provisioning code against the isolated Core instance.
import fs from "node:fs";
import readline from "node:readline";
const src=fs.readFileSync(new URL("../dist/modern-thermostat.js",import.meta.url),"utf8");
const native=src.slice(src.indexOf("function windowContactIds("),src.indexOf("let Rt=class extends nt"));
const delay=src.slice(src.indexOf("_delaySeconds(config,"),src.indexOf("setConfig(t){",src.indexOf("_delaySeconds(config,")));
const save=Function("const Lt=class {"+delay+"};"+native+";return mtSaveWindow;")();
const reader=readline.createInterface({input:process.stdin})[Symbol.asyncIterator]();
async function request(method,path,data){
  console.log(JSON.stringify({method,path,data}));
  const r=JSON.parse((await reader.next()).value);
  if(r.error)throw r.error;
  return r.result;
}
const hass={
  states:JSON.parse(process.argv[3]),
  callWS:data=>request("WS","",data),
  callApi:request
};
await save(hass,JSON.parse(process.argv[2]));
process.stdin.destroy();
