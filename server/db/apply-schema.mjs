import pg from 'pg'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const REF = 'ggonxperhfqvcfhsanfh'
const PASSWORD = 'Nxt@AWMateTest'
const REGIONS = [
  'aws-0-us-east-1', 'aws-0-us-east-2', 'aws-0-us-west-1', 'aws-0-us-west-2',
  'aws-0-eu-west-1', 'aws-0-eu-west-2', 'aws-0-eu-west-3', 'aws-0-eu-central-1', 'aws-0-eu-central-2',
  'aws-0-ap-south-1', 'aws-0-ap-southeast-1', 'aws-0-ap-southeast-2',
  'aws-0-ap-northeast-1', 'aws-0-ap-northeast-2', 'aws-0-sa-east-1', 'aws-0-ca-central-1',
  'aws-1-us-east-1', 'aws-1-us-east-2', 'aws-1-us-west-1', 'aws-1-us-west-2',
  'aws-1-eu-west-1', 'aws-1-eu-west-2', 'aws-1-eu-west-3', 'aws-1-eu-central-1', 'aws-1-eu-central-2',
  'aws-1-ap-south-1', 'aws-1-ap-southeast-1', 'aws-1-ap-southeast-2',
  'aws-1-ap-northeast-1', 'aws-1-ap-northeast-2', 'aws-1-sa-east-1', 'aws-1-ca-central-1',
  'aws-2-us-east-1', 'aws-2-eu-west-1', 'aws-2-eu-central-1', 'aws-2-ap-southeast-1', 'aws-2-ap-northeast-1',
]

const sql = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'schema.sql'), 'utf8')

let client = null
let usedRegion = null
const attempts = []

for (const region of REGIONS) {
  const c = new pg.Client({
    host: region + '.pooler.supabase.com',
    port: 5432,
    user: 'postgres.' + REF,
    password: PASSWORD,
    database: 'postgres',
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 8000,
  })
  try {
    await c.connect()
    client = c
    usedRegion = region
    break
  } catch (e) {
    attempts.push(region + ': ' + (e.message || String(e)).slice(0, 80))
    try { await c.end() } catch {}
  }
}

if (!client) {
  console.log('NO_CONNECTION')
  console.log(attempts.slice(0, 6).join('\n'))
  process.exit(1)
}

console.log('Connected via ' + usedRegion)
await client.query(sql)
const { rows } = await client.query(
  "select table_name from information_schema.tables where table_schema = 'public' order by table_name"
)
const pol = await client.query("select tablename, policyname from pg_policies where schemaname = 'public'")
console.log('Tables:', rows.map((r) => r.table_name).join(', '))
console.log('Policies:', pol.rows.map((r) => r.tablename + '/' + r.policyname).join(', '))
await client.end()
