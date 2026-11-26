import axios from 'axios'

// Relative URL: works from any device that opened the app (no hard-coded IP / localhost).
const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '')
const http = axios.create({ baseURL: API_BASE ? `${API_BASE}/api` : '/api' })


const errMsg = (e) => e.response?.data?.error || (e.request ? 'Cannot reach the server' : e.message)
const wrap = (p) => p.then((r) => r.data).catch((e) => { throw new Error(errMsg(e)) })

export const getAssets = (search = '', category = '', source = '') => wrap(http.get('/assets', { params: { search, category, source } }))
export const getStats = () => wrap(http.get('/stats'))
export const getGallery = () => wrap(http.get('/gallery'))
export const getAutomation = () => wrap(http.get('/automation'))
export const demoScan = () => wrap(http.post('/automation/demo-scan'))
export const deleteAsset = (assetId) => wrap(http.delete(`/assets/${encodeURIComponent(assetId)}`))

const toForm = (fields) => {
  const fd = new FormData()
  for (const [k, v] of Object.entries(fields)) if (v !== undefined && v !== null && v !== '') fd.append(k, v)
  return fd
}
export const createAsset = ({ assetId, category, photo, location, notes, status }) => wrap(http.post('/assets', toForm({ assetId, category, photo, location, notes, status })))
export const updateAsset = (assetId, { category, location, notes, photo, status }) => {
  const fd = new FormData()
  fd.append('category', category); fd.append('status', status || 'In use'); fd.append('location', location ?? ''); fd.append('notes', notes ?? '')
  if (photo) fd.append('photo', photo)
  return wrap(http.patch(`/assets/${encodeURIComponent(assetId)}`, fd))
}

// Activity log (audit trail) + administrator profile, both stored in MongoDB
export const getActivity = (search = '', action = '') => wrap(http.get('/activity', { params: { search, action } }))
export const getProfile = () => wrap(http.get('/profile'))
export const saveProfile = ({ name, role, email, phone, department, bio, photo }) => {
  const fd = new FormData()
  for (const [k, v] of Object.entries({ name, role, email, phone, department, bio })) fd.append(k, v ?? '')
  if (photo) fd.append('photo', photo)
  return wrap(http.put('/profile', fd))
}
