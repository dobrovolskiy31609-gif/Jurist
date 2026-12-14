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
    for _ in range(7):
        time.sleep(.65)
        try:
            ns=nodes()
        except (ET.ParseError,sp.CalledProcessError):
            continue
        if any("Pixel Launcher isn't responding" in n.get('text','') for n in ns):
            # A fresh Pixel AVD can display its launcher dialog over the WebView.
            wait=next(n for n in ns if n.get('resource-id')=='android:id/aerr_wait')
            x,y,u,v=map(int,re.findall(r'\d+',wait.get('bounds')))
            adb('shell','input','tap',(x+u)//2,(y+v)//2)
            continue
        if any(n.get("package")=="com.google.android.apps.nexuslauncher" for n in ns) and not any(n.get("package")=="ru.budunov.budget" for n in ns):
            # The launcher can take focus during first-boot setup. Never
            # recover from a crash of the application under test.
            assert b"ru.budunov.budget" not in adb("logcat","-b","crash","-d")
            adb("shell","am","start","-W","-n","ru.budunov.budget/.MainActivity")
            continue
        for n in ns:
            title=' '.join((n.get('text','') or n.get('content-desc','')).split())
            if title==label or (not click and title.startswith(label+' ')):
                if click:
                    x,y,u,v=map(int,re.findall(r'\d+',n.get('bounds')))
                    adb('shell','input','tap',(x+u)//2,(y+v)//2)
                print('OK',label,flush=True)
                return
    raise AssertionError('Missing element '+label)

Path('smoke').mkdir(exist_ok=True)
try:
    time.sleep(4)
    locate('Доход')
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
    locate('Главная',True)
    locate('Указать начальные остатки',True)
    locate('Начало учёта')
    snap('initial')
    fields = [n for n in nodes() if n.get('class')=='android.widget.EditText']
    # Select the two amount entries after the native date picker.
    if len(fields)>2:
        fields = fields[-2:]
    assert fields, 'No money input'
    cash = next((f for f in fields if f.get('resource-id')=='cash'),fields[0])
    x,y,u,v = map(int,re.findall(r'\d+',cash.get('bounds')))
    adb('shell','input','tap',(x+u)//2,(y+v)//2)
    time.sleep(1)
    adb('shell','input','text','12345')
    time.sleep(1)
    if b'mInputShown=true' in adb('shell','dumpsys','input_method') or b'mIsInputViewShown=true' in adb('shell','dumpsys','input_method'):
        adb('shell','input','keyevent','KEYCODE_BACK')
    locate('Сохранить',True)
    locate('12 345 ₽')
    adb('shell','am','force-stop','ru.budunov.budget')
    adb('shell','am','start','-W','-n','ru.budunov.budget/.MainActivity')
    locate('12 345 ₽')
    snap('reloaded')
    assert b"ru.budunov.budget" not in adb("logcat","-b","crash","-d")
finally:
    snap('last')
    Path('smoke/crash.txt').write_bytes(adb('logcat','-b','crash','-d'))
