import { useState, useEffect } from 'react'
import axios from 'axios'
import { Upload, Eye, EyeOff, Image as ImageIcon, Plus, Trash2, Search } from 'lucide-react'
import { BASE_URL } from '../../config/api'
import CardHeader from '../../components/ui/CardHeader'
import ThemeButton from '../../components/common/ThemeButton'

const API = `${BASE_URL}/myadmin/app-settings`
const authCfg = () => ({ headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } })

// Each setting is stored in the database as one row: m_app_key = `key`, m_app_value = what is typed.
// The keys must match the stored names exactly, including the old spellings
// "Linkeding Url" and "Msg 91 Templete ID", or the saved values would not show.
const f = (key, extra = {}) => ({ key, label: extra.label || key, ...extra })

const TABS = [
  {
    name: 'General Settings',
    note: 'Application Name, Email, Mobile and Address are used on invoices and student emails, and on the website. Date Format, Time Format and Time Zone are saved but nothing uses them yet. Use " | " between several emails or numbers.',
    fields: [
      f('Application Name'),
      f('Date Format', { options: ['DD/MM/YY', 'MM/DD/YY', 'YY/MM/DD'] }),
      f('Time Format', { options: ['12 Hours', '24 Hours'] }),
      f('Time Zone'),
      f('Email', { label: 'Contact Email' }),
      f('Mobile', { label: 'Mobile Number' }),
      f('Alternate Mobile'),
      f('Address', { textarea: true, wide: true }),
    ],
  },
  {
    name: 'Visual Settings',
    note: 'These images are offered to the website and apps. Where one is not set, they keep their built-in image.',
    images: [
      ['App Icon', 'Preferred size 32 x 32'],
      ['App Logo', 'Preferred size 250 x 250'],
      ['Footer Logo', 'Preferred size 250 x 250'],
      ['Mobile Logo', 'Preferred size 250 x 250'],
      ['Admin Login Image', 'Preferred size 250 x 250'],
      ['Home Screen Image', 'Preferred size 250 x 250'],
      ['Default Image', 'Shown when no image is available'],
    ],
  },
  {
    name: 'Social Media Settings',
    note: 'These links appear in the website footer. Leave one empty to hide it.',
    fields: [
      f('Facebook Url'), f('Instagram Url'), f('Linkeding Url', { label: 'LinkedIn Url' }), f('Twitter Url'),
      f('Youtube Url', { label: 'YouTube Url' }), f('Whats App', { label: 'WhatsApp' }), f('Telegram'),
      f('Website Url'), f('Playstore Url', { label: 'Play Store Url' }), f('Appstore Url', { label: 'App Store Url' }),
    ],
  },
  {
    name: 'SEO Settings',
    note: 'The title, description, keywords and author are used for the website\'s search-engine tags. Recaptcha and Analytics are saved but not connected to the website yet.',
    fields: [
      f('Application Title'),
      f('Author'),
      f('Application Keywords', { textarea: true, wide: true }),
      f('Description', { textarea: true, wide: true }),
      f('Google Recaptcha', { options: ['Enable', 'Disable'] }),
      f('Recaptcha Key'),
      f('Recaptcha Key Secret', { secret: true }),
      f('Google Analytics Code', { textarea: true, wide: true }),
    ],
  },
  {
    name: 'Email Settings',
    action: 'email',
    fields: [
      f('Email Source', { options: ['Server configuration', 'These settings'], default: 'Server configuration', wide: true,
        help: 'Server configuration = the values the server already uses (its .env file). These settings = the values on this tab. Leave on Server configuration until you have saved correct SMTP details below and tested them.' }),
      f('SMTP Host'), f('SMTP Port'), f('SMTP Username'), f('SMTP Password', { secret: true }),
      f('Mail Encryption', { options: ['SSL', 'TLS', 'None'] }), f('Mail From Name'),
    ],
  },
  {
    name: 'SMS Settings',
    note: 'Used for the OTP text messages. The template ID and message are set by the server for each message, so they are saved here but not used.',
    fields: [
      f('SMS Source', { options: ['Server configuration', 'These settings'], default: 'Server configuration', wide: true,
        help: 'Server configuration = the values the server already uses (its .env file). These settings = the values on this tab. Leave on Server configuration until you have saved correct MSG91 details below and tested them.' }),
      f('Msg 91 API Url'), f('Msg 91 API Key', { secret: true }), f('Msg 91 Sender ID'),
      f('Msg 91 Templete ID', { label: 'Msg 91 Template ID' }), f('Msg 91 Title'),
      f('Msg 91 Message', { textarea: true, wide: true }),
    ],
  },
  {
    name: 'Payment Settings',
    action: 'razorpay',
    fields: [
      f('Payment Source', { options: ['Server configuration', 'These settings'], default: 'Server configuration', wide: true,
        help: 'Server configuration = the values the server already uses (its .env file). These settings = the values on this tab. Leave on Server configuration until you have saved correct Razorpay keys below and tested them.' }),
      f('Online Payment', { options: ['Active', 'Inactive'], default: 'Active', help: 'Inactive stops students from paying on the website and in the app.' }),
      f('Gateway Status', { options: ['Live Mode', 'Test Mode'] }),
      f('Razorpay Test Key'), f('Razorpay Test Secret', { secret: true }),
      f('Razorpay Live Key'), f('Razorpay Live Secret', { secret: true }),
    ],
  },
  {
    name: 'Enrollment Popup',
    fields: [
      f('Popup Enabled', { options: ['Enable', 'Disable'], label: 'Show popup on website' }),
      f('Popup Student Source', { options: ['Enrolled students', 'My list only', 'My list + enrolled students'], label: 'Students shown in the popup', default: 'Enrolled students' }),
      f('Popup First Delay', { number: true, label: 'First popup appears after (seconds)' }),
      f('Popup Visible Time', { number: true, label: 'Each popup stays visible for (seconds)' }),
      f('Popup Gap Time', { number: true, label: 'Wait before the next popup (seconds)' }),
      f('Popup Students', { students: true, wide: true, label: 'My student list' }),
    ],
  },
  {
    name: 'Live Class',
    note: 'Saved for later. Nothing in the app uses these values yet.',
    fields: [f('Api Key', { label: 'API Key' }), f('Api Secret', { label: 'API Secret', secret: true }), f('Email Address')],
  },
]

