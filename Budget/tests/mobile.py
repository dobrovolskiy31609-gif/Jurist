"""Small end-to-end smoke test for a new Android emulator with an empty ledger."""
import re
import subprocess as sp
import time
from pathlib import Path
from xml.etree import ElementTree as ET

def adb(*args):
    return sp.check_output(['adb', *map(str,args)], timeout=25)

def snap(name):
    Path('smoke',name+'.png').write_bytes(adb('exec-out','screencap','-p'))

def nodes():
    adb('shell','uiautomator','dump','/sdcard/budget.xml')
    xml = adb('exec-out','cat','/sdcard/budget.xml')
    Path('smoke/ui.xml').write_bytes(xml)
    return list(ET.fromstring(xml).iter('node'))

def locate(label, click=False):
    for _ in range(4):
        time.sleep(.65)
        try:
            ns=nodes()
        except (ET.ParseError,sp.CalledProcessError):
            continue
        for n in ns:
            if label in (n.get('text','').strip(),n.get('content-desc','').strip()):
                if click:
                    x,y,u,v=map(int,re.findall(r'\d+',n.get('bounds')))
                    adb('shell','input','tap',(x+u)//2,(y+v)//2)
                print('OK',label,flush=True)
                return
    raise AssertionError('Missing element '+label)

Path('smoke').mkdir(exist_ok=True)
try:
    time.sleep(4)
    snap('start')
    locate('Доход',True)
    locate('Блок услуг')
    snap('income')
    adb('shell','input','keyevent','KEYCODE_BACK')
    locate('План',True)
    locate('Жду оплату')
    snap('plan')
    locate('Команда',True)
    locate('Проценты за услуги')
    snap('team')
    locate('Операции',True)
    locate('Все')
    snap('operations')
finally:
    snap('last')
    Path('smoke/crash.txt').write_bytes(adb('logcat','-b','crash','-d'))
