import { useState, useEffect } from 'react'
import axios from 'axios'
import { Star, Edit2, Trash2 } from 'lucide-react'
import { BASE_URL } from '../../config/api'
import CardHeader from '../../components/ui/CardHeader'
import ThemeButton from '../../components/common/ThemeButton'

const API = `${BASE_URL}/myadmin/featured-review`
const authCfg = () => ({ headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } })
const EMPTY = { name: '', designation: '', rating: 5, text: '', youtube_url: '' }
const mediaUrl = (u) => (!u ? '' : /^https?:/.test(u) ? u : `${BASE_URL}/${String(u).replace(/^\/+/, '')}`)
const inputClass = 'w-full border border-slate-300 rounded px-3 py-2 text-sm outline-none bg-white focus:border-[#144f36]'

export function Stars({ value, size = 14 }) {
  return (
    <span className="inline-flex">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} size={size} className={n <= value ? 'text-amber-500 fill-amber-500' : 'text-slate-300'} />
      ))}
    </span>
  )
}

export default function ReviewsList() {
  const [reviews, setReviews] = useState([])
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState(EMPTY)
  const [editId, setEditId] = useState(null)
  const [saving, setSaving] = useState(false)
  const [photo, setPhoto] = useState(null)
  const [currentPhoto, setCurrentPhoto] = useState('')

  const load = async () => {
    try {
      const res = await axios.get(API, authCfg())
      setReviews(res.data?.data || [])
    } catch (err) {
      await window.customAlert(err.response?.data?.message || 'Failed to load reviews')
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => { load() }, [])

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }))
  const reset = () => { setForm(EMPTY); setEditId(null); setPhoto(null); setCurrentPhoto('') }

  const submit = async (e) => {
    e.preventDefault()
    if (!form.name.trim() || !form.text.trim()) return window.customAlert('Name and review text are required')
    setSaving(true)
    try {
      const body = new FormData()
      Object.entries(form).forEach(([k, v]) => body.append(k, v))
      if (photo) body.append('m_ss_image', photo)
      if (editId) await axios.put(`${API}/${editId}`, body, authCfg())
      else await axios.post(API, body, authCfg())
      reset()
      await load()
    } catch (err) {
      await window.customAlert(err.response?.data?.message || 'Failed to save review')
    } finally {
      setSaving(false)
    }
  }

  const toggle = async (r) => {
    try {
      const res = await axios.patch(`${API}/status/${r._id}`, {}, authCfg())
      setReviews((prev) => prev.map((x) => (x._id === r._id ? { ...x, status: res.data.data } : x)))
    } catch (err) {
      await window.customAlert(err.response?.data?.message || 'Failed to change status')
    }
  }

  const remove = async (r) => {
    if (!await window.customConfirm(`Delete the review by "${r.name}"? It is also removed from every course that shows it.`)) return
    try {
      await axios.delete(`${API}/${r._id}`, authCfg())
      setReviews((prev) => prev.filter((x) => x._id !== r._id))
      if (editId === r._id) reset()
    } catch (err) {
      await window.customAlert(err.response?.data?.message || 'Failed to delete review')
    }
  }

  const edit = (r) => {
    setEditId(r._id)
    setForm({ name: r.name, designation: r.designation || '', rating: r.rating, text: r.text, youtube_url: r.youtube_url || '' })
    setPhoto(null)
    setCurrentPhoto(r.image || '')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="h-full animate-fade-in-up">
      <CardHeader className="rounded-2xl mb-5" title="Student Reviews" />
      <div className="bg-[#f6f6ff] rounded-2xl shadow-md border border-slate-100 p-4 space-y-5">
        <form onSubmit={submit} className="bg-white border border-slate-200 rounded-xl p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          <h3 className="md:col-span-2 font-bold text-slate-800">{editId ? 'Edit Review' : 'Add Review'}</h3>
          <div>
            <label className="block text-[13px] font-bold text-slate-800 mb-1">Student Name <span className="text-red-500">*</span></label>
            <input className={inputClass} value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g. Rahul Sharma" />
          </div>
          <div>
            <label className="block text-[13px] font-bold text-slate-800 mb-1">Designation / Course (optional)</label>
            <input className={inputClass} value={form.designation} onChange={(e) => set('designation', e.target.value)} placeholder="e.g. Data Analyst at TCS" />
          </div>
          <div>
            <label className="block text-[13px] font-bold text-slate-800 mb-1">Rating</label>
            <select className={inputClass} value={form.rating} onChange={(e) => set('rating', Number(e.target.value))}>
              {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} star{n > 1 ? 's' : ''}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-[13px] font-bold text-slate-800 mb-1">Student Photo (optional)</label>
            <div className="flex items-center gap-3">
              {(photo || currentPhoto) && <img src={photo ? URL.createObjectURL(photo) : mediaUrl(currentPhoto)} alt="" className="w-10 h-10 rounded-full object-cover border border-slate-200" />}
              <input type="file" accept="image/*" onChange={(e) => setPhoto(e.target.files?.[0] || null)} className="text-sm" />
            </div>
          </div>
          <div className="md:col-span-2">
            <label className="block text-[13px] font-bold text-slate-800 mb-1">Success Story YouTube URL (optional)</label>
            <input className={inputClass} value={form.youtube_url} onChange={(e) => set('youtube_url', e.target.value)} placeholder="https://www.youtube.com/watch?v=..." />
          </div>
          <div className="md:col-span-2">
            <label className="block text-[13px] font-bold text-slate-800 mb-1">Review <span className="text-red-500">*</span></label>
            <textarea rows={4} className={inputClass} value={form.text} onChange={(e) => set('text', e.target.value)} placeholder="What the student said about the course" />
          </div>
          <div className="md:col-span-2 flex justify-end gap-3">
            {editId && <button type="button" onClick={reset} className="px-6 py-1.5 border border-slate-300 text-slate-600 rounded text-sm hover:bg-slate-50">Cancel</button>}
            <ThemeButton type="submit" disabled={saving}>{saving ? 'Saving...' : editId ? 'Update Review' : 'Add Review'}</ThemeButton>
          </div>
        </form>

        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-800">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                {['S.No.', 'Student', 'Rating', 'Review', 'Status', 'Action'].map((h) => <th key={h} className="px-3 py-3 font-bold whitespace-nowrap">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="6" className="text-center py-8">Loading...</td></tr>
              ) : reviews.length === 0 ? (
                <tr><td colSpan="6" className="text-center py-8 text-slate-500">No reviews yet. Add the first one above.</td></tr>
              ) : reviews.map((r, i) => (
                <tr key={r._id} className="border-b border-slate-100 hover:bg-[#eaf3f8]/60">
                  <td className="px-3 py-3 align-top">{i + 1}</td>
                  <td className="px-3 py-3 align-top"><div className="flex items-center gap-2">{r.image && <img src={mediaUrl(r.image)} alt="" className="w-8 h-8 rounded-full object-cover" />}<span className="font-semibold">{r.name}</span></div><div className="text-xs text-slate-500">{r.designation}</div>{r.youtube_url && <a href={r.youtube_url} target="_blank" rel="noreferrer" className="text-xs text-blue-600 hover:underline">Success story video</a>}</td>
                  <td className="px-3 py-3 align-top"><Stars value={r.rating} /></td>
                  <td className="px-3 py-3 align-top max-w-md"><p className="line-clamp-3">{r.text}</p></td>
                  <td className="px-3 py-3 align-top">
                    <button type="button" onClick={() => toggle(r)} title={`Click to make ${r.status === 1 ? 'Inactive' : 'Active'}`} className={`px-3 py-1 rounded-full text-white text-xs hover:opacity-80 ${r.status === 1 ? 'bg-[#144f36]' : 'bg-gray-500'}`}>
                      {r.status === 1 ? 'Active' : 'Inactive'}
                    </button>
                  </td>
                  <td className="px-3 py-3 align-top">
                    <div className="flex gap-2">
                      <button type="button" onClick={() => edit(r)} className="bg-[#d87025] text-white p-1.5 rounded hover:bg-[#c2621f]"><Edit2 size={14} /></button>
                      <button type="button" onClick={() => remove(r)} className="bg-red-600 text-white p-1.5 rounded hover:bg-red-700"><Trash2 size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
