import { useState, useEffect } from 'react'
import axios from 'axios'
import { X } from 'lucide-react'
import { BASE_URL } from '../../config/api'
import ThemeButton from '../../components/common/ThemeButton'
import { Stars } from './ReviewsList'

const API = `${BASE_URL}/myadmin/featured-review`
const authCfg = () => ({ headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } })

// Pick which curated reviews a course shows on its detail page (in the order ticked).
export default function CourseReviewPicker({ course, onClose, onSaved }) {
  const [reviews, setReviews] = useState(null)
  const [picked, setPicked] = useState(course.featured_review_ids || [])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    axios.get(API, authCfg())
      .then((res) => setReviews(res.data?.data || []))
      .catch(() => setReviews([]))
  }, [])

  const toggle = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]))

  const save = async () => {
    setSaving(true)
    try {
      const res = await axios.put(`${API}/course/${course._id}`, { review_ids: picked }, authCfg())
      onSaved(res.data.data)
    } catch (err) {
      await window.customAlert(err.response?.data?.message || 'Failed to save')
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div className="min-w-0">
            <h3 className="font-bold text-slate-800">Reviews for this course</h3>
            <p className="text-xs text-slate-500 truncate">{course.title}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="text-slate-500 hover:text-slate-800"><X size={20} /></button>
        </div>

        <div className="p-4 overflow-y-auto flex-1 space-y-2">
          {reviews === null ? (
            <p className="text-sm text-slate-500">Loading...</p>
          ) : reviews.length === 0 ? (
            <p className="text-sm text-slate-500">No reviews yet. Add some under More &gt; Reviews first.</p>
          ) : reviews.map((r) => (
            <label key={r._id} className="flex gap-3 items-start border border-slate-200 rounded-lg p-3 cursor-pointer hover:bg-slate-50">
              <input type="checkbox" className="mt-1" checked={picked.includes(r._id)} onChange={() => toggle(r._id)} />
              <span className="min-w-0 text-sm">
                <span className="font-semibold">{r.name}</span>
                {r.designation && <span className="text-slate-500"> — {r.designation}</span>}
                {r.status !== 1 && <span className="ml-2 text-[11px] font-semibold text-amber-700 bg-amber-50 rounded-full px-2 py-0.5">Inactive - hidden on the website</span>}
                <span className="block"><Stars value={r.rating} size={12} /></span>
                <span className="block text-slate-600 line-clamp-2">{r.text}</span>
              </span>
            </label>
          ))}
        </div>

        <div className="flex items-center justify-between gap-3 px-5 py-3 border-t border-slate-200">
          <span className="text-xs text-slate-500">{picked.length} selected</span>
          <div className="flex gap-3">
            <button type="button" onClick={onClose} className="px-6 py-1.5 border border-slate-300 text-slate-600 rounded text-sm hover:bg-slate-50">Cancel</button>
            <ThemeButton type="button" onClick={save} disabled={saving}>{saving ? 'Saving...' : 'Save'}</ThemeButton>
          </div>
        </div>
      </div>
    </div>
  )
}
