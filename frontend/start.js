import { spawn } from 'child_process'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))
const vite = join(__dirname, 'node_modules', '.bin', 'vite.cmd')

const proc = spawn(vite, ['--host'], { stdio: 'inherit', shell: true })
proc.on('exit', code => process.exit(code ?? 0))
