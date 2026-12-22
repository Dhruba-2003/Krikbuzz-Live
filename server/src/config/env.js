import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
process.chdir(fileURLToPath(new URL('../../../', import.meta.url)))
dotenv.config({ quiet: true })
