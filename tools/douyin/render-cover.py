"""Render a landscape frame of chapter three with the game's own WebGL renderer."""
import base64
import subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
script=subprocess.check_output(['node_modules/.bin/esbuild','tools/douyin/cover.mjs','--bundle','--loader:.jpg=dataurl','--format=iife']).decode()
with sync_playwright() as p:
    browser=p.chromium.launch(args=['--enable-unsafe-swiftshader'])
    page=browser.new_page()
    page.route('**/*',lambda route:route.abort())
    page.set_content('<canvas></canvas>')
    page.add_script_tag(content=script)
    data=page.evaluate('renderBackdrop()')
    Path('out/douyin-assets/dusk-hero-16x9.jpg').write_bytes(base64.b64decode(data.split(',')[1]))
    browser.close()
