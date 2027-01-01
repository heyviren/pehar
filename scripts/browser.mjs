// A browser for the checks. CHROME=<path> to use another one; SOFT=1 on a machine without a graphics card.
import puppeteer from 'puppeteer-core'
import fs from 'node:fs'
const path = process.env.CHROME ?? ['C:/Program Files/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/opt/pw-browsers/chromium'].find(p => fs.existsSync(p))
const gpu = process.env.SOFT ? ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : [...(process.platform === 'win32' ? ['--use-angle=d3d11'] : []), '--enable-gpu', '--ignore-gpu-blocklist']
export const browser = () => puppeteer.launch({ executablePath: path, headless: true, protocolTimeout: 300000, args: [...gpu, '--hide-scrollbars'] })
