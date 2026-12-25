import { useEffect, useState } from 'react'
import { api } from '../../services/api'

export function Summaries({ live }) {
  const [reports, setReports] = useState([])
  useEffect(() => {
    if (!live) return
    let active = true
    function merge(incoming) {
      if (!active) return
      setReports(previous => {
        const byId = new Map(previous.map(report => [report._id, report]))
        for (const report of incoming) {
          if (byId.get(report._id)?.source !== 'gemini') byId.set(report._id, report)
        }
        return [...byId.values()].sort((a, b) => b.seq - a.seq).slice(0, 2)
      })
    }
    function receive({ detail }) {
      if (detail.type === 'innings_summary') merge([detail])
    }
    window.addEventListener('krikbuzz-event', receive)
    api('/summaries').then(result => merge(result.summaries)).catch(() => {})
    return () => {
      active = false
      window.removeEventListener('krikbuzz-event', receive)
    }
  }, [live])

  return reports.map(report => (
    <details className="box report" key={report._id}>
      <summary>
        {report.innings === 1 ? 'India' : 'Australia'} highlights · Match {report.cycle}
        {report.source === 'gemini' && ' · AI recap'}
      </summary>
      <p>{report.summary}</p>
      <ol>{report.highlights.map(line => <li key={line}>{line}</li>)}</ol>
    </details>
  ))
}
