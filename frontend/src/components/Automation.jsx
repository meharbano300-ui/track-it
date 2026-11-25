import { useCallback, useEffect, useState } from 'react'
import { Activity, KeyRound, Loader2, Plug, ScanBarcode, ShieldAlert, ShieldCheck, Terminal, Zap } from 'lucide-react'
import { demoScan, getAutomation } from '../api'
import { timeAgo } from './TopbarRecords'
import CodeView from './CodeView'
import PageBanner from './PageBanner'

/**
 * Everything about machine-generated data in one place: is the integration protected, who is sending,
 * what arrived, and how to connect a scanner / ERP / IoT gateway. `version` changes whenever data changes (live updates).
 */
export default function Automation({ version, onToast }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [tab, setTab] = useState('curl')

  const load = useCallback(() => getAutomation().then((d) => { setData(d); setError('') }).catch((e) => setError(e.message)), [])
  useEffect(() => { load() }, [load, version])

  const scan = async () => {
    setBusy(true)
    try { const r = await demoScan(); onToast(`⚡ Scanner registered ${r.records[0]} automatically`); await load() }
    catch (e) { onToast(e.message) } finally { setBusy(false) }
  }

  const origin = window.location.origin
  const keyHeader = data?.keyRequired ? '  -H "x-api-key: YOUR_KEY" \\\n' : ''
  const curl = `curl -X POST ${origin}/api/ingest \\
  -H "Content-Type: application/json" \\
${keyHeader}  -d '{
    "source": "erp",
    "assets": [
      { "assetId": "ERP-2001", "category": "Computer", "location": "Rack 3" },
      { "assetId": "ERP-2002", "category": "Tools" }
    ]
  }'`
  const py = `import requests

requests.post(
    "${origin}/api/ingest",
    headers={${data?.keyRequired ? '"x-api-key": "YOUR_KEY"' : ''}},
    json={
        "source": "iot-gateway",
        "assets": [{"assetId": "IOT-7781", "category": "Machinery",
                    "location": "Line 2", "photoBase64": "<optional base64 image>"}],
    },
    timeout=10,
).raise_for_status()`
  const sim = `cd backend\nnpm run simulate -- --url ${origin}${data?.keyRequired ? ' --key YOUR_KEY' : ''}   # one record every 3 seconds\nnpm run simulate -- --batch 25                                 # 25 records in one request`

  const automated = data?.bySource.filter((s) => s.source !== 'manual') ?? []
  const total = automated.reduce((n, s) => n + s.count, 0)

  return (
    <>
      <PageBanner image="automation" eyebrow="SCANNERS · ERP · IOT" title="Automation" sub="Machine-generated records replace manual typing. They use the same database, search and gallery." />

      {error && <div className="form-error">{error}</div>}

      <section className="auto-stats">
        <div className="stat-card">
          <div className={`stat-icon ${data?.keyRequired ? 'green' : 'orange'}`}>{data?.keyRequired ? <ShieldCheck size={21} /> : <ShieldAlert size={21} />}</div>
          <span className="stat-label">API protection</span>
          <h2 className="small">{data ? (data.keyRequired ? 'Key required' : 'Open (demo)') : '…'}</h2>
          <div className={`stat-footer ${data?.keyRequired ? '' : 'warn'}`}><KeyRound size={13} /> {data?.keyRequired ? 'x-api-key header checked' : 'Set INGEST_API_KEY in backend/.env'}</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon violet"><Zap size={21} /></div>
          <span className="stat-label">Automated records</span>
          <h2>{total}</h2>
          <div className="stat-footer"><Activity size={13} /> From {automated.length} source{automated.length === 1 ? '' : 's'}</div>
        </div>
        <div className="stat-card">
          <div className="stat-icon blue"><ScanBarcode size={21} /></div>
          <span className="stat-label">Last automated record</span>
          <h2 className="small">{data?.lastAutomated ? data.lastAutomated.assetId : '—'}</h2>
          <div className="stat-footer"><Activity size={13} /> {data?.lastAutomated ? `${data.lastAutomated.source} · ${timeAgo(data.lastAutomated.at)}` : 'Nothing received yet'}</div>
        </div>
      </section>

      <section className="auto-grid">
        <div className="panel auto-test">
          <div className="panel-header"><div><h3>Try it now</h3><p>Simulate a barcode scanner on the warehouse floor</p></div></div>
          <div className="auto-body">
            <p>One click makes the server register a new asset by itself (<code>scanner-demo</code>). Open the Overview or Gallery in another window to see it arrive live, with nobody typing.</p>
            <button className="add-button" onClick={scan} disabled={busy || data?.demoTools === false}>{busy ? <><Loader2 size={18} className="spin" /> Scanning…</> : <><ScanBarcode size={19} /> Send test scan</>}</button>
            {data?.demoTools === false && <small className="muted-note">Demo tools are disabled on this server.</small>}
            <ul className="flow">
              <li><i>1</i> Scanner / ERP sends JSON to <code>/api/ingest</code></li>
              <li><i>2</i> Server validates, rejects duplicates, saves to MongoDB</li>
              <li><i>3</i> Event pushed to every open dashboard (live)</li>
            </ul>
          </div>
        </div>

        <div className="panel auto-connect">
          <div className="panel-header"><div><h3>Connect a system</h3><p>Any device that can send HTTP can feed Track IT</p></div><Plug size={20} className="panel-icon" /></div>
          <div className="auto-body">
            <div className="seg tabs">
              <button className={tab === 'curl' ? 'on wide' : 'wide'} onClick={() => setTab('curl')}>cURL</button>
              <button className={tab === 'py' ? 'on wide' : 'wide'} onClick={() => setTab('py')}>Python</button>
              <button className={tab === 'sim' ? 'on wide' : 'wide'} onClick={() => setTab('sim')}>Simulator</button>
            </div>
            {tab === 'curl' && <CodeView title="POST /api/ingest" lang="bash" code={curl} />}
            {tab === 'py' && <CodeView title="Python · requests" lang="python" code={py} />}
            {tab === 'sim' && <CodeView title="Terminal" lang="bash" code={sim} />}
            <small className="muted-note"><Terminal size={13} /> Up to 500 records per request. Existing IDs are skipped, so retries are safe.</small>
          </div>
        </div>
      </section>

      <section className="auto-grid two">
        <div className="panel">
          <div className="panel-header"><div><h3>Sources</h3><p>Where records come from</p></div></div>
          <div className="table-wrapper"><table>
            <thead><tr><th>SOURCE</th><th>RECORDS</th><th>LAST SEEN</th></tr></thead>
            <tbody>
              {data?.bySource.map((s) => <tr key={s.source}><td><span className={`src ${s.source === 'manual' ? '' : 'auto'}`}>{s.source === 'manual' ? 'manual (web form)' : `⚡ ${s.source}`}</span></td><td><strong>{s.count}</strong></td><td>{s.last ? timeAgo(s.last) : '—'}</td></tr>)}
              {data && !data.bySource.length && <tr><td colSpan="3" className="empty-state">No records yet.</td></tr>}
            </tbody>
          </table></div>
        </div>
        <div className="panel">
          <div className="panel-header"><div><h3>Ingest log</h3><p>Latest automated requests</p></div></div>
          <div className="table-wrapper"><table>
            <thead><tr><th>WHEN</th><th>SOURCE</th><th>NEW</th><th>DUP</th><th>FAILED</th></tr></thead>
            <tbody>
              {data?.logs.map((l) => (
                <tr key={l.id} title={l.problems?.join('\n')}>
                  <td>{timeAgo(l.createdAt)}</td><td><span className="src auto">{l.source}</span></td>
                  <td><strong className="ok">{l.created}</strong></td><td>{l.duplicates}</td><td>{l.failed ? <strong className="bad">{l.failed}</strong> : 0}</td>
                </tr>
              ))}
              {data && !data.logs.length && <tr><td colSpan="5" className="empty-state">No automated requests yet. Press “Send test scan”.</td></tr>}
            </tbody>
          </table></div>
        </div>
      </section>
    </>
  )
}
