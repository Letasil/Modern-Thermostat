"""Integration test with real WebSocket, automation API, registry and restore state."""
import asyncio
import json
from pathlib import Path
import tempfile
from aiohttp import ClientSession
from homeassistant import bootstrap,loader
from homeassistant.core import HomeAssistant
from homeassistant.exceptions import HomeAssistantError

ROOT=Path(__file__).resolve().parents[1]
ID="climate.bath"
A="binary_sensor.left"
B="binary_sensor.right"
MARK="input_select.mt_window_bath"
CONFIG=dict(entity=ID,window_auto_off=True,window_entities=[B,A],window_open_delay_seconds=0,window_close_delay_seconds=0)
ATTR=dict(temperature=21,hvac_modes=["off","auto","heat"],supported_features=128)

async def run(folder,restart):
    hass=HomeAssistant(str(folder))
    loader.async_setup(hass)
    import os
    port=int(os.environ.get("MT_PORT","18703"))
    conf={"homeassistant":{"latitude":52,"longitude":13,"elevation":30,"time_zone":"Europe/Berlin","unit_system":"metric","country":"DE"},
          "http":{"server_host":"127.0.0.1","server_port":port},"frontend":{},"input_select":{},
          "automation":json.loads((folder/"automations.yaml").read_text()) if restart else []}
    assert await bootstrap.async_from_config_dict(conf,hass)
    calls=[]
    faults=[]
    async def command(call):
        mode=call.data.get('hvac_mode','off')
        calls.append((call.service,mode))
        if faults:
            if faults.pop(0)=="error":raise HomeAssistantError("Simulated transient error")
            return
        hass.states.async_set(ID,mode,dict(hass.states.get(ID).attributes))
    for action in ('set_hvac_mode','turn_off'):
        hass.services.async_register('climate',action,command)
    def state(entity):
        s=hass.states.get(entity)
        return s.state if s else None
    async def until(fn,seconds=4):
        for _ in range(int(seconds*20)):
            if fn():return
            await asyncio.sleep(.05)
        raise AssertionError((state(ID),state(MARK),state(A),state(B),calls[-10:]))
    hass.states.async_set(ID,'off' if restart else 'auto',ATTR)
    hass.states.async_set(A,'off')
    hass.states.async_set(B,'off')
    await hass.async_start()
    try:
        if restart:
            await until(lambda:state(ID)=='heat' and state(MARK)=='idle',8)
            print("PASS restart with pending mode",flush=True)
            return
        user=await hass.auth.async_create_user("Local Test",group_ids=["system-admin"])
        refresh=await hass.auth.async_create_refresh_token(user,client_id="http://localhost/")
        auth=hass.auth.async_create_access_token(refresh)
        base=f'http://127.0.0.1:{port}/api/'
        async with ClientSession(headers={"Authorization":"Bearer "+auth}) as session:
            async with session.ws_connect(f'{base}websocket') as sock:
                await sock.receive_json()
                await sock.send_json({"type":"auth","access_token":auth})
                assert (await sock.receive_json())["type"]=="auth_ok"
                seq=0
                async def ws(data):
                    nonlocal seq
                    seq+=1
                    await sock.send_json({**data,"id":seq})
                    response=await sock.receive_json()
                    assert response["success"],response
                    return response.get("result")
                async def save(config,fail=None):
                    states={MARK:{"state":state(MARK)}} if state(MARK) else {}
                    proc=await asyncio.create_subprocess_exec("node",str(ROOT/"tests/window-client.mjs"),json.dumps(config),json.dumps(states),
                        stdin=asyncio.subprocess.PIPE,stdout=asyncio.subprocess.PIPE,stderr=asyncio.subprocess.PIPE)
                    while line:=await asyncio.wait_for(proc.stdout.readline(),20):
                        msg=json.loads(line)
                        if msg['method']=='WS':
                            reply={"result":await ws(msg['data'])}
                        else:
                            async with session.request(msg['method'],base+msg['path'],json=msg.get('data')) as res:
                                if res.status==404:reply={"error":{"status":404}}
                                else:
                                    body=await res.text()
                                    assert res.status==200,(res.status,body[:700])
                                    reply={"result":json.loads(body)}
                        proc.stdin.write((json.dumps(reply)+'\n').encode())
                        await proc.stdin.drain()
                    error=(await asyncio.wait_for(proc.stderr.read(),5)).decode()
                    result=await proc.wait()
                    assert (result!=0 and fail in error) if fail else result==0,error
                await save(CONFIG)
                await save(CONFIG)
                categories=await ws({"type":"config/category_registry/list","scope":"automation"})
                cat=[c for c in categories if c["name"]=="Modern Thermostat"]
                entries=[x for x in await ws({"type":"config/entity_registry/list"}) if x['platform']=='automation' and x['unique_id']=='mt_window_bath']
                assert len(cat)==len(entries)==1
                aid=entries[0]["entity_id"]
                item=await ws({"type":"config/entity_registry/get","entity_id":aid})
                assert item["categories"]["automation"]==cat[0]["category_id"]
                assert state(aid)=='on'
                print('PASS native setup, category, duplicate protection',flush=True)
                hass.states.async_set(A,'on')
                await until(lambda:state(MARK)=='auto' and state(ID)=='off')
                assert calls==[('turn_off','off')]
                hass.states.async_set(B,'on')
                hass.states.async_set(A,'off')
                await asyncio.sleep(.2)
                assert state(ID)=='off'
                hass.states.async_set(B,'unknown')
                await asyncio.sleep(.2)
                assert state(ID)=='off'
                hass.states.async_set(ID,'off',{**ATTR,'temperature':18})
                hass.states.async_set(B,'off')
                await until(lambda:state(ID)=='auto' and state(MARK)=='idle')
                assert hass.states.get(ID).attributes['temperature']==18
                assert calls[-1]==('set_hvac_mode','auto')
                print('PASS multiple contacts, unknown contact and scheduled setpoint',flush=True)
                hass.states.async_set(ID,'off',ATTR)
                hass.states.async_set(A,'on')
                await asyncio.sleep(.25)
                hass.states.async_set(A,'off')
                await asyncio.sleep(.25)
                assert state(ID)=='off' and len(calls)==2
                await save({**CONFIG,"window_open_delay_seconds":1})
                hass.states.async_set(ID,'heat',{**ATTR,'supported_features':0})
                hass.states.async_set(B,'on')
                await asyncio.sleep(.25)
                hass.states.async_set(B,'off')
                await asyncio.sleep(1.1)
                assert len(calls)==2
                hass.states.async_set(B,'on')
                await until(lambda:state(MARK)=='heat')
                assert calls[-1]==('set_hvac_mode','off')
                faults.extend(['error','ignore'])
                hass.states.async_set(B,'off')
                await until(lambda:state(ID)=='heat' and state(MARK)=='idle',27)
                assert calls[-3:]==[('set_hvac_mode','heat')]*3
                print('PASS manual off, short opening, delayed off, failed call, missing feedback, retry',flush=True)
                await save({**CONFIG,"window_close_delay_seconds":1})
                hass.states.async_set(A,"on")
                await until(lambda:state(MARK)=="heat")
                await save({**CONFIG,"window_auto_off":False},"Window active")
                hass.states.async_set(A,"off")
                await asyncio.sleep(.2)
                hass.states.async_set(B,"on")
                await asyncio.sleep(1.15)
                assert state(ID)=="off" and state(MARK)=="heat"
                hass.states.async_set(B,"off")
                await until(lambda:state(ID)=="heat" and state(MARK)=="idle")
                await save(CONFIG)
                hass.states.async_set(A,"on")
                await until(lambda:state(MARK)=="heat")
                hass.states.async_set(ID,"off",{**ATTR,"hvac_modes":["off"]})
                hass.states.async_set(A,"off")
                await asyncio.sleep(.3)
                assert state(MARK)=="heat" and state(ID)=="off"
                hass.states.async_set(ID,"off",ATTR)
                hass.bus.async_fire("automation_reloaded")
                await until(lambda:state(MARK)=="idle")
                assert state(ID)=="heat"
                print("PASS close delay, reopening, guarded removal, missing mode, reload",flush=True)
                await save({**CONFIG,"window_auto_off":False})
                await until(lambda:state(aid) is None)
                await save({"entity":ID,"window_auto_off":True,"window_open_delay_seconds":0,"window_close_delay_seconds":0})
                hass.states.async_set(ID,"heat",{**ATTR,"window_open":True})
                await until(lambda:state(MARK)=="heat")
                hass.states.async_set(ID,"off",{**ATTR,"window_open":False})
                await until(lambda:state(ID)=="heat" and state(MARK)=="idle")
                await save(CONFIG)
                faults.append("ignore")
                hass.states.async_set(A,"on")
                await until(lambda:state(MARK)=="pending_heat" and not faults)
                hass.states.async_set(A,"off")
                await asyncio.sleep(.2)
                hass.states.async_set(ID,"off",ATTR)
                await until(lambda:state(ID)=="heat" and state(MARK)=="idle")
                print("PASS built-in contact, delayed device acknowledgement",flush=True)
                hass.states.async_set(A,"on")
                await until(lambda:state(MARK)=="heat")
    finally:
        await hass.async_stop()

with tempfile.TemporaryDirectory() as tmp:
    folder=Path(tmp)
    (folder/'configuration.yaml').write_text('automation: !include automations.yaml\n')
    (folder/'automations.yaml').write_text('[]\n')
    asyncio.run(run(folder,False))
    import yaml
    path=folder/'automations.yaml'
    path.write_text(json.dumps(yaml.safe_load(path.read_text())))
    asyncio.run(run(folder,True))
