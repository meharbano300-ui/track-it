import { useState } from 'react'
import { Check, Copy } from 'lucide-react'

// tiny syntax highlighter (no dependency): comments, strings, JSON keys, flags, URLs, keywords, numbers
const RULES = [
  ['c', /#[^\n]*/y],
  ['k', /"(?:[^"\\\n]|\\.)*"(?=\s*:)/y],
  ['s', /"(?:[^"\\\n]|\\.)*"/y],
  ['u', /https?:\/\/[^\s"'\\]+/y],
  ['f', /(?<=\s)--?[A-Za-z][\w-]*/y],
  ['w', /\b(?:curl|POST|import|from|const|await|fetch|requests|headers|json|method|body|print|npm|run|cd)\b/y],
  ['n', /\b\d+(?:\.\d+)?\b/y],
]

function tokens(code) {
  const out = []
  let i = 0, plain = ''
  while (i < code.length) {
    let hit = null
    for (const [cls, re] of RULES) {
      re.lastIndex = i
      const m = re.exec(code)
      if (m) { hit = [cls, m[0]]; break }
    }
    if (hit) { if (plain) { out.push([null, plain]); plain = '' } out.push(hit); i += hit[1].length }
    else { plain += code[i]; i++ }
  }
  if (plain) out.push([null, plain])
  return out
}

export default function CodeView({ title, code, lang }) {
  const [done, setDone] = useState(false)
  const copy = async () => {
    try { await navigator.clipboard.writeText(code) } catch {
      const t = document.createElement('textarea'); t.value = code; document.body.appendChild(t); t.select(); document.execCommand('copy'); t.remove()
    }
    setDone(true); setTimeout(() => setDone(false), 1600)
  }
  return (
    <div className="code-block">
      <div className="code-head">
        <span className="code-dots"><i /><i /><i /></span>
        <span className="code-title">{title}</span>
        {lang && <span className="code-lang">{lang}</span>}
        <button type="button" onClick={copy}>{done ? <><Check size={14} /> Copied</> : <><Copy size={14} /> Copy</>}</button>
      </div>
      <pre><code>{tokens(code).map(([cls, text], i) => (cls ? <span key={i} className={`tk-${cls}`}>{text}</span> : text))}</code></pre>
    </div>
  )
}