const inputClass =
  'w-full border border-slate-300 rounded px-3 py-2 text-sm text-slate-800 bg-white outline-none focus:border-[#144f36] focus:ring-1 focus:ring-[#144f36]'

// Admin-made list of names for the enrollment popup (stored as JSON text in one setting).
function StudentListEditor({ value, onChange }) {
  let list = []
  try { list = JSON.parse(value || '[]') } catch { list = [] }
  if (!Array.isArray(list)) list = []
  const [query, setQuery] = useState('')
  const [found, setFound] = useState([])

  const save = (next) => onChange(next.length ? JSON.stringify(next) : '')
  const update = (i, key, v) => save(list.map((r, j) => (j === i ? { ...r, [key]: v } : r)))
  const add = (row = { name: '', city: '', course: '' }) => save([...list, row])

  useEffect(() => {
    const t = setTimeout(() => {
      axios.get(`${API}/enrolled-students`, { ...authCfg(), params: { search: query } })
        .then((res) => setFound(res.data?.data || []))
        .catch(() => setFound([]))
    }, 250)
    return () => clearTimeout(t)
  }, [query])

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        {list.length === 0 && <p className="text-xs text-slate-500">No students added yet.</p>}
        {list.map((r, i) => (
          <div key={i} className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_1.4fr_auto] gap-2">
            <input className={inputClass} placeholder="Student name" value={r.name || ''} onChange={(e) => update(i, 'name', e.target.value)} />
            <input className={inputClass} placeholder="City (optional)" value={r.city || ''} onChange={(e) => update(i, 'city', e.target.value)} />
            <input className={inputClass} placeholder="Course (blank = random course)" value={r.course || ''} onChange={(e) => update(i, 'course', e.target.value)} />
            <button type="button" onClick={() => save(list.filter((_, j) => j !== i))} aria-label="Remove" className="px-3 text-rose-600 hover:bg-rose-50 rounded border border-slate-200">
              <Trash2 size={16} />
            </button>
          </div>
        ))}
        <button type="button" onClick={() => add()} className="inline-flex items-center gap-1.5 text-sm font-bold text-[#144f36] hover:underline">
          <Plus size={16} /> Add student
        </button>
      </div>

      <div className="border border-slate-200 rounded-lg p-3 bg-slate-50">
        <p className="text-sm font-bold text-slate-800 mb-2">Or pick from enrolled students</p>
        <div className="relative mb-2">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className={`${inputClass} pl-9`} placeholder="Search enrolled students by name" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 bg-white border border-slate-200 rounded">
          {found.length === 0 && <p className="p-3 text-xs text-slate-500">No enrolled students found.</p>}
          {found.map((st) => {
            const added = list.some((r) => r.name === st.name && r.course === st.course)
            return (
              <div key={st.id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
                <span className="min-w-0 truncate"><b>{st.name}</b>{st.course && <span className="text-slate-500"> — {st.course}</span>}</span>
                <button type="button" disabled={added} onClick={() => add({ name: st.name, city: st.city, course: st.course })} className="shrink-0 text-xs font-bold text-[#144f36] disabled:text-slate-400">
                  {added ? 'Added' : 'Add'}
                </button>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function SettingField({ field, value, changed, onChange }) {
  const [show, setShow] = useState(false)
  // keep whatever is already stored selectable, even if it is not one of the standard options
  const shown = value || field.default || ''
  const options = field.options && (shown && !field.options.includes(shown) ? [shown, ...field.options] : field.options)

  return (
    <div className={field.wide ? 'md:col-span-2' : ''}>
      <label className="block text-sm font-bold text-slate-800 mb-1.5">
        {field.label}
        {changed && <span className="ml-2 text-[11px] font-semibold text-amber-600">• not saved</span>}
      </label>
      {field.students ? (
        <StudentListEditor value={value} onChange={onChange} />
      ) : options ? (
        <select value={shown} onChange={(e) => onChange(e.target.value)} className={inputClass}>
          {!shown && <option value="">Select</option>}
          {options.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
      ) : field.textarea ? (
        <textarea rows={3} value={value} onChange={(e) => onChange(e.target.value)} className={inputClass} />
      ) : (
        <div className="relative">
          <input
            type={field.secret && !show ? 'password' : field.number ? 'number' : 'text'}
            min={field.number ? 1 : undefined}
            step={field.number ? 'any' : undefined}
            value={value}
            placeholder={field.default}
            onChange={(e) => onChange(e.target.value)}
            autoComplete={field.secret ? 'new-password' : 'off'}
            className={`${inputClass} ${field.secret ? 'pr-10' : ''}`}
          />
          {field.secret && (
            <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide value' : 'Show value'} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#144f36]">
              {show ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          )}
        </div>
      )}
      {field.help && <p className="text-xs text-slate-500 mt-1.5">{field.help}</p>}
    </div>
  )
}

// "Send test email" / "Check Razorpay keys": use what is SAVED, so they can be checked before switching a Source over
function TestAction({ kind, hasUnsaved }) {
  const [to, setTo] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)

  const run = async () => {
    setBusy(true)
    setResult(null)
    try {
      const res = kind === 'email'
        ? await axios.post(`${API}/test-email`, { to }, authCfg())
        : await axios.post(`${API}/test-razorpay`, {}, authCfg())
      setResult({ ok: true, text: res.data?.message })
    } catch (err) {
      setResult({ ok: false, text: err.response?.data?.message || 'The test could not be run' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mt-6 p-4 rounded-xl border border-slate-200 bg-slate-50">
      <h4 className="text-sm font-bold text-slate-800 mb-1">{kind === 'email' ? 'Test the email settings' : 'Test the Razorpay keys'}</h4>
      <p className="text-xs text-slate-500 mb-3">
        {kind === 'email'
          ? 'Sends a real email using the saved SMTP values above, whatever "Email Source" is set to.'
          : 'Asks Razorpay whether the saved keys for the selected Gateway Status are accepted. No payment is made.'}
        {hasUnsaved && <span className="text-amber-600 font-semibold"> Save your changes first, the test uses the saved values.</span>}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        {kind === 'email' && (
          <input value={to} onChange={(e) => setTo(e.target.value)} placeholder="Send the test to, e.g. you@example.com" className={`${inputClass} md:w-80`} />
        )}
        <button type="button" onClick={run} disabled={busy || (kind === 'email' && !to.trim())} className="bg-[#144f36] hover:bg-[#0f3d2a] disabled:opacity-50 text-white text-sm font-bold px-4 py-2 rounded-full transition-colors">
          {busy ? 'Testing...' : kind === 'email' ? 'Send test email' : 'Check keys'}
        </button>
      </div>
      {result && (
        <p className={`mt-3 text-sm font-semibold ${result.ok ? 'text-emerald-700' : 'text-rose-600'}`}>{result.ok ? '✓ ' : '✗ '}{result.text}</p>
      )}
    </div>
  )
}

function ImageCard({ label, hint, url, file, onPick }) {
  const [broken, setBroken] = useState(false)
  const [preview, setPreview] = useState('')

  useEffect(() => {
    if (!file) { setPreview(''); return }
    const objectUrl = URL.createObjectURL(file)
    setPreview(objectUrl)
    return () => URL.revokeObjectURL(objectUrl)
  }, [file])

  useEffect(() => { setBroken(false) }, [url, preview])

  const src = preview || url

  return (
    <div className="border border-slate-200 rounded-xl bg-white p-4 flex flex-col items-center text-center">
      <h4 className="text-sm font-bold text-slate-800 mb-3">
        {label}
        {file && <span className="ml-2 text-[11px] font-semibold text-amber-600">• not saved</span>}
      </h4>
      <div className="w-full aspect-square max-w-[180px] bg-slate-50 border border-dashed border-slate-300 rounded-lg flex items-center justify-center overflow-hidden mb-3">
        {src && !broken ? (
          <img src={src} alt={label} onError={() => setBroken(true)} className="w-full h-full object-contain p-2" />
        ) : (
          <div className="text-slate-400 text-xs flex flex-col items-center gap-1 px-2">
            <ImageIcon size={22} />
            {broken ? 'Saved file not found' : 'No image'}
          </div>
        )}
      </div>
      <p className="text-[11px] text-slate-500 mb-3 min-h-[28px]">{hint}</p>
      <label className="cursor-pointer bg-[#144f36] hover:bg-[#0f3d2a] text-white text-xs font-bold px-4 py-2 rounded-full flex items-center gap-1.5 transition-colors">
        <Upload size={13} /> {url ? 'Change' : 'Upload'}
        <input
          type="file"
          accept="image/png,image/jpeg,image/jpg,image/webp"
          className="hidden"
          onChange={(e) => { onPick(e.target.files?.[0] || null); e.target.value = '' }}
        />
      </label>
    </div>
  )
}

export default function ApplicationSetting() {
  const [activeTab, setActiveTab] = useState(TABS[0].name)
  const [rows, setRows] = useState({}) // stored rows by key
  const [edits, setEdits] = useState({}) // key -> new text, only for changed fields
  const [files, setFiles] = useState({}) // key -> picked image
  const [status, setStatus] = useState('loading') // loading | ready | error
  const [saving, setSaving] = useState(false)

  const load = async () => {
    const res = await axios.get(`${API}/`, authCfg())
    setRows(Object.fromEntries((res.data?.data || []).map((r) => [r.m_app_key, r])))
  }

  useEffect(() => {
    load().then(() => setStatus('ready')).catch((err) => {
      console.error('Failed to load settings', err)
      setStatus('error')
    })
  }, [])

  const stored = (key) => rows[key]?.m_app_value ?? ''
  const valueOf = (key) => edits[key] ?? stored(key)

  const change = (key, value) =>
    setEdits((prev) => {
      const next = { ...prev }
      if (value === stored(key)) delete next[key]
      else next[key] = value
      return next
    })

  const tab = TABS.find((t) => t.name === activeTab)
  const keysOf = (t) => (t.fields ? t.fields.map((x) => x.key) : t.images.map(([k]) => k))
  const pendingIn = (t) => keysOf(t).filter((k) => (t.images ? files[k] : k in edits))
  const pending = pendingIn(tab)

  // Only what was changed on this tab is sent, so untouched settings are never overwritten
  const save = async () => {
    if (!pending.length) return
    setSaving(true)
    try {
      if (tab.images) {
        for (const key of pending) {
          const body = new FormData()
          body.append('m_app_key', key)
          body.append('setting_file', files[key])
          const row = rows[key]
          if (row) await axios.put(`${API}/update/${row._id}`, body, authCfg())
          else await axios.post(`${API}/add`, body, authCfg())
          setFiles((prev) => { const next = { ...prev }; delete next[key]; return next })
        }
      } else {
        const settings = Object.fromEntries(pending.map((k) => [k, edits[k]]))
        await axios.put(`${API}/bulk`, { settings }, authCfg())
      }
      await load()
      setEdits((prev) => Object.fromEntries(Object.entries(prev).filter(([k]) => !pending.includes(k))))
      await window.customAlert(`${tab.name} saved successfully`)
    } catch (err) {
      console.error('Failed to save settings', err)
      await window.customAlert(err.response?.data?.message || 'Failed to save settings')
      load().catch(() => {})
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="h-full animate-fade-in-up">
      <div className="bg-[#f6f6ff] rounded-2xl shadow-md border border-slate-100 overflow-hidden flex flex-col h-full">
        <CardHeader title="Application Setting" />

        {status === 'loading' ? (
          <p className="p-12 text-center text-slate-500 text-sm">Loading settings...</p>
        ) : status === 'error' ? (
          <p className="p-12 text-center text-rose-600 text-sm">
            Could not load the settings. Check that the backend is running, then refresh the page.
          </p>
        ) : (
          <div className="p-4 flex-1 min-h-0 overflow-y-auto">
            <div className="flex flex-wrap gap-2 mb-4">
              {TABS.map((t) => (
                <button
                  key={t.name}
                  onClick={() => setActiveTab(t.name)}
                  className={`px-4 py-2 rounded-full text-sm font-bold border transition-colors ${activeTab === t.name ? 'bg-[#144f36] text-white border-[#144f36]' : 'bg-white text-slate-600 border-slate-200 hover:border-[#144f36] hover:text-[#144f36]'}`}
                >
                  {t.name}
                  {pendingIn(t).length > 0 && <span className="ml-1.5 inline-block w-2 h-2 rounded-full bg-amber-500" />}
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => { e.preventDefault(); save() }}
              className="bg-white border border-slate-200 rounded-xl shadow-sm p-5"
            >
              <h3 className="text-base font-bold text-slate-800 pb-3 mb-4 border-b border-slate-100">{tab.name}</h3>

              {tab.note && <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 mb-4">{tab.note}</p>}

              {tab.images ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {tab.images.map(([key, hint]) => (
                    <ImageCard
                      key={key}
                      label={key}
                      hint={hint}
                      url={rows[key]?.setting_file || ''}
                      file={files[key]}
                      onPick={(file) => file && setFiles((prev) => ({ ...prev, [key]: file }))}
                    />
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5">
                  {tab.fields.map((field) => (
                    <SettingField
                      key={field.key}
                      field={field}
                      value={valueOf(field.key)}
                      changed={field.key in edits}
                      onChange={(v) => change(field.key, v)}
                    />
                  ))}
                </div>
              )}

              {tab.action && <TestAction key={tab.name} kind={tab.action} hasUnsaved={pending.length > 0} />}

              <div className="flex items-center justify-end gap-3 mt-6 pt-4 border-t border-slate-100">
                <span className="text-xs text-slate-500">
                  {pending.length ? `${pending.length} unsaved change${pending.length > 1 ? 's' : ''}` : 'No changes'}
                </span>
                <ThemeButton type="submit" disabled={saving || !pending.length}>
                  {saving ? 'Saving...' : 'Save Changes'}
                </ThemeButton>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  )
}
