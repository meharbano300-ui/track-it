import { useEffect, useState } from 'react'
import { ArrowUpRight, Database, Loader2, Radio, ScanBarcode, Tags, Zap } from 'lucide-react'
import { demoScan, getAutomation } from '../api'
import CodeView from './CodeView'

const FEATURES = [
  { Icon: Database, title: 'Saved in MongoDB', text: 'Same collection as manual entries, so search and gallery just work.' },
  { Icon: Radio, title: 'Live on every screen', text: 'Pushed through Server-Sent Events. No page refresh needed.' },
  { Icon: Tags, title: 'Source tag', text: <>The <code>source</code> field tells manual records from automated ones.</> },
]

/** "Automation-ready" card on the Add Asset page: explains what /api/ingest is for and gives copy-paste examples. */
export default function IngestCard({ onOpenAutomation, onToast }) {
  const [tab, setTab] = useState('curl')
  const [keyRequired, setKeyRequired] = useState(false)
  const [busy, setBusy] = useState(false)
  useEffect(() => { getAutomation().then((d) => setKeyRequired(Boolean(d.keyRequired))).catch(() => {}) }, [])

  const url = `${window.location.origin}/api/ingest`
  const keyCurl = keyRequired ? '  -H "x-api-key: YOUR_KEY" \\\n' : ''
  const keyPy = keyRequired ? '\n    headers={"x-api-key": "YOUR_KEY"},' : ''
  const keyJs = keyRequired ? ', "x-api-key": "YOUR_KEY"' : ''

  const snippets = {
    curl: { lang: 'bash', title: 'Terminal', code: `curl -X POST ${url} \\\n  -H "Content-Type: application/json" \\\n${keyCurl}  -d '{\n    "source": "scanner",\n    "assetId": "SCN-0042",\n    "category": "Machinery"\n  }'` },
    py: { lang: 'python', title: 'Python', code: `import requests\n\nres = requests.post(\n    "${url}",${keyPy}\n    json={\n        "source": "scanner",\n        "assetId": "SCN-0042",\n        "category": "Machinery",\n    },\n    timeout=10,\n)\nprint(res.json())` },
    js: { lang: 'javascript', title: 'Node.js / browser', code: `const res = await fetch("${url}", {\n  method: "POST",\n  headers: { "Content-Type": "application/json"${keyJs} },\n  body: JSON.stringify({\n    source: "scanner",\n    assetId: "SCN-0042",\n    category: "Machinery",\n  }),\n});\nconsole.log(await res.json());` },
  }
  const response = `{\n  "received": 1,\n  "created": 1,\n  "duplicates": 0,\n  "failed": 0,\n  "records": ["SCN-0042"]\n}`

  const scan = async () => {
    setBusy(true)
    try { const r = await demoScan(); onToast(`⚡ Scanner registered ${r.records[0]} automatically`) }
    catch (e) { onToast(e.message) } finally { setBusy(false) }
  }

  return (
    <div className="panel api-card">
      <div className="api-banner">
        <span className="api-badge"><Zap size={13} /> AUTOMATION-READY</span>
        <h3>Let machines add records</h3>
        <p>Scanners, ERP systems and IoT gateways can create assets by themselves, so nobody has to type. Every record lands in the same database and appears on every dashboard live.</p>
      </div>

      <div className="api-body">
        <div className="endpoint"><b>POST</b><code>/api/ingest</code><small>{keyRequired ? 'needs x-api-key' : 'JSON body'}</small></div>

        <div className="seg tabs">
          {[['curl', 'cURL'], ['py', 'Python'], ['js', 'JavaScript']].map(([k, label]) => (
            <button key={k} type="button" className={`wide ${tab === k ? 'on' : ''}`} onClick={() => setTab(k)}>{label}</button>
          ))}
        </div>
        <CodeView {...snippets[tab]} />
        <CodeView title="Response · 201 Created" lang="json" code={response} />

        <ul className="api-features">
          {FEATURES.map(({ Icon, title, text }) => (
            <li key={title}><span><Icon size={16} /></span><div><strong>{title}</strong><small>{text}</small></div></li>
          ))}
        </ul>

        <div className="api-actions">
          <button type="button" className="api-test" onClick={scan} disabled={busy}>
            {busy ? <><Loader2 size={16} className="spin" /> Scanning…</> : <><ScanBarcode size={16} /> Send test scan</>}
          </button>
          <button type="button" className="api-link" onClick={onOpenAutomation}>Open Automation page <ArrowUpRight size={15} /></button>
        </div>
      </div>
    </div>
  )
}
